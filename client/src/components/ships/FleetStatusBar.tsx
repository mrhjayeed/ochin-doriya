import { SHIP_TYPES } from '../../domain/shipUtils';
import type { FleetShipStatus } from '../../types/game';

interface FleetStatusBarProps {
  title: string;
  fleet: FleetShipStatus[];
  tone: 'friendly' | 'enemy';
}

export function FleetStatusBar({ title, fleet, tone }: FleetStatusBarProps) {
  const remaining = fleet.filter((s) => !s.sunk).length;

  return (
    <div className="w-full mt-3 pt-3 border-t border-brass/15">
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-slate-muted">
          {title}
        </span>
        <span
          className={`font-mono text-[10px] font-bold ${
            remaining === 0
              ? 'text-flare'
              : tone === 'friendly'
                ? 'text-sonar'
                : 'text-brass-light'
          }`}
        >
          {remaining}/{fleet.length} AFLOAT
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {fleet.map((ship, idx) => (
          <div
            key={`${ship.type}-${idx}`}
            title={`${SHIP_TYPES[ship.type].name} (${ship.size} cells) — ${ship.sunk ? 'Sunk' : 'Operational'}`}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-mono transition-all ${
              ship.sunk
                ? 'bg-flare/10 border-flare/35 text-flare/70 line-through'
                : tone === 'friendly'
                  ? 'bg-abyss/60 border-sonar/25 text-mist'
                  : 'bg-abyss/60 border-brass/25 text-brass-light'
            }`}
          >
            <span className="font-semibold">{SHIP_TYPES[ship.type].code}</span>
            <span className="flex items-center gap-0.5">
              {Array.from({ length: ship.size }).map((_, dotIdx) => (
                <span
                  key={dotIdx}
                  className={`w-1.5 h-1.5 rounded-[2px] ${
                    ship.sunk
                      ? 'bg-flare/60'
                      : tone === 'friendly'
                        ? 'bg-sonar/80'
                        : 'bg-brass/80'
                  }`}
                />
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
