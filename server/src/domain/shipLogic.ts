import type { GridCell, PlacedShip, ShipConfig, ShipDirection, ShipType } from '../types/game.js';

export const SHIP_TYPES: readonly ShipType[] = [
  'carrier',
  'battleship',
  'cruiser',
  'submarine',
  'destroyer',
] as const;

export const SHIP_SIZES: Record<ShipType, number> = {
  carrier: 5,
  battleship: 4,
  cruiser: 3,
  submarine: 3,
  destroyer: 2,
};

export function normalizeShipConfig(input: Partial<ShipConfig>): ShipConfig {
  return {
    carrier: Number(input.carrier ?? 0),
    battleship: Number(input.battleship ?? 0),
    cruiser: Number(input.cruiser ?? 0),
    submarine: Number(input.submarine ?? 0),
    destroyer: Number(input.destroyer ?? 0),
  };
}

export function getShipCells(ship: Pick<PlacedShip, 'x' | 'y' | 'size' | 'direction'>): GridCell[] {
  const cells: GridCell[] = [];
  for (let i = 0; i < ship.size; i++) {
    if (ship.direction === 'h') {
      cells.push({ x: ship.x + i, y: ship.y });
    } else {
      cells.push({ x: ship.x, y: ship.y + i });
    }
  }
  return cells;
}

export function getFleetCoverage(shipConfig: Partial<ShipConfig>, gridSize: number): number {
  let totalCellsOccupied = 0;
  for (const type of SHIP_TYPES) {
    const count = Number(shipConfig[type] ?? 0);
    totalCellsOccupied += SHIP_SIZES[type] * count;
  }
  const boardArea = gridSize * gridSize;
  if (boardArea <= 0) return 100;
  return Math.round((totalCellsOccupied / boardArea) * 100);
}

export function validatePlacement(
  ships: unknown,
  gridSize: number,
  shipConfig: Partial<ShipConfig>,
): ships is PlacedShip[] {
  if (!Array.isArray(ships)) return false;

  const expectedCounts = normalizeShipConfig(shipConfig);
  const actualCounts: ShipConfig = {
    carrier: 0,
    battleship: 0,
    cruiser: 0,
    submarine: 0,
    destroyer: 0,
  };

  const occupied = new Set<string>();

  for (const candidate of ships) {
    if (!candidate || typeof candidate !== 'object') return false;
    const ship = candidate as Partial<PlacedShip>;

    if (!ship.type || !(ship.type in SHIP_SIZES)) return false;
    if (ship.direction !== 'h' && ship.direction !== 'v') return false;
    if (!Number.isInteger(ship.x) || !Number.isInteger(ship.y)) return false;

    const size = SHIP_SIZES[ship.type];
    const x = ship.x as number;
    const y = ship.y as number;

    if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return false;
    if (ship.direction === 'h' && x + size > gridSize) return false;
    if (ship.direction === 'v' && y + size > gridSize) return false;

    actualCounts[ship.type] += 1;

    const cells = getShipCells({ x, y, size, direction: ship.direction });
    for (const cell of cells) {
      const key = `${cell.x},${cell.y}`;
      if (occupied.has(key)) return false;
      occupied.add(key);
    }
  }

  for (const type of SHIP_TYPES) {
    if (expectedCounts[type] !== actualCounts[type]) {
      return false;
    }
  }

  return true;
}

export function sanitizePlacedShips(ships: PlacedShip[]): PlacedShip[] {
  return ships.map((ship) => ({
    type: ship.type,
    x: ship.x,
    y: ship.y,
    size: SHIP_SIZES[ship.type],
    direction: ship.direction,
  }));
}

export function generateRandomBoard(
  gridSize: number,
  shipConfig: Partial<ShipConfig>,
  maxBoardRetries = 25,
): PlacedShip[] {
  const normalized = normalizeShipConfig(shipConfig);
  const types: ShipType[] = [];

  for (const type of SHIP_TYPES) {
    for (let i = 0; i < normalized[type]; i++) {
      types.push(type);
    }
  }

  // Place largest ships first to minimize backtracking
  types.sort((a, b) => SHIP_SIZES[b] - SHIP_SIZES[a]);

  for (let boardAttempt = 0; boardAttempt < maxBoardRetries; boardAttempt++) {
    const ships: PlacedShip[] = [];
    const occupied = new Set<string>();
    let boardFailed = false;

    for (const type of types) {
      const size = SHIP_SIZES[type];
      let placed = false;

      for (let attempt = 0; attempt < 200; attempt++) {
        const direction: ShipDirection = Math.random() < 0.5 ? 'h' : 'v';
        const maxX = direction === 'h' ? gridSize - size : gridSize - 1;
        const maxY = direction === 'v' ? gridSize - size : gridSize - 1;

        if (maxX < 0 || maxY < 0) {
          boardFailed = true;
          break;
        }

        const x = Math.floor(Math.random() * (maxX + 1));
        const y = Math.floor(Math.random() * (maxY + 1));
        const newShip: PlacedShip = { type, x, y, size, direction };
        const cells = getShipCells(newShip);

        const overlaps = cells.some((cell) => occupied.has(`${cell.x},${cell.y}`));
        if (!overlaps) {
          ships.push(newShip);
          for (const cell of cells) {
            occupied.add(`${cell.x},${cell.y}`);
          }
          placed = true;
          break;
        }
      }

      if (!placed) {
        boardFailed = true;
        break;
      }
    }

    if (!boardFailed) {
      return ships;
    }
  }

  throw new Error(`Unable to generate valid board for grid ${gridSize}x${gridSize}`);
}
