import crypto from 'node:crypto';
import { getShipCells, normalizeShipConfig, sanitizePlacedShips } from '../domain/shipLogic.js';
import {
  createGameSessionRow,
  findGameRowById,
  findGameRowByRoomCode,
  saveGameSessionRow,
  type CreateGameInput,
} from '../repositories/gameRepository.js';
import type {
  AIDifficulty,
  ChatMessage,
  FleetShipStatus,
  GameSessionRow,
  GameStatus,
  GridSize,
  MoveLogEntry,
  PlacedShip,
  PlayerRole,
  ShipConfig,
  ShipType,
  ShotRecord,
  TurnRule,
} from '../types/game.js';

export interface ShotOutcome {
  shot: ShotRecord;
  sunkShip: PlacedShip | null;
  gameOver: boolean;
}

export class GameSession {
  id: string;
  roomCode: string | null;
  sessionName: string;
  hostPlayerId: number;
  guestPlayerId: number | null;
  hostName: string;
  guestName: string | null;
  gridSize: GridSize;
  shipConfig: ShipConfig;
  status: GameStatus;
  winnerPlayerId: number | null;
  hostBoard: PlacedShip[] | null;
  guestBoard: PlacedShip[] | null;
  hostShots: ShotRecord[];
  guestShots: ShotRecord[];
  currentTurn: PlayerRole;
  moveLog: MoveLogEntry[];
  chatLog: ChatMessage[];
  isAiGame: boolean;
  aiDifficulty: AIDifficulty | null;
  isPrivate: boolean;
  turnRule: TurnRule;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;

  // Ephemeral runtime deadlines (epoch ms)
  placementDeadline: number | null = null;
  turnDeadline: number | null = null;
  disconnectDeadlines: Record<PlayerRole, number | null> = { host: null, guest: null };

  constructor(row: GameSessionRow) {
    this.id = row.id;
    this.roomCode = row.room_code ?? null;
    this.sessionName = row.session_name;
    this.hostPlayerId = row.host_player_id;
    this.guestPlayerId = row.guest_player_id;
    this.hostName = row.host_name ?? 'Host';
    this.guestName = row.guest_name ?? null;
    this.gridSize = row.grid_size;
    this.shipConfig = normalizeShipConfig(row.ship_config);
    this.status = row.status;
    this.winnerPlayerId = row.winner_player_id;
    this.hostBoard = row.host_board ?? null;
    this.guestBoard = row.guest_board ?? null;
    this.hostShots = row.host_shots ?? [];
    this.guestShots = row.guest_shots ?? [];
    this.currentTurn = row.current_turn ?? 'host';
    this.moveLog = row.move_log ?? [];
    this.chatLog = row.chat_log ?? [];
    this.isAiGame = Boolean(row.is_ai_game);
    this.aiDifficulty = row.ai_difficulty ?? null;
    this.isPrivate = Boolean(row.is_private);
    this.turnRule = row.turn_rule === 'alternating' ? 'alternating' : 'streak';
    this.startedAt = row.started_at ? new Date(row.started_at) : null;
    this.finishedAt = row.finished_at ? new Date(row.finished_at) : null;
    this.createdAt = row.created_at ? new Date(row.created_at) : new Date();
  }

  static async create(input: CreateGameInput): Promise<GameSession> {
    const row = await createGameSessionRow(input);
    return new GameSession(row);
  }

  static async fetch(id: string): Promise<GameSession | null> {
    const row = await findGameRowById(id);
    return row ? new GameSession(row) : null;
  }

  static async fetchByRoomCode(roomCode: string): Promise<GameSession | null> {
    const row = await findGameRowByRoomCode(roomCode);
    return row ? new GameSession(row) : null;
  }

  async save(): Promise<void> {
    await saveGameSessionRow({
      id: this.id,
      status: this.status,
      winnerPlayerId: this.winnerPlayerId,
      hostBoard: this.hostBoard,
      guestBoard: this.guestBoard,
      hostShots: this.hostShots,
      guestShots: this.guestShots,
      currentTurn: this.currentTurn,
      moveLog: this.moveLog,
      chatLog: this.chatLog,
      startedAt: this.startedAt,
      finishedAt: this.finishedAt,
      guestPlayerId: this.guestPlayerId,
    });
  }

  getRoleForPlayer(playerId: number): PlayerRole | null {
    if (this.hostPlayerId === playerId) return 'host';
    if (this.guestPlayerId === playerId) return 'guest';
    return null;
  }

  placeShips(role: PlayerRole, ships: PlacedShip[]): boolean {
    const cleanShips = sanitizePlacedShips(ships);
    if (role === 'host') {
      this.hostBoard = cleanShips;
    } else {
      this.guestBoard = cleanShips;
    }

    if (this.hostBoard && this.guestBoard && this.status === 'placing') {
      this.status = 'active';
      this.startedAt = new Date();
      this.placementDeadline = null;
      this.currentTurn = Math.random() < 0.5 ? 'host' : 'guest';
      return true;
    }
    return false;
  }

  fireShot(firingRole: PlayerRole, row: number, col: number): ShotOutcome | null {
    if (this.status !== 'active') return null;
    if (this.currentTurn !== firingRole) return null;
    if (row < 0 || row >= this.gridSize || col < 0 || col >= this.gridSize) return null;

    const targetRole: PlayerRole = firingRole === 'host' ? 'guest' : 'host';
    const targetBoard = targetRole === 'host' ? this.hostBoard : this.guestBoard;
    const firingShots = firingRole === 'host' ? this.hostShots : this.guestShots;

    if (!targetBoard) return null;
    if (firingShots.some((s) => s.row === row && s.col === col)) return null;

    let result: 'hit' | 'miss' = 'miss';
    let hitShipType: ShipType | null = null;
    let shipSunk = false;
    let sunkShip: PlacedShip | null = null;

    const hitCoordinates = new Set(
      firingShots.filter((s) => s.result === 'hit').map((s) => `${s.row},${s.col}`),
    );

    for (const ship of targetBoard) {
      const cells = getShipCells(ship);
      const cellHit = cells.find((cell) => cell.y === row && cell.x === col);
      if (cellHit) {
        result = 'hit';
        hitShipType = ship.type;
        hitCoordinates.add(`${row},${col}`);

        if (cells.every((cell) => hitCoordinates.has(`${cell.y},${cell.x}`))) {
          shipSunk = true;
          sunkShip = ship;
        }
        break;
      }
    }

    const shot: ShotRecord = {
      row,
      col,
      result,
      sunk: shipSunk,
      shipType: hitShipType,
      timestamp: new Date().toISOString(),
    };

    firingShots.push(shot);
    this.moveLog.push({ turn: firingRole, ...shot });

    const allSunk = targetBoard.every((ship) =>
      getShipCells(ship).every((cell) => hitCoordinates.has(`${cell.y},${cell.x}`)),
    );

    if (allSunk) {
      this.status = 'finished';
      this.winnerPlayerId = firingRole === 'host' ? this.hostPlayerId : this.guestPlayerId;
      this.finishedAt = new Date();
      this.turnDeadline = null;
    } else if (this.turnRule === 'alternating' || result === 'miss') {
      this.currentTurn = targetRole;
    }

    return { shot, sunkShip, gameOver: allSunk };
  }

  getFleetStatus(ownerRole: PlayerRole): FleetShipStatus[] {
    const board = ownerRole === 'host' ? this.hostBoard : this.guestBoard;
    const incomingShots = ownerRole === 'host' ? this.guestShots : this.hostShots;

    if (!board) {
      // Fallback before placement finishes: show un-sunk ships from shipConfig
      const fallback: FleetShipStatus[] = [];
      for (const [type, count] of Object.entries(this.shipConfig) as [ShipType, number][]) {
        const sizeMap: Record<ShipType, number> = {
          carrier: 5,
          battleship: 4,
          cruiser: 3,
          submarine: 3,
          destroyer: 2,
        };
        for (let i = 0; i < count; i++) {
          fallback.push({ type, size: sizeMap[type], sunk: false });
        }
      }
      return fallback;
    }

    const hitSet = new Set(
      incomingShots.filter((s) => s.result === 'hit').map((s) => `${s.row},${s.col}`),
    );

    return board.map((ship) => ({
      type: ship.type,
      size: ship.size,
      sunk: getShipCells(ship).every((cell) => hitSet.has(`${cell.y},${cell.x}`)),
    }));
  }

  getSunkShips(ownerRole: PlayerRole): PlacedShip[] {
    const board = ownerRole === 'host' ? this.hostBoard : this.guestBoard;
    const incomingShots = ownerRole === 'host' ? this.guestShots : this.hostShots;
    if (!board) return [];

    const hitSet = new Set(
      incomingShots.filter((s) => s.result === 'hit').map((s) => `${s.row},${s.col}`),
    );

    return board.filter((ship) =>
      getShipCells(ship).every((cell) => hitSet.has(`${cell.y},${cell.x}`)),
    );
  }

  addChatMessage(senderName: string, message: string): ChatMessage {
    const chatMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: senderName,
      message,
      timestamp: new Date().toISOString(),
    };
    this.chatLog.push(chatMsg);
    return chatMsg;
  }
}
