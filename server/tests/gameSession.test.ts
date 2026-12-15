import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/services/gameSession.js';
import type { GameSessionRow, PlacedShip, TurnRule } from '../src/types/game.js';

function createTestSession(turnRule: TurnRule = 'streak'): GameSession {
  const row: GameSessionRow = {
    id: '00000000-0000-0000-0000-000000000001',
    room_code: 'TEST24',
    session_name: 'Test Voyage',
    host_player_id: 1,
    guest_player_id: 2,
    grid_size: 8,
    ship_config: { carrier: 0, battleship: 0, cruiser: 0, submarine: 0, destroyer: 1 },
    status: 'placing',
    winner_player_id: null,
    host_board: null,
    guest_board: null,
    host_shots: [],
    guest_shots: [],
    current_turn: 'host',
    move_log: [],
    chat_log: [],
    is_ai_game: false,
    ai_difficulty: null,
    is_private: false,
    turn_rule: turnRule,
    started_at: null,
    finished_at: null,
    created_at: new Date(),
    host_name: 'Admiral One',
    guest_name: 'Admiral Two',
  };

  const session = new GameSession(row);
  const hostShips: PlacedShip[] = [{ type: 'destroyer', x: 0, y: 0, size: 2, direction: 'h' }];
  const guestShips: PlacedShip[] = [{ type: 'destroyer', x: 2, y: 2, size: 2, direction: 'h' }];
  session.placeShips('host', hostShips);
  session.placeShips('guest', guestShips);
  session.currentTurn = 'host';
  return session;
}

describe('GameSession', () => {
  it('keeps turn on hit under streak rule and finishes game when all ships sink', () => {
    const session = createTestSession('streak');
    expect(session.status).toBe('active');

    // First hit at (2,2) keeps turn on host
    const hit1 = session.fireShot('host', 2, 2);
    expect(hit1?.shot.result).toBe('hit');
    expect(hit1?.shot.sunk).toBe(false);
    expect(session.currentTurn).toBe('host');

    // Duplicate shot rejected
    expect(session.fireShot('host', 2, 2)).toBeNull();

    // Miss switches turn to guest
    const miss = session.fireShot('host', 5, 5);
    expect(miss?.shot.result).toBe('miss');
    expect(session.currentTurn).toBe('guest');

    // Guest misses -> host turn
    session.fireShot('guest', 7, 7);
    expect(session.currentTurn).toBe('host');

    // Final hit sinks destroyer and finishes match
    const hit2 = session.fireShot('host', 2, 3);
    expect(hit2?.shot.sunk).toBe(true);
    expect(hit2?.sunkShip?.type).toBe('destroyer');
    expect(hit2?.gameOver).toBe(true);
    expect(session.status).toBe('finished');
    expect(session.winnerPlayerId).toBe(1);
    expect(session.getFleetStatus('guest')).toEqual([
      { type: 'destroyer', size: 2, sunk: true },
    ]);
  });

  it('alternates turn even after a hit under alternating turn rule', () => {
    const session = createTestSession('alternating');
    const hit = session.fireShot('host', 2, 2);
    expect(hit?.shot.result).toBe('hit');
    expect(hit?.gameOver).toBe(false);
    expect(session.currentTurn).toBe('guest');
  });
});
