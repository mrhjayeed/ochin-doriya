import { useState } from 'react';
import { Check, Copy, Flame, Globe, Link2, Lock, Repeat } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import { getFleetPresetLabel } from '../../domain/shipUtils';

export function WaitingRoom() {
  const { roomCode, sessionName, gridSize, shipConfig, isPrivate, turnRule } = useGame();
  const { pushToast } = useToast();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = roomCode ? `${window.location.origin}/room/${roomCode}` : window.location.origin;

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'code') {
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 2000);
        pushToast('Room code copied to clipboard.', 'success', 2500);
      } else {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2000);
        pushToast('Invite link copied to clipboard.', 'success', 2500);
      }
    } catch {
      pushToast('Unable to copy automatically — select and copy manually.', 'warning');
    }
  };

  return (
    <div className="max-w-lg mx-auto mt-6 sm:mt-10 px-4">
      <div className="chart-panel rounded-2xl p-8 text-center relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-sonar to-transparent" />

        {/* Animated sonar radar */}
        <div className="relative w-24 h-24 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full border border-sonar/25" />
          <div className="absolute inset-3 rounded-full border border-sonar/35 border-dashed" />
          <div className="absolute inset-7 rounded-full border border-brass/40" />
          <div className="absolute inset-0 rounded-full overflow-hidden animate-sonar-sweep">
            <div
              className="w-1/2 h-1/2 origin-bottom-right"
              style={{
                background:
                  'conic-gradient(from 0deg at 100% 100%, rgba(45, 212, 191, 0.45), transparent 65deg)',
              }}
            />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-sonar shadow-[0_0_12px_#2DD4BF]" />
          </div>
        </div>

        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-sonar block mb-1">
          Scanning Horizon
        </span>
        <h2 className="font-display text-3xl font-bold text-mist mb-2">
          {sessionName || 'Awaiting Rival Commander'}
        </h2>
        <p className="text-sm text-slate-muted mb-6">
          {isPrivate
            ? 'This is a private voyage. Share the room code or invite link below to begin.'
            : 'Listed in the public harbor. Share the room code or link for an instant duel.'}
        </p>

        {/* Room Code Box */}
        {roomCode && (
          <div className="bg-abyss/80 border border-brass/35 rounded-xl p-4 mb-5">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass/80 block mb-1.5">
              Voyage Room Code
            </span>
            <div className="font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.3em] text-brass-light select-all mb-4">
              {roomCode}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void copyText(roomCode, 'code')}
                className="py-2.5 px-3 rounded-lg bg-trench border border-brass/30 hover:border-brass/60 text-brass-light text-xs font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-victory" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
              </button>

              <button
                type="button"
                onClick={() => void copyText(shareUrl, 'link')}
                className="py-2.5 px-3 rounded-lg bg-sonar/15 border border-sonar/40 hover:bg-sonar/25 text-sonar text-xs font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-victory" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Link Copied' : 'Invite Link'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Voyage Config Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-slate-muted">
          <span className="px-2.5 py-1 rounded-md bg-abyss/60 border border-slate-muted/15 text-mist">
            {gridSize}×{gridSize} Chart
          </span>
          {shipConfig && (
            <span className="px-2.5 py-1 rounded-md bg-abyss/60 border border-slate-muted/15 text-mist">
              {getFleetPresetLabel(shipConfig)}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-md bg-abyss/60 border border-slate-muted/15 inline-flex items-center gap-1">
            {isPrivate ? <Lock className="w-3 h-3 text-brass" /> : <Globe className="w-3 h-3 text-sonar" />}
            {isPrivate ? 'Private' : 'Public'}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-abyss/60 border border-slate-muted/15 inline-flex items-center gap-1">
            {turnRule === 'streak' ? (
              <Flame className="w-3 h-3 text-ember" />
            ) : (
              <Repeat className="w-3 h-3 text-signal" />
            )}
            {turnRule === 'streak' ? 'Bonus on Hit' : 'Alternating'}
          </span>
        </div>
      </div>
    </div>
  );
}
