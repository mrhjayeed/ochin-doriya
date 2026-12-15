import type { Server, Socket } from 'socket.io';
import { generateRandomBoard, validatePlacement } from '../domain/shipLogic.js';
import {
  normalizeRoomCode,
  validateChatMessage,
  validateCreateGamePayload,
  validatePlayerName,
  validateShotCoords,
} from '../domain/validators.js';
import {
  claimWaitingSeat,
  getOpenPublicSessions,
} from '../repositories/gameRepository.js';
import {
  assignName,
  ensureSessionToken,
  getLeaderboard,
  getOrCreateAIPlayer,
  getPlayerById,
  mapPlayerToStats,
  verifyPlayerToken,
} from '../repositories/playerRepository.js';
import { gameManager } from '../services/gameManager.js';
import { GameSession } from '../services/gameSession.js';
import type { PlayerRole, PlayerStatsSummary } from '../types/game.js';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/socket.js';

interface SocketMeta {
  playerName: string;
  playerId: number;
  sessionToken: string;
  currentGameId: string | null;
}

type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

const socketMetadata = new Map<string, SocketMeta>();
const rematchRequests = new Map<string, Set<PlayerRole>>();

function getActiveNames(excludeSocketId?: string): string[] {
  const names = new Set<string>();
  for (const [sid, meta] of socketMetadata.entries()) {
    if (sid !== excludeSocketId && meta.playerName) {
      names.add(meta.playerName);
    }
  }
  return Array.from(names);
}

function getActivePlayersCount(): number {
  const ids = new Set<number>();
  for (const meta of socketMetadata.values()) {
    ids.add(meta.playerId);
  }
  return ids.size;
}

function findSocketsByPlayerId(io: TypedIO, playerId: number): TypedSocket[] {
  const matched: TypedSocket[] = [];
  for (const [sid, meta] of socketMetadata.entries()) {
    if (meta.playerId === playerId) {
      const sock = io.sockets.sockets.get(sid);
      if (sock) matched.push(sock);
    }
  }
  return matched;
}

export function registerSocketHandlers(io: TypedIO): void {
  gameManager.setIo(io);

  const broadcastLobbyUpdate = async (): Promise<void> => {
    try {
      const sessions = await getOpenPublicSessions();
      const activePlayers = getActivePlayersCount();
      io.to('lobby').emit('lobby-update', { sessions, activePlayers });
    } catch (err) {
      console.error('Error broadcasting lobby update:', err);
    }
  };

  const broadcastLeaderboardUpdate = async (): Promise<void> => {
    try {
      const leaders = await getLeaderboard(20);
      io.emit('leaderboard-update', leaders);
    } catch (err) {
      console.error('Error broadcasting leaderboard:', err);
    }
  };

  gameManager.onGameFinished = async (
    _gameId: string,
    updatedStats: Map<number, PlayerStatsSummary>,
  ) => {
    for (const [playerId, stats] of updatedStats.entries()) {
      for (const sock of findSocketsByPlayerId(io, playerId)) {
        sock.emit('player-stats-update', stats);
      }
    }
    await broadcastLobbyUpdate();
    await broadcastLeaderboardUpdate();
  };

  io.on('connection', (socket: TypedSocket) => {
    // --- LOBBY AUTH ---

    socket.on('join-lobby', async (payload) => {
      try {
        const nameCheck = validatePlayerName(payload?.playerName);
        if (!nameCheck.ok) {
          socket.emit('error-msg', nameCheck.error);
          return;
        }

        const requestedName = nameCheck.value;
        const requestedId = typeof payload?.playerId === 'number' ? payload.playerId : null;
        const requestedToken =
          typeof payload?.sessionToken === 'string' ? payload.sessionToken : null;

        let player = null;
        let sessionToken = '';

        // Resume existing verified identity if token matches
        if (requestedId && requestedToken) {
          player = await verifyPlayerToken(requestedId, requestedToken);
          if (player) {
            sessionToken = requestedToken;
          }
        } else if (requestedId) {
          // Legacy localStorage upgrade (no token stored yet): only allow if DB row has no token yet
          const existing = await getPlayerById(requestedId);
          if (existing && !existing.session_token && existing.name === requestedName) {
            player = existing;
            sessionToken = await ensureSessionToken(existing);
          }
        }

        if (player) {
          const isNameTakenByOther = Array.from(socketMetadata.entries()).some(
            ([sid, meta]) =>
              sid !== socket.id &&
              meta.playerName === player!.name &&
              meta.playerId !== player!.id,
          );

          if (isNameTakenByOther) {
            const assigned = await assignName(
              player.base_name || requestedName,
              getActiveNames(socket.id),
            );
            player = assigned.player;
            sessionToken = assigned.sessionToken;
          }
        } else {
          const assigned = await assignName(requestedName, getActiveNames(socket.id));
          player = assigned.player;
          sessionToken = assigned.sessionToken;
        }

        const prevMeta = socketMetadata.get(socket.id);
        socketMetadata.set(socket.id, {
          playerName: player.name,
          playerId: player.id,
          sessionToken,
          currentGameId: prevMeta?.currentGameId ?? null,
        });

        socket.join('lobby');

        socket.emit('name-assigned', {
          finalName: player.name,
          playerId: player.id,
          sessionToken,
          stats: mapPlayerToStats(player),
        });

        const leaders = await getLeaderboard(20);
        socket.emit('leaderboard-update', leaders);
        await broadcastLobbyUpdate();
      } catch (err) {
        console.error('Error in join-lobby:', err);
        socket.emit('error-msg', 'Failed to enter harbor. Please try again.');
      }
    });

    socket.on('logout', () => {
      socketMetadata.delete(socket.id);
      socket.leave('lobby');
      void broadcastLobbyUpdate();
    });

    // --- CREATE GAME ---

    socket.on('create-game', async (rawPayload) => {
      const meta = socketMetadata.get(socket.id);
      if (!meta) {
        socket.emit('error-msg', 'Please sign in with a callsign first.');
        return;
      }

      const validated = validateCreateGamePayload(rawPayload);
      if (!validated.ok) {
        socket.emit('error-msg', validated.error);
        return;
      }

      const {
        gridSize,
        shipConfig,
        sessionName,
        isAiGame,
        aiDifficulty,
        isPrivate,
        turnRule,
      } = validated.value;

      try {
        let guestPlayerId: number | null = null;
        let status: 'waiting' | 'placing' = 'waiting';

        if (isAiGame && aiDifficulty) {
          const aiPlayer = await getOrCreateAIPlayer(aiDifficulty);
          guestPlayerId = aiPlayer.id;
          status = 'placing';
        }

        const session = await GameSession.create({
          sessionName: sessionName ?? `${meta.playerName}'s Voyage`,
          hostPlayerId: meta.playerId,
          guestPlayerId,
          gridSize,
          shipConfig,
          status,
          isAiGame,
          aiDifficulty,
          isPrivate,
          turnRule,
        });

        gameManager.addGame(session);

        socket.leave('lobby');
        socket.join(session.id);
        meta.currentGameId = session.id;

        let placementDeadline: number | null = null;
        if (isAiGame) {
          const aiShips = generateRandomBoard(session.gridSize, session.shipConfig);
          session.placeShips('guest', aiShips);
          await session.save();
          placementDeadline = gameManager.startPlacementTimer(session.id);
        }

        const opponentName =
          isAiGame && aiDifficulty
            ? `AI (${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)})`
            : null;

        socket.emit('game-joined', {
          gameId: session.id,
          roomCode: session.roomCode,
          sessionName: session.sessionName,
          opponentName,
          config: session.shipConfig,
          gridSize: session.gridSize,
          role: 'host',
          isAiGame,
          aiDifficulty,
          isPrivate: session.isPrivate,
          turnRule: session.turnRule,
          status: session.status,
          placementDeadline,
        });

        if (!isAiGame) {
          await broadcastLobbyUpdate();
        }
      } catch (err) {
        console.error('Error creating game:', err);
        socket.emit('error-msg', 'Failed to launch voyage.');
      }
    });

    // --- JOIN GAME (BY ID OR ROOM CODE) ---

    socket.on('join-game', async (payload) => {
      const meta = socketMetadata.get(socket.id);
      if (!meta) {
        socket.emit('error-msg', 'Please sign in with a callsign first.');
        return;
      }

      try {
        let targetSession: GameSession | null = null;

        if (payload?.gameId) {
          targetSession = await gameManager.loadGame(payload.gameId);
        } else if (payload?.roomCode) {
          const code = normalizeRoomCode(payload.roomCode);
          if (!code) {
            socket.emit('error-msg', 'Invalid room code.');
            return;
          }
          const fetched = await GameSession.fetchByRoomCode(code);
          if (fetched) {
            targetSession = (await gameManager.loadGame(fetched.id)) ?? fetched;
          }
        }

        if (!targetSession) {
          socket.emit('error-msg', 'Voyage not found. Check the room code and try again.');
          return;
        }

        if (targetSession.hostPlayerId === meta.playerId) {
          socket.emit('error-msg', 'You cannot join your own voyage.');
          return;
        }

        if (targetSession.status !== 'waiting') {
          socket.emit('error-msg', 'This voyage is already underway or finished.');
          return;
        }

        // Atomic seat claim in PostgreSQL prevents concurrent double-joins
        const claimedRow = await claimWaitingSeat(targetSession.id, meta.playerId);
        if (!claimedRow) {
          socket.emit('error-msg', 'Another commander just claimed this voyage.');
          await broadcastLobbyUpdate();
          return;
        }

        targetSession.guestPlayerId = meta.playerId;
        targetSession.guestName = meta.playerName;
        targetSession.status = 'placing';
        gameManager.addGame(targetSession);

        socket.leave('lobby');
        socket.join(targetSession.id);
        meta.currentGameId = targetSession.id;

        const placementDeadline = gameManager.startPlacementTimer(targetSession.id);

        socket.emit('game-joined', {
          gameId: targetSession.id,
          roomCode: targetSession.roomCode,
          sessionName: targetSession.sessionName,
          opponentName: targetSession.hostName,
          config: targetSession.shipConfig,
          gridSize: targetSession.gridSize,
          role: 'guest',
          isAiGame: false,
          aiDifficulty: null,
          isPrivate: targetSession.isPrivate,
          turnRule: targetSession.turnRule,
          status: targetSession.status,
          placementDeadline,
        });

        socket.to(targetSession.id).emit('opponent-joined', {
          opponentName: meta.playerName,
          status: targetSession.status,
          placementDeadline,
        });

        await broadcastLobbyUpdate();
      } catch (err) {
        console.error('Error joining game:', err);
        socket.emit('error-msg', 'Failed to join voyage.');
      }
    });

    // --- SECURE REJOIN GAME ---

    socket.on('rejoin-game', async (payload) => {
      try {
        const gameId = payload?.gameId;
        const playerId = payload?.playerId;
        const sessionToken = payload?.sessionToken;

        if (!gameId || !playerId || !sessionToken) {
          socket.emit('rejoin-failed', { reason: 'missing-credentials' });
          return;
        }

        const verifiedPlayer = await verifyPlayerToken(playerId, sessionToken);
        if (!verifiedPlayer) {
          socket.emit('rejoin-failed', { reason: 'invalid-session' });
          return;
        }

        const session = await gameManager.loadGame(gameId);
        if (!session) {
          socket.emit('rejoin-failed', { reason: 'game-not-found' });
          return;
        }

        const role = session.getRoleForPlayer(verifiedPlayer.id);
        if (!role) {
          socket.emit('rejoin-failed', { reason: 'not-a-player' });
          return;
        }

        if (session.status === 'finished') {
          socket.emit('rejoin-failed', { reason: 'game-finished' });
          return;
        }

        gameManager.clearDisconnectTimer(gameId, role);

        socketMetadata.set(socket.id, {
          playerName: verifiedPlayer.name,
          playerId: verifiedPlayer.id,
          sessionToken,
          currentGameId: gameId,
        });

        socket.leave('lobby');
        socket.join(gameId);

        const opponentRole: PlayerRole = role === 'host' ? 'guest' : 'host';
        const opponentName = role === 'host' ? session.guestName : session.hostName;
        const myBoard = role === 'host' ? session.hostBoard : session.guestBoard;
        const opponentBoard = role === 'host' ? session.guestBoard : session.hostBoard;
        const myShots = role === 'host' ? session.hostShots : session.guestShots;
        const opponentShots = role === 'host' ? session.guestShots : session.hostShots;

        socket.emit('game-rejoined', {
          gameId: session.id,
          roomCode: session.roomCode,
          sessionName: session.sessionName,
          role,
          opponentName: opponentName || (session.isAiGame ? 'AI' : null),
          config: session.shipConfig,
          gridSize: session.gridSize,
          status: session.status,
          isPrivate: session.isPrivate,
          turnRule: session.turnRule,
          myBoard,
          myShots,
          opponentShots,
          currentTurn: session.currentTurn,
          chatLog: session.chatLog,
          isAiGame: session.isAiGame,
          aiDifficulty: session.aiDifficulty,
          winnerId: session.winnerPlayerId,
          placementDeadline: session.placementDeadline,
          turnDeadline: session.turnDeadline,
          disconnectDeadline: session.disconnectDeadlines[opponentRole],
          opponentReady: opponentBoard !== null,
          myFleet: session.getFleetStatus(role),
          enemyFleet: session.getFleetStatus(opponentRole),
          revealedEnemySunkShips: session.getSunkShips(opponentRole),
          revealedEnemyBoard: null,
        });

        socket.to(gameId).emit('opponent-reconnected', { playerName: verifiedPlayer.name });
      } catch (err) {
        console.error('Error rejoining game:', err);
        socket.emit('rejoin-failed', { reason: 'server-error' });
      }
    });

    // --- PLACE SHIPS ---

    socket.on('place-ships', async ({ gameId, ships }) => {
      const meta = socketMetadata.get(socket.id);
      if (!meta) return;

      const session = gameManager.getGame(gameId);
      if (!session || session.status !== 'placing') return;

      const role = session.getRoleForPlayer(meta.playerId);
      if (!role) return;

      if (!validatePlacement(ships, session.gridSize, session.shipConfig)) {
        socket.emit('error-msg', 'Invalid fleet formation. Check bounds, counts, and overlaps.');
        return;
      }

      const becameActive = session.placeShips(role, ships);
      await session.save();

      if (becameActive) {
        gameManager.clearPlacementTimer(gameId);
        const turnDeadline = gameManager.startTurnTimer(gameId);

        // Emit tailored fleet status to each participant
        const hostSockets = findSocketsByPlayerId(io, session.hostPlayerId);
        const guestSockets = session.guestPlayerId
          ? findSocketsByPlayerId(io, session.guestPlayerId)
          : [];

        const hostFleet = session.getFleetStatus('host');
        const guestFleet = session.getFleetStatus('guest');

        for (const s of hostSockets) {
          s.emit('game-start', {
            currentTurn: session.currentTurn,
            turnDeadline,
            myFleet: hostFleet,
            enemyFleet: guestFleet,
          });
        }
        for (const s of guestSockets) {
          s.emit('game-start', {
            currentTurn: session.currentTurn,
            turnDeadline,
            myFleet: guestFleet,
            enemyFleet: hostFleet,
          });
        }
      } else {
        socket.to(gameId).emit('opponent-ready');
      }
    });

    // --- FIRE SHOT ---

    socket.on('fire-shot', async ({ gameId, row, col }) => {
      const meta = socketMetadata.get(socket.id);
      if (!meta) return;

      const session = gameManager.getGame(gameId);
      if (!session || session.status !== 'active') return;

      const role = session.getRoleForPlayer(meta.playerId);
      if (!role) return;

      if (session.currentTurn !== role) {
        socket.emit('error-msg', 'Hold fire — awaiting enemy salvo.');
        return;
      }

      const coordCheck = validateShotCoords(row, col, session.gridSize);
      if (!coordCheck.ok) {
        socket.emit('error-msg', coordCheck.error);
        return;
      }

      const outcome = session.fireShot(role, coordCheck.value.row, coordCheck.value.col);
      if (!outcome) return;

      await session.save();

      const nextDeadline = outcome.gameOver ? null : gameManager.startTurnTimer(gameId);

      io.to(gameId).emit('shot-result', {
        row: outcome.shot.row,
        col: outcome.shot.col,
        result: outcome.shot.result,
        shipSunk: outcome.shot.sunk,
        shipType: outcome.shot.shipType,
        sunkShip: outcome.sunkShip,
        nextTurn: session.currentTurn,
        turnDeadline: nextDeadline,
        firingRole: role,
        hostFleet: session.getFleetStatus('host'),
        guestFleet: session.getFleetStatus('guest'),
        timestamp: outcome.shot.timestamp,
      });

      if (outcome.gameOver) {
        gameManager.clearTurnTimer(gameId);
        const updatedStats = await gameManager.finalizeStats(session);

        io.to(gameId).emit('game-over', {
          winner: role,
          reason: 'sunk',
          stats: gameManager.getGameSummaryStats(session),
          hostBoard: session.hostBoard,
          guestBoard: session.guestBoard,
        });

        await gameManager.cleanup(gameId, updatedStats);
      }
    });

    // --- BATTLE COMMS CHAT ---

    socket.on('send-chat', async ({ gameId, message }) => {
      const meta = socketMetadata.get(socket.id);
      if (!meta) return;

      const session = gameManager.getGame(gameId);
      if (!session) return;

      if (!session.getRoleForPlayer(meta.playerId)) return;

      const check = validateChatMessage(message);
      if (!check.ok) {
        socket.emit('error-msg', check.error);
        return;
      }

      const chatMsg = session.addChatMessage(meta.playerName, check.value);
      await session.save();
      io.to(gameId).emit('chat-message', chatMsg);
    });

    // --- REMATCH ---

    socket.on('rematch-request', async ({ gameId }) => {
      const meta = socketMetadata.get(socket.id);
      if (!meta) return;

      const session = gameManager.getGame(gameId) ?? (await GameSession.fetch(gameId));
      if (!session) return;

      const role = session.getRoleForPlayer(meta.playerId);
      if (!role) return;

      let requests = rematchRequests.get(gameId);
      if (!requests) {
        requests = new Set<PlayerRole>();
        rematchRequests.set(gameId, requests);
      }

      requests.add(role);
      if (session.isAiGame) {
        requests.add('guest');
      }

      socket.to(gameId).emit('opponent-requested-rematch');

      if (requests.has('host') && requests.has('guest')) {
        try {
          const newSession = await GameSession.create({
            sessionName: session.sessionName,
            hostPlayerId: session.hostPlayerId,
            guestPlayerId: session.guestPlayerId,
            gridSize: session.gridSize,
            shipConfig: session.shipConfig,
            status: 'placing',
            isAiGame: session.isAiGame,
            aiDifficulty: session.aiDifficulty,
            isPrivate: session.isPrivate,
            turnRule: session.turnRule,
          });

          gameManager.addGame(newSession);

          if (newSession.isAiGame) {
            const aiShips = generateRandomBoard(newSession.gridSize, newSession.shipConfig);
            newSession.placeShips('guest', aiShips);
            await newSession.save();
          }

          const placementDeadline = gameManager.startPlacementTimer(newSession.id);

          // Move both players' sockets seamlessly into the new room
          const hostSockets = findSocketsByPlayerId(io, newSession.hostPlayerId);
          const guestSockets = newSession.guestPlayerId
            ? findSocketsByPlayerId(io, newSession.guestPlayerId)
            : [];

          for (const hs of hostSockets) {
            hs.leave(gameId);
            hs.join(newSession.id);
            const hm = socketMetadata.get(hs.id);
            if (hm) hm.currentGameId = newSession.id;
            hs.emit('rematch-start', {
              gameId: newSession.id,
              roomCode: newSession.roomCode,
              sessionName: newSession.sessionName,
              opponentName: newSession.guestName,
              config: newSession.shipConfig,
              gridSize: newSession.gridSize,
              role: 'host',
              isAiGame: newSession.isAiGame,
              aiDifficulty: newSession.aiDifficulty,
              isPrivate: newSession.isPrivate,
              turnRule: newSession.turnRule,
              status: newSession.status,
              placementDeadline,
            });
          }

          for (const gs of guestSockets) {
            gs.leave(gameId);
            gs.join(newSession.id);
            const gm = socketMetadata.get(gs.id);
            if (gm) gm.currentGameId = newSession.id;
            gs.emit('rematch-start', {
              gameId: newSession.id,
              roomCode: newSession.roomCode,
              sessionName: newSession.sessionName,
              opponentName: newSession.hostName,
              config: newSession.shipConfig,
              gridSize: newSession.gridSize,
              role: 'guest',
              isAiGame: newSession.isAiGame,
              aiDifficulty: newSession.aiDifficulty,
              isPrivate: newSession.isPrivate,
              turnRule: newSession.turnRule,
              status: newSession.status,
              placementDeadline,
            });
          }

          rematchRequests.delete(gameId);
        } catch (err) {
          console.error('Error creating rematch:', err);
          socket.emit('error-msg', 'Failed to start rematch.');
        }
      }
    });

    // --- LEAVE / FORFEIT ---

    socket.on('leave-game', async ({ gameId }) => {
      const meta = socketMetadata.get(socket.id);
      if (!meta) return;

      const session = gameManager.getGame(gameId);
      if (!session) {
        socket.leave(gameId);
        socket.join('lobby');
        if (meta.currentGameId === gameId) meta.currentGameId = null;
        await broadcastLobbyUpdate();
        return;
      }

      const role = session.getRoleForPlayer(meta.playerId);
      if (!role) return;

      if (session.status === 'waiting' || session.status === 'placing') {
        session.status = 'finished';
        session.finishedAt = new Date();
        await session.save();

        io.to(gameId).emit('game-over', {
          winner: null,
          reason: 'aborted',
          stats: null,
          hostBoard: session.hostBoard,
          guestBoard: session.guestBoard,
        });

        socket.leave(gameId);
        socket.join('lobby');
        if (meta.currentGameId === gameId) meta.currentGameId = null;
        await gameManager.cleanup(gameId);
        return;
      }

      if (session.status === 'active') {
        const winnerRole: PlayerRole = role === 'host' ? 'guest' : 'host';
        session.status = 'finished';
        session.winnerPlayerId =
          winnerRole === 'host' ? session.hostPlayerId : session.guestPlayerId;
        session.finishedAt = new Date();
        await session.save();

        const updatedStats = await gameManager.finalizeStats(session);

        io.to(gameId).emit('game-over', {
          winner: winnerRole,
          reason: 'forfeit',
          stats: gameManager.getGameSummaryStats(session),
          hostBoard: session.hostBoard,
          guestBoard: session.guestBoard,
        });

        socket.leave(gameId);
        socket.join('lobby');
        if (meta.currentGameId === gameId) meta.currentGameId = null;
        await gameManager.cleanup(gameId, updatedStats);
      } else {
        socket.leave(gameId);
        socket.join('lobby');
        if (meta.currentGameId === gameId) meta.currentGameId = null;
        await broadcastLobbyUpdate();
      }
    });

    // --- DISCONNECT ---

    socket.on('disconnect', () => {
      const meta = socketMetadata.get(socket.id);
      if (meta) {
        const { playerName, playerId, currentGameId } = meta;
        socketMetadata.delete(socket.id);

        // Only trigger disconnect handling if the player has no other active socket
        const hasOtherSocket = Array.from(socketMetadata.values()).some(
          (m) => m.playerId === playerId,
        );

        if (currentGameId && !hasOtherSocket) {
          const session = gameManager.getGame(currentGameId);
          if (session && session.status !== 'finished') {
            const role = session.getRoleForPlayer(playerId);
            if (role) {
              const disconnectDeadline = gameManager.startDisconnectTimer(currentGameId, role);
              if (session.status === 'active') {
                io.to(currentGameId).emit('opponent-disconnected', {
                  playerName,
                  disconnectDeadline,
                });
              }
            }
          }
        }
      }

      void broadcastLobbyUpdate();
    });
  });
}
