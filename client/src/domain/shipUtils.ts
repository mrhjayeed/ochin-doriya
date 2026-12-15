import type { GridCell, PlacedShip, ShipConfig, ShipDirection, ShipType } from '../types/game';

export interface ShipMetadata {
  name: string;
  callsign: string;
  size: number;
  code: string;
}

export const SHIP_ORDER: readonly ShipType[] = [
  'carrier',
  'battleship',
  'cruiser',
  'submarine',
  'destroyer',
] as const;

export const SHIP_TYPES: Record<ShipType, ShipMetadata> = {
  carrier: { name: 'Carrier', callsign: 'Flagship', size: 5, code: 'CV' },
  battleship: { name: 'Battleship', callsign: 'Dreadnought', size: 4, code: 'BB' },
  cruiser: { name: 'Cruiser', callsign: 'Vanguard', size: 3, code: 'CA' },
  submarine: { name: 'Submarine', callsign: 'Abyssal', size: 3, code: 'SS' },
  destroyer: { name: 'Destroyer', callsign: 'Escort', size: 2, code: 'DD' },
};

export const SHIP_PRESETS: Record<'classic' | 'mini' | 'mega', ShipConfig> = {
  classic: {
    carrier: 1,
    battleship: 1,
    cruiser: 1,
    submarine: 1,
    destroyer: 1,
  },
  mini: {
    carrier: 0,
    battleship: 1,
    cruiser: 1,
    submarine: 0,
    destroyer: 2,
  },
  mega: {
    carrier: 1,
    battleship: 2,
    cruiser: 2,
    submarine: 2,
    destroyer: 3,
  },
};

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
  let totalSize = 0;
  for (const type of SHIP_ORDER) {
    const count = Number(shipConfig[type] ?? 0);
    totalSize += SHIP_TYPES[type].size * count;
  }
  const totalCells = gridSize * gridSize;
  if (totalCells <= 0) return 100;
  return Math.round((totalSize / totalCells) * 100);
}

export function getFleetPresetLabel(shipConfig: Partial<ShipConfig>): string {
  const totalShips = SHIP_ORDER.reduce((sum, type) => sum + Number(shipConfig[type] ?? 0), 0);
  const matchesClassic = SHIP_ORDER.every(
    (t) => Number(shipConfig[t] ?? 0) === SHIP_PRESETS.classic[t],
  );
  if (matchesClassic) return 'Classic Fleet (5)';
  const matchesMini = SHIP_ORDER.every(
    (t) => Number(shipConfig[t] ?? 0) === SHIP_PRESETS.mini[t],
  );
  if (matchesMini) return 'Skirmish Fleet (4)';
  const matchesMega = SHIP_ORDER.every(
    (t) => Number(shipConfig[t] ?? 0) === SHIP_PRESETS.mega[t],
  );
  if (matchesMega) return 'Armada Fleet (10)';
  return `Custom Fleet (${totalShips})`;
}

export function isPlacementValid(
  candidateCells: GridCell[],
  placedShips: PlacedShip[],
  gridSize: number,
  ignoreShipIndex?: number,
): boolean {
  if (candidateCells.length === 0) return false;

  for (const cell of candidateCells) {
    if (cell.x < 0 || cell.x >= gridSize || cell.y < 0 || cell.y >= gridSize) {
      return false;
    }
  }

  const occupied = new Set<string>();
  placedShips.forEach((ship, index) => {
    if (index === ignoreShipIndex) return;
    for (const c of getShipCells(ship)) {
      occupied.add(`${c.x},${c.y}`);
    }
  });

  return candidateCells.every((cell) => !occupied.has(`${cell.x},${cell.y}`));
}

export function generateRandomPlacements(
  gridSize: number,
  shipConfig: Partial<ShipConfig>,
  maxBoardRetries = 25,
): PlacedShip[] {
  const types: ShipType[] = [];
  for (const type of SHIP_ORDER) {
    const count = Number(shipConfig[type] ?? 0);
    for (let i = 0; i < count; i++) {
      types.push(type);
    }
  }

  types.sort((a, b) => SHIP_TYPES[b].size - SHIP_TYPES[a].size);

  for (let boardAttempt = 0; boardAttempt < maxBoardRetries; boardAttempt++) {
    const ships: PlacedShip[] = [];
    const occupied = new Set<string>();
    let failed = false;

    for (const type of types) {
      const size = SHIP_TYPES[type].size;
      let placed = false;

      for (let attempt = 0; attempt < 200; attempt++) {
        const direction: ShipDirection = Math.random() < 0.5 ? 'h' : 'v';
        const maxX = direction === 'h' ? gridSize - size : gridSize - 1;
        const maxY = direction === 'v' ? gridSize - size : gridSize - 1;
        if (maxX < 0 || maxY < 0) {
          failed = true;
          break;
        }

        const x = Math.floor(Math.random() * (maxX + 1));
        const y = Math.floor(Math.random() * (maxY + 1));
        const newShip: PlacedShip = { type, x, y, size, direction };
        const cells = getShipCells(newShip);

        if (cells.every((c) => !occupied.has(`${c.x},${c.y}`))) {
          ships.push(newShip);
          for (const c of cells) occupied.add(`${c.x},${c.y}`);
          placed = true;
          break;
        }
      }

      if (!placed) {
        failed = true;
        break;
      }
    }

    if (!failed) return ships;
  }

  return [];
}
