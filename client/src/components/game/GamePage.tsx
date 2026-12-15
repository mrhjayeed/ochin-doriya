import { useEffect, useState } from 'react';
import { Bot, Flag, MessageSquare, ScrollText, User } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { usePlayer } from '../../context/PlayerContext';
import { useSound } from '../../context/SoundContext';
import { AppHeader } from '../brand/AppHeader';
import { CompassBackdrop } from '../brand/CompassBackdrop';
import { BattleLog } from './BattleLog';
import { ChatPanel } from './ChatPanel';
import { DefensiveBoard } from './DefensiveBoard';
import { GameOverModal } from './GameOverModal';
import { ShipPlacement } from './ShipPlacement';
import { TacticalBoard } from './TacticalBoard';
import { TurnBanner } from './TurnBanner';
import { WaitingRoom } from './WaitingRoom';

export function GamePage() {
  const { playerName } = usePlayer();
  const {
    status,
    sessionName,
    roomCode,
    opponentName,
    isAiGame,
    aiDifficulty,
    chatLog,
    combatLog,
    leaveGame,
  } = useGame();
  const { ensureMusicPlaying } = useSound();

  const [activeTab, setActiveTab] = useState<'log' | 'chat'>('log');
  const [seenChatCount, setSeenChatCount] = useState(0);

  useEffect(() => {
    ensureMusicPlaying();
  }, [ensureMusicPlaying]);

  const unreadChat = activeTab === 'chat' ? 0 : Math.max(0, chatLog.length - seenChatCount);

  const headerSubtitle =
    status === 'waiting'
      ? 'Harbor Staging'
      : status === 'placing'
        ? 'Fleet Deployment'
        : isAiGame
          ? `Tactical AI · ${aiDifficulty ?? 'medium'}`
          : sessionName || 'Combat Theater';

  return (
    <div className="relative min-h-screen flex flex-col">
      <CompassBackdrop />

      <AppHeader
        subtitle={headerSubtitle}
        playerName={playerName}
        rightAction={
          <button
            type="button"
            onClick={leaveGame}
            className="px-3 py-2 rounded-lg border border-flare/35 hover:bg-flare/15 text-flare text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>{status === 'active' ? 'Forfeit' : 'Leave'}</span>
          </button>
        }
      />

      {status === 'waiting' && (
        <main className="relative z-10 flex-1 py-6">
          <WaitingRoom />
        </main>
      )}

      {status === 'placing' && (
        <main className="relative z-10 flex-1">
          <ShipPlacement />
        </main>
      )}

      {(status === 'active' || status === 'finished') && (
        <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
          <TurnBanner />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Two Sea Charts Side by Side */}
            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              <DefensiveBoard />
              <TacticalBoard />
            </div>

            {/* Right Rail: Opponent Card + Tabbed Salvo Log / Battle Comms */}
            <div className="lg:col-span-4 space-y-4">
              <div className="chart-card rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-abyss/80 border border-brass/30 flex items-center justify-center text-brass-light shrink-0">
                    {isAiGame ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-brass/80 block">
                      Opposing Command
                    </span>
                    <h4 className="text-sm font-bold text-mist truncate">
                      {opponentName || (isAiGame ? 'AI Tactician' : 'Rival Commander')}
                    </h4>
                  </div>
                </div>
                {roomCode && (
                  <span className="font-mono text-[10px] tracking-[0.18em] px-2 py-1 rounded bg-abyss/80 border border-brass/20 text-brass-light shrink-0">
                    {roomCode}
                  </span>
                )}
              </div>

              <div className="chart-panel rounded-2xl overflow-hidden flex flex-col h-[390px] lg:h-[460px]">
                <div className="grid grid-cols-2 border-b border-brass/20 bg-deep/70">
                  <button
                    type="button"
                    onClick={() => setActiveTab('log')}
                    className={`py-3 px-4 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      activeTab === 'log'
                        ? 'text-brass-light border-b-2 border-brass bg-trench/50'
                        : 'text-slate-muted hover:text-mist'
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>Salvo Log</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-abyss/80 text-slate-muted">
                      {combatLog.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('chat');
                      setSeenChatCount(chatLog.length);
                    }}
                    className={`py-3 px-4 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors relative ${
                      activeTab === 'chat'
                        ? 'text-sonar border-b-2 border-sonar bg-trench/50'
                        : 'text-slate-muted hover:text-mist'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Comms</span>
                    {unreadChat > 0 && (
                      <span className="px-1.5 py-0.5 text-[9px] rounded-full bg-sonar text-abyss font-extrabold">
                        {unreadChat}
                      </span>
                    )}
                  </button>
                </div>

                {activeTab === 'log' ? <BattleLog /> : <ChatPanel />}
              </div>
            </div>
          </div>
        </main>
      )}

      <GameOverModal />
    </div>
  );
}
