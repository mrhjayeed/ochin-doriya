import { describe, expect, it } from 'vitest';
import {
  generateRandomPlacements,
  getFleetCoverage,
  getFleetPresetLabel,
  getShipCells,
  isPlacementValid,
  SHIP_PRESETS,
} from '../src/domain/shipUtils';

describe('client shipUtils', () => {
  it('computes fleet coverage and preset labels', () => {
    expect(getFleetCoverage(SHIP_PRESETS.classic, 10)).toBe(17);
    expect(getFleetPresetLabel(SHIP_PRESETS.classic)).toBe('Classic Fleet (5)');
    expect(getFleetPresetLabel(SHIP_PRESETS.mini)).toBe('Skirmish Fleet (4)');
    expect(getFleetPresetLabel(SHIP_PRESETS.mega)).toBe('Armada Fleet (10)');
  });

  it('generates non-overlapping valid placements within bounds', () => {
    const ships = generateRandomPlacements(10, SHIP_PRESETS.classic);
    expect(ships).toHaveLength(5);

    const seen = new Set<string>();
    for (const ship of ships) {
      const cells = getShipCells(ship);
      for (const cell of cells) {
        expect(cell.x).toBeGreaterThanOrEqual(0);
        expect(cell.x).toBeLessThan(10);
        expect(cell.y).toBeGreaterThanOrEqual(0);
        expect(cell.y).toBeLessThan(10);
        const key = `${cell.x},${cell.y}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
  });

  it('rejects overlapping or out-of-bounds candidate placements', () => {
    const placed = [{ type: 'destroyer' as const, x: 2, y: 2, size: 2, direction: 'h' as const }];
    expect(
      isPlacementValid(
        [
          { x: 2, y: 2 },
          { x: 2, y: 3 },
        ],
        placed,
        10,
      ),
    ).toBe(false);
    expect(
      isPlacementValid(
        [
          { x: 9, y: 0 },
          { x: 10, y: 0 },
        ],
        placed,
        10,
      ),
    ).toBe(false);
    expect(
      isPlacementValid(
        [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ],
        placed,
        10,
      ),
    ).toBe(true);
  });
});
