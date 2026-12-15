import { describe, expect, it } from 'vitest';
import {
  generateRoomCode,
  normalizeRoomCode,
  validateChatMessage,
  validateCreateGamePayload,
  validatePlayerName,
  validateShotCoords,
} from '../src/domain/validators.js';

describe('validators', () => {
  it('validates and normalizes callsigns', () => {
    expect(validatePlayerName('  Captain   Nemo ')).toEqual({ ok: true, value: 'Captain Nemo' });
    expect(validatePlayerName('A').ok).toBe(false);
    expect(validatePlayerName('ThisNameIsWayTooLongForADatabase').ok).toBe(false);
    expect(validatePlayerName('AI (Hard)').ok).toBe(false);
    expect(validatePlayerName('<script>').ok).toBe(false);
  });

  it('validates create-game configurations and rejects excessive density', () => {
    const valid = validateCreateGamePayload({
      config: {
        gridSize: 10,
        ships: { carrier: 1, battleship: 1, cruiser: 1, submarine: 1, destroyer: 1 },
      },
      sessionName: '  Monsoon Watch  ',
      isAiGame: false,
      isPrivate: true,
      turnRule: 'alternating',
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.value.sessionName).toBe('Monsoon Watch');
      expect(valid.value.isPrivate).toBe(true);
      expect(valid.value.turnRule).toBe('alternating');
    }

    // Over 50% coverage on 8x8
    const tooDense = validateCreateGamePayload({
      config: {
        gridSize: 8,
        ships: { carrier: 5, battleship: 5, cruiser: 0, submarine: 0, destroyer: 0 },
      },
    });
    expect(tooDense.ok).toBe(false);

    // Invalid grid size
    const badGrid = validateCreateGamePayload({
      config: { gridSize: 25, ships: { destroyer: 1 } },
    });
    expect(badGrid.ok).toBe(false);
  });

  it('validates shot coordinates within grid bounds', () => {
    expect(validateShotCoords(0, 9, 10)).toEqual({ ok: true, value: { row: 0, col: 9 } });
    expect(validateShotCoords(-1, 0, 10).ok).toBe(false);
    expect(validateShotCoords(10, 0, 10).ok).toBe(false);
    expect(validateShotCoords(1.5, 2, 10).ok).toBe(false);
  });

  it('validates chat messages and room codes', () => {
    expect(validateChatMessage('  Ahoy!  ')).toEqual({ ok: true, value: 'Ahoy!' });
    expect(validateChatMessage('   ').ok).toBe(false);
    expect(validateChatMessage('x'.repeat(201)).ok).toBe(false);

    const code = generateRoomCode(6);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(normalizeRoomCode(' k7-m9p2 ')).toBe('K7M9P2');
  });
});
