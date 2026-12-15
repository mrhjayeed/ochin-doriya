import { useMemo } from 'react';
import { Shield } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { getColLabel } from '../../domain/gridUtils';
import { getShipCells } from '../../domain/shipUtils';
import type { ShotRecord } from '../../types/game';
import { FleetStatusBar } from '../ships/FleetStatusBar';
import { ShipHullSvg } from '../ships/ShipHullSvg';

export function DefensiveBoard() {
  const { gridSize, myBoard, opponentShots, myFleet } = useGame();

  const shotMap = useMemo(() => {
    const map = new Map<string, ShotRecord>();
    for (const shot of opponentShots) {
      map.set(`${shot.row},${shot.col}`, shot);
    }
    return map;
  }, [opponentShots]);

  const hitSet = useMemo(
    () => new Set(opponentShots.filter((s) => s.result === 'hit').map((s) => `${s.row},${s.col}`)),
    [opponentShots],
  );

  return (
    <div className="chart-panel rounded-2xl p-4 sm:p-5 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-sonar" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-mist">
            Home Waters
          </h3>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-muted">
          Defensive Chart
        </span>
      </div>

      {/* Column headers */}
      <div className="flex pl-6 mb-1 select-none">
        <div
          className="grid flex-1"
          style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: gridSize }).map((_, idx) => (
            <div key={idx} className="text-center font-mono text-[10px] font-bold text-brass/65">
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
              className="flex items-center justify-end font-mono text-[10px] font-bold text-brass/65"
            >
              {idx + 1}
            </div>
          ))}
        </div>

        {/* Grid + Ship Hulls + Shot Markers */}
        <div className="relative flex-1 aspect-square bg-abyss/90 border border-brass/25 rounded-lg overflow-hidden">
          <div
            className="grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: gridSize * gridSize }).map((_, flatIdx) => {
              const row = Math.floor(flatIdx / gridSize);
              const col = flatIdx % gridSize;
              const shot = shotMap.get(`${row},${col}`);

              return (
                <div
                  key={flatIdx}
                  className={`border border-sea-line/40 relative flex items-center justify-center ${
                    shot?.result === 'hit'
                      ? 'bg-flare/20'
                      : shot?.result === 'miss'
                        ? 'bg-signal/10'
                        : ''
                  }`}
                />
              );
            })}
          </div>

          {/* Connected SVG Ships */}
          {myBoard && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {myBoard.map((ship, idx) => {
                const isSunk = getShipCells(ship).every((cell) => hitSet.has(`${cell.y},${cell.x}`));
                return (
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
                    <ShipHullSvg type={ship.type} direction={ship.direction} sunk={isSunk} />
                  </div>
                );
              })}
            </div>
          )}

          {/* Impact Markers Overlay */}
          <div
            className="pointer-events-none absolute inset-0 z-20 grid"
            style={{
              gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: gridSize * gridSize }).map((_, flatIdx) => {
              const row = Math.floor(flatIdx / gridSize);
              const col = flatIdx % gridSize;
              const shot = shotMap.get(`${row},${col}`);
              if (!shot) return <div key={flatIdx} />;

              if (shot.result === 'hit') {
                return (
                  <div key={flatIdx} className="flex items-center justify-center p-1">
                    <div className="w-full h-full max-w-[18px] max-h-[18px] rounded-full bg-flare/90 border border-ember flex items-center justify-center animate-flare-impact">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-200" />
                    </div>
                  </div>
                );
              }

              return (
                <div key={flatIdx} className="flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-signal/65 border border-signal/90" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {myFleet.length > 0 && <FleetStatusBar title="Your Fleet" fleet={myFleet} tone="friendly" />}
    </div>
  );
}
