import type { AudioSynth, SoundEffect } from './types';

export function createAudioSynth(initialMuted = false): AudioSynth {
  let ctx: AudioContext | null = null;
  let muted = initialMuted;

  const ensureContext = (): AudioContext | null => {
    if (muted) return null;
    try {
      if (!ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtor) return null;
        ctx = new AudioCtor();
      }
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  };

  const tone = (
    c: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number,
    delay = 0,
  ): void => {
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  };

  const play = (effect: SoundEffect): void => {
    const c = ensureContext();
    if (!c) return;

    switch (effect) {
      case 'pickup':
        tone(c, 'triangle', 520, 880, 0.11, 0.14, 0);
        tone(c, 'sine', 880, 1320, 0.14, 0.12, 0.06);
        break;
      case 'dash':
        tone(c, 'sawtooth', 320, 140, 0.14, 0.1, 0);
        tone(c, 'sine', 640, 960, 0.09, 0.07, 0.02);
        break;
      case 'jump':
        tone(c, 'sine', 240, 560, 0.15, 0.12, 0);
        break;
      case 'hit':
        tone(c, 'sawtooth', 180, 55, 0.22, 0.18, 0);
        tone(c, 'square', 110, 48, 0.18, 0.1, 0.03);
        break;
      case 'victory':
        tone(c, 'triangle', 523.25, 523.25, 0.12, 0.14, 0);
        tone(c, 'triangle', 659.25, 659.25, 0.12, 0.14, 0.1);
        tone(c, 'triangle', 783.99, 1046.5, 0.26, 0.16, 0.2);
        break;
      case 'gameover':
        tone(c, 'sawtooth', 330, 220, 0.18, 0.13, 0);
        tone(c, 'sawtooth', 220, 110, 0.3, 0.14, 0.16);
        break;
      case 'ui':
        tone(c, 'sine', 660, 820, 0.06, 0.08, 0);
        break;
    }
  };

  return {
    play,
    isMuted: () => muted,
    setMuted: (next: boolean) => {
      muted = next;
    },
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    dispose: () => {
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
