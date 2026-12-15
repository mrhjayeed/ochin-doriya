import { useMemo, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { getColLabel, getCoordinateLabel } from '../../domain/gridUtils';
import type { ShotRecord } from '../../types/game';
import { FleetStatusBar } from '../ships/FleetStatusBar';
import { ShipHullSvg } from '../ships/ShipHullSvg';

export function TacticalBoard() {
  const {
    gridSize,
    myShots,
    fireShot,
    currentTurn,
    role,
    status,
    enemyFleet,
    revealedEnemySunkShips,
  } = useGame();

  const [hoveredCoord, setHoveredCoord] = useState<{ row: number; col: number } | null>(null);

  const isMyTurn = currentTurn === role && status === 'active';

  const shotMap = useMemo(() => {
    const map = new Map<string, ShotRecord>();
    for (const shot of myShots) {
      map.set(`${shot.row},${shot.col}`, shot);
    }
    return map;
  }, [myShots]);

  const handleFire = (row: number, col: number) => {
    if (!isMyTurn) return;
    if (shotMap.has(`${row},${col}`)) return;
    fireShot(row, col);
  };

  return (
    <div
      className={`chart-panel rounded-2xl p-4 sm:p-5 flex flex-col transition-all ${
        isMyTurn ? 'ring-1 ring-sonar/45 shadow-[0_0_28px_rgba(45,212,191,0.12)]' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Crosshair className={`w-4 h-4 ${isMyTurn ? 'text-brass-light' : 'text-slate-muted'}`} />
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-mist">
            The Unknown Sea
          </h3>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-brass-light min-w-[72px] text-right">
          {hoveredCoord && isMyTurn
            ? `TARGET ${getCoordinateLabel(hoveredCoord.row, hoveredCoord.col)}`
            : 'Enemy Fog'}
        </span>
      </div>

      {/* Column headers */}
      <div className="flex pl-6 mb-1 select-none">
        <div
          className="grid flex-1"
          style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: gridSize }).map((_, idx) => (
            <div
              key={idx}
              className={`text-center font-mono text-[10px] font-bold transition-colors ${
                hoveredCoord?.col === idx && isMyTurn ? 'text-sonar' : 'text-brass/65'
              }`}
            >
              {getColLabel(idx)}
            </div>
          ))}
        </div>
      </div>

      <div className="flex select-none">
        {/* Row headers */}
        <div
          className="w-6 pr-1 grid"
          style={{ gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: gridSize }).map((_, idx) => (
            <div
              key={idx}
              className={`flex items-center justify-end font-mono text-[10px] font-bold transition-colors ${
                hoveredCoord?.row === idx && isMyTurn ? 'text-sonar' : 'text-brass/65'
              }`}
            >
              {idx + 1}
            </div>
          ))}
        </div>

        {/* Interactive Fog-of-War Grid */}
        <div
          className="relative flex-1 aspect-square bg-abyss/95 border border-brass/30 rounded-lg overflow-hidden"
          onMouseLeave={() => setHoveredCoord(null)}
        >
          {/* Sunk enemy ship hulls revealed beneath markers */}
          {revealedEnemySunkShips.length > 0 && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {revealedEnemySunkShips.map((ship, idx) => (
                <div
                  key={`${ship.type}-${ship.x}-${ship.y}-${idx}`}
                  className="absolute p-[2px]"
                  style={{
                    left: `${(ship.x / gridSize) * 100}%`,
                    top: `${(ship.y / gridSize) * 100}%`,
                    width: `${((ship.direction === 'h' ? ship.size : 1) / gridSize) * 100}%`,
                    height: `${((ship.direction === 'v' ? ship.size : 1) / gridSize) * 100}%`,
                  }}
                >
                  <ShipHullSvg type={ship.type} direction={ship.direction} sunk />
                </div>
              ))}
            </div>
          )}

          <div
            className="relative z-20 grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: gridSize * gridSize }).map((_, flatIdx) => {
              const row = Math.floor(flatIdx / gridSize);
              const col = flatIdx % gridSize;
              const shot = shotMap.get(`${row},${col}`);
              const isTargeted = !shot && isMyTurn;
              const isCrosshairAxis =
                isMyTurn &&
                hoveredCoord !== null &&
                (hoveredCoord.row === row || hoveredCoord.col === col);

              return (
                <button
                  key={flatIdx}
                  type="button"
                  disabled={!isTargeted}
                  onMouseEnter={() => setHoveredCoord({ row, col })}
                  onClick={() => handleFire(row, col)}
                  aria-label={`Coordinate ${getCoordinateLabel(row, col)}${shot ? ` (${shot.result})` : ''}`}
                  className={`border border-sea-line/40 relative flex items-center justify-center transition-colors focus:outline-none focus:ring-1 focus:ring-sonar ${
                    shot?.result === 'hit'
                      ? 'bg-flare/20'
                      : shot?.result === 'miss'
                        ? 'bg-signal/10'
                        : isTargeted
                          ? isCrosshairAxis
                            ? 'bg-sonar/10 hover:bg-sonar/25 cursor-crosshair'
                            : 'hover:bg-sonar/20 cursor-crosshair'
                          : 'cursor-default'
                  }`}
                >
                  {shot?.result === 'hit' && (
                    <div className="w-full h-full max-w-[18px] max-h-[18px] rounded-full bg-flare border border-amber-300/80 flex items-center justify-center animate-flare-impact">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-100" />
                    </div>
                  )}

                  {shot?.result === 'miss' && (
                    <span className="relative flex items-center justify-center">
                      <span className="w-2 h-2 rounded-full bg-signal/65 border border-signal" />
                    </span>
                  )}

                  {!shot && isMyTurn && hoveredCoord?.row === row && hoveredCoord?.col === col && (
                    <span className="w-2.5 h-2.5 rounded-full border border-sonar shadow-[0_0_8px_#2DD4BF]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {enemyFleet.length > 0 && (
        <FleetStatusBar title="Enemy Fleet" fleet={enemyFleet} tone="enemy" />
      )}
    </div>
  );
}
