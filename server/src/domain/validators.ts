import crypto from 'node:crypto';
import type { AIDifficulty, GridSize, ShipConfig, TurnRule } from '../types/game.js';
import { getFleetCoverage, normalizeShipConfig, SHIP_TYPES } from './shipLogic.js';

const ALLOWED_GRID_SIZES = new Set<number>([8, 10, 12]);
const ALLOWED_DIFFICULTIES = new Set<string>(['easy', 'medium', 'hard']);
const ALLOWED_TURN_RULES = new Set<string>(['streak', 'alternating']);
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface ValidationSuccess<T> {
  ok: true;
  value: T;
}

export interface ValidationFailure {
  ok: false;
  error: string;
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

export function validatePlayerName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Callsign is required.' };
  }
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 15) {
    return { ok: false, error: 'Callsign must be between 2 and 15 characters.' };
  }
  if (!/^[a-zA-Z0-9\s'-]+$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Callsign may only contain letters, numbers, spaces, hyphens, or apostrophes.',
    };
  }
  if (trimmed.toUpperCase().startsWith('AI (')) {
    return { ok: false, error: 'That callsign prefix is reserved for fleet AI.' };
  }
  return { ok: true, value: trimmed };
}

export interface ValidatedCreateGame {
  gridSize: GridSize;
  shipConfig: ShipConfig;
  sessionName: string | null;
  isAiGame: boolean;
  aiDifficulty: AIDifficulty | null;
  isPrivate: boolean;
  turnRule: TurnRule;
}

export function validateCreateGamePayload(raw: unknown): ValidationResult<ValidatedCreateGame> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid session configuration.' };
  }
  const payload = raw as Record<string, unknown>;
  const config = payload.config as Record<string, unknown> | undefined;

  if (!config || typeof config !== 'object') {
    return { ok: false, error: 'Fleet configuration is required.' };
  }

  const gridSize = Number(config.gridSize);
  if (!ALLOWED_GRID_SIZES.has(gridSize)) {
    return { ok: false, error: 'Grid dimensions must be 8x8, 10x10, or 12x12.' };
  }

  const rawShips = config.ships as Partial<ShipConfig> | undefined;
  if (!rawShips || typeof rawShips !== 'object') {
    return { ok: false, error: 'Ship configuration is required.' };
  }

  const shipConfig = normalizeShipConfig(rawShips);
  let totalShips = 0;

  for (const type of SHIP_TYPES) {
    const count = shipConfig[type];
    if (!Number.isInteger(count) || count < 0 || count > 5) {
      return { ok: false, error: `Invalid ship count for ${type}.` };
    }
    totalShips += count;
  }

  if (totalShips < 1) {
    return { ok: false, error: 'You must deploy at least one warship.' };
  }

  const coverage = getFleetCoverage(shipConfig, gridSize);
  if (coverage > 50) {
    return { ok: false, error: 'Fleet coverage cannot exceed 50% of the chart.' };
  }

  const isAiGame = Boolean(payload.isAiGame);
  let aiDifficulty: AIDifficulty | null = null;
  if (isAiGame) {
    const rawDiff = typeof payload.aiDifficulty === 'string' ? payload.aiDifficulty : 'medium';
    if (!ALLOWED_DIFFICULTIES.has(rawDiff)) {
      return { ok: false, error: 'Invalid AI difficulty rank.' };
    }
    aiDifficulty = rawDiff as AIDifficulty;
  }

  const rawTurnRule = typeof payload.turnRule === 'string' ? payload.turnRule : 'streak';
  if (!ALLOWED_TURN_RULES.has(rawTurnRule)) {
    return { ok: false, error: 'Invalid turn rule.' };
  }

  let sessionName: string | null = null;
  if (typeof payload.sessionName === 'string') {
    const cleaned = payload.sessionName.trim().replace(/\s+/g, ' ');
    if (cleaned.length > 0) {
      sessionName = cleaned.slice(0, 40);
    }
  }

  return {
    ok: true,
    value: {
      gridSize: gridSize as GridSize,
      shipConfig,
      sessionName,
      isAiGame,
      aiDifficulty,
      isPrivate: Boolean(payload.isPrivate) && !isAiGame,
      turnRule: rawTurnRule as TurnRule,
    },
  };
}

export function validateShotCoords(
  row: unknown,
  col: unknown,
  gridSize: number,
): ValidationResult<{ row: number; col: number }> {
  if (!Number.isInteger(row) || !Number.isInteger(col)) {
    return { ok: false, error: 'Invalid target coordinates.' };
  }
  const r = row as number;
  const c = col as number;
  if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) {
    return { ok: false, error: 'Target coordinates are outside the sea chart.' };
  }
  return { ok: true, value: { row: r, col: c } };
}

export function validateChatMessage(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Message cannot be empty.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: 'Message cannot be empty.' };
  }
  if (trimmed.length > 200) {
    return { ok: false, error: 'Message exceeds 200 character limit.' };
  }
  return { ok: true, value: trimmed };
}

export function normalizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 4 || cleaned.length > 12) return null;
  return cleaned;
}

export function generateRoomCode(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(24).toString('hex');
}
