import type {
  AIDifficulty,
  ChatMessage,
  FleetShipStatus,
  GameStatus,
  GameSummaryStats,
  GridSize,
  LeaderboardEntry,
  OpenSessionSummary,
  PlacedShip,
  PlayerRole,
  PlayerStatsSummary,
  ShipConfig,
  ShipType,
  ShotRecord,
  TurnRule,
} from './game';

export interface CreateGamePayload {
  config: {
    gridSize: GridSize;
    ships: ShipConfig;
  };
  sessionName?: string;
  isAiGame: boolean;
  aiDifficulty?: AIDifficulty;
  isPrivate: boolean;
  turnRule: TurnRule;
}

export interface ClientToServerEvents {
  'join-lobby': (payload: {
    playerName: string;
    playerId?: number | null;
    sessionToken?: string | null;
  }) => void;
  logout: () => void;
  'create-game': (payload: CreateGamePayload) => void;
  'join-game': (payload: { gameId?: string; roomCode?: string }) => void;
  'rejoin-game': (payload: {
    gameId: string;
    playerId: number;
    sessionToken: string;
  }) => void;
  'place-ships': (payload: { gameId: string; ships: PlacedShip[] }) => void;
  'fire-shot': (payload: { gameId: string; row: number; col: number }) => void;
  'send-chat': (payload: { gameId: string; message: string }) => void;
  'rematch-request': (payload: { gameId: string }) => void;
  'leave-game': (payload: { gameId: string }) => void;
}

export interface ServerToClientEvents {
  'error-msg': (message: string) => void;
  'name-assigned': (payload: {
    finalName: string;
    playerId: number;
    sessionToken: string;
    stats: PlayerStatsSummary;
  }) => void;
  'player-stats-update': (stats: PlayerStatsSummary) => void;
  'leaderboard-update': (leaders: LeaderboardEntry[]) => void;
  'lobby-update': (payload: {
    sessions: OpenSessionSummary[];
    activePlayers: number;
  }) => void;
  'game-joined': (payload: {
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
  }) => void;
  'opponent-joined': (payload: {
    opponentName: string;
    status: Exclude<GameStatus, 'lobby'>;
    placementDeadline: number | null;
  }) => void;
  'opponent-ready': () => void;
  'placement-auto': (payload: { role: PlayerRole; ships: PlacedShip[] }) => void;
  'game-start': (payload: {
    currentTurn: PlayerRole;
    turnDeadline: number | null;
    enemyFleet: FleetShipStatus[];
    myFleet: FleetShipStatus[];
  }) => void;
  'shot-result': (payload: {
    row: number;
    col: number;
    result: 'hit' | 'miss';
    shipSunk: boolean;
    shipType: ShipType | null;
    sunkShip: PlacedShip | null;
    nextTurn: PlayerRole;
    turnDeadline: number | null;
    firingRole: PlayerRole;
    hostFleet: FleetShipStatus[];
    guestFleet: FleetShipStatus[];
    timestamp: string;
  }) => void;
  'turn-timeout': (payload: {
    nextTurn: PlayerRole;
    turnDeadline: number | null;
  }) => void;
  'chat-message': (message: ChatMessage) => void;
  'game-over': (payload: {
    winner: PlayerRole | null;
    reason: 'sunk' | 'forfeit' | 'aborted';
    stats: GameSummaryStats | null;
    hostBoard: PlacedShip[] | null;
    guestBoard: PlacedShip[] | null;
  }) => void;
  'game-rejoined': (payload: {
    gameId: string;
    roomCode: string | null;
    sessionName: string;
    role: PlayerRole;
    opponentName: string | null;
    config: ShipConfig;
    gridSize: GridSize;
    status: Exclude<GameStatus, 'lobby'>;
    isPrivate: boolean;
    turnRule: TurnRule;
    myBoard: PlacedShip[] | null;
    myShots: ShotRecord[];
    opponentShots: ShotRecord[];
    currentTurn: PlayerRole;
    chatLog: ChatMessage[];
    isAiGame: boolean;
    aiDifficulty: AIDifficulty | null;
    winnerId: number | null;
    placementDeadline: number | null;
    turnDeadline: number | null;
    disconnectDeadline: number | null;
    opponentReady: boolean;
    myFleet: FleetShipStatus[];
    enemyFleet: FleetShipStatus[];
    revealedEnemySunkShips: PlacedShip[];
    revealedEnemyBoard: PlacedShip[] | null;
  }) => void;
  'rejoin-failed': (payload: { reason: string }) => void;
  'opponent-disconnected': (payload: {
    playerName: string;
    disconnectDeadline: number | null;
  }) => void;
  'opponent-reconnected': (payload: { playerName: string }) => void;
  'opponent-requested-rematch': () => void;
  'rematch-start': (payload: {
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
  }) => void;
}
