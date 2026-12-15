import { pool } from '../db/pool.js';
import { generateSessionToken } from '../domain/validators.js';
import type {
  AIDifficulty,
  LeaderboardEntry,
  PlayerRecord,
  PlayerStatsSummary,
} from '../types/game.js';

export function mapPlayerToStats(player: PlayerRecord): PlayerStatsSummary {
  const gamesPlayed = Number(player.games_played) || 0;
  const wins = Number(player.wins) || 0;
  const losses = Number(player.losses) || 0;
  const totalShots = Number(player.total_shots) || 0;
  const totalHits = Number(player.total_hits) || 0;
  const totalDuration = Number(player.total_game_duration_seconds) || 0;

  return {
    id: player.id,
    name: player.name,
    games_played: gamesPlayed,
    wins,
    losses,
    win_rate: gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * 1000) / 10 : 0,
    accuracy: totalShots > 0 ? Math.round((totalHits / totalShots) * 1000) / 10 : 0,
    longest_win_streak: Number(player.longest_win_streak) || 0,
    current_win_streak: Number(player.current_win_streak) || 0,
    avg_win_duration_minutes:
      wins > 0 ? Math.round((totalDuration / wins / 60) * 10) / 10 : null,
  };
}

export async function getPlayerById(id: number): Promise<PlayerRecord | null> {
  const result = await pool.query<PlayerRecord>('SELECT * FROM players WHERE id = $1', [id]);
  return result.rows[0] ?? null;
}

export async function getPlayerStatsById(id: number): Promise<PlayerStatsSummary | null> {
  const player = await getPlayerById(id);
  return player ? mapPlayerToStats(player) : null;
}

export async function verifyPlayerToken(
  playerId: number,
  sessionToken: string,
): Promise<PlayerRecord | null> {
  const result = await pool.query<PlayerRecord>(
    'SELECT * FROM players WHERE id = $1 AND session_token = $2',
    [playerId, sessionToken],
  );
  return result.rows[0] ?? null;
}

export async function ensureSessionToken(player: PlayerRecord): Promise<string> {
  if (player.session_token) {
    return player.session_token;
  }
  const token = generateSessionToken();
  await pool.query(
    'UPDATE players SET session_token = $1, last_seen = NOW() WHERE id = $2',
    [token, player.id],
  );
  return token;
}

export async function assignName(
  baseName: string,
  activeNames: string[] = [],
): Promise<{ player: PlayerRecord; sessionToken: string }> {
  let index = 1;
  let finalName = baseName;

  while (activeNames.includes(finalName)) {
    index++;
    finalName = `${baseName} ${index}`;
  }

  const freshToken = generateSessionToken();

  const result = await pool.query<PlayerRecord>(
    `INSERT INTO players (name, base_name, name_index, session_token, last_seen)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (name)
     DO UPDATE SET
       session_token = COALESCE(players.session_token, EXCLUDED.session_token),
       last_seen = NOW()
     RETURNING *`,
    [finalName, baseName, index, freshToken],
  );

  const player = result.rows[0];
  const sessionToken = player.session_token ?? freshToken;
  return { player, sessionToken };
}

export async function getOrCreateAIPlayer(difficulty: AIDifficulty): Promise<PlayerRecord> {
  const label = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
  const finalName = `AI (${label})`;
  const result = await pool.query<PlayerRecord>(
    `INSERT INTO players (name, base_name, name_index, last_seen)
     VALUES ($1, 'AI', 1, NOW())
     ON CONFLICT (name)
     DO UPDATE SET last_seen = NOW()
     RETURNING *`,
    [finalName],
  );
  return result.rows[0];
}

export async function updatePlayerStats(
  playerId: number,
  won: boolean,
  shots: number,
  hits: number,
  durationSeconds: number,
): Promise<PlayerStatsSummary | null> {
  const wins = won ? 1 : 0;
  const losses = won ? 0 : 1;

  const result = await pool.query<PlayerRecord>(
    `UPDATE players SET
      games_played = games_played + 1,
      wins = wins + $1,
      losses = losses + $2,
      total_shots = total_shots + $3,
      total_hits = total_hits + $4,
      current_win_streak = CASE WHEN $1 = 1 THEN current_win_streak + 1 ELSE 0 END,
      longest_win_streak = GREATEST(longest_win_streak,
        CASE WHEN $1 = 1 THEN current_win_streak + 1 ELSE longest_win_streak END),
      total_game_duration_seconds = total_game_duration_seconds + $5,
      last_seen = NOW()
    WHERE id = $6
    RETURNING *`,
    [wins, losses, shots, hits, durationSeconds, playerId],
  );

  return result.rows[0] ? mapPlayerToStats(result.rows[0]) : null;
}

export async function getLeaderboard(limit = 20): Promise<LeaderboardEntry[]> {
  const result = await pool.query<LeaderboardEntry>(
    'SELECT * FROM leaderboard LIMIT $1',
    [limit],
  );
  return result.rows.map((row) => ({
    ...row,
    games_played: Number(row.games_played),
    wins: Number(row.wins),
    losses: Number(row.losses),
    win_rate: Number(row.win_rate),
    accuracy: Number(row.accuracy),
    longest_win_streak: Number(row.longest_win_streak),
    avg_win_duration_minutes:
      row.avg_win_duration_minutes !== null ? Number(row.avg_win_duration_minutes) : null,
  }));
}
