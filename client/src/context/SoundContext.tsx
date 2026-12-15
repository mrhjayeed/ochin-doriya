import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { playSynthSFX } from '../domain/soundSynth';

type CombatSFX = 'hit' | 'miss' | 'victory' | 'defeat' | 'place' | 'rotate' | 'sunk' | 'turn' | 'ping';

interface SoundContextValue {
  isMuted: boolean;
  bgmEnabled: boolean;
  volume: number;
  toggleMute: () => void;
  toggleBgm: () => void;
  setVolume: (vol: number) => void;
  playSFX: (type: CombatSFX) => void;
  ensureMusicPlaying: () => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

const mp3Pool = {
  hit: typeof Audio !== 'undefined' ? new Audio('/sounds/hit.mp3') : null,
  miss: typeof Audio !== 'undefined' ? new Audio('/sounds/miss.mp3') : null,
  victory: typeof Audio !== 'undefined' ? new Audio('/sounds/victory.mp3') : null,
  defeat: typeof Audio !== 'undefined' ? new Audio('/sounds/defeat.mp3') : null,
  music: typeof Audio !== 'undefined' ? new Audio('/sounds/background_music.mp3') : null,
};

if (mp3Pool.music) {
  mp3Pool.music.loop = true;
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const [isMuted, setIsMuted] = useState<boolean>(
    () => localStorage.getItem('ochin_doriya_muted') === 'true',
  );
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(
    () => localStorage.getItem('ochin_doriya_bgm') !== 'false',
  );
  const [volume, setVolumeState] = useState<number>(() => {
    const raw = localStorage.getItem('ochin_doriya_volume');
    const parsed = raw ? Number.parseFloat(raw) : 0.65;
    return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0.65;
  });

  const musicWantedRef = useRef(false);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    setVolumeState(clamped);
    localStorage.setItem('ochin_doriya_volume', clamped.toString());
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      localStorage.setItem('ochin_doriya_muted', next.toString());
      return next;
    });
  }, []);

  const toggleBgm = useCallback(() => {
    setBgmEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('ochin_doriya_bgm', next.toString());
      return next;
    });
  }, []);

  const ensureMusicPlaying = useCallback(() => {
    musicWantedRef.current = true;
    const bgm = mp3Pool.music;
    if (!bgm) return;
    if (isMuted || !bgmEnabled) {
      bgm.pause();
      return;
    }
    bgm.volume = Math.min(0.3, volume * 0.3);
    if (bgm.paused) {
      void bgm.play().catch(() => {});
    }
  }, [isMuted, bgmEnabled, volume]);

  const playSFX = useCallback(
    (type: CombatSFX) => {
      if (isMuted || volume <= 0) return;

      if (type === 'place' || type === 'rotate' || type === 'sunk' || type === 'turn' || type === 'ping') {
        playSynthSFX(type, volume);
        return;
      }

      const audio = mp3Pool[type];
      if (audio) {
        audio.volume = volume;
        audio.currentTime = 0;
        void audio.play().catch(() => {});
      }
    },
    [isMuted, volume],
  );

  // Synchronize background music volume and play/pause cleanly
  useEffect(() => {
    const bgm = mp3Pool.music;
    if (!bgm) return;

    bgm.volume = Math.min(0.3, volume * 0.3);
    if (isMuted || !bgmEnabled || !musicWantedRef.current) {
      bgm.pause();
    } else if (bgm.paused) {
      void bgm.play().catch(() => {});
    }
  }, [isMuted, bgmEnabled, volume]);

  // Pause background music when tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      const bgm = mp3Pool.music;
      if (!bgm) return;
      if (document.hidden) {
        bgm.pause();
      } else if (!isMuted && bgmEnabled && musicWantedRef.current) {
        void bgm.play().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isMuted, bgmEnabled]);

  return (
    <SoundContext.Provider
      value={{
        isMuted,
        bgmEnabled,
        volume,
        toggleMute,
        toggleBgm,
        setVolume,
        playSFX,
        ensureMusicPlaying,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error('useSound must be used within a SoundProvider');
  }
  return ctx;
}
