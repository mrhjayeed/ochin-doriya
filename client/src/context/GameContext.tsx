import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { SHIP_TYPES } from '../domain/shipUtils';
import type {
  AIDifficulty,
  ChatMessage,
  CombatLogEntry,
  FleetShipStatus,
  GameStatus,
  GameSummaryStats,
  GridSize,
  PlacedShip,
  PlayerRole,
  ShipConfig,
  ShotRecord,
  SunkNotification,
  TurnRule,
} from '../types/game';
import type { CreateGamePayload } from '../types/socket';
import { usePlayer } from './PlayerContext';
import { useSocket } from './SocketContext';
import { useSound } from './SoundContext';
import { useToast } from './ToastContext';

const ACTIVE_GAME_KEY = 'ochin_doriya_active_game_id';

interface GameContextValue {
  gameId: string | null;
  roomCode: string | null;
  sessionName: string;
  status: GameStatus;
  opponentName: string | null;
  gridSize: GridSize;
  shipConfig: ShipConfig | null;
  role: PlayerRole | null;
  currentTurn: PlayerRole | null;
  myBoard: PlacedShip[] | null;
  myShots: ShotRecord[];
  opponentShots: ShotRecord[];
  combatLog: CombatLogEntry[];
  chatLog: ChatMessage[];
  isAiGame: boolean;
  aiDifficulty: AIDifficulty | null;
  isPrivate: boolean;
  turnRule: TurnRule;
  winnerRole: PlayerRole | null;
  gameOverReason: 'sunk' | 'forfeit' | 'aborted' | null;
  gameOverStats: GameSummaryStats | null;
  revealedEnemySunkShips: PlacedShip[];
  revealedEnemyBoard: PlacedShip[] | null;
  myFleet: FleetShipStatus[];
  enemyFleet: FleetShipStatus[];
  placementDeadline: number | null;
  turnDeadline: number | null;
  disconnectDeadline: number | null;
  opponentDisconnected: boolean;
  opponentReady: boolean;
  rematchRequestedByOpponent: boolean;
  rematchRequestedByMe: boolean;
  sunkBanner: SunkNotification | null;
  createGame: (payload: CreateGamePayload) => void;
  joinGame: (gameId: string) => void;
  joinGameByCode: (roomCode: string) => void;
  placeShips: (ships: PlacedShip[]) => void;
  fireShot: (row: number, col: number) => void;
  sendChat: (message: string) => void;
  requestRematch: () => void;
  leaveGame: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const { socket, isConnected } = useSocket();
  const { playerId, sessionToken } = usePlayer();
  const { playSFX } = useSound();
  const { pushToast } = useToast();

  const lastSocketIdRef = useRef<string | null>(null);
  const roleRef = useRef<PlayerRole | null>(null);
  const sunkTimerRef = useRef<number | null>(null);

  const [gameId, setGameId] = useState<string | null>(
    () => localStorage.getItem(ACTIVE_GAME_KEY) || null,
  );
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [sessionName, setSessionName] = useState('');
  const [status, setStatus] = useState<GameStatus>('lobby');
  const [opponentName, setOpponentName] = useState<string | null>(null);
  const [gridSize, setGridSize] = useState<GridSize>(10);
  const [shipConfig, setShipConfig] = useState<ShipConfig | null>(null);
  const [role, setRole] = useState<PlayerRole | null>(null);
  const [currentTurn, setCurrentTurn] = useState<PlayerRole | null>(null);
  const [myBoard, setMyBoard] = useState<PlacedShip[] | null>(null);
  const [myShots, setMyShots] = useState<ShotRecord[]>([]);
  const [opponentShots, setOpponentShots] = useState<ShotRecord[]>([]);
  const [combatLog, setCombatLog] = useState<CombatLogEntry[]>([]);
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const [isAiGame, setIsAiGame] = useState(false);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);
  const [turnRule, setTurnRule] = useState<TurnRule>('streak');
  const [winnerRole, setWinnerRole] = useState<PlayerRole | null>(null);
  const [gameOverReason, setGameOverReason] = useState<'sunk' | 'forfeit' | 'aborted' | null>(
    null,
  );
  const [gameOverStats, setGameOverStats] = useState<GameSummaryStats | null>(null);
  const [revealedEnemySunkShips, setRevealedEnemySunkShips] = useState<PlacedShip[]>([]);
  const [revealedEnemyBoard, setRevealedEnemyBoard] = useState<PlacedShip[] | null>(null);
  const [myFleet, setMyFleet] = useState<FleetShipStatus[]>([]);
  const [enemyFleet, setEnemyFleet] = useState<FleetShipStatus[]>([]);
  const [placementDeadline, setPlacementDeadline] = useState<number | null>(null);
  const [turnDeadline, setTurnDeadline] = useState<number | null>(null);
  const [disconnectDeadline, setDisconnectDeadline] = useState<number | null>(null);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);
  const [opponentReady, setOpponentReady] = useState(false);
  const [rematchRequestedByOpponent, setRematchRequestedByOpponent] = useState(false);
  const [rematchRequestedByMe, setRematchRequestedByMe] = useState(false);
  const [sunkBanner, setSunkBanner] = useState<SunkNotification | null>(null);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  const showSunkBanner = useCallback((shipType: SunkNotification['shipType'], owner: 'mine' | 'enemy') => {
    if (sunkTimerRef.current) window.clearTimeout(sunkTimerRef.current);
    setSunkBanner({ id: `${Date.now()}`, shipType, owner });
    sunkTimerRef.current = window.setTimeout(() => {
      setSunkBanner(null);
    }, 3400);
  }, []);

  const resetGameState = useCallback(() => {
    setRoomCode(null);
    setSessionName('');
    setStatus('lobby');
    setOpponentName(null);
    setRole(null);
    setCurrentTurn(null);
    setMyBoard(null);
    setMyShots([]);
    setOpponentShots([]);
    setCombatLog([]);
    setChatLog([]);
    setIsAiGame(false);
    setAiDifficulty(null);
    setIsPrivate(false);
    setTurnRule('streak');
    setWinnerRole(null);
    setGameOverReason(null);
    setGameOverStats(null);
    setRevealedEnemySunkShips([]);
    setRevealedEnemyBoard(null);
    setMyFleet([]);
    setEnemyFleet([]);
    setPlacementDeadline(null);
    setTurnDeadline(null);
    setDisconnectDeadline(null);
    setOpponentDisconnected(false);
    setOpponentReady(false);
    setRematchRequestedByOpponent(false);
    setRematchRequestedByMe(false);
    setSunkBanner(null);
  }, []);

  const createGame = useCallback(
    (payload: CreateGamePayload) => {
      if (!socket || !isConnected) {
        pushToast('Connecting to fleet command...', 'warning');
        return;
      }
      resetGameState();
      socket.emit('create-game', payload);
    },
    [socket, isConnected, resetGameState, pushToast],
  );

  const joinGame = useCallback(
    (id: string) => {
      if (!socket || !isConnected) {
        pushToast('Connecting to fleet command...', 'warning');
        return;
      }
      resetGameState();
      socket.emit('join-game', { gameId: id });
    },
    [socket, isConnected, resetGameState, pushToast],
  );

  const joinGameByCode = useCallback(
    (code: string) => {
      if (!socket || !isConnected) {
        pushToast('Connecting to fleet command...', 'warning');
        return;
      }
      resetGameState();
      socket.emit('join-game', { roomCode: code });
    },
    [socket, isConnected, resetGameState, pushToast],
  );

  const placeShips = useCallback(
    (ships: PlacedShip[]) => {
      if (!socket || !isConnected || !gameId) return;
      setMyBoard(ships);
      socket.emit('place-ships', { gameId, ships });
    },
    [socket, isConnected, gameId],
  );

  const fireShot = useCallback(
    (row: number, col: number) => {
      if (!socket || !isConnected || !gameId) return;
      socket.emit('fire-shot', { gameId, row, col });
    },
    [socket, isConnected, gameId],
  );

  const sendChat = useCallback(
    (message: string) => {
      if (!socket || !isConnected || !gameId) return;
      socket.emit('send-chat', { gameId, message });
    },
    [socket, isConnected, gameId],
  );

  const requestRematch = useCallback(() => {
    if (!socket || !isConnected || !gameId) return;
    setRematchRequestedByMe(true);
    socket.emit('rematch-request', { gameId });
  }, [socket, isConnected, gameId]);

  const leaveGame = useCallback(() => {
    if (socket && isConnected && gameId) {
      socket.emit('leave-game', { gameId });
    }
    localStorage.removeItem(ACTIVE_GAME_KEY);
    setGameId(null);
    resetGameState();
  }, [socket, isConnected, gameId, resetGameState]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    const applySessionStart = (data: {
      gameId: string;
      roomCode: string | null;
      sessionName: string;
      opponentName: string | null;
      config: ShipConfig;
      gridSize: GridSize;
      role: PlayerRole;
      isAiGame: boolean;
      aiDifficulty: AIDifficulty | null;
      isPrivate: boolean;
      turnRule: TurnRule;
      status: Exclude<GameStatus, 'lobby'>;
      placementDeadline: number | null;
    }) => {
      resetGameState();
      setGameId(data.gameId);
      setRoomCode(data.roomCode);
      setSessionName(data.sessionName);
      setOpponentName(data.opponentName);
      setGridSize(data.gridSize);
      setShipConfig(data.config);
      setRole(data.role);
      setIsAiGame(data.isAiGame);
      setAiDifficulty(data.aiDifficulty);
      setIsPrivate(data.isPrivate);
      setTurnRule(data.turnRule);
      setStatus(data.status);
      setPlacementDeadline(data.placementDeadline);
      localStorage.setItem(ACTIVE_GAME_KEY, data.gameId);
      lastSocketIdRef.current = socket.id ?? null;
    };

    socket.on('game-joined', applySessionStart);

    socket.on('rematch-start', (data) => {
      applySessionStart(data);
      pushToast('Rematch initiated — chart your new formation!', 'info');
    });

    socket.on('opponent-joined', ({ opponentName: oppName, status: nextStatus, placementDeadline: deadline }) => {
      setOpponentName(oppName);
      setStatus(nextStatus);
      setPlacementDeadline(deadline);
      playSFX('ping');
      pushToast(`${oppName} has entered the theater.`, 'info');
    });

    socket.on('opponent-ready', () => {
      setOpponentReady(true);
      playSFX('ping');
    });

    socket.on('placement-auto', ({ role: autoRole, ships }) => {
      if (autoRole === roleRef.current) {
        setMyBoard(ships);
        pushToast('Placement timer elapsed — fleet auto-deployed.', 'warning');
      }
    });

    socket.on('game-start', ({ currentTurn: firstTurn, turnDeadline: deadline, myFleet: mine, enemyFleet: enemy }) => {
      setStatus('active');
      setCurrentTurn(firstTurn);
      setTurnDeadline(deadline);
      setPlacementDeadline(null);
      setMyFleet(mine);
      setEnemyFleet(enemy);
      playSFX('turn');
    });

    socket.on(
      'shot-result',
      ({
        row,
        col,
        result,
        shipSunk,
        shipType,
        sunkShip,
        nextTurn,
        turnDeadline: deadline,
        firingRole,
        hostFleet,
        guestFleet,
        timestamp,
      }) => {
        const currentRole = roleRef.current;
        const isMyShot = firingRole === currentRole;

        const shotRecord: ShotRecord = {
          row,
          col,
          result,
          sunk: shipSunk,
          shipType,
          timestamp,
        };

        if (isMyShot) {
          setMyShots((prev) => [...prev, shotRecord]);
          if (shipSunk && sunkShip) {
            setRevealedEnemySunkShips((prev) => [...prev, sunkShip]);
          }
        } else {
          setOpponentShots((prev) => [...prev, shotRecord]);
        }

        setCombatLog((prev) => [
          {
            id: `${timestamp}-${row}-${col}-${prev.length}`,
            firingRole,
            row,
            col,
            result,
            shipSunk,
            shipType,
            timestamp,
          },
          ...prev,
        ]);

        if (currentRole === 'host') {
          setMyFleet(hostFleet);
          setEnemyFleet(guestFleet);
        } else if (currentRole === 'guest') {
          setMyFleet(guestFleet);
          setEnemyFleet(hostFleet);
        }

        setCurrentTurn(nextTurn);
        setTurnDeadline(deadline);

        if (shipSunk && shipType) {
          playSFX('sunk');
          showSunkBanner(shipType, isMyShot ? 'enemy' : 'mine');
          const shipLabel = SHIP_TYPES[shipType]?.name ?? shipType;
          pushToast(
            isMyShot ? `Enemy ${shipLabel} sunk!` : `Your ${shipLabel} has been sunk!`,
            isMyShot ? 'success' : 'danger',
          );
        } else {
          playSFX(result === 'hit' ? 'hit' : 'miss');
        }
      },
    );

    socket.on('turn-timeout', ({ nextTurn, turnDeadline: deadline }) => {
      setCurrentTurn(nextTurn);
      setTurnDeadline(deadline);
      playSFX('ping');
      const isNowMine = nextTurn === roleRef.current;
      pushToast(
        isNowMine ? 'Enemy timed out — your turn to fire!' : 'Turn window expired — firing passed to enemy.',
        isNowMine ? 'info' : 'warning',
      );
    });

    socket.on('chat-message', (chatMsg) => {
      setChatLog((prev) => [...prev, chatMsg]);
    });

    socket.on('game-over', ({ winner, reason, stats, hostBoard, guestBoard }) => {
      setStatus('finished');
      setWinnerRole(winner);
      setGameOverReason(reason);
      setGameOverStats(stats);
      setTurnDeadline(null);
      setPlacementDeadline(null);
      setDisconnectDeadline(null);

      const currentRole = roleRef.current;
      const enemyBoard = currentRole === 'host' ? guestBoard : hostBoard;
      setRevealedEnemyBoard(enemyBoard);

      if (reason === 'aborted') {
        pushToast('Voyage aborted before combat commenced.', 'warning');
      } else if (winner && currentRole) {
        playSFX(winner === currentRole ? 'victory' : 'defeat');
      }

      localStorage.removeItem(ACTIVE_GAME_KEY);
    });

    socket.on('game-rejoined', (data) => {
      setGameId(data.gameId);
      setRoomCode(data.roomCode);
      setSessionName(data.sessionName);
      setRole(data.role);
      setOpponentName(data.opponentName);
      setGridSize(data.gridSize);
      setShipConfig(data.config);
      setStatus(data.status);
      setIsPrivate(data.isPrivate);
      setTurnRule(data.turnRule);
      setMyBoard(data.myBoard);
      setMyShots(data.myShots);
      setOpponentShots(data.opponentShots);
      setCurrentTurn(data.currentTurn);
      setChatLog(data.chatLog);
      setIsAiGame(data.isAiGame);
      setAiDifficulty(data.aiDifficulty);
      setPlacementDeadline(data.placementDeadline);
      setTurnDeadline(data.turnDeadline);
      setDisconnectDeadline(data.disconnectDeadline);
      setOpponentDisconnected(Boolean(data.disconnectDeadline));
      setOpponentReady(data.opponentReady);
      setMyFleet(data.myFleet);
      setEnemyFleet(data.enemyFleet);
      setRevealedEnemySunkShips(data.revealedEnemySunkShips);
      setRevealedEnemyBoard(data.revealedEnemyBoard);

      // Reconstruct combat log sorted newest-first
      const combined: CombatLogEntry[] = [
        ...data.myShots.map((s, idx) => ({
          id: `my-${idx}-${s.row}-${s.col}`,
          firingRole: data.role,
          row: s.row,
          col: s.col,
          result: s.result,
          shipSunk: s.sunk,
          shipType: s.shipType,
          timestamp: s.timestamp ?? '',
        })),
        ...data.opponentShots.map((s, idx) => ({
          id: `opp-${idx}-${s.row}-${s.col}`,
          firingRole: (data.role === 'host' ? 'guest' : 'host') as PlayerRole,
          row: s.row,
          col: s.col,
          result: s.result,
          shipSunk: s.sunk,
          shipType: s.shipType,
          timestamp: s.timestamp ?? '',
        })),
      ].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
      setCombatLog(combined);

      localStorage.setItem(ACTIVE_GAME_KEY, data.gameId);
      lastSocketIdRef.current = socket.id ?? null;
    });

    socket.on('rejoin-failed', () => {
      localStorage.removeItem(ACTIVE_GAME_KEY);
      setGameId(null);
      resetGameState();
    });

    socket.on('opponent-disconnected', ({ playerName: oppName, disconnectDeadline: deadline }) => {
      setOpponentDisconnected(true);
      setDisconnectDeadline(deadline);
      pushToast(`${oppName} lost signal — awaiting reconnect.`, 'warning');
    });

    socket.on('opponent-reconnected', ({ playerName: oppName }) => {
      setOpponentDisconnected(false);
      setDisconnectDeadline(null);
      pushToast(`${oppName} re-established link.`, 'success');
    });

    socket.on('opponent-requested-rematch', () => {
      setRematchRequestedByOpponent(true);
      playSFX('ping');
    });

    return () => {
      socket.off('game-joined');
      socket.off('rematch-start');
      socket.off('opponent-joined');
      socket.off('opponent-ready');
      socket.off('placement-auto');
      socket.off('game-start');
      socket.off('shot-result');
      socket.off('turn-timeout');
      socket.off('chat-message');
      socket.off('game-over');
      socket.off('game-rejoined');
      socket.off('rejoin-failed');
      socket.off('opponent-disconnected');
      socket.off('opponent-reconnected');
      socket.off('opponent-requested-rematch');
    };
  }, [socket, isConnected, resetGameState, playSFX, pushToast, showSunkBanner]);

  // Auto-rejoin active game upon mount or socket reconnect
  useEffect(() => {
    if (
      gameId &&
      playerId &&
      sessionToken &&
      isConnected &&
      socket &&
      socket.id !== lastSocketIdRef.current
    ) {
      lastSocketIdRef.current = socket.id ?? null;
      socket.emit('rejoin-game', { gameId, playerId, sessionToken });
    }
  }, [gameId, playerId, sessionToken, isConnected, socket]);

  return (
    <GameContext.Provider
      value={{
        gameId,
        roomCode,
        sessionName,
        status,
        opponentName,
        gridSize,
        shipConfig,
        role,
        currentTurn,
        myBoard,
        myShots,
        opponentShots,
        combatLog,
        chatLog,
        isAiGame,
        aiDifficulty,
        isPrivate,
        turnRule,
        winnerRole,
        gameOverReason,
        gameOverStats,
        revealedEnemySunkShips,
        revealedEnemyBoard,
        myFleet,
        enemyFleet,
        placementDeadline,
        turnDeadline,
        disconnectDeadline,
        opponentDisconnected,
        opponentReady,
        rematchRequestedByOpponent,
        rematchRequestedByMe,
        sunkBanner,
        createGame,
        joinGame,
        joinGameByCode,
        placeShips,
        fireShot,
        sendChat,
        requestRematch,
        leaveGame,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
