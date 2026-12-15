import { useEffect, useRef, useState } from 'react';
import { Music, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useSound } from '../../context/SoundContext';

export function SoundControl() {
  const { isMuted, bgmEnabled, volume, toggleMute, toggleBgm, setVolume } = useSound();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex items-center gap-1">
      <button
        type="button"
        onClick={toggleMute}
        title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        className={`p-2 rounded-lg border transition-all cursor-pointer ${
          isMuted
            ? 'bg-deep/80 border-slate-muted/20 text-slate-muted hover:text-mist'
            : 'bg-trench/80 border-brass/30 text-brass-light hover:border-brass/60'
        }`}
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Audio Mixer"
        className="p-2 rounded-lg bg-deep/80 border border-slate-muted/20 text-slate-muted hover:text-mist hover:border-brass/30 transition-all cursor-pointer"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-56 chart-panel rounded-xl p-4 z-50 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-brass-light">
              Audio Console
            </span>
            <span className="text-[11px] font-mono text-slate-muted">
              {isMuted ? 'MUTED' : `${Math.round(volume * 100)}%`}
            </span>
          </div>

          <input
            id="audio-volume-slider"
            name="volume"
            aria-label="Master Volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              const val = Number.parseFloat(e.target.value);
              if (isMuted && val > 0) toggleMute();
              setVolume(val);
            }}
            className="w-full accent-brass cursor-pointer h-1.5 bg-deep rounded-lg"
          />

          <button
            type="button"
            onClick={toggleBgm}
            className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-between cursor-pointer transition-all ${
              bgmEnabled
                ? 'bg-sonar/10 border-sonar/30 text-sonar'
                : 'bg-deep/70 border-slate-muted/20 text-slate-muted'
            }`}
          >
            <span className="flex items-center gap-2">
              <Music className="w-3.5 h-3.5" />
              Ambient Sea Score
            </span>
            <span className="font-mono text-[10px]">{bgmEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
