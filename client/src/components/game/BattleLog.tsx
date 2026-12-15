import { Crosshair, Flame, Skull, Waves } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { getCoordinateLabel } from '../../domain/gridUtils';
import { SHIP_TYPES } from '../../domain/shipUtils';

export function BattleLog() {
  const { combatLog, role } = useGame();

  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-2 custom-scrollbar">
      {combatLog.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center px-4 py-10 gap-2">
          <Crosshair className="w-6 h-6 text-brass/40" />
          <p className="text-xs text-slate-muted">
            No salvos fired yet. Coordinates and impacts will be logged here in real time.
          </p>
        </div>
      ) : (
        combatLog.map((entry) => {
          const isMine = entry.firingRole === role;
          const coord = getCoordinateLabel(entry.row, entry.col);
          const shipName = entry.shipType ? SHIP_TYPES[entry.shipType].name : null;

          return (
            <div
              key={entry.id}
              className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                entry.shipSunk
                  ? isMine
                    ? 'bg-victory/10 border-victory/35 text-mist'
                    : 'bg-flare/15 border-flare/40 text-mist'
                  : entry.result === 'hit'
                    ? 'bg-ember/10 border-ember/30 text-mist'
                    : 'bg-abyss/55 border-slate-muted/15 text-slate-muted'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {entry.shipSunk ? (
                  <Skull className={`w-3.5 h-3.5 shrink-0 ${isMine ? 'text-victory' : 'text-flare'}`} />
                ) : entry.result === 'hit' ? (
                  <Flame className="w-3.5 h-3.5 text-ember shrink-0" />
                ) : (
                  <Waves className="w-3.5 h-3.5 text-signal/70 shrink-0" />
                )}
                <span className="truncate">
                  <strong className={isMine ? 'text-sonar' : 'text-brass-light'}>
                    {isMine ? 'You' : 'Enemy'}
                  </strong>{' '}
                  {entry.shipSunk && shipName
                    ? `sunk ${shipName}`
                    : entry.result === 'hit'
                      ? 'scored a hit'
                      : 'missed'}
                </span>
              </div>

              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-abyss/80 border border-brass/20 text-brass-light shrink-0">
                {coord}
              </span>
            </div>
          );
        })
      )}
    </div>
  );
}
