import type { SoundPack } from '../types';

/**
 * Zero-latency procedural Web Audio API sound synthesizer.
 * Never autoplays before user gesture. Cleans up nodes automatically.
 */
class SoundEngineImpl {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientNodes: { osc1: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private errorEnabled = true;
  private volume = 0.65;
  private pack: SoundPack = 'mechanical';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;
        this.masterGain.connect(this.ctx.destination);
        this.buildNoiseBuffer();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public configure(opts: {
    enabled?: boolean;
    errorEnabled?: boolean;
    volume?: number; // 0..100
    pack?: SoundPack;
  }): void {
    if (opts.enabled !== undefined) this.enabled = opts.enabled;
    if (opts.errorEnabled !== undefined) this.errorEnabled = opts.errorEnabled;
    if (opts.volume !== undefined) {
      this.volume = Math.max(0, Math.min(1, opts.volume / 100));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.015);
      }
    }
    if (opts.pack !== undefined) this.pack = opts.pack;
  }

  public playKeypress(): void {
    if (!this.enabled || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    switch (this.pack) {
      case 'mechanical': {
        // Tactile switch click + hollow keycap thock
        if (this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(2400 * jitter, now);
          filter.Q.setValueAtTime(2.5, now);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.32, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
          src.connect(filter).connect(g).connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.03);
        }
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(195 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.045);
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.055);
        break;
      }
      case 'typewriter': {
        if (this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(1600 * jitter, now);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.42, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
          src.connect(filter).connect(g).connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.045);
        }
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(620 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.025);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
        osc.connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.03);
        break;
      }
      case 'soft': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.04);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
      }
      case 'bubble': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(680 * jitter, now + 0.055);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        osc.connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.07);
        break;
      }
      case 'laser': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1180 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.065);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2800, now);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(filter).connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.075);
        break;
      }
      case 'electric': {
        if (this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(4200 * jitter, now);
          filter.Q.setValueAtTime(5, now);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.26, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
          src.connect(filter).connect(g).connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.04);
        }
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.03);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.04);
        break;
      }
      case 'digital': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(760 * jitter, now);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
        osc.connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.035);
        break;
      }
    }
  }

  public playError(): void {
    if (!this.enabled || !this.errorEnabled || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.linearRampToValueAtTime(98, now + 0.11);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(filter).connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.125);
  }

  public playWordDestroy(combo = 1): void {
    if (!this.enabled || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(1.5, 1 + combo * 0.015);

    // Subtle crystalline shimmer + airy shatter noise
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800 * pitchBoost, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      src.connect(filter).connect(g).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.18);
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360 * pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(640 * pitchBoost, now + 0.08);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playComboMilestone(): void {
    if (!this.enabled || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g).connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playDragonAttack(powered = false): void {
    if (!this.enabled || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Soft filtered plasma whoosh
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(powered ? 980 : 680, now);
      filter.frequency.exponentialRampToValueAtTime(powered ? 2400 : 1500, now + 0.09);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.2);
      filter.Q.setValueAtTime(2.2, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(powered ? 0.22 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      src.connect(filter).connect(g).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.22);
    }

    // Resonant energy chirp
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(powered ? 520 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    g.gain.setValueAtTime(powered ? 0.13 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playBossDamage(critical = false): void {
    if (!this.enabled || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = critical ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(critical ? 240 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (critical ? 0.28 : 0.18));
    g.gain.setValueAtTime(critical ? 0.28 : 0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (critical ? 0.3 : 0.2));
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playPersonalBest(): void {
    if (!this.enabled || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g).connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public setAmbient(active: boolean): void {
    if (!active) {
      if (this.ambientNodes && this.ctx) {
        const { osc1, osc2, gain } = this.ambientNodes;
        gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
        setTimeout(() => {
          try {
            osc1.stop();
            osc2.stop();
          } catch {}
        }, 400);
        this.ambientNodes = null;
      }
      return;
    }
    if (this.ambientNodes || !this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 110;
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 164.81;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(this.masterGain);
    osc1.start();
    osc2.start();
    gain.gain.setTargetAtTime(0.045, ctx.currentTime, 0.6);
    this.ambientNodes = { osc1, osc2, gain };
  }
}

export const soundEngine = new SoundEngineImpl();
