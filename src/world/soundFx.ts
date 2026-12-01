import type { InstrumentFamily, TimeOfDay, WeatherType } from '../types/game';

export type SoundVolumeLevel = 'mute' | 'low' | 'medium' | 'high';

export const SOUND_VOLUME_STORAGE_KEY = 'cantinho_sound_volume_v1';
export const RAIN_SOUND_STORAGE_KEY = 'cantinho_rain_sound_enabled_v1';

const VOLUME_MULTIPLIERS: Record<SoundVolumeLevel, number> = {
  mute: 0,
  low: 0.32,
  medium: 0.68,
  high: 1.0,
};

function loadStoredVolumeLevel(): SoundVolumeLevel {
  try {
    if (typeof window === 'undefined') return 'high';
    const raw = window.localStorage.getItem(SOUND_VOLUME_STORAGE_KEY);
    if (raw === 'mute' || raw === 'low' || raw === 'medium' || raw === 'high') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'high';
}

function loadStoredRainSoundEnabled(): boolean {
  try {
    if (typeof window === 'undefined') return true;
    const raw = window.localStorage.getItem(RAIN_SOUND_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

interface ChordCycle {
  chords: number[][];
  melody: number[];
  stepMs: number;
}

const AMBIENT_CYCLES: Record<TimeOfDay, ChordCycle> = {
  day: {
    // Cheerful Cmaj7 -> Am7 -> Fmaj7 -> G6 with C major pentatonic marimba
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melody: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
    stepMs: 560,
  },
  dusk: {
    // Warm sunset Dm7 -> G7sus4 -> Cmaj7 -> Am9
    chords: [
      [293.66, 349.23, 440.0, 523.25],
      [196.0, 261.63, 293.66, 349.23],
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 493.88],
    ],
    melody: [440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
    stepMs: 650,
  },
  night: {
    // Calm nocturnal Am7 -> Fmaj7 -> Dm7 -> Em7 with gentle lower piano/celesta
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 174.61, 220.0, 261.63],
      [164.81, 196.0, 246.94, 293.66],
    ],
    melody: [392.0, 440.0, 493.88, 523.25, 659.25],
    stepMs: 780,
  },
};

class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private volumeLevel: SoundVolumeLevel = loadStoredVolumeLevel();
  private lastNonMuteVolume: Exclude<SoundVolumeLevel, 'mute'> =
    this.volumeLevel === 'mute' ? 'medium' : this.volumeLevel;
  private muted = this.volumeLevel === 'mute';
  private unlocked = false;
  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherType = 'sunny';
  private rainSoundEnabled = loadStoredRainSoundEnabled();
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientTimerId: number | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainHighpass: BiquadFilterNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainNoiseBuffer: AudioBuffer | null = null;
  private rainDropTimerId: number | null = null;
  private rainStopTimerId: number | null = null;
  private stepIndex = 0;
  private lastNoteIdx = 1;

  private getVolumeMultiplier(): number {
    return VOLUME_MULTIPLIERS[this.volumeLevel] ?? 1;
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
  }

  public setWeather(weather: WeatherType): void {
    this.weather = weather;
    this.syncRainAudio();
  }

  public isRainSoundEnabled(): boolean {
    return this.rainSoundEnabled;
  }

  public setRainSoundEnabled(enabled: boolean): void {
    this.rainSoundEnabled = Boolean(enabled);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(RAIN_SOUND_STORAGE_KEY, this.rainSoundEnabled ? '1' : '0');
      }
    } catch {
      // Ignore storage errors
    }
    this.syncRainAudio();
  }

  public setVolumeLevel(level: SoundVolumeLevel): void {
    this.volumeLevel = level;
    if (level !== 'mute') {
      this.lastNonMuteVolume = level;
    }
    this.muted = level === 'mute';
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SOUND_VOLUME_STORAGE_KEY, level);
      }
    } catch {
      // Ignore storage errors
    }
    if (this.ctx && this.ambientGain) {
      const target = this.muted ? 0 : 0.42 * this.getVolumeMultiplier();
      this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    if (this.ctx && this.rainGain && this.shouldPlayRain()) {
      this.rainGain.gain.setTargetAtTime(0.042 * this.getVolumeMultiplier(), this.ctx.currentTime, 0.12);
    }
    if (this.muted) {
      this.stopAmbientLoop();
    } else if (this.unlocked) {
      this.startAmbientLoop();
    }
    this.syncRainAudio();
  }

  public getVolumeLevel(): SoundVolumeLevel {
    return this.volumeLevel;
  }

  public setMuted(muted: boolean): void {
    if (muted) {
      this.setVolumeLevel('mute');
    } else {
      this.setVolumeLevel(this.lastNonMuteVolume || 'medium');
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (!this.ambientGain || !this.ambientFilter) {
      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.value = 1050;
      this.ambientFilter.Q.value = 0.7;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.muted ? 0 : 0.42 * this.getVolumeMultiplier();

      this.ambientFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    this.unlocked = true;
    const ctx = this.ensureAudioGraph();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore resume restrictions before interaction
      });
    }
    if (!this.muted) {
      this.startAmbientLoop();
    }
    this.syncRainAudio();
  }

  private getContext(): AudioContext | null {
    if (this.muted || !this.unlocked || typeof window === 'undefined') return null;
    const ctx = this.ensureAudioGraph();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore resume errors
      });
    }
    return ctx;
  }

  private playAmbientPad(chord: number[], durationSec: number): void {
    const ctx = this.getContext();
    if (!ctx || !this.ambientFilter) return;

    const now = ctx.currentTime;
    const vol = this.timeOfDay === 'night' ? 0.016 : 0.02;

    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(this.ambientFilter);

      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    }
  }

  private playAmbientMarimba(freq: number, durationSec: number): void {
    const ctx = this.getContext();
    if (!ctx || !this.ambientFilter) return;

    const now = ctx.currentTime;
    const oscMain = ctx.createOscillator();
    const oscSoft = ctx.createOscillator();
    const gain = ctx.createGain();

    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, now);

    // Subtle marimba overtone an octave up for warm wooden bell shimmer
    oscSoft.type = 'triangle';
    oscSoft.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    const peakVol = this.timeOfDay === 'night' ? 0.024 : 0.032;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakVol, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    oscMain.connect(gain);
    oscSoft.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ambientFilter);

    oscMain.start(now);
    oscSoft.start(now);
    oscMain.stop(now + durationSec + 0.04);
    oscSoft.stop(now + durationSec + 0.04);
  }

  private scheduleAmbientStep = (): void => {
    this.ambientTimerId = null;
    if (
      this.muted ||
      !this.unlocked ||
      typeof document === 'undefined' ||
      document.visibilityState === 'hidden'
    ) {
      return;
    }

    const ctx = this.getContext();
    if (!ctx) return;

    if (ctx.state !== 'running') {
      this.ambientTimerId = window.setTimeout(this.scheduleAmbientStep, 500);
      return;
    }

    const cycle = AMBIENT_CYCLES[this.timeOfDay];
    const barBeat = this.stepIndex % 8;
    const chordIdx = Math.floor(this.stepIndex / 8) % cycle.chords.length;

    if (barBeat === 0) {
      const chordDur = (cycle.stepMs * 7.6) / 1000;
      this.playAmbientPad(cycle.chords[chordIdx], chordDur);
    }

    // Play delicate marimba/piano notes on soothing lo-fi beats with organic rests
    const activeBeats = this.timeOfDay === 'night' ? [0, 2, 5] : [0, 2, 3, 5, 6];
    if (activeBeats.includes(barBeat) && Math.random() < (this.timeOfDay === 'night' ? 0.72 : 0.85)) {
      const scale = cycle.melody;
      const stepMove = Math.floor(Math.random() * 3) - 1; // -1, 0, +1 for smooth stepwise melody
      const nextIdx = Math.max(0, Math.min(scale.length - 1, this.lastNoteIdx + stepMove));
      this.lastNoteIdx = nextIdx;
      const noteDur = this.timeOfDay === 'night' ? 1.15 : 0.75;
      this.playAmbientMarimba(scale[nextIdx], noteDur);
    }

    this.stepIndex = (this.stepIndex + 1) % (cycle.chords.length * 8);

    // Reschedule using current timeOfDay's tempo
    this.ambientTimerId = window.setTimeout(this.scheduleAmbientStep, cycle.stepMs);
  };

  private shouldPlayRain(): boolean {
    return (
      !this.muted &&
      this.unlocked &&
      this.rainSoundEnabled &&
      this.weather === 'rainy' &&
      typeof document !== 'undefined' &&
      document.visibilityState !== 'hidden'
    );
  }

  private createSoftRainNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const durationSec = 4;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Warm pink/brown-smoothed rain texture with zero harsh high-frequency hiss
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.945 * b2 + white * 0.045;
      const pink = (b0 + b1 + b2 + white * 0.02) * 0.55;
      smooth = smooth * 0.62 + pink * 0.38;
      // Gentle slow rain swell modulation across the 4s loop
      const swell = 0.92 + 0.08 * Math.sin((2 * Math.PI * i) / length);
      data[i] = Math.max(-0.9, Math.min(0.9, smooth * swell * 1.4));
    }

    // Crossfade buffer boundaries (250ms) so the loop is completely seamless
    const fadeSamples = Math.floor(ctx.sampleRate * 0.25);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const endIdx = length - fadeSamples + i;
      const blended = data[i] * t + data[endIdx] * (1 - t);
      data[i] = blended;
      data[endIdx] = blended;
    }

    return buffer;
  }

  private scheduleSoftRainDrop = (): void => {
    this.rainDropTimerId = null;
    if (!this.shouldPlayRain()) return;
    const ctx = this.getContext();
    if (!ctx || !this.rainFilter) return;

    if (ctx.state === 'running') {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const baseFreq = 460 + Math.random() * 320;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.09);

      const dropPeak = 0.0045 * this.getVolumeMultiplier();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, dropPeak), now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.rainFilter);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    const nextDelay = 620 + Math.floor(Math.random() * 980);
    this.rainDropTimerId = window.setTimeout(this.scheduleSoftRainDrop, nextDelay);
  };

  private stopRainNodesImmediate(): void {
    if (this.rainDropTimerId !== null) {
      window.clearTimeout(this.rainDropTimerId);
      this.rainDropTimerId = null;
    }
    if (this.rainSource) {
      try {
        this.rainSource.stop();
      } catch {
        // Ignore already stopped source
      }
      try {
        this.rainSource.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.rainSource = null;
    }
  }

  private syncRainAudio(): void {
    if (typeof window === 'undefined') return;
    if (this.rainStopTimerId !== null) {
      window.clearTimeout(this.rainStopTimerId);
      this.rainStopTimerId = null;
    }

    if (!this.shouldPlayRain()) {
      if (this.rainDropTimerId !== null) {
        window.clearTimeout(this.rainDropTimerId);
        this.rainDropTimerId = null;
      }
      if (this.ctx && this.rainGain && this.rainSource) {
        const now = this.ctx.currentTime;
        this.rainGain.gain.setTargetAtTime(0, now, 0.18);
        this.rainStopTimerId = window.setTimeout(() => {
          this.rainStopTimerId = null;
          if (!this.shouldPlayRain()) {
            this.stopRainNodesImmediate();
          }
        }, 700);
      } else {
        this.stopRainNodesImmediate();
      }
      return;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore resume restrictions
      });
    }

    if (!this.rainHighpass || !this.rainFilter || !this.rainGain) {
      this.rainHighpass = ctx.createBiquadFilter();
      this.rainHighpass.type = 'highpass';
      this.rainHighpass.frequency.value = 120;
      this.rainHighpass.Q.value = 0.5;

      this.rainFilter = ctx.createBiquadFilter();
      this.rainFilter.type = 'lowpass';
      this.rainFilter.frequency.value = 660;
      this.rainFilter.Q.value = 0.55;

      this.rainGain = ctx.createGain();
      this.rainGain.gain.value = 0;

      this.rainHighpass.connect(this.rainFilter);
      this.rainFilter.connect(this.rainGain);
      this.rainGain.connect(ctx.destination);
    }

    if (!this.rainNoiseBuffer) {
      this.rainNoiseBuffer = this.createSoftRainNoiseBuffer(ctx);
    }

    if (!this.rainSource) {
      const source = ctx.createBufferSource();
      source.buffer = this.rainNoiseBuffer;
      source.loop = true;
      source.connect(this.rainHighpass);
      source.start(ctx.currentTime);
      this.rainSource = source;
    }

    const targetGain = 0.042 * this.getVolumeMultiplier();
    this.rainGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.45);

    if (this.rainDropTimerId === null) {
      this.rainDropTimerId = window.setTimeout(this.scheduleSoftRainDrop, 700);
    }
  }

  public resumeIfUnlocked(): void {
    if (!this.unlocked || this.muted) {
      this.syncRainAudio();
      return;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore resume errors
      });
    }
    this.startAmbientLoop();
    this.syncRainAudio();
  }

  private startAmbientLoop(): void {
    if (typeof window === 'undefined' || this.ambientTimerId !== null) return;
    const cycle = AMBIENT_CYCLES[this.timeOfDay];
    this.ambientTimerId = window.setTimeout(this.scheduleAmbientStep, Math.min(400, cycle.stepMs));
  }

  private stopAmbientLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.ambientTimerId !== null) {
      window.clearTimeout(this.ambientTimerId);
      this.ambientTimerId = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    slideToFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }

    const scaledVol = volume * this.getVolumeMultiplier();
    if (scaledVol <= 0.0005) return;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, scaledVol), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  /** Animal Crossing-inspired melodic voice blips */
  public playPetVoice(mood: 'happy' | 'grumpy' | 'thought' = 'happy', count = 3): void {
    const ctx = this.getContext();
    if (!ctx) return;

    if (mood === 'grumpy') {
      const notes = [210, 185, 165];
      const steps = Math.min(3, Math.max(2, count));
      for (let i = 0; i < steps; i++) {
        const base = notes[i % notes.length] + (Math.random() * 14 - 7);
        this.playTone(base, 0.055, 'triangle', 0.055, i * 0.075, base * 0.88);
      }
      return;
    }

    if (mood === 'thought') {
      const softNotes = [523.25, 587.33, 659.25];
      const steps = Math.min(2, Math.max(1, count));
      for (let i = 0; i < steps; i++) {
        const f = softNotes[Math.floor(Math.random() * softNotes.length)];
        this.playTone(f, 0.06, 'sine', 0.032, i * 0.085, f * 1.06);
      }
      return;
    }

    // Happy / expressive pentatonic blips
    const happyScale = [523.25, 587.33, 659.25, 783.99, 880];
    const steps = Math.min(5, Math.max(2, count));
    for (let i = 0; i < steps; i++) {
      const f = happyScale[Math.floor(Math.random() * happyScale.length)];
      const pitchShift = 1 + (Math.random() * 0.08 - 0.04);
      this.playTone(f * pitchShift, 0.058, 'triangle', 0.048, i * 0.068, f * 1.12);
    }
  }

  /** Soft purr + warm chime when petting */
  public playPetPurr(): void {
    this.playTone(138, 0.24, 'triangle', 0.05, 0, 156);
    this.playTone(207, 0.22, 'sine', 0.035, 0.03, 224);
    this.playTone(659.25, 0.11, 'sine', 0.045, 0.05, 880);
  }

  /** Cheerful 3-note chime when praising / giving attention */
  public playCheer(): void {
    this.playTone(523.25, 0.09, 'triangle', 0.065, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.065, 0.07);
    this.playTone(783.99, 0.14, 'sine', 0.07, 0.14, 987.77);
  }

  public playPlace(): void {
    this.playTone(340, 0.11, 'triangle', 0.09, 0, 520);
  }

  public playRemove(): void {
    this.playTone(380, 0.12, 'triangle', 0.07, 0, 210);
  }

  public playRefill(): void {
    this.playTone(523.25, 0.12, 'sine', 0.07, 0);
    this.playTone(659.25, 0.14, 'sine', 0.07, 0.07);
    this.playTone(783.99, 0.18, 'sine', 0.07, 0.14);
  }

  /** Cozy munch/chew blips */
  public playEat(): void {
    this.playTone(290, 0.065, 'triangle', 0.065, 0, 420);
    this.playTone(340, 0.065, 'triangle', 0.065, 0.1, 480);
    this.playTone(310, 0.075, 'sine', 0.06, 0.2, 520);
  }

  public playArtworkReady(): void {
    this.playTone(523.25, 0.16, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.08, 0.1);
    this.playTone(783.99, 0.18, 'triangle', 0.08, 0.2);
    this.playTone(1046.5, 0.34, 'sine', 0.09, 0.3);
  }

  public playDiscovery(): void {
    this.playTone(587.33, 0.12, 'sine', 0.07, 0);
    this.playTone(880, 0.22, 'triangle', 0.08, 0.09);
  }

  /** Funny dramatic alert when caught peeking in diary or sus PC */
  public playCaught(): void {
    this.playTone(620, 0.09, 'sawtooth', 0.055, 0, 320);
    this.playTone(460, 0.1, 'sawtooth', 0.055, 0.09, 240);
    this.playTone(330, 0.19, 'triangle', 0.07, 0.19, 175);
  }

  public playChatReply(): void {
    this.playPetVoice('happy', 4);
  }

  public playCoin(): void {
    this.playTone(987.77, 0.08, 'triangle', 0.07, 0);
    this.playTone(1318.51, 0.15, 'triangle', 0.08, 0.065, 1567.98);
  }

  /** Refreshing water splash drops */
  public playWater(): void {
    this.playTone(460, 0.09, 'sine', 0.06, 0, 820);
    this.playTone(620, 0.11, 'sine', 0.055, 0.07, 1080);
    this.playTone(520, 0.08, 'sine', 0.045, 0.15, 760);
  }

  public playKick(): void {
    this.playTone(175, 0.095, 'triangle', 0.11, 0, 68);
  }

  /** Crisp goalkeeper save deflection */
  public playSave(): void {
    this.playTone(280, 0.07, 'triangle', 0.075, 0, 520);
    this.playTone(640, 0.11, 'sine', 0.06, 0.05, 480);
  }

  /** Upbeat goal fanfare */
  public playGoal(): void {
    this.playTone(523.25, 0.09, 'triangle', 0.075, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.075, 0.075);
    this.playTone(783.99, 0.16, 'triangle', 0.08, 0.15);
  }

  public playStartle(): void {
    this.playCaught();
  }

  /** Acoustic guitar / Simon memory note */
  public playSimonNote(freq: number, isError = false): void {
    if (isError) {
      this.playTone(155, 0.24, 'sawtooth', 0.065, 0, 110);
      return;
    }
    this.playTone(freq, 0.34, 'triangle', 0.085, 0);
    this.playTone(freq * 2, 0.22, 'sine', 0.028, 0.01);
  }

  public playSplash(): void {
    this.playWater();
  }

  public playReelTick(): void {
    this.playTone(720, 0.025, 'triangle', 0.032, 0, 860);
  }

  public playBasketballSwish(): void {
    this.playTone(440, 0.08, 'sine', 0.06, 0, 880);
    this.playTone(659.25, 0.14, 'triangle', 0.075, 0.06, 987.77);
  }

  public playRimBounce(): void {
    this.playTone(220, 0.09, 'triangle', 0.075, 0, 150);
    this.playTone(185, 0.08, 'sine', 0.05, 0.08, 130);
  }

  public playArcadeFlap(): void {
    this.playTone(360, 0.075, 'triangle', 0.065, 0, 580);
  }

  public playArcadePoint(): void {
    this.playTone(783.99, 0.07, 'triangle', 0.06, 0);
    this.playTone(1046.5, 0.12, 'triangle', 0.07, 0.055);
  }

  /** Continuous soothing shower spray or bubbling tub water via filtered noise + bubbles */
  public playBathWater(mode: 'shower' | 'tub' = 'shower'): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const duration = mode === 'shower' ? 0.65 : 0.55;
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = mode === 'shower' ? 'bandpass' : 'lowpass';
      filter.frequency.value = mode === 'shower' ? 1900 : 720;
      filter.Q.value = mode === 'shower' ? 0.9 : 1.4;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const bathPeak = (mode === 'shower' ? 0.036 : 0.028) * this.getVolumeMultiplier();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, bathPeak), now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + duration + 0.02);
    } catch {
      // Fallback tones if buffer creation fails
    }

    if (mode === 'tub') {
      this.playTone(380, 0.08, 'sine', 0.04, 0.04, 720);
      this.playTone(520, 0.09, 'sine', 0.035, 0.18, 920);
    } else {
      this.playTone(640, 0.06, 'sine', 0.025, 0.05, 880);
    }
  }

  public playWishComplete(): void {
    this.playTone(587.33, 0.09, 'triangle', 0.065, 0);
    this.playTone(783.99, 0.09, 'triangle', 0.07, 0.07);
    this.playTone(1046.5, 0.16, 'sine', 0.08, 0.14, 1174.66);
  }

  public playPromotion(): void {
    this.playTone(523.25, 0.11, 'triangle', 0.075, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.075, 0.09);
    this.playTone(783.99, 0.12, 'triangle', 0.08, 0.18);
    this.playTone(1046.5, 0.28, 'sine', 0.09, 0.28);
  }

  public playRepairSuccess(): void {
    this.playTone(420, 0.06, 'triangle', 0.07, 0, 560);
    this.playTone(540, 0.07, 'triangle', 0.07, 0.08, 720);
    this.playTone(880, 0.15, 'sine', 0.075, 0.17);
  }

  public playRepairFail(): void {
    this.playTone(260, 0.08, 'sawtooth', 0.055, 0, 140);
    this.playTone(180, 0.16, 'sawtooth', 0.05, 0.09, 95);
  }

  public playBillAlert(): void {
    this.playTone(440, 0.12, 'triangle', 0.06, 0);
    this.playTone(349.23, 0.18, 'triangle', 0.06, 0.11);
  }

  public playSkillLevelUp(): void {
    this.playTone(523.25, 0.09, 'triangle', 0.075, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.075, 0.08);
    this.playTone(783.99, 0.1, 'triangle', 0.08, 0.16);
    this.playTone(1046.5, 0.24, 'sine', 0.09, 0.25, 1174.66);
  }

  public playCookHit(stage: number): void {
    const notes = [523.25, 659.25, 783.99];
    const freq = notes[Math.min(notes.length - 1, Math.max(0, stage))];
    this.playTone(freq, 0.12, 'triangle', 0.075, 0, freq * 1.15);
  }

  public playCookMiss(): void {
    this.playTone(240, 0.12, 'sawtooth', 0.055, 0, 145);
  }

  public playCookComplete(excellent: boolean): void {
    if (excellent) {
      this.playTone(587.33, 0.09, 'triangle', 0.075, 0);
      this.playTone(783.99, 0.1, 'triangle', 0.075, 0.08);
      this.playTone(1046.5, 0.22, 'sine', 0.085, 0.16);
    } else {
      this.playTone(440, 0.1, 'triangle', 0.06, 0);
      this.playTone(523.25, 0.14, 'sine', 0.06, 0.09);
    }
  }

  public playPhoneRing(): void {
    // Classic twin-bell rotary telephone ring
    for (let i = 0; i < 6; i++) {
      this.playTone(880, 0.045, 'triangle', 0.055, i * 0.055, 960);
      this.playTone(1174, 0.04, 'sine', 0.04, i * 0.055 + 0.02, 1080);
    }
  }

  public playToiletFlush(): void {
    this.playBathWater('shower');
    this.playTone(290, 0.18, 'sine', 0.045, 0.05, 160);
  }

  public playCleanScrub(): void {
    this.playTone(520, 0.045, 'triangle', 0.045, 0, 680);
  }

  public playTvZap(): void {
    this.playTone(390, 0.06, 'sine', 0.05, 0, 520);
    this.playTone(620, 0.08, 'triangle', 0.045, 0.06);
  }

  /** Crisp inside-to-outside double glass tap ("tok-tok") for ~3-minute idle screen knock */
  public playGlassKnock(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const volMult = this.getVolumeMultiplier();
    if (volMult <= 0) return;

    const now = ctx.currentTime;
    const taps = [
      { delay: 0, baseFreq: 860, overtoneFreq: 1740, bodyFreq: 260, peak: 0.14 },
      { delay: 0.175, baseFreq: 930, overtoneFreq: 1890, bodyFreq: 285, peak: 0.155 },
    ];

    for (const tap of taps) {
      const t0 = now + tap.delay;

      // Hollow glass resonance transient
      const oscGlass = ctx.createOscillator();
      const gainGlass = ctx.createGain();
      oscGlass.type = 'sine';
      oscGlass.frequency.setValueAtTime(tap.baseFreq, t0);
      oscGlass.frequency.exponentialRampToValueAtTime(tap.baseFreq * 0.48, t0 + 0.055);
      gainGlass.gain.setValueAtTime(0.0001, t0);
      gainGlass.gain.linearRampToValueAtTime(tap.peak * volMult, t0 + 0.004);
      gainGlass.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
      oscGlass.connect(gainGlass);
      gainGlass.connect(ctx.destination);
      oscGlass.start(t0);
      oscGlass.stop(t0 + 0.075);

      // Crisp upper glass ping
      const oscPing = ctx.createOscillator();
      const gainPing = ctx.createGain();
      oscPing.type = 'triangle';
      oscPing.frequency.setValueAtTime(tap.overtoneFreq, t0);
      oscPing.frequency.exponentialRampToValueAtTime(tap.overtoneFreq * 0.56, t0 + 0.032);
      gainPing.gain.setValueAtTime(0.0001, t0);
      gainPing.gain.linearRampToValueAtTime(tap.peak * 0.55 * volMult, t0 + 0.002);
      gainPing.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.038);
      oscPing.connect(gainPing);
      gainPing.connect(ctx.destination);
      oscPing.start(t0);
      oscPing.stop(t0 + 0.045);

      // Low-mid thud of tapping from behind the screen
      const oscBody = ctx.createOscillator();
      const gainBody = ctx.createGain();
      oscBody.type = 'sine';
      oscBody.frequency.setValueAtTime(tap.bodyFreq, t0);
      oscBody.frequency.exponentialRampToValueAtTime(115, t0 + 0.045);
      gainBody.gain.setValueAtTime(0.0001, t0);
      gainBody.gain.linearRampToValueAtTime(tap.peak * 0.75 * volMult, t0 + 0.003);
      gainBody.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      oscBody.connect(gainBody);
      gainBody.connect(ctx.destination);
      oscBody.start(t0);
      oscBody.stop(t0 + 0.065);
    }
  }

  /** Expressive vocal attention cue without glass knock for fourth-wall/reactive approaches */
  public playReactiveApproachChime(tone: 'funny' | 'serious' | 'grumpy'): void {
    if (tone === 'grumpy') {
      this.playPetVoice('grumpy', 3);
      this.playTone(260, 0.09, 'triangle', 0.045, 0.05, 180);
      return;
    }
    if (tone === 'serious') {
      this.playPetVoice('thought', 2);
      this.playTone(440, 0.08, 'sine', 0.04, 0.06, 523.25);
      return;
    }
    this.playPetVoice('happy', 3);
  }

  /**
   * Evolving Instrument Web Audio Synth:
   * - Levels 1-2: slightly detuned / uneven timing notes
   * - Levels 3-5: clean, in-tune chords & hits
   * - Levels 6+: lush harmonious arpeggiated melodies & tight drum grooves
   */
  public playInstrumentNote(
    family: InstrumentFamily,
    musicLevel: number,
    laneIndex: number,
    isHit = true
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    if (!isHit) {
      this.playTone(135, 0.16, 'sawtooth', 0.045, 0, 98);
      return;
    }

    const lvl = Math.max(1, Math.floor(musicLevel));
    const lane = Math.max(0, Math.min(3, laneIndex));
    const chordRoots = [261.63, 293.66, 329.63, 392.0]; // C4, D4, E4, G4
    const root = chordRoots[lane];

    // Level 1-2: noticeable detune and slight timing wobble
    const detuneRatio = lvl <= 2 ? 1 + (Math.random() * 0.085 - 0.042) : 1;
    const timingJitter = lvl <= 2 ? Math.random() * 0.032 : 0;

    if (family === 'drums') {
      const volMult = this.getVolumeMultiplier();
      if (volMult <= 0) return;

      if (lane === 0) {
        // Kick / Bumbo
        this.playTone(125 * detuneRatio, 0.16, 'sine', 0.12, timingJitter, 48);
      } else if (lane === 1 || lane === 2) {
        // Snare / Tom with crisp filtered noise
        this.playTone(
          (lane === 1 ? 210 : 285) * detuneRatio,
          0.11,
          'triangle',
          0.08,
          timingJitter,
          120
        );
        try {
          const dur = 0.09;
          const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'highpass';
          bp.frequency.value = lane === 1 ? 1400 : 2600;
          const g = ctx.createGain();
          const t0 = ctx.currentTime + timingJitter;
          g.gain.setValueAtTime(0.055 * volMult, t0);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
          src.connect(bp);
          bp.connect(g);
          g.connect(ctx.destination);
          src.start(t0);
          src.stop(t0 + dur + 0.01);
        } catch {
          // Ignore noise buffer error
        }
      } else {
        // Ride / Crash cymbal shimmer
        this.playTone(880 * detuneRatio, 0.14, 'triangle', 0.05, timingJitter, 1320);
      }

      if (lvl >= 6) {
        // Harmonious groove sub-hit
        this.playTone(root * 0.5, 0.12, 'sine', 0.045, 0.045);
      }
      return;
    }

    const oscType: OscillatorType = family === 'keyboard' ? 'sine' : 'triangle';

    if (lvl <= 2) {
      // Beginner: single detuned note with tiny overtone buzz
      this.playTone(root * detuneRatio, 0.28, oscType, 0.08, timingJitter, root * detuneRatio * 0.985);
      if (family === 'guitar') {
        this.playTone(root * detuneRatio * 1.5, 0.14, 'triangle', 0.025, timingJitter + 0.02);
      }
      return;
    }

    if (lvl <= 5) {
      // Intermediate: clean triad chord
      const third = root * 1.2599;
      const fifth = root * 1.4983;
      this.playTone(root, 0.34, oscType, 0.068, 0);
      this.playTone(third, 0.32, oscType, 0.052, 0.015);
      this.playTone(fifth, 0.32, 'sine', 0.045, 0.028);
      return;
    }

    // Level 6+: warm harmonious chord + melodic upper fifth/octave flourish
    const third = root * 1.2599;
    const fifth = root * 1.4983;
    const seventh = root * 1.8877;
    this.playTone(root, 0.42, oscType, 0.072, 0);
    this.playTone(third, 0.38, oscType, 0.054, 0.02);
    this.playTone(fifth, 0.38, 'sine', 0.052, 0.04);
    this.playTone(seventh, 0.34, 'sine', 0.036, 0.065);
    this.playTone(root * 2, 0.28, 'triangle', 0.038, 0.095);
  }

  public playInstrumentAutonomousPhrase(
    family: InstrumentFamily,
    musicLevel: number
  ): void {
    const lvl = Math.max(1, Math.floor(musicLevel));
    const stepIdx = Math.floor(Math.random() * 4);
    if (lvl <= 2) {
      this.playInstrumentNote(family, lvl, stepIdx, true);
      window.setTimeout(() => this.playInstrumentNote(family, lvl, (stepIdx + 1) % 4, true), 310);
      return;
    }
    if (lvl <= 5) {
      this.playInstrumentNote(family, lvl, stepIdx, true);
      window.setTimeout(() => this.playInstrumentNote(family, lvl, (stepIdx + 2) % 4, true), 260);
      return;
    }
    // Level 6+: smooth 3-step musical phrase
    this.playInstrumentNote(family, lvl, 0, true);
    window.setTimeout(() => this.playInstrumentNote(family, lvl, 2, true), 220);
    window.setTimeout(() => this.playInstrumentNote(family, lvl, 3, true), 440);
  }

  public playAchievementUnlock(): void {
    this.playTone(587.33, 0.1, 'triangle', 0.075, 0);
    this.playTone(739.99, 0.1, 'triangle', 0.075, 0.08);
    this.playTone(880.0, 0.12, 'triangle', 0.08, 0.16);
    this.playTone(1174.66, 0.28, 'sine', 0.09, 0.24);
  }
}

export const soundFx = new CozySoundEngine();
