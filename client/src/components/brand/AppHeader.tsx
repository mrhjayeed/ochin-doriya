import type { ReactNode } from 'react';
import { useSocket } from '../../context/SocketContext';
import { SoundControl } from '../ui/SoundControl';
import { BrandEmblem } from './BrandEmblem';

interface AppHeaderProps {
  subtitle?: string;
  playerName?: string;
  rightAction?: ReactNode;
}

export function AppHeader({ subtitle, playerName, rightAction }: AppHeaderProps) {
  const { isConnected } = useSocket();

  return (
    <header className="sticky top-0 z-30 bg-deep/90 backdrop-blur-md border-b border-brass/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <BrandEmblem size="sm" />
          {subtitle && (
            <div className="hidden md:flex items-center gap-2 pl-4 border-l border-brass/20">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-sonar/90 truncate">
                {subtitle}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            title={isConnected ? 'Signal link active' : 'Reconnecting to harbor...'}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-abyss/70 border border-slate-muted/15"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-sonar shadow-[0_0_8px_#2DD4BF]' : 'bg-ember animate-pulse'
              }`}
            />
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-muted">
              {isConnected ? 'Online' : 'Syncing'}
            </span>
          </div>

          {playerName && (
            <div className="hidden sm:block text-right pr-1">
              <span className="block font-mono text-[9px] uppercase tracking-widest text-brass/75">
                Admiral
              </span>
              <span className="block text-sm font-bold text-mist leading-tight">{playerName}</span>
            </div>
          )}

          <SoundControl />
          {rightAction}
        </div>
      </div>
    </header>
  );
}
