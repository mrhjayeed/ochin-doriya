import { describe, expect, it } from 'vitest';
import { getAIShot } from '../src/domain/aiPlayer.js';
import { generateRandomBoard } from '../src/domain/shipLogic.js';
import type { PlacedShip, ShotRecord } from '../src/types/game.js';

describe('aiPlayer', () => {
  const config = { carrier: 1, battleship: 1, cruiser: 1, submarine: 1, destroyer: 1 };

  it.each(['easy', 'medium', 'hard'] as const)(
    '%s AI produces valid, non-duplicate shots across multiple turns',
    (difficulty) => {
      const board = generateRandomBoard(10, config);
      const shots: ShotRecord[] = [];
      const seen = new Set<string>();

      for (let i = 0; i < 25; i++) {
        const target = getAIShot(difficulty, board, shots, 10);
        expect(target).not.toBeNull();
        const key = `${target!.row},${target!.col}`;
        expect(seen.has(key)).toBe(false);
        expect(target!.row).toBeGreaterThanOrEqual(0);
        expect(target!.row).toBeLessThan(10);
        expect(target!.col).toBeGreaterThanOrEqual(0);
        expect(target!.col).toBeLessThan(10);
        seen.add(key);

        shots.push({
          row: target!.row,
          col: target!.col,
          result: 'miss',
          sunk: false,
          shipType: null,
          timestamp: new Date().toISOString(),
        });
      }
    },
  );

  it('medium AI follows collinear alignment when two adjacent hits exist', () => {
    const board: PlacedShip[] = [{ type: 'carrier', x: 2, y: 4, size: 5, direction: 'h' }];
    const shots: ShotRecord[] = [
      { row: 4, col: 3, result: 'hit', sunk: false, shipType: 'carrier', timestamp: '' },
      { row: 4, col: 4, result: 'hit', sunk: false, shipType: 'carrier', timestamp: '' },
    ];
    const target = getAIShot('medium', board, shots, 10);
    expect(target).not.toBeNull();
    expect(target!.row).toBe(4);
    expect([2, 5]).toContain(target!.col);
  });
});
