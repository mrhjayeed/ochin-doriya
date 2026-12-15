export type ShipType = 'carrier' | 'battleship' | 'cruiser' | 'submarine' | 'destroyer';
export type ShipDirection = 'h' | 'v';
export type GameStatus = 'lobby' | 'waiting' | 'placing' | 'active' | 'finished';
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
  timestamp?: string;
}

export interface CombatLogEntry {
  id: string;
  firingRole: PlayerRole;
  row: number;
  col: number;
  result: 'hit' | 'miss';
  shipSunk: boolean;
  shipType: ShipType | null;
  timestamp: string;
}

export interface ChatMessage {
  id?: string;
  sender: string;
  message: string;
  timestamp: string;
}

export interface FleetShipStatus {
  type: ShipType;
  size: number;
  sunk: boolean;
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
  status: string;
  created_at: string;
  host_name: string;
}

export interface RoomPreview {
  id: string;
  room_code: string;
  session_name: string;
  grid_size: GridSize;
  ship_config: ShipConfig;
  turn_rule: TurnRule;
  status: string;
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

export interface SunkNotification {
  id: string;
  shipType: ShipType;
  owner: 'mine' | 'enemy';
}
