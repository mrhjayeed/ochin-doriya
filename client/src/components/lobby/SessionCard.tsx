import { motion } from 'framer-motion';
import { Anchor, Compass, Flame, Repeat, Users } from 'lucide-react';
import { getFleetPresetLabel } from '../../domain/shipUtils';
import type { OpenSessionSummary } from '../../types/game';

interface SessionCardProps {
  session: OpenSessionSummary;
  onJoin: (id: string) => void;
}

export function SessionCard({ session, onJoin }: SessionCardProps) {
  const { id, room_code, session_name, grid_size, ship_config, turn_rule, host_name } = session;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -3 }}
      className="chart-card rounded-2xl p-5 flex flex-col justify-between hover:border-brass/40 transition-colors"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="px-2.5 py-0.5 rounded-md bg-sonar/10 border border-sonar/25 font-mono text-[11px] font-bold text-sonar">
            {grid_size}×{grid_size}
          </span>
          {room_code && (
            <span className="font-mono text-[10px] tracking-[0.18em] text-brass/80 bg-brass/10 px-2 py-0.5 rounded border border-brass/20">
              {room_code}
            </span>
          )}
        </div>

        <h3 className="font-display text-xl font-bold text-mist line-clamp-1 mb-1">
          {session_name}
        </h3>
        <p className="text-xs text-slate-muted mb-4 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-brass/70" />
          <span>Host:</span>
          <span className="text-mist font-semibold truncate">{host_name}</span>
        </p>

        <div className="space-y-1.5 mb-5">
          <div className="flex items-center gap-2 text-xs text-slate-muted bg-abyss/60 px-2.5 py-1.5 rounded-lg border border-slate-muted/10">
            <Compass className="w-3.5 h-3.5 text-brass shrink-0" />
            <span className="font-medium text-mist/90">{getFleetPresetLabel(ship_config)}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-muted bg-abyss/60 px-2.5 py-1.5 rounded-lg border border-slate-muted/10">
            {turn_rule === 'streak' ? (
              <>
                <Flame className="w-3.5 h-3.5 text-ember shrink-0" />
                <span>Bonus Turn on Hit</span>
              </>
            ) : (
              <>
                <Repeat className="w-3.5 h-3.5 text-signal shrink-0" />
                <span>Alternating Turns</span>
              </>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onJoin(id)}
        className="w-full py-2.5 rounded-xl bg-sonar/15 hover:bg-sonar/25 border border-sonar/40 text-sonar font-bold text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-2"
      >
        <Anchor className="w-3.5 h-3.5" />
        <span>Engage Fleet</span>
      </button>
    </motion.div>
  );
}
