import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { GameSettings, SimEvent } from '../core/types';

export type MusicMode = 'none' | 'menu' | 'gameplay';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private settings: GameSettings;
  private musicMode: MusicMode = 'none';
  private musicIntervalId: number | null = null;
  private musicStep = 0;

  private lastPulseTime = 0;
  private lastHitTime = 0;
  private lastXpTime = 0;

  public constructor(settings: GameSettings) {
    this.settings = settings;
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    if (this.effectiveMusicVolume() <= 0.001) {
      this.stopMusicLoop();
    } else if (this.musicMode !== 'none' && this.musicIntervalId === null) {
      this.startMusicLoop(this.musicMode);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        try {
          this.ctx = new AudioCtor();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.stopMusicLoop();
    if (mode !== 'none' && this.effectiveMusicVolume() > 0.001) {
      this.startMusicLoop(mode);
    }
  }

  public suspend(): void {
    this.stopMusicLoop();
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  public resume(mode: MusicMode): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.musicMode = 'none';
    this.setMusicMode(mode);
  }

  public handleEvents(events: readonly SimEvent[]): void {
    const now = performance.now();
    for (const ev of events) {
      switch (ev.type) {
        case 'pulse_fire':
          if (now - this.lastPulseTime >= 160) {
            this.lastPulseTime = now;
            this.playTone(680, 420, 0.07, 'triangle', 0.14);
          }
          break;
        case 'enemy_hit':
          if (now - this.lastHitTime >= 85) {
            this.lastHitTime = now;
            this.playTone(ev.isBoss ? 190 : 280, 140, 0.06, 'square', 0.11);
          }
          break;
        case 'enemy_death':
          this.playTone(240, 75, 0.14, 'sawtooth', 0.18);
          break;
        case 'xp_pickup':
          if (now - this.lastXpTime >= 75) {
            this.lastXpTime = now;
            this.playTone(760, 1140, 0.08, 'sine', 0.15);
          }
          break;
        case 'level_up':
          this.playChord([523.25, 659.25, 783.99, 1046.5], 0.24, 'triangle', 0.24);
          this.triggerHaptic(ImpactStyle.Medium);
          break;
        case 'player_hit':
          this.playTone(170, 62, 0.22, 'sawtooth', 0.34);
          this.triggerHaptic(ImpactStyle.Heavy);
          break;
        case 'player_dash':
          this.playTone(440, 920, 0.12, 'sine', 0.2);
          this.triggerHaptic(ImpactStyle.Light);
          break;
        case 'emergency_shield':
          this.playChord([440, 660, 880], 0.32, 'sine', 0.28);
          break;
        case 'nova_burst':
          this.playTone(540, 110, 0.26, 'sawtooth', 0.24);
          break;
        case 'boss_warning':
        case 'boss_spawn':
          this.playTone(180, 260, 0.36, 'sawtooth', 0.3);
          this.triggerHaptic(ImpactStyle.Heavy);
          break;
        case 'boss_attack':
          this.playTone(220, 130, 0.22, 'square', 0.24);
          break;
        case 'boss_defeat':
          this.playTone(260, 48, 0.5, 'sawtooth', 0.35);
          this.triggerHaptic(ImpactStyle.Heavy);
          break;
        case 'victory':
          this.playChord([523.25, 659.25, 783.99, 1046.5], 0.45, 'triangle', 0.3);
          break;
        case 'game_over':
          this.playTone(220, 65, 0.45, 'sawtooth', 0.28);
          break;
        default:
          break;
      }
    }
  }

  public dispose(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private effectiveSfxVolume(): number {
    return this.settings.masterVolume * this.settings.sfxVolume;
  }

  private effectiveMusicVolume(): number {
    return this.settings.masterVolume * this.settings.musicVolume;
  }

  private startMusicLoop(mode: MusicMode): void {
    if (typeof window === 'undefined') return;
    const tempoMs = mode === 'gameplay' ? 230 : 420;
    const notes =
      mode === 'gameplay'
        ? [110, 110, 130.81, 146.83, 110, 164.81, 146.83, 130.81]
        : [110, 130.81, 164.81, 146.83];

    this.musicIntervalId = window.setInterval(() => {
      const vol = this.effectiveMusicVolume();
      if (!this.ctx || this.ctx.state !== 'running' || vol <= 0.001) return;
      const freq = notes[this.musicStep % notes.length] ?? 110;
      this.musicStep += 1;
      this.playMusicPulse(freq, mode === 'gameplay' ? 0.16 : 0.3, vol * 0.12);
    }, tempoMs);
  }

  private stopMusicLoop(): void {
    if (this.musicIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }

  private playMusicPulse(freq: number, duration: number, gainLevel: number): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainLevel, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Safe no-op fallback
    }
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    relativeGain: number
  ): void {
    const vol = this.effectiveSfxVolume();
    if (!this.ctx || this.ctx.state !== 'running' || vol <= 0.001) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      gain.gain.setValueAtTime(vol * relativeGain, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Safe no-op fallback
    }
  }

  private playChord(
    freqs: number[],
    duration: number,
    type: OscillatorType,
    relativeGain: number
  ): void {
    freqs.forEach((f, idx) => {
      const delayMs = idx * 45;
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          this.playTone(f, f * 1.02, duration, type, relativeGain / freqs.length);
        }, delayMs);
      }
    });
  }

  private triggerHaptic(style: ImpactStyle): void {
    if (!this.settings.hapticsEnabled) return;
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style }).catch(() => {});
    }
  }
}
