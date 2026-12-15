import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Anchor, Compass, Loader2, ShieldCheck } from 'lucide-react';
import { usePlayer } from '../../context/PlayerContext';
import type { RoomPreview } from '../../types/game';
import { AppFooter } from '../brand/AppFooter';
import { BrandEmblem } from '../brand/BrandEmblem';
import { CompassBackdrop } from '../brand/CompassBackdrop';

interface EntryPageProps {
  inviteRoom?: RoomPreview | null;
  inviteCode?: string | null;
}

export function EntryPage({ inviteRoom, inviteCode }: EntryPageProps) {
  const { login, isAuthenticating } = usePlayer();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [wakingElapsed, setWakingElapsed] = useState(false);

  useEffect(() => {
    if (!isAuthenticating) return;
    const timer = window.setTimeout(() => setWakingElapsed(true), 3000);
    return () => window.clearTimeout(timer);
  }, [isAuthenticating]);

  const showWakingNotice = isAuthenticating && wakingElapsed;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (!trimmed) {
      setError('Enter a callsign to chart your voyage.');
      return;
    }
    if (trimmed.length < 2 || trimmed.length > 15) {
      setError('Callsign must be between 2 and 15 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9\s'-]+$/.test(trimmed)) {
      setError('Use only letters, numbers, spaces, hyphens, or apostrophes.');
      return;
    }
    setError('');
    setWakingElapsed(false);
    login(trimmed);
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden">
      <CompassBackdrop />

      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md chart-panel rounded-2xl p-8 sm:p-9 relative overflow-hidden"
        >
          {/* Top brass horizon bar */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-brass to-transparent" />

          <div className="flex flex-col items-center text-center mb-7">
            <BrandEmblem size="lg" showSubtitle />
            <p className="mt-4 text-sm text-slate-muted leading-relaxed max-w-xs">
              Chart the unseen. Every salvo searches the fog of war across a vast unknown sea.
            </p>
          </div>

          {inviteCode && (
            <div className="mb-6 p-3.5 rounded-xl bg-sonar/10 border border-sonar/30 text-left flex items-start gap-3">
              <Compass className="w-4 h-4 text-sonar shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-mono uppercase tracking-wider text-sonar font-bold block">
                  Direct Voyage Invite · {inviteCode}
                </span>
                <span className="text-mist/85">
                  {inviteRoom
                    ? `Joining "${inviteRoom.session_name}" hosted by ${inviteRoom.host_name} (${inviteRoom.grid_size}×${inviteRoom.grid_size}).`
                    : 'Enter your callsign to join this naval engagement.'}
                </span>
              </div>
            </div>
          )}

          <div className="brass-rule mb-6" />

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="callsign-input"
                className="block font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-brass-light mb-2"
              >
                Admiral Callsign
              </label>
              <input
                id="callsign-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Captain Farhad"
                maxLength={15}
                autoFocus
                disabled={isAuthenticating}
                className="w-full px-4 py-3 rounded-xl bg-abyss/80 border border-brass/25 text-mist placeholder-slate-muted/50 text-sm font-medium focus:outline-none focus:border-sonar focus:ring-2 focus:ring-sonar/20 transition-all"
              />
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-xs font-medium text-flare mt-2"
                >
                  {error}
                </motion.p>
              )}
            </div>

            <button
              type="submit"
              disabled={isAuthenticating}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-brass-dim via-brass to-brass-light text-abyss font-extrabold text-sm tracking-wide uppercase shadow-[0_8px_24px_rgba(212,163,89,0.28)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isAuthenticating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Entering Harbor...</span>
                </>
              ) : (
                <>
                  <Anchor className="w-4 h-4" />
                  <span>{inviteCode ? 'Enter & Join Voyage' : 'Set Sail'}</span>
                </>
              )}
            </button>

            {showWakingNotice && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-sonar/90 text-center leading-relaxed bg-sonar/5 border border-sonar/20 rounded-lg p-3"
              >
                The harbor server is waking from cold sleep. First connection may take up to 60 seconds.
              </motion.p>
            )}
          </form>

          <div className="mt-7 pt-5 border-t border-brass/15 flex items-center justify-center gap-2 text-[11px] text-slate-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-brass/75" />
            <span>Instant entry · No account required · Auto-resume on refresh</span>
          </div>
        </motion.div>
      </div>

      <AppFooter />
    </div>
  );
}
