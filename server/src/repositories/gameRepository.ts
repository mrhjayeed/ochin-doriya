import { pool } from '../db/pool.js';
import { generateRoomCode } from '../domain/validators.js';
import type {
  AIDifficulty,
  GameSessionRow,
  GameStatus,
  GridSize,
  OpenSessionSummary,
  ShipConfig,
  TurnRule,
} from '../types/game.js';

export interface CreateGameInput {
  sessionName: string;
  hostPlayerId: number;
  guestPlayerId: number | null;
  gridSize: GridSize;
  shipConfig: ShipConfig;
  status: GameStatus;
  isAiGame: boolean;
  aiDifficulty: AIDifficulty | null;
  isPrivate: boolean;
  turnRule: TurnRule;
}

export async function createGameSessionRow(input: CreateGameInput): Promise<GameSessionRow> {
  const roomCode = input.isAiGame ? null : await generateUniqueRoomCode();

  const result = await pool.query<GameSessionRow>(
    `INSERT INTO game_sessions (
      room_code, session_name, host_player_id, guest_player_id, grid_size,
      ship_config, status, is_ai_game, ai_difficulty, is_private, turn_rule
    ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11)
    RETURNING *`,
    [
      roomCode,
      input.sessionName,
      input.hostPlayerId,
      input.guestPlayerId,
      input.gridSize,
      JSON.stringify(input.shipConfig),
      input.status,
      input.isAiGame,
      input.aiDifficulty,
      input.isPrivate,
      input.turnRule,
    ],
  );

  const row = result.rows[0];
  const hostRes = await pool.query<{ name: string }>('SELECT name FROM players WHERE id = $1', [
    input.hostPlayerId,
  ]);
  row.host_name = hostRes.rows[0]?.name ?? 'Host';

  if (input.guestPlayerId) {
    const guestRes = await pool.query<{ name: string }>('SELECT name FROM players WHERE id = $1', [
      input.guestPlayerId,
    ]);
    row.guest_name = guestRes.rows[0]?.name ?? 'Guest';
  }

  return row;
}

async function generateUniqueRoomCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = generateRoomCode(6);
    const existing = await pool.query('SELECT 1 FROM game_sessions WHERE room_code = $1', [
      candidate,
    ]);
    if (existing.rowCount === 0) {
      return candidate;
    }
  }
  return generateRoomCode(8);
}

export async function findGameRowById(id: string): Promise<GameSessionRow | null> {
  const result = await pool.query<GameSessionRow>(
    `SELECT gs.*,
            h.name AS host_name,
            g.name AS guest_name
     FROM game_sessions gs
     LEFT JOIN players h ON h.id = gs.host_player_id
     LEFT JOIN players g ON g.id = gs.guest_player_id
     WHERE gs.id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function findGameRowByRoomCode(roomCode: string): Promise<GameSessionRow | null> {
  const result = await pool.query<GameSessionRow>(
    `SELECT gs.*,
            h.name AS host_name,
            g.name AS guest_name
     FROM game_sessions gs
     LEFT JOIN players h ON h.id = gs.host_player_id
     LEFT JOIN players g ON g.id = gs.guest_player_id
     WHERE UPPER(gs.room_code) = UPPER($1)
     ORDER BY gs.created_at DESC
     LIMIT 1`,
    [roomCode],
  );
  return result.rows[0] ?? null;
}

/**
 * Atomically claims the guest seat for a waiting game to prevent race conditions.
 */
export async function claimWaitingSeat(
  gameId: string,
  guestPlayerId: number,
): Promise<GameSessionRow | null> {
  const result = await pool.query<GameSessionRow>(
    `UPDATE game_sessions
     SET guest_player_id = $1, status = 'placing'
     WHERE id = $2
       AND status = 'waiting'
       AND guest_player_id IS NULL
       AND host_player_id <> $1
     RETURNING *`,
    [guestPlayerId, gameId],
  );
  if (result.rows.length === 0) return null;
  return findGameRowById(gameId);
}

export async function saveGameSessionRow(params: {
  id: string;
  status: GameStatus;
  winnerPlayerId: number | null;
  hostBoard: unknown;
  guestBoard: unknown;
  hostShots: unknown;
  guestShots: unknown;
  currentTurn: string;
  moveLog: unknown;
  chatLog: unknown;
  startedAt: Date | null;
  finishedAt: Date | null;
  guestPlayerId: number | null;
}): Promise<void> {
  await pool.query(
    `UPDATE game_sessions SET
      status = $1,
      winner_player_id = $2,
      host_board = $3::jsonb,
      guest_board = $4::jsonb,
      host_shots = $5::jsonb,
      guest_shots = $6::jsonb,
      current_turn = $7,
      move_log = $8::jsonb,
      chat_log = $9::jsonb,
      started_at = $10,
      finished_at = $11,
      guest_player_id = $12
     WHERE id = $13`,
    [
      params.status,
      params.winnerPlayerId,
      params.hostBoard ? JSON.stringify(params.hostBoard) : null,
      params.guestBoard ? JSON.stringify(params.guestBoard) : null,
      JSON.stringify(params.hostShots),
      JSON.stringify(params.guestShots),
      params.currentTurn,
      JSON.stringify(params.moveLog),
      JSON.stringify(params.chatLog),
      params.startedAt,
      params.finishedAt,
      params.guestPlayerId,
      params.id,
    ],
  );
}

export async function getOpenPublicSessions(): Promise<OpenSessionSummary[]> {
  const result = await pool.query<OpenSessionSummary>(
    `SELECT
      gs.id, gs.room_code, gs.session_name, gs.grid_size, gs.ship_config,
      COALESCE(gs.turn_rule, 'streak') AS turn_rule,
      gs.status, gs.created_at,
      p.name AS host_name
    FROM game_sessions gs
    JOIN players p ON p.id = gs.host_player_id
    WHERE gs.status = 'waiting'
      AND COALESCE(gs.is_private, FALSE) = FALSE
    ORDER BY gs.created_at DESC
    LIMIT 24`,
  );
  return result.rows;
}

export async function getRoomPreviewByCode(roomCode: string): Promise<{
  id: string;
  room_code: string;
  session_name: string;
  grid_size: GridSize;
  ship_config: ShipConfig;
  turn_rule: TurnRule;
  status: GameStatus;
  host_name: string;
} | null> {
  const result = await pool.query(
    `SELECT
      gs.id, gs.room_code, gs.session_name, gs.grid_size, gs.ship_config,
      COALESCE(gs.turn_rule, 'streak') AS turn_rule,
      gs.status,
      p.name AS host_name
    FROM game_sessions gs
    JOIN players p ON p.id = gs.host_player_id
    WHERE UPPER(gs.room_code) = UPPER($1)
    ORDER BY gs.created_at DESC
    LIMIT 1`,
    [roomCode],
  );
  return result.rows[0] ?? null;
}
