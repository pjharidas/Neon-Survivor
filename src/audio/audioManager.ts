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
          if (now - this.lastPulseTime >= 130) {
            this.lastPulseTime = now;
            this.playTone(720, 420, 0.065, 'triangle', 0.14);
          }
          break;
        case 'enemy_hit':
          if (now - this.lastHitTime >= 70) {
            this.lastHitTime = now;
            this.playTone(ev.isBoss ? 190 : 300, 140, 0.06, 'square', 0.12);
          }
          break;
        case 'damage_number':
          if (ev.isCrit) {
            this.playTone(980, 1380, 0.08, 'triangle', 0.16);
          }
          break;
        case 'enemy_death':
          this.playTone(ev.isElite ? 320 : 240, 72, 0.15, 'sawtooth', 0.2);
          break;
        case 'xp_pickup':
          if (now - this.lastXpTime >= 65) {
            this.lastXpTime = now;
            this.playTone(800, 1220, 0.075, 'sine', 0.15);
          }
          break;
        case 'pickup_collect':
          this.playChord([587.33, 880, 1174.66], 0.18, 'triangle', 0.24);
          this.triggerHaptic(ImpactStyle.Light);
          break;
        case 'pickup_destroyed':
          this.playTone(210, 65, 0.18, 'sawtooth', 0.22);
          break;
        case 'shield_break':
          this.playTone(620, 160, 0.22, 'sawtooth', 0.28);
          this.triggerHaptic(ImpactStyle.Medium);
          break;
        case 'shield_recharged':
          this.playChord([523.25, 783.99], 0.16, 'sine', 0.2);
          break;
        case 'jump_unlocked':
          this.playChord([440, 659.25, 880], 0.22, 'triangle', 0.22);
          break;
        case 'player_jump':
          this.playTone(320, 820, 0.14, 'triangle', 0.2);
          this.triggerHaptic(ImpactStyle.Light);
          break;
        case 'player_land':
          this.playTone(210, 85, 0.09, 'sine', 0.18);
          break;
        case 'sky_lance_fire':
          this.playTone(1080, 520, 0.14, 'sawtooth', 0.22);
          break;
        case 'volatile_armed':
          this.playTone(300, 740, 0.38, 'sawtooth', 0.2);
          break;
        case 'volatile_explode':
          this.playTone(180, 42, 0.36, 'sawtooth', 0.34);
          this.triggerHaptic(ImpactStyle.Heavy);
          break;
        case 'phase_dodge':
          this.playChord([659.25, 987.77, 1318.5], 0.22, 'sine', 0.26);
          this.triggerHaptic(ImpactStyle.Medium);
          break;
        case 'boost_pad_trigger':
          this.playTone(380, 1080, 0.22, 'triangle', 0.24);
          this.triggerHaptic(ImpactStyle.Light);
          break;
        case 'elite_spawn':
          this.playTone(150, 320, 0.28, 'sawtooth', 0.24);
          break;
        case 'level_up':
          this.playChord([523.25, 659.25, 783.99, 1046.5], 0.24, 'triangle', 0.26);
          this.triggerHaptic(ImpactStyle.Medium);
          break;
        case 'story_cutscene':
          if (ev.speaker === 'warden') {
            this.playArpeggio([148, 122, 136, 96], 0.065, 'sawtooth', 0.24);
          } else if (ev.speaker === 'grid_ghost') {
            this.playArpeggio([587.33, 880, 1174.66, 987.77], 0.055, 'triangle', 0.2);
          } else if (ev.speaker === 'vex') {
            this.playArpeggio([330, 392, 440], 0.05, 'triangle', 0.2);
          } else {
            this.playArpeggio([740, 880, 784, 988], 0.045, 'sine', 0.18);
          }
          break;
        case 'weapon_evolved':
        case 'boss_phase_change':
          this.playChord([440, 659.25, 880, 1318.5], 0.28, 'triangle', 0.26);
          this.triggerHaptic(ImpactStyle.Medium);
          break;
        case 'miniboss_defeat':
          this.playChord([523.25, 659.25, 1046.5], 0.28, 'triangle', 0.28);
          this.triggerHaptic(ImpactStyle.Heavy);
          break;
        case 'pylon_overcharge':
        case 'launch_pad_trigger':
          this.playTone(420, 1180, 0.2, 'triangle', 0.22);
          this.triggerHaptic(ImpactStyle.Light);
          break;
        case 'mine_explode':
          this.playTone(190, 48, 0.3, 'sawtooth', 0.28);
          this.triggerHaptic(ImpactStyle.Medium);
          break;
        case 'upgrade_box_appear':
          this.playArpeggio([587.33, 880, 1174.66, 1567.98], 0.055, 'triangle', 0.28);
          this.triggerHaptic(ImpactStyle.Light);
          break;
        case 'upgrade_selected':
          this.playArpeggio([659.25, 987.77, 1318.5], 0.04, 'sine', 0.25);
          this.triggerHaptic(ImpactStyle.Light);
          break;
        case 'hero_evolved':
          this.playArpeggio([440, 554.37, 659.25, 880, 1108.73, 1318.5], 0.055, 'triangle', 0.3);
          this.triggerHaptic(ImpactStyle.Medium);
          break;
        case 'upgrade_expired':
          this.playTone(260, 120, 0.16, 'triangle', 0.18);
          break;
        case 'player_hit':
          this.playTone(170, 62, 0.22, 'sawtooth', 0.34);
          this.triggerHaptic(ImpactStyle.Heavy);
          break;
        case 'player_dash':
          this.playTone(440, 960, 0.12, 'sine', 0.22);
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

  public playHoldTick(slot: number): void {
    const base = 520 + slot * 90;
    this.playTone(base, base + 110, 0.055, 'sine', 0.14);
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
    const tempoMs = mode === 'gameplay' ? 165 : 420;
    const gameplayBass = [
      110, 110, 220, 110, 130.81, 130.81, 261.63, 130.81,
      146.83, 146.83, 293.66, 146.83, 164.81, 146.83, 130.81, 110
    ];
    const menuNotes = [110, 130.81, 164.81, 146.83];

    this.musicIntervalId = window.setInterval(() => {
      const vol = this.effectiveMusicVolume();
      if (!this.ctx || this.ctx.state !== 'running' || vol <= 0.001) return;
      const stepIdx = this.musicStep;
      this.musicStep += 1;

      if (mode === 'gameplay') {
        const freq = gameplayBass[stepIdx % gameplayBass.length] ?? 110;
        this.playMusicPulse(freq, 0.13, vol * 0.12, 'sawtooth');
        if (stepIdx % 4 === 0) {
          // Punchy synth kick on beat
          this.playTone(130, 42, 0.1, 'sine', vol * 0.22);
        } else if (stepIdx % 4 === 2) {
          // Crisp offbeat synth accent
          this.playMusicPulse(freq * 2, 0.06, vol * 0.07, 'triangle');
        }
      } else {
        const freq = menuNotes[stepIdx % menuNotes.length] ?? 110;
        this.playMusicPulse(freq, 0.3, vol * 0.11, 'triangle');
      }
    }, tempoMs);
  }

  private stopMusicLoop(): void {
    if (this.musicIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }

  private playMusicPulse(
    freq: number,
    duration: number,
    gainLevel: number,
    type: OscillatorType = 'triangle'
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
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

  private playArpeggio(
    freqs: number[],
    stepSeconds: number,
    type: OscillatorType,
    relativeGain: number
  ): void {
    const vol = this.effectiveSfxVolume();
    if (!this.ctx || this.ctx.state !== 'running' || vol <= 0.001) return;
    try {
      const baseTime = this.ctx.currentTime;
      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const start = baseTime + idx * stepSeconds;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(vol * relativeGain, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.18);
      });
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
