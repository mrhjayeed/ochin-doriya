import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Anchor, Compass, Eye, RotateCcw, Skull, Trophy } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { getColLabel } from '../../domain/gridUtils';
import type { ShotRecord } from '../../types/game';
import { ShipHullSvg } from '../ships/ShipHullSvg';

export function GameOverModal() {
  const {
    status,
    role,
    winnerRole,
    gameOverReason,
    gameOverStats,
    revealedEnemyBoard,
    myShots,
    gridSize,
    rematchRequestedByMe,
    rematchRequestedByOpponent,
    requestRematch,
    leaveGame,
  } = useGame();

  const shotMap = useMemo(() => {
    const map = new Map<string, ShotRecord>();
    for (const s of myShots) map.set(`${s.row},${s.col}`, s);
    return map;
  }, [myShots]);

  if (status !== 'finished') return null;

  const isAborted = gameOverReason === 'aborted' || !winnerRole;
  const didIWin = !isAborted && winnerRole === role;

  const mySideStats =
    gameOverStats && role
      ? role === 'host'
        ? gameOverStats.hostStats
        : gameOverStats.guestStats
      : null;
  const enemySideStats =
    gameOverStats && role
      ? role === 'host'
        ? gameOverStats.guestStats
        : gameOverStats.hostStats
      : null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-abyss/85 backdrop-blur-md"
        />

        <motion.div
          initial={{ scale: 0.94, y: 16, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.94, y: 16, opacity: 0 }}
          className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto custom-scrollbar chart-panel rounded-2xl p-6 sm:p-8"
        >
          <div
            className={`absolute top-0 inset-x-0 h-1.5 ${
              isAborted ? 'bg-brass' : didIWin ? 'bg-victory' : 'bg-flare'
            }`}
          />

          {/* Outcome Header */}
          <div className="text-center mb-6">
            <div
              className={`w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center border ${
                isAborted
                  ? 'bg-brass/15 border-brass/40 text-brass-light'
                  : didIWin
                    ? 'bg-victory/15 border-victory/40 text-victory'
                    : 'bg-flare/15 border-flare/40 text-flare'
              }`}
            >
              {isAborted ? (
                <Compass className="w-7 h-7" />
              ) : didIWin ? (
                <Trophy className="w-7 h-7" />
              ) : (
                <Skull className="w-7 h-7" />
              )}
            </div>

            <h2
              className={`font-display text-3xl sm:text-4xl font-bold tracking-wide ${
                isAborted ? 'text-brass-light' : didIWin ? 'text-victory' : 'text-flare'
              }`}
            >
              {isAborted
                ? 'Voyage Aborted'
                : didIWin
                  ? 'Victory on the Unknown Sea'
                  : 'Fleet Lost to the Deep'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-muted mt-1">
              {isAborted
                ? 'A commander withdrew before hostilities commenced.'
                : gameOverReason === 'forfeit'
                  ? didIWin
                    ? 'The rival admiral surrendered or lost signal.'
                    : 'The engagement ended by forfeit.'
                  : didIWin
                    ? 'Every rival vessel has been located and neutralized.'
                    : 'Your final vessel slipped beneath the horizon.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Debrief Metrics */}
            {mySideStats && enemySideStats && gameOverStats && (
              <div className={revealedEnemyBoard ? 'md:col-span-6' : 'md:col-span-12'}>
                <div className="bg-abyss/75 border border-brass/20 rounded-xl p-4 space-y-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brass-light block">
                    Voyage Debrief
                  </span>

                  <div className="grid grid-cols-3 text-[11px] font-mono text-slate-muted border-b border-slate-muted/15 pb-2">
                    <span>Metric</span>
                    <span className="text-center text-sonar">You</span>
                    <span className="text-right text-brass-light">Rival</span>
                  </div>

                  <div className="grid grid-cols-3 text-xs font-mono">
                    <span className="text-slate-muted">Salvos</span>
                    <span className="text-center text-mist font-bold">{mySideStats.shots}</span>
                    <span className="text-right text-mist">{enemySideStats.shots}</span>
                  </div>
                  <div className="grid grid-cols-3 text-xs font-mono">
                    <span className="text-slate-muted">Direct Hits</span>
                    <span className="text-center text-mist font-bold">{mySideStats.hits}</span>
                    <span className="text-right text-mist">{enemySideStats.hits}</span>
                  </div>
                  <div className="grid grid-cols-3 text-xs font-mono">
                    <span className="text-slate-muted">Accuracy</span>
                    <span className="text-center text-sonar font-bold">
                      {mySideStats.accuracy}%
                    </span>
                    <span className="text-right text-brass-light">
                      {enemySideStats.accuracy}%
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-muted/15 font-mono text-[10px] text-slate-muted text-center">
                    Engagement Duration: {Math.floor(gameOverStats.durationSeconds / 60)}m{' '}
                    {gameOverStats.durationSeconds % 60}s
                  </div>
                </div>
              </div>
            )}

            {/* Post-Game Enemy Fleet Reveal */}
            {revealedEnemyBoard && revealedEnemyBoard.length > 0 && (
              <div className={mySideStats ? 'md:col-span-6' : 'md:col-span-12 max-w-xs mx-auto w-full'}>
                <div className="bg-abyss/75 border border-brass/20 rounded-xl p-3.5">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Eye className="w-3.5 h-3.5 text-brass-light" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brass-light">
                      Enemy Fleet Revealed
                    </span>
                  </div>

                  <div className="flex pl-4 mb-0.5 select-none">
                    <div
                      className="grid flex-1"
                      style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
                    >
                      {Array.from({ length: gridSize }).map((_, idx) => (
                        <div key={idx} className="text-center font-mono text-[8px] text-brass/60">
                          {getColLabel(idx)}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex select-none">
                    <div
                      className="w-4 pr-0.5 grid"
                      style={{ gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))` }}
                    >
                      {Array.from({ length: gridSize }).map((_, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-end font-mono text-[8px] text-brass/60"
                        >
                          {idx + 1}
                        </div>
                      ))}
                    </div>

                    <div className="relative flex-1 aspect-square bg-abyss border border-sea-line/60 rounded overflow-hidden">
                      <div
                        className="grid w-full h-full"
                        style={{
                          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                          gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                        }}
                      >
                        {Array.from({ length: gridSize * gridSize }).map((_, idx) => (
                          <div key={idx} className="border border-sea-line/30" />
                        ))}
                      </div>

                      <div className="pointer-events-none absolute inset-0 z-10">
                        {revealedEnemyBoard.map((ship, idx) => (
                          <div
                            key={`${ship.type}-${ship.x}-${ship.y}-${idx}`}
                            className="absolute p-[1px]"
                            style={{
                              left: `${(ship.x / gridSize) * 100}%`,
                              top: `${(ship.y / gridSize) * 100}%`,
                              width: `${((ship.direction === 'h' ? ship.size : 1) / gridSize) * 100}%`,
                              height: `${((ship.direction === 'v' ? ship.size : 1) / gridSize) * 100}%`,
                            }}
                          >
                            <ShipHullSvg type={ship.type} direction={ship.direction} revealed />
                          </div>
                        ))}
                      </div>

                      <div
                        className="pointer-events-none absolute inset-0 z-20 grid"
                        style={{
                          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                          gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                        }}
                      >
                        {Array.from({ length: gridSize * gridSize }).map((_, flatIdx) => {
                          const r = Math.floor(flatIdx / gridSize);
                          const c = flatIdx % gridSize;
                          const shot = shotMap.get(`${r},${c}`);
                          if (!shot) return <div key={flatIdx} />;
                          return (
                            <div key={flatIdx} className="flex items-center justify-center">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  shot.result === 'hit'
                                    ? 'bg-flare border border-amber-200'
                                    : 'bg-signal/60'
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Rematch Notices */}
          {!isAborted && rematchRequestedByMe && !rematchRequestedByOpponent && (
            <p className="mt-5 text-center font-mono text-xs text-sonar bg-sonar/10 border border-sonar/30 rounded-xl py-2.5 px-4">
              Rematch signal transmitted — awaiting rival confirmation...
            </p>
          )}
          {!isAborted && rematchRequestedByOpponent && !rematchRequestedByMe && (
            <p className="mt-5 text-center font-mono text-xs text-victory bg-victory/10 border border-victory/30 rounded-xl py-2.5 px-4">
              Rival admiral challenges you to a rematch!
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            {!isAborted && (
              <button
                type="button"
                onClick={requestRematch}
                disabled={rematchRequestedByMe}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-brass-dim via-brass to-brass-light text-abyss font-extrabold text-xs uppercase tracking-wider shadow-lg hover:brightness-110 cursor-pointer transition-all flex items-center justify-center gap-2 disabled:opacity-45"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{rematchRequestedByOpponent ? 'Accept Rematch' : 'Request Rematch'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={leaveGame}
              className="flex-1 py-3 rounded-xl bg-trench border border-slate-muted/25 hover:border-brass/40 text-mist font-bold text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <Anchor className="w-4 h-4 text-brass-light" />
              <span>Return to Harbor</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
