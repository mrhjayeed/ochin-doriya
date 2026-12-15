import { describe, expect, it } from 'vitest';
import {
  generateRandomBoard,
  getFleetCoverage,
  getShipCells,
  validatePlacement,
} from '../src/domain/shipLogic.js';
import type { PlacedShip, ShipConfig } from '../src/types/game.js';

const CLASSIC: ShipConfig = {
  carrier: 1,
  battleship: 1,
  cruiser: 1,
  submarine: 1,
  destroyer: 1,
};

describe('shipLogic', () => {
  it('computes horizontal and vertical ship cells accurately', () => {
    expect(getShipCells({ x: 2, y: 3, size: 3, direction: 'h' })).toEqual([
      { x: 2, y: 3 },
      { x: 3, y: 3 },
      { x: 4, y: 3 },
    ]);
    expect(getShipCells({ x: 1, y: 1, size: 2, direction: 'v' })).toEqual([
      { x: 1, y: 1 },
      { x: 1, y: 2 },
    ]);
  });

  it('calculates fleet coverage percentage', () => {
    expect(getFleetCoverage(CLASSIC, 10)).toBe(17);
    expect(getFleetCoverage(CLASSIC, 8)).toBe(27);
  });

  it('accepts a valid classic placement and rejects overlaps, out-of-bounds, and wrong counts', () => {
    const valid: PlacedShip[] = [
      { type: 'carrier', x: 0, y: 0, size: 5, direction: 'h' },
      { type: 'battleship', x: 0, y: 1, size: 4, direction: 'h' },
      { type: 'cruiser', x: 0, y: 2, size: 3, direction: 'h' },
      { type: 'submarine', x: 0, y: 3, size: 3, direction: 'h' },
      { type: 'destroyer', x: 0, y: 4, size: 2, direction: 'h' },
    ];
    expect(validatePlacement(valid, 10, CLASSIC)).toBe(true);

    // Overlapping ships
    const overlapping: PlacedShip[] = [
      ...valid.slice(0, 4),
      { type: 'destroyer', x: 0, y: 0, size: 2, direction: 'v' },
    ];
    expect(validatePlacement(overlapping, 10, CLASSIC)).toBe(false);

    // Out-of-bounds ship
    const oob: PlacedShip[] = [
      { type: 'carrier', x: 7, y: 0, size: 5, direction: 'h' },
      ...valid.slice(1),
    ];
    expect(validatePlacement(oob, 10, CLASSIC)).toBe(false);

    // Missing ship
    expect(validatePlacement(valid.slice(0, 4), 10, CLASSIC)).toBe(false);
  });

  it('generates valid random boards across all grid sizes', () => {
    for (const gridSize of [8, 10, 12] as const) {
      const board = generateRandomBoard(gridSize, CLASSIC);
      expect(validatePlacement(board, gridSize, CLASSIC)).toBe(true);
    }
  });
});
