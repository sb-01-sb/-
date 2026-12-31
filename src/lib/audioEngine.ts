import type { AmbientTrackId, MusicSource } from '../types/site';

/**
 * Dual-mode audio engine:
 * 1) Built-in generative Web Audio API ambient soundscapes (works immediately with zero external dependencies)
 * 2) Direct HTTPS audio URL playback via HTMLAudioElement
 */
export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private noteTimer: number | null = null;
  private audioEl: HTMLAudioElement | null = null;

  private isPlaying = false;
  private volume = 0.45;
  private muted = false;
  private source: MusicSource = 'ambient';
  private trackId: AmbientTrackId = 'morning_mist';
  private customUrl = '';
  private step = 0;

  private ensureAudioContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getTargetGain(): number {
    return this.muted ? 0 : this.volume;
  }

  public setVolume(vol: number, muted: boolean): void {
    this.volume = Math.min(1, Math.max(0, vol));
    this.muted = muted;
    const target = this.getTargetGain();
    if (this.audioEl) {
      this.audioEl.volume = target;
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(target * 0.65, now, 0.06);
    }
  }

  public configure(
    source: MusicSource,
    trackId: AmbientTrackId,
    customUrl: string,
  ): void {
    const changed =
      this.source !== source ||
      this.trackId !== trackId ||
      this.customUrl !== customUrl;
    this.source = source;
    this.trackId = trackId;
    this.customUrl = customUrl.trim();
    if (changed && this.isPlaying) {
      this.stopAllInternal();
      void this.play();
    }
  }

  public async play(): Promise<{ ok: boolean; fallbackUsed: boolean }> {
    this.isPlaying = true;
    if (this.source === 'url' && this.customUrl) {
      this.stopAmbient();
      try {
        if (!this.audioEl) {
          this.audioEl = new Audio();
          this.audioEl.loop = true;
          this.audioEl.crossOrigin = 'anonymous';
        }
        if (this.audioEl.src !== this.customUrl) {
          this.audioEl.src = this.customUrl;
        }
        this.audioEl.volume = this.getTargetGain();
        await this.audioEl.play();
        return { ok: true, fallbackUsed: false };
      } catch {
        // Fallback gracefully to built-in ambient music
        this.startAmbient(this.trackId);
        return { ok: true, fallbackUsed: true };
      }
    } else {
      this.stopUrlAudio();
      this.startAmbient(this.trackId);
      return { ok: true, fallbackUsed: false };
    }
  }

  public pause(): void {
    this.isPlaying = false;
    this.stopAllInternal();
  }

  private stopUrlAudio(): void {
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  private stopAmbient(): void {
    if (this.noteTimer !== null) {
      window.clearInterval(this.noteTimer);
      this.noteTimer = null;
    }
    this.droneOscs.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    });
    this.droneOscs = [];
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      } catch {
        // already stopped
      }
      this.noiseNode = null;
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  private stopAllInternal(): void {
    this.stopAmbient();
    this.stopUrlAudio();
  }

  public destroy(): void {
    this.isPlaying = false;
    this.stopAllInternal();
    if (this.audioEl) {
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private startAmbient(trackId: AmbientTrackId): void {
    const ctx = this.ensureAudioContext();
    if (!this.masterGain) return;

    this.stopAmbient();
    this.step = 0;

    const now = ctx.currentTime;
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(
      Math.max(0.0001, this.getTargetGain() * 0.65),
      now + 1.1,
    );

    if (trackId === 'morning_mist') {
      this.startMorningMist(ctx, this.masterGain);
    } else if (trackId === 'rainy_vinyl') {
      this.startRainyVinyl(ctx, this.masterGain);
    } else {
      this.startQuietTide(ctx, this.masterGain);
    }
  }

  private triggerSoftTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    duration: number,
    peakGain: number,
    type: OscillatorType = 'sine',
    cutoff = 1400,
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;

    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.7;

    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + Math.min(0.18, duration * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(t);
    osc.stop(t + duration + 0.08);
  }

  private createFilteredNoise(
    ctx: AudioContext,
    dest: AudioNode,
    cutoff: number,
    gainValue: number,
    lfoFreq?: number,
  ): AudioBufferSourceNode {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Warm pink/brown tinted noise
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;

    const gain = ctx.createGain();
    gain.gain.value = gainValue;

    if (lfoFreq) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = lfoFreq;
      lfoGain.gain.value = cutoff * 0.48;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.droneOscs.push(lfo);
    }

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start();
    return noise;
  }

  private startMorningMist(ctx: AudioContext, dest: AudioNode): void {
    // Gentle C major 9 / F major 7 pentatonic felt piano arpeggio
    const melody = [
      261.63, 329.63, 392.0, 493.88, 523.25, 440.0, 392.0, 329.63,
      220.0, 293.66, 329.63, 392.0, 493.88, 392.0, 293.66, 246.94,
    ];
    const bass = [130.81, 174.61, 110.0, 146.83];

    const playStep = () => {
      const freq = melody[this.step % melody.length];
      this.triggerSoftTone(ctx, dest, freq, 3.8, 0.16, 'triangle', 1200);
      this.triggerSoftTone(ctx, dest, freq * 2, 2.2, 0.035, 'sine', 1600);
      if (this.step % 4 === 0) {
        const bassFreq = bass[(this.step / 4) % bass.length];
        this.triggerSoftTone(ctx, dest, bassFreq, 5.8, 0.13, 'sine', 420);
      }
      this.step += 1;
    };

    playStep();
    this.noteTimer = window.setInterval(playStep, 1650);
  }

  private startRainyVinyl(ctx: AudioContext, dest: AudioNode): void {
    // Warm rain bed + soft nostalgic lo-fi chords
    this.noiseNode = this.createFilteredNoise(ctx, dest, 680, 0.09);

    const chords = [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [146.83, 185.0, 220.0, 261.63],  // D7 warm
    ];

    const playChord = () => {
      const chord = chords[this.step % chords.length];
      chord.forEach((f, idx) => {
        window.setTimeout(() => {
          if (!this.isPlaying || !this.ctx || !this.masterGain) return;
          this.triggerSoftTone(this.ctx, this.masterGain, f, 6.2, 0.075, 'triangle', 760);
        }, idx * 140);
      });
      this.step += 1;
    };

    playChord();
    this.noteTimer = window.setInterval(playChord, 5200);
  }

  private startQuietTide(ctx: AudioContext, dest: AudioNode): void {
    // Slow breathing ocean breeze + evolving harmonic drone
    this.noiseNode = this.createFilteredNoise(ctx, dest, 540, 0.11, 0.09);

    const baseFreqs = [110, 164.81, 220, 329.63];
    baseFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.value = freq;

      filter.type = 'lowpass';
      filter.frequency.value = 500 + i * 160;

      gain.gain.value = i === 0 ? 0.08 : 0.04;

      lfo.frequency.value = 0.04 + i * 0.015;
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc.start();
      lfo.start();
      this.droneOscs.push(osc, lfo);
    });
  }
}
