import type { AIDifficulty, PlacedShip, ShotRecord } from '../types/game.js';
import { getShipCells } from './shipLogic.js';

export interface TargetCoord {
  row: number;
  col: number;
}

export function getAIShot(
  difficulty: AIDifficulty,
  playerShips: PlacedShip[],
  shotsFired: ShotRecord[],
  gridSize: number,
): TargetCoord | null {
  const shotLookup = new Map<string, ShotRecord>();
  for (const shot of shotsFired) {
    shotLookup.set(`${shot.row},${shot.col}`, shot);
  }

  const isFired = (r: number, c: number) => shotLookup.has(`${r},${c}`);

  const sunkCellSet = new Set<string>();
  const unsunkShips: PlacedShip[] = [];
  const activeHits: TargetCoord[] = [];

  for (const ship of playerShips) {
    const cells = getShipCells(ship);
    const hitCells = cells.filter((cell) => shotLookup.has(`${cell.y},${cell.x}`));
    if (hitCells.length === cells.length) {
      for (const cell of cells) {
        sunkCellSet.add(`${cell.y},${cell.x}`);
      }
    } else {
      unsunkShips.push(ship);
      for (const hit of hitCells) {
        activeHits.push({ row: hit.y, col: hit.x });
      }
    }
  }

  // Easy: purely random un-targeted cell
  if (difficulty === 'easy') {
    return pickRandomCandidate(getUnfiredCells(gridSize, isFired));
  }

  // Medium: hunt-and-target with collinear continuation when 2+ hits align
  if (difficulty === 'medium') {
    if (activeHits.length > 0) {
      const alignedTargets = getCollinearTargets(activeHits, gridSize, isFired);
      if (alignedTargets.length > 0) {
        return pickRandomCandidate(alignedTargets);
      }

      const neighborTargets: TargetCoord[] = [];
      const seen = new Set<string>();
      for (const hit of activeHits) {
        for (const neighbor of getOrthogonalNeighbors(hit.row, hit.col, gridSize)) {
          const key = `${neighbor.row},${neighbor.col}`;
          if (!isFired(neighbor.row, neighbor.col) && !seen.has(key)) {
            seen.add(key);
            neighborTargets.push(neighbor);
          }
        }
      }

      if (neighborTargets.length > 0) {
        return pickRandomCandidate(neighborTargets);
      }
    }

    return pickRandomCandidate(getUnfiredCells(gridSize, isFired));
  }

  // Hard: Probability density map over remaining unsunk ship sizes + parity + random tie-breaking
  const probGrid: number[][] = Array.from({ length: gridSize }, () =>
    Array<number>(gridSize).fill(0),
  );

  for (const ship of unsunkShips) {
    const size = ship.size;

    // Horizontal placements
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c <= gridSize - size; c++) {
        let possible = true;
        let hitsCovered = 0;

        for (let i = 0; i < size; i++) {
          const key = `${r},${c + i}`;
          const prev = shotLookup.get(key);
          if ((prev && prev.result === 'miss') || sunkCellSet.has(key)) {
            possible = false;
            break;
          }
          if (prev && prev.result === 'hit') {
            hitsCovered++;
          }
        }

        if (possible) {
          const weight = hitsCovered > 0 ? Math.pow(24, hitsCovered) : 1;
          for (let i = 0; i < size; i++) {
            probGrid[r][c + i] += weight;
          }
        }
      }
    }

    // Vertical placements
    for (let r = 0; r <= gridSize - size; r++) {
      for (let c = 0; c < gridSize; c++) {
        let possible = true;
        let hitsCovered = 0;

        for (let i = 0; i < size; i++) {
          const key = `${r + i},${c}`;
          const prev = shotLookup.get(key);
          if ((prev && prev.result === 'miss') || sunkCellSet.has(key)) {
            possible = false;
            break;
          }
          if (prev && prev.result === 'hit') {
            hitsCovered++;
          }
        }

        if (possible) {
          const weight = hitsCovered > 0 ? Math.pow(24, hitsCovered) : 1;
          for (let i = 0; i < size; i++) {
            probGrid[r + i][c] += weight;
          }
        }
      }
    }
  }

  const isHunting = activeHits.length > 0;
  let maxProb = -1;
  let bestCandidates: TargetCoord[] = [];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isFired(r, c)) continue;

      let prob = probGrid[r][c];
      if (!isHunting && (r + c) % 2 === 0) {
        prob += 0.5;
      }

      if (prob > maxProb) {
        maxProb = prob;
        bestCandidates = [{ row: r, col: c }];
      } else if (prob === maxProb) {
        bestCandidates.push({ row: r, col: c });
      }
    }
  }

  if (bestCandidates.length > 0) {
    return pickRandomCandidate(bestCandidates);
  }

  return pickRandomCandidate(getUnfiredCells(gridSize, isFired));
}

function getOrthogonalNeighbors(r: number, c: number, gridSize: number): TargetCoord[] {
  const neighbors: TargetCoord[] = [];
  if (r > 0) neighbors.push({ row: r - 1, col: c });
  if (r < gridSize - 1) neighbors.push({ row: r + 1, col: c });
  if (c > 0) neighbors.push({ row: r, col: c - 1 });
  if (c < gridSize - 1) neighbors.push({ row: r, col: c + 1 });
  return neighbors;
}

function getCollinearTargets(
  activeHits: TargetCoord[],
  gridSize: number,
  isFired: (r: number, c: number) => boolean,
): TargetCoord[] {
  const hitSet = new Set(activeHits.map((h) => `${h.row},${h.col}`));
  const targets: TargetCoord[] = [];
  const seen = new Set<string>();

  const pushIfValid = (row: number, col: number) => {
    if (row < 0 || row >= gridSize || col < 0 || col >= gridSize) return;
    const key = `${row},${col}`;
    if (!isFired(row, col) && !seen.has(key)) {
      seen.add(key);
      targets.push({ row, col });
    }
  };

  for (const hit of activeHits) {
    // Horizontal pair
    if (hitSet.has(`${hit.row},${hit.col + 1}`)) {
      pushIfValid(hit.row, hit.col - 1);
      pushIfValid(hit.row, hit.col + 2);
    }
    // Vertical pair
    if (hitSet.has(`${hit.row + 1},${hit.col}`)) {
      pushIfValid(hit.row - 1, hit.col);
      pushIfValid(hit.row + 2, hit.col);
    }
  }

  return targets;
}

function getUnfiredCells(
  gridSize: number,
  isFired: (r: number, c: number) => boolean,
): TargetCoord[] {
  const cells: TargetCoord[] = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!isFired(r, c)) {
        cells.push({ row: r, col: c });
      }
    }
  }
  return cells;
}

function pickRandomCandidate(candidates: TargetCoord[]): TargetCoord | null {
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
