import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  Crosshair,
  Flame,
  Loader2,
  Repeat,
  Skull,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { SHIP_TYPES } from '../../domain/shipUtils';
import { useDeadlineTimer } from '../../hooks/useDeadlineTimer';

export function TurnBanner() {
  const {
    currentTurn,
    role,
    opponentDisconnected,
    status,
    turnDeadline,
    disconnectDeadline,
    turnRule,
    sunkBanner,
  } = useGame();

  const turnSeconds = useDeadlineTimer(turnDeadline);
  const disconnectSeconds = useDeadlineTimer(disconnectDeadline);

  if (status !== 'active') return null;

  const isMyTurn = currentTurn === role;

  return (
    <div className="space-y-3">
      {opponentDisconnected ? (
        <div className="w-full rounded-2xl bg-flare/15 border border-flare/45 px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-flare shrink-0 animate-pulse" />
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-flare block">
                Signal Lost
              </span>
              <span className="text-xs text-mist/85">
                Rival commander disconnected. Victory by forfeit if signal is not restored.
              </span>
            </div>
          </div>
          {disconnectSeconds !== null && (
            <div className="text-right shrink-0">
              <span className="font-mono text-[10px] uppercase text-slate-muted block">Forfeit In</span>
              <span className="font-mono text-xl font-extrabold text-flare">
                {disconnectSeconds}s
              </span>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`w-full rounded-2xl px-5 py-3.5 border flex flex-col sm:flex-row items-center justify-between gap-3 transition-all ${
            isMyTurn
              ? 'bg-sonar/10 border-sonar/40 shadow-[0_0_24px_rgba(45,212,191,0.1)]'
              : 'chart-card'
          }`}
        >
          <div className="flex items-center gap-3">
            {isMyTurn ? (
              <div className="w-9 h-9 rounded-xl bg-sonar/15 border border-sonar/40 flex items-center justify-center text-sonar">
                <Crosshair className="w-5 h-5" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-abyss/80 border border-brass/25 flex items-center justify-center text-brass-light">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            )}

            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`font-mono text-xs font-extrabold uppercase tracking-[0.18em] ${
                    isMyTurn ? 'text-sonar' : 'text-brass-light'
                  }`}
                >
                  {isMyTurn ? 'Batteries Ready — Your Salvo' : 'Incoming Salvo — Hold Position'}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-abyss/70 border border-slate-muted/15 font-mono text-[10px] text-slate-muted">
                  {turnRule === 'streak' ? (
                    <>
                      <Flame className="w-2.5 h-2.5 text-ember" />
                      Bonus on Hit
                    </>
                  ) : (
                    <>
                      <Repeat className="w-2.5 h-2.5 text-signal" />
                      Alternating
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-muted mt-0.5">
                {isMyTurn
                  ? 'Select an uncharted coordinate in The Unknown Sea to fire.'
                  : 'Rival commander is plotting firing coordinates...'}
              </p>
            </div>
          </div>

          {turnSeconds !== null && (
            <div className="flex items-center gap-2.5 shrink-0">
              <Clock
                className={`w-4 h-4 ${
                  turnSeconds <= 8 ? 'text-flare animate-pulse' : 'text-slate-muted'
                }`}
              />
              <span
                className={`font-mono text-xl font-extrabold px-3 py-1 rounded-xl border ${
                  turnSeconds <= 8
                    ? 'bg-flare/15 border-flare/45 text-flare'
                    : 'bg-abyss/80 border-brass/25 text-mist'
                }`}
              >
                0:{turnSeconds < 10 ? `0${turnSeconds}` : turnSeconds}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Dramatic Vessel Sunk Notification */}
      <AnimatePresence>
        {sunkBanner && (
          <motion.div
            key={sunkBanner.id}
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            className={`w-full rounded-xl px-5 py-3 border flex items-center justify-center gap-3 ${
              sunkBanner.owner === 'enemy'
                ? 'bg-victory/15 border-victory/45 text-victory'
                : 'bg-flare/15 border-flare/45 text-flare'
            }`}
          >
            <Skull className="w-4 h-4 shrink-0" />
            <span className="font-mono text-xs sm:text-sm font-extrabold uppercase tracking-[0.18em]">
              {sunkBanner.owner === 'enemy'
                ? `Enemy ${SHIP_TYPES[sunkBanner.shipType].name} Sent to the Deep!`
                : `Your ${SHIP_TYPES[sunkBanner.shipType].name} Lost to the Deep!`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
