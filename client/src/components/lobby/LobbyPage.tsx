import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Compass, Crosshair, Flame, LogOut, Plus, Shield, Trophy } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { usePlayer } from '../../context/PlayerContext';
import { useSound } from '../../context/SoundContext';
import type { CreateGamePayload } from '../../types/socket';
import { AppFooter } from '../brand/AppFooter';
import { AppHeader } from '../brand/AppHeader';
import { CompassBackdrop } from '../brand/CompassBackdrop';
import { CreateGameModal } from './CreateGameModal';
import { JoinByCodeBar } from './JoinByCodeBar';
import { LeaderboardPanel } from './LeaderboardPanel';
import { SessionCard } from './SessionCard';

export function LobbyPage() {
  const { playerName, myStats, leaderboard, activePlayers, sessions, logout } = usePlayer();
  const { createGame, joinGame, joinGameByCode } = useGame();
  const { ensureMusicPlaying } = useSound();
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    ensureMusicPlaying();
  }, [ensureMusicPlaying]);

  const stats = myStats ?? {
    games_played: 0,
    wins: 0,
    losses: 0,
    win_rate: 0,
    accuracy: 0,
    longest_win_streak: 0,
  };

  const handleCreateSession = (payload: CreateGamePayload) => {
    setIsModalOpen(false);
    createGame(payload);
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <CompassBackdrop />

      <AppHeader
        subtitle="Harbor Command"
        playerName={playerName}
        rightAction={
          <button
            type="button"
            onClick={logout}
            className="px-3 py-2 rounded-lg border border-flare/30 hover:bg-flare/15 text-flare text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        }
      />

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left & Center: Officer Telemetry + Active Public Voyages */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* Command Telemetry */}
          <section className="chart-panel rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-brass/70 to-transparent" />
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass/80 block">
                  Officer Dossier
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-mist">
                  Welcome Aboard,{' '}
                  {/^(admiral|captain|commander|ensign|commodore)\b/i.test(playerName)
                    ? playerName
                    : `Admiral ${playerName}`}
                </h1>
              </div>
              <span className="font-mono text-[11px] px-3 py-1 rounded-full bg-abyss/70 border border-sonar/25 text-sonar">
                {activePlayers} {activePlayers === 1 ? 'Admiral' : 'Admirals'} at Sea
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-abyss/60 border border-slate-muted/15 rounded-xl p-3.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-muted flex items-center gap-1.5 mb-1">
                  <Shield className="w-3 h-3 text-brass" /> Battles
                </span>
                <span className="font-mono text-2xl font-bold text-mist">{stats.games_played}</span>
              </div>
              <div className="bg-abyss/60 border border-slate-muted/15 rounded-xl p-3.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-muted flex items-center gap-1.5 mb-1">
                  <Trophy className="w-3 h-3 text-victory" /> Victories
                </span>
                <span className="font-mono text-2xl font-bold text-victory">{stats.wins}</span>
              </div>
              <div className="bg-abyss/60 border border-slate-muted/15 rounded-xl p-3.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-muted mb-1 block">
                  Win Rate
                </span>
                <span className="font-mono text-2xl font-bold text-sonar">{stats.win_rate}%</span>
              </div>
              <div className="bg-abyss/60 border border-slate-muted/15 rounded-xl p-3.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-muted flex items-center gap-1.5 mb-1">
                  <Crosshair className="w-3 h-3 text-brass-light" /> Accuracy
                </span>
                <span className="font-mono text-2xl font-bold text-brass-light">
                  {stats.accuracy}%
                </span>
              </div>
              <div className="bg-abyss/60 border border-slate-muted/15 rounded-xl p-3.5 col-span-2 sm:col-span-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-muted flex items-center gap-1.5 mb-1">
                  <Flame className="w-3 h-3 text-ember" /> Best Streak
                </span>
                <span className="font-mono text-2xl font-bold text-ember">
                  {stats.longest_win_streak}
                </span>
              </div>
            </div>
          </section>

          {/* Action Bar: Join by Code + Launch New Voyage */}
          <section className="chart-card rounded-2xl p-4 sm:p-5 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold text-mist">Open Sea Voyages</h2>
              <p className="text-xs text-slate-muted">
                Join a public theater, enter a private room code, or launch your own operation
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <JoinByCodeBar onJoinCode={joinGameByCode} />
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brass-dim via-brass to-brass-light text-abyss font-extrabold text-xs uppercase tracking-wider shadow-[0_6px_20px_rgba(212,163,89,0.25)] hover:brightness-110 cursor-pointer transition-all flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Chart New Voyage</span>
              </button>
            </div>
          </section>

          {/* Public Sessions Grid */}
          {sessions.length === 0 ? (
            <div className="chart-panel rounded-2xl p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-abyss/70 border border-brass/25 flex items-center justify-center mx-auto">
                <Compass className="w-8 h-8 text-brass/70" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-bold text-mist mb-1">
                  Calm Horizon — No Open Voyages
                </h3>
                <p className="text-sm text-slate-muted max-w-md mx-auto">
                  No public fleets are currently awaiting opposition. Open a public theater, invite a
                  friend via private room code, or challenge the AI Tactician immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-2.5 rounded-xl bg-sonar/15 hover:bg-sonar/25 border border-sonar/40 text-sonar font-bold text-xs uppercase tracking-wider cursor-pointer transition-all"
              >
                Launch First Operation
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <AnimatePresence>
                {sessions.map((session) => (
                  <SessionCard key={session.id} session={session} onJoin={joinGame} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Right Column: Leaderboard */}
        <div className="lg:col-span-4 xl:col-span-3">
          <LeaderboardPanel leaderboard={leaderboard} currentPlayerName={playerName} />
        </div>
      </main>

      <AppFooter />

      <CreateGameModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateSession}
      />
    </div>
  );
}
