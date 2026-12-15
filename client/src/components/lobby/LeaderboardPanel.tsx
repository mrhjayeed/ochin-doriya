import { Award, Crosshair, Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '../../types/game';

interface LeaderboardPanelProps {
  leaderboard: LeaderboardEntry[];
  currentPlayerName: string;
}

export function LeaderboardPanel({ leaderboard, currentPlayerName }: LeaderboardPanelProps) {
  return (
    <aside className="chart-panel rounded-2xl p-5 sticky top-20 max-h-[calc(100vh-6rem)] flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-4 h-4 text-brass-light shrink-0" />
          <h2 className="font-display text-lg font-bold text-mist tracking-wide truncate">
            Admiralty Registry
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-brass/80 shrink-0 whitespace-nowrap">
          Top {Math.max(leaderboard.length, 10)}
        </span>
      </div>
      <p className="text-xs text-slate-muted mb-4">
        Global naval officers ranked by victories and precision
      </p>

      <div className="brass-rule mb-4" />

      <div className="space-y-2.5 overflow-y-auto flex-1 pr-1 custom-scrollbar">
        {leaderboard.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Award className="w-8 h-8 text-brass/30 mx-auto" />
            <p className="text-xs text-slate-muted">
              No ranked PvP voyages recorded yet. Be the first to claim the sea.
            </p>
          </div>
        ) : (
          leaderboard.map((officer, idx) => {
            const isMe = officer.name === currentPlayerName;
            const rankBadge =
              idx === 0
                ? 'bg-brass text-abyss font-extrabold shadow-[0_0_10px_rgba(212,163,89,0.5)]'
                : idx === 1
                  ? 'bg-slate-300 text-abyss font-extrabold'
                  : idx === 2
                    ? 'bg-amber-700 text-mist font-extrabold'
                    : 'bg-abyss/80 text-slate-muted border border-slate-muted/20';

            return (
              <div
                key={officer.id ?? officer.name}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                  isMe
                    ? 'border-sonar/45 bg-sonar/10'
                    : 'border-slate-muted/15 bg-abyss/45 hover:border-brass/30'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] shrink-0 ${rankBadge}`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`text-sm font-bold block truncate ${
                        isMe ? 'text-sonar' : 'text-mist'
                      }`}
                    >
                      {officer.name}
                    </span>
                    <span className="font-mono text-[10px] text-slate-muted flex items-center gap-2">
                      <span>WR {officer.win_rate}%</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Crosshair className="w-2.5 h-2.5 text-brass/75" />
                        {officer.accuracy}%
                      </span>
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-mono text-xs font-bold text-brass-light block">
                    {officer.wins}W
                  </span>
                  <span className="font-mono text-[10px] text-slate-muted block">
                    {officer.games_played}G
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
