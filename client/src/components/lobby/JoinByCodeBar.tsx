import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound } from 'lucide-react';

interface JoinByCodeBarProps {
  onJoinCode: (code: string) => void;
}

export function JoinByCodeBar({ onJoinCode }: JoinByCodeBarProps) {
  const [code, setCode] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length < 4) return;
    onJoinCode(cleaned);
    setCode('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full sm:w-auto">
      <div className="relative flex-1 sm:w-36">
        <KeyRound className="w-3.5 h-3.5 text-brass/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="room-code-input"
          name="roomCode"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
          placeholder="ROOM CODE"
          aria-label="Room Code"
          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-abyss/80 border border-brass/25 text-xs font-mono tracking-[0.16em] text-mist placeholder-slate-muted/50 uppercase focus:outline-none focus:border-sonar"
        />
      </div>
      <button
        type="submit"
        disabled={code.trim().length < 4}
        className="px-4 py-2.5 rounded-xl bg-trench border border-sonar/35 hover:bg-sonar/15 text-sonar font-bold text-xs uppercase tracking-wider cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
      >
        <span>Join</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </form>
  );
}
