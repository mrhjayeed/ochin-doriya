export type ShipType = 'carrier' | 'battleship' | 'cruiser' | 'submarine' | 'destroyer';
export type ShipDirection = 'h' | 'v';
export type GameStatus = 'waiting' | 'placing' | 'active' | 'finished';
export type PlayerRole = 'host' | 'guest';
export type AIDifficulty = 'easy' | 'medium' | 'hard';
export type TurnRule = 'streak' | 'alternating';
export type GridSize = 8 | 10 | 12;

export type ShipConfig = Record<ShipType, number>;

export interface PlacedShip {
  type: ShipType;
  x: number;
  y: number;
  size: number;
  direction: ShipDirection;
}

export interface GridCell {
  x: number;
  y: number;
}

export interface ShotRecord {
  row: number;
  col: number;
  result: 'hit' | 'miss';
  sunk: boolean;
  shipType: ShipType | null;
  timestamp: string;
}

export interface MoveLogEntry extends ShotRecord {
  turn: PlayerRole;
}

export interface ChatMessage {
  id: string;
  sender: string;
  message: string;
  timestamp: string;
}

export interface FleetShipStatus {
  type: ShipType;
  size: number;
  sunk: boolean;
}

export interface PlayerRecord {
  id: number;
  name: string;
  base_name: string;
  name_index: number;
  session_token: string | null;
  games_played: number;
  wins: number;
  losses: number;
  total_shots: number;
  total_hits: number;
  longest_win_streak: number;
  current_win_streak: number;
  total_game_duration_seconds: number;
  created_at: Date;
  last_seen: Date;
}

export interface PlayerStatsSummary {
  id: number;
  name: string;
  games_played: number;
  wins: number;
  losses: number;
  win_rate: number;
  accuracy: number;
  longest_win_streak: number;
  current_win_streak: number;
  avg_win_duration_minutes: number | null;
}

export interface LeaderboardEntry {
  id: number;
  name: string;
  games_played: number;
  wins: number;
  losses: number;
  win_rate: number;
  accuracy: number;
  longest_win_streak: number;
  avg_win_duration_minutes: number | null;
}

export interface OpenSessionSummary {
  id: string;
  room_code: string | null;
  session_name: string;
  grid_size: GridSize;
  ship_config: ShipConfig;
  turn_rule: TurnRule;
  status: GameStatus;
  created_at: string;
  host_name: string;
}

export interface SideStats {
  shots: number;
  hits: number;
  accuracy: number;
}

export interface GameSummaryStats {
  durationSeconds: number;
  winnerId: number | null;
  hostName: string;
  guestName: string;
  hostStats: SideStats;
  guestStats: SideStats;
}

export interface GameSessionRow {
  id: string;
  room_code: string | null;
  session_name: string;
  host_player_id: number;
  guest_player_id: number | null;
  grid_size: GridSize;
  ship_config: ShipConfig;
  status: GameStatus;
  winner_player_id: number | null;
  host_board: PlacedShip[] | null;
  guest_board: PlacedShip[] | null;
  host_shots: ShotRecord[] | null;
  guest_shots: ShotRecord[] | null;
  current_turn: PlayerRole;
  move_log: MoveLogEntry[] | null;
  chat_log: ChatMessage[] | null;
  is_ai_game: boolean;
  ai_difficulty: AIDifficulty | null;
  is_private: boolean;
  turn_rule: TurnRule;
  started_at: Date | null;
  finished_at: Date | null;
  created_at: Date;
  host_name?: string | null;
  guest_name?: string | null;
}
