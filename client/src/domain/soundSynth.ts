/**
 * Lightweight Web Audio synthesizer for crisp nautical/tactical UI SFX
 * complementing the existing .mp3 combat audio assets.
 */

type SynthEffect = 'place' | 'rotate' | 'sunk' | 'turn' | 'ping';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSynthSFX(effect: SynthEffect, masterVolume = 0.6): void {
  const ctx = getAudioContext();
  if (!ctx || masterVolume <= 0) return;

  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);

  if (effect === 'place') {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    gain.gain.setValueAtTime(0.22 * masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.12);
    return;
  }

  if (effect === 'rotate') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.06);
    gain.gain.setValueAtTime(0.12 * masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.08);
    return;
  }

  if (effect === 'ping' || effect === 'turn') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = effect === 'turn' ? 660 : 880;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.16);
    gain.gain.setValueAtTime(0.14 * masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.34);
    return;
  }

  if (effect === 'sunk') {
    // Deep resonant naval bell + low sub-drop
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sine';

    osc1.frequency.setValueAtTime(140, now);
    osc1.frequency.exponentialRampToValueAtTime(42, now + 0.65);

    osc2.frequency.setValueAtTime(520, now);
    osc2.frequency.exponentialRampToValueAtTime(260, now + 0.5);

    gain.gain.setValueAtTime(0.28 * masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    osc1.connect(gain);
    osc2.connect(gain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.75);
    osc2.stop(now + 0.55);
  }
}
