import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Radio, Send } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { usePlayer } from '../../context/PlayerContext';

export function ChatPanel() {
  const { chatLog, sendChat } = useGame();
  const { playerName } = usePlayer();
  const [message, setMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;
    sendChat(trimmed);
    setMessage('');
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
        {chatLog.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-10 gap-2">
            <Radio className="w-6 h-6 text-sonar/45" />
            <p className="text-xs text-slate-muted">
              Encrypted naval channel open. Transmit a message to your rival.
            </p>
          </div>
        ) : (
          chatLog.map((msg, idx) => {
            const isMe = msg.sender === playerName;
            const time = new Date(msg.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={msg.id ?? idx}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      isMe ? 'text-sonar' : 'text-brass-light'
                    }`}
                  >
                    {isMe ? 'You' : msg.sender}
                  </span>
                  <span className="font-mono text-[9px] text-slate-muted/70">{time}</span>
                </div>
                <div
                  className={`px-3 py-2 rounded-2xl max-w-[85%] text-xs leading-relaxed break-words ${
                    isMe
                      ? 'bg-sonar/15 border border-sonar/35 text-mist rounded-tr-none'
                      : 'bg-abyss/80 border border-slate-muted/20 text-mist rounded-tl-none'
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="p-3 border-t border-brass/15 bg-deep/70 flex items-center gap-2"
      >
        <input
          id="battle-comms-input"
          name="chatMessage"
          aria-label="Transmit signal"
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Transmit signal..."
          maxLength={200}
          className="flex-1 px-3 py-2 rounded-xl bg-abyss/80 border border-brass/20 text-xs text-mist placeholder-slate-muted/50 focus:outline-none focus:border-sonar"
        />
        <button
          type="submit"
          disabled={!message.trim()}
          className="p-2 rounded-xl bg-brass text-abyss hover:brightness-110 transition-all cursor-pointer disabled:opacity-35"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
