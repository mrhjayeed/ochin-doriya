import type { Server } from 'socket.io';
import { getAIShot } from '../domain/aiPlayer.js';
import { generateRandomBoard } from '../domain/shipLogic.js';
import { updatePlayerStats } from '../repositories/playerRepository.js';
import type { GameSummaryStats, PlayerRole, PlayerStatsSummary } from '../types/game.js';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/socket.js';
import { GameSession } from './gameSession.js';

const PLACEMENT_TIMEOUT_MS = 90_000;
const TURN_TIMEOUT_MS = 30_000;
const ACTIVE_DISCONNECT_TIMEOUT_MS = 60_000;
const SETUP_RECONNECT_GRACE_MS = 15_000;
const AI_THINK_DELAY_MS = 1_100;

interface GameTimers {
  placementTimeout: NodeJS.Timeout | null;
  turnTimeout: NodeJS.Timeout | null;
  aiMoveTimeout: NodeJS.Timeout | null;
  disconnectTimeouts: Record<PlayerRole, NodeJS.Timeout | null>;
}

type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;

export class GameManager {
  private activeGames = new Map<string, GameSession>();
  private timers = new Map<string, GameTimers>();
  private io: TypedIO | null = null;
  public onGameFinished:
    | ((gameId: string, updatedStats: Map<number, PlayerStatsSummary>) => Promise<void> | void)
    | null = null;

  setIo(io: TypedIO): void {
    this.io = io;
  }

  getGame(gameId: string): GameSession | undefined {
    return this.activeGames.get(gameId);
  }

  addGame(session: GameSession): void {
    this.activeGames.set(session.id, session);
    if (!this.timers.has(session.id)) {
      this.timers.set(session.id, {
        placementTimeout: null,
        turnTimeout: null,
        aiMoveTimeout: null,
        disconnectTimeouts: { host: null, guest: null },
      });
    }
  }

  async loadGame(gameId: string): Promise<GameSession | null> {
    const cached = this.activeGames.get(gameId);
    if (cached) return cached;

    const session = await GameSession.fetch(gameId);
    if (session) {
      this.addGame(session);
      return session;
    }
    return null;
  }

  // --- PLACEMENT TIMER ---

  startPlacementTimer(gameId: string): number | null {
    this.clearPlacementTimer(gameId);
    const game = this.activeGames.get(gameId);
    if (!game || game.status !== 'placing') return null;

    const deadline = Date.now() + PLACEMENT_TIMEOUT_MS;
    game.placementDeadline = deadline;

    const timeout = setTimeout(async () => {
      const current = this.activeGames.get(gameId);
      if (!current || current.status !== 'placing') return;

      let becameActive = false;
      if (!current.hostBoard) {
        const ships = generateRandomBoard(current.gridSize, current.shipConfig);
        if (current.placeShips('host', ships)) becameActive = true;
        this.io?.to(gameId).emit('placement-auto', { role: 'host', ships });
      }
      if (!current.guestBoard && !current.isAiGame) {
        const ships = generateRandomBoard(current.gridSize, current.shipConfig);
        if (current.placeShips('guest', ships)) becameActive = true;
        this.io?.to(gameId).emit('placement-auto', { role: 'guest', ships });
      }

      await current.save();

      if (becameActive) {
        const turnDeadline = this.startTurnTimer(gameId);
        this.io?.to(gameId).emit('game-start', {
          currentTurn: current.currentTurn,
          turnDeadline,
          myFleet: current.getFleetStatus('host'),
          enemyFleet: current.getFleetStatus('guest'),
        });
      }
    }, PLACEMENT_TIMEOUT_MS);

    const gameTimers = this.timers.get(gameId);
    if (gameTimers) gameTimers.placementTimeout = timeout;
    return deadline;
  }

  clearPlacementTimer(gameId: string): void {
    const gameTimers = this.timers.get(gameId);
    if (gameTimers?.placementTimeout) {
      clearTimeout(gameTimers.placementTimeout);
      gameTimers.placementTimeout = null;
    }
    const game = this.activeGames.get(gameId);
    if (game) game.placementDeadline = null;
  }

  // --- TURN TIMER ---

  startTurnTimer(gameId: string): number | null {
    this.clearTurnTimer(gameId);
    const game = this.activeGames.get(gameId);
    if (!game || game.status !== 'active') return null;

    if (game.isAiGame && game.currentTurn === 'guest') {
      game.turnDeadline = null;
      this.triggerAIMove(gameId);
      return null;
    }

    const deadline = Date.now() + TURN_TIMEOUT_MS;
    game.turnDeadline = deadline;

    const timeout = setTimeout(async () => {
      const current = this.activeGames.get(gameId);
      if (!current || current.status !== 'active') return;

      current.currentTurn = current.currentTurn === 'host' ? 'guest' : 'host';
      await current.save();

      const nextDeadline = this.startTurnTimer(gameId);
      this.io?.to(gameId).emit('turn-timeout', {
        nextTurn: current.currentTurn,
        turnDeadline: nextDeadline,
      });
    }, TURN_TIMEOUT_MS);

    const gameTimers = this.timers.get(gameId);
    if (gameTimers) gameTimers.turnTimeout = timeout;
    return deadline;
  }

  clearTurnTimer(gameId: string): void {
    const gameTimers = this.timers.get(gameId);
    if (gameTimers?.turnTimeout) {
      clearTimeout(gameTimers.turnTimeout);
      gameTimers.turnTimeout = null;
    }
    const game = this.activeGames.get(gameId);
    if (game) game.turnDeadline = null;
  }

  // --- DISCONNECT & RECONNECT GRACE TIMERS ---

  startDisconnectTimer(gameId: string, playerRole: PlayerRole): number | null {
    const gameTimers = this.timers.get(gameId);
    const game = this.activeGames.get(gameId);
    if (!gameTimers || !game) return null;

    if (gameTimers.disconnectTimeouts[playerRole]) {
      return game.disconnectDeadlines[playerRole];
    }

    const isSetupPhase = game.status === 'waiting' || game.status === 'placing';
    const timeoutMs = isSetupPhase ? SETUP_RECONNECT_GRACE_MS : ACTIVE_DISCONNECT_TIMEOUT_MS;
    const deadline = Date.now() + timeoutMs;
    game.disconnectDeadlines[playerRole] = deadline;

    gameTimers.disconnectTimeouts[playerRole] = setTimeout(async () => {
      const current = this.activeGames.get(gameId);
      if (!current || current.status === 'finished') return;

      if (current.status === 'waiting' || current.status === 'placing') {
        current.status = 'finished';
        current.finishedAt = new Date();
        await current.save();

        this.io?.to(gameId).emit('game-over', {
          winner: null,
          reason: 'aborted',
          stats: null,
          hostBoard: current.hostBoard,
          guestBoard: current.guestBoard,
        });

        await this.cleanup(gameId);
        return;
      }

      const winnerRole: PlayerRole = playerRole === 'host' ? 'guest' : 'host';
      current.status = 'finished';
      current.winnerPlayerId =
        winnerRole === 'host' ? current.hostPlayerId : current.guestPlayerId;
      current.finishedAt = new Date();
      await current.save();

      const updatedStats = await this.finalizeStats(current);

      this.io?.to(gameId).emit('game-over', {
        winner: winnerRole,
        reason: 'forfeit',
        stats: this.getGameSummaryStats(current),
        hostBoard: current.hostBoard,
        guestBoard: current.guestBoard,
      });

      await this.cleanup(gameId, updatedStats);
    }, timeoutMs);

    return deadline;
  }

  clearDisconnectTimer(gameId: string, playerRole?: PlayerRole): void {
    const gameTimers = this.timers.get(gameId);
    const game = this.activeGames.get(gameId);
    const roles: PlayerRole[] = playerRole ? [playerRole] : ['host', 'guest'];

    for (const r of roles) {
      if (gameTimers?.disconnectTimeouts[r]) {
        clearTimeout(gameTimers.disconnectTimeouts[r]!);
        gameTimers.disconnectTimeouts[r] = null;
      }
      if (game) {
        game.disconnectDeadlines[r] = null;
      }
    }
  }

  // --- AI TURN EXECUTION ---

  triggerAIMove(gameId: string): void {
    const gameTimers = this.timers.get(gameId);
    if (gameTimers?.aiMoveTimeout) {
      clearTimeout(gameTimers.aiMoveTimeout);
      gameTimers.aiMoveTimeout = null;
    }

    const timeout = setTimeout(async () => {
      const activeGame = this.activeGames.get(gameId);
      if (
        !activeGame ||
        !activeGame.isAiGame ||
        activeGame.currentTurn !== 'guest' ||
        activeGame.status !== 'active' ||
        !activeGame.hostBoard
      ) {
        return;
      }

      const aiShot = getAIShot(
        activeGame.aiDifficulty || 'medium',
        activeGame.hostBoard,
        activeGame.guestShots,
        activeGame.gridSize,
      );

      if (!aiShot) return;

      const outcome = activeGame.fireShot('guest', aiShot.row, aiShot.col);
      if (!outcome) return;

      await activeGame.save();

      const nextDeadline = outcome.gameOver ? null : this.startTurnTimer(gameId);

      this.io?.to(gameId).emit('shot-result', {
        row: aiShot.row,
        col: aiShot.col,
        result: outcome.shot.result,
        shipSunk: outcome.shot.sunk,
        shipType: outcome.shot.shipType,
        sunkShip: outcome.sunkShip,
        nextTurn: activeGame.currentTurn,
        turnDeadline: nextDeadline,
        firingRole: 'guest',
        hostFleet: activeGame.getFleetStatus('host'),
        guestFleet: activeGame.getFleetStatus('guest'),
        timestamp: outcome.shot.timestamp,
      });

      if (outcome.gameOver) {
        const updatedStats = await this.finalizeStats(activeGame);
        this.io?.to(gameId).emit('game-over', {
          winner: 'guest',
          reason: 'sunk',
          stats: this.getGameSummaryStats(activeGame),
          hostBoard: activeGame.hostBoard,
          guestBoard: activeGame.guestBoard,
        });
        await this.cleanup(gameId, updatedStats);
      }
    }, AI_THINK_DELAY_MS);

    if (gameTimers) gameTimers.aiMoveTimeout = timeout;
  }

  // --- STATS & FINALIZATION ---

  async finalizeStats(game: GameSession): Promise<Map<number, PlayerStatsSummary>> {
    const updatedStats = new Map<number, PlayerStatsSummary>();
    if (game.isAiGame) return updatedStats;

    const endMs = (game.finishedAt ?? new Date()).getTime();
    const startMs = (game.startedAt ?? game.createdAt ?? new Date()).getTime();
    const duration = Math.max(1, Math.floor((endMs - startMs) / 1000));

    const hostWon = game.winnerPlayerId === game.hostPlayerId;
    const guestWon = game.winnerPlayerId === game.guestPlayerId;

    const hostShotsCount = game.hostShots.length;
    const hostHitsCount = game.hostShots.filter((s) => s.result === 'hit').length;
    const guestShotsCount = game.guestShots.length;
    const guestHitsCount = game.guestShots.filter((s) => s.result === 'hit').length;

    try {
      const hostStats = await updatePlayerStats(
        game.hostPlayerId,
        hostWon,
        hostShotsCount,
        hostHitsCount,
        duration,
      );
      if (hostStats) updatedStats.set(game.hostPlayerId, hostStats);

      if (game.guestPlayerId) {
        const guestStats = await updatePlayerStats(
          game.guestPlayerId,
          guestWon,
          guestShotsCount,
          guestHitsCount,
          duration,
        );
        if (guestStats) updatedStats.set(game.guestPlayerId, guestStats);
      }
    } catch (err) {
      console.error('Error finalizing player stats:', err);
    }

    return updatedStats;
  }

  getGameSummaryStats(game: GameSession): GameSummaryStats {
    const endMs = (game.finishedAt ?? new Date()).getTime();
    const startMs = (game.startedAt ?? game.createdAt ?? new Date()).getTime();
    const duration = Math.max(0, Math.floor((endMs - startMs) / 1000));

    const calcAccuracy = (shots: { result: string }[]) => {
      if (shots.length === 0) return 0;
      const hits = shots.filter((s) => s.result === 'hit').length;
      return Math.round((hits / shots.length) * 100);
    };

    return {
      durationSeconds: duration,
      winnerId: game.winnerPlayerId,
      hostName: game.hostName,
      guestName: game.guestName ?? 'AI',
      hostStats: {
        shots: game.hostShots.length,
        hits: game.hostShots.filter((s) => s.result === 'hit').length,
        accuracy: calcAccuracy(game.hostShots),
      },
      guestStats: {
        shots: game.guestShots.length,
        hits: game.guestShots.filter((s) => s.result === 'hit').length,
        accuracy: calcAccuracy(game.guestShots),
      },
    };
  }

  async cleanup(
    gameId: string,
    updatedStats: Map<number, PlayerStatsSummary> = new Map(),
  ): Promise<void> {
    this.clearPlacementTimer(gameId);
    this.clearTurnTimer(gameId);
    this.clearDisconnectTimer(gameId);

    const gameTimers = this.timers.get(gameId);
    if (gameTimers?.aiMoveTimeout) {
      clearTimeout(gameTimers.aiMoveTimeout);
      gameTimers.aiMoveTimeout = null;
    }

    this.activeGames.delete(gameId);
    this.timers.delete(gameId);

    if (this.onGameFinished) {
      await this.onGameFinished(gameId, updatedStats);
    }
  }
}

export const gameManager = new GameManager();
