import type { GameSettings, SimEvent } from '../core/types';

export type MusicMode = 'none' | 'menu' | 'gameplay' | 'boss';
export type ExplosionIntensity = 'small' | 'medium' | 'large' | 'boss';

interface ChordBar {
  bassMidi: number;
  padMidis: readonly number[];
  arpMidis: readonly number[];
  leadMidis: readonly (number | null)[];
}

interface ArenaMusicTrack {
  stepSeconds: number;
  padWave: OscillatorType;
  leadWave: OscillatorType;
  padGain: number;
  bars: readonly ChordBar[];
}

// 4 Distinct Arena Musical Themes (each in its own key, groove, melody & texture)
const ARENA_MUSIC_TRACKS: Record<1 | 2 | 3 | 4, ArenaMusicTrack> = {
  // Stage 1 (Outskirts Gate): D Minor Warm Ambient Chill
  1: {
    stepSeconds: 0.156,
    padWave: 'triangle',
    leadWave: 'sine',
    padGain: 0.08,
    bars: [
      { bassMidi: 38, padMidis: [50, 53, 57, 64], arpMidis: [62, 65, 69, 76, 69, 65, 62, 64], leadMidis: [74, null, 72, null, 69, null, null, null] },
      { bassMidi: 41, padMidis: [53, 57, 60, 65], arpMidis: [65, 69, 72, 77, 72, 69, 65, 64], leadMidis: [77, null, 76, null, 72, null, 69, null] },
      { bassMidi: 36, padMidis: [48, 52, 55, 60], arpMidis: [60, 64, 67, 72, 67, 64, 60, 62], leadMidis: [72, null, 74, null, 76, null, null, null] },
      { bassMidi: 33, padMidis: [45, 48, 52, 57], arpMidis: [57, 60, 64, 69, 64, 60, 57, 62], leadMidis: [72, null, 69, null, 67, null, 69, null] }
    ]
  },
  // Stage 2 (Power Tunnels): E Phrygian Industrial Foundry
  2: {
    stepSeconds: 0.134,
    padWave: 'sawtooth',
    leadWave: 'triangle',
    padGain: 0.068,
    bars: [
      { bassMidi: 40, padMidis: [52, 53, 59, 64], arpMidis: [64, 65, 71, 64, 72, 71, 65, 64], leadMidis: [76, 77, null, 79, 77, null, 76, 74] },
      { bassMidi: 41, padMidis: [53, 57, 60, 64], arpMidis: [65, 69, 72, 76, 72, 69, 65, 64], leadMidis: [77, null, 76, 74, 72, null, 74, null] },
      { bassMidi: 43, padMidis: [55, 59, 62, 67], arpMidis: [67, 71, 74, 79, 74, 71, 67, 65], leadMidis: [79, 81, null, 79, 77, null, 76, null] },
      { bassMidi: 40, padMidis: [52, 56, 59, 62], arpMidis: [64, 68, 71, 74, 71, 68, 65, 64], leadMidis: [76, null, 74, 72, 71, null, 74, 71] }
    ]
  },
  // Stage 3 (Main Generator): A Minor Driving Outrun Synthwave
  3: {
    stepSeconds: 0.119,
    padWave: 'sawtooth',
    leadWave: 'sawtooth',
    padGain: 0.072,
    bars: [
      { bassMidi: 45, padMidis: [57, 60, 64, 69], arpMidis: [69, 72, 76, 81, 76, 72, 69, 76], leadMidis: [81, null, 84, 83, 81, null, 79, 76] },
      { bassMidi: 41, padMidis: [53, 57, 60, 65], arpMidis: [65, 69, 72, 77, 72, 69, 65, 72], leadMidis: [77, null, 81, 79, 77, null, 76, 72] },
      { bassMidi: 43, padMidis: [55, 59, 62, 67], arpMidis: [67, 71, 74, 79, 74, 71, 67, 74], leadMidis: [79, null, 83, 81, 79, null, 76, 74] },
      { bassMidi: 40, padMidis: [52, 55, 59, 64], arpMidis: [64, 67, 71, 76, 71, 67, 64, 71], leadMidis: [76, 79, 83, null, 84, 83, 79, null] }
    ]
  },
  // Stage 4 (Blackout Override): F# Minor High-Velocity Electro Breakbeat Anthem
  4: {
    stepSeconds: 0.11,
    padWave: 'sawtooth',
    leadWave: 'square',
    padGain: 0.074,
    bars: [
      { bassMidi: 42, padMidis: [54, 57, 61, 66], arpMidis: [66, 69, 73, 78, 73, 69, 66, 73], leadMidis: [78, 81, 85, null, 83, 81, 78, 73] },
      { bassMidi: 38, padMidis: [50, 54, 57, 62], arpMidis: [62, 66, 69, 74, 69, 66, 62, 69], leadMidis: [74, 78, 81, null, 83, null, 81, 78] },
      { bassMidi: 40, padMidis: [52, 56, 59, 64], arpMidis: [64, 68, 71, 76, 71, 68, 64, 71], leadMidis: [76, 80, 83, null, 85, 83, 80, 76] },
      { bassMidi: 37, padMidis: [49, 53, 56, 61], arpMidis: [61, 65, 68, 73, 76, 73, 68, 65], leadMidis: [80, 85, null, 83, 80, 77, 73, null] }
    ]
  }
};

const XP_PENTATONIC_HZ = [587.33, 659.25, 698.46, 880.0, 987.77, 1174.66];

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private delayInput: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private softClipCurve: Float32Array<ArrayBuffer> | null = null;

  private settings: GameSettings;
  private musicMode: MusicMode = 'none';
  private musicIntensity: 1 | 2 | 3 | 4 = 1;
  private lookaheadTimer: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private xpChimeIndex = 0;
  private lastPlayedAt = new Map<string, number>();
  private lastHapticAt = 0;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, settings.masterVolume), now, 0.04);
    }
    if (this.musicBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.setTargetAtTime(Math.max(0.0001, settings.musicVolume * 0.62), now, 0.05);
    }
    if (this.sfxBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.sfxBus.gain.setTargetAtTime(Math.max(0.0001, settings.sfxVolume), now, 0.04);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.buildSignalChain(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private buildSignalChain(ctx: AudioContext): void {
    // Master limiter/compressor prevents mobile speaker distortion during heavy waves
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.knee.setValueAtTime(16, ctx.currentTime);
    compressor.ratio.setValueAtTime(4.5, ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, ctx.currentTime);
    compressor.release.setValueAtTime(0.16, ctx.currentTime);

    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.0001, this.settings.masterVolume), ctx.currentTime);

    const sfxBus = ctx.createGain();
    sfxBus.gain.setValueAtTime(Math.max(0.0001, this.settings.sfxVolume), ctx.currentTime);

    const musicBus = ctx.createGain();
    musicBus.gain.setValueAtTime(Math.max(0.0001, this.settings.musicVolume * 0.62), ctx.currentTime);

    // Warm low-passed feedback delay for synth arps, pads, and hologram cutscenes
    const delayInput = ctx.createGain();
    delayInput.gain.setValueAtTime(1, ctx.currentTime);

    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.setValueAtTime(0.24, ctx.currentTime);

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1800, ctx.currentTime);

    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.26, ctx.currentTime);

    const delayWet = ctx.createGain();
    delayWet.gain.setValueAtTime(0.28, ctx.currentTime);

    delayInput.connect(delayNode);
    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(delayWet);
    delayWet.connect(musicBus);

    sfxBus.connect(compressor);
    musicBus.connect(compressor);
    compressor.connect(master);
    master.connect(ctx.destination);

    // Cache a 2.0-second pink-weighted noise buffer for explosions, snares, hats, and arc zaps
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.floor(sampleRate * 2.0);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      // Blend crisp white + warm pink for rich low-end rumble and snappy crack
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.32) * 0.55));
    }

    // Soft analog clipping curve for punchy bass and explosions without harsh digital clipping
    const curveLen = 512;
    const curveBuffer = new ArrayBuffer(curveLen * 4);
    const curve = new Float32Array(curveBuffer);
    for (let i = 0; i < curveLen; i++) {
      const x = (i * 2) / curveLen - 1;
      curve[i] = Math.tanh(x * 2.4);
    }

    this.masterGain = master;
    this.sfxBus = sfxBus;
    this.musicBus = musicBus;
    this.delayInput = delayInput;
    this.noiseBuffer = buffer;
    this.softClipCurve = curve;
  }

  public suspend(): void {
    this.stopMusicLoop();
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public resume(mode: MusicMode): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.setMusicMode(mode);
  }

  public dispose(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.delayInput = null;
    this.noiseBuffer = null;
    this.softClipCurve = null;
  }

  public setMusicIntensity(stage: 1 | 2 | 3 | 4): void {
    this.musicIntensity = stage;
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) {
      if (mode !== 'none' && this.lookaheadTimer === null) {
        this.startMusicLoop();
      }
      return;
    }
    this.musicMode = mode;
    if (mode === 'none') {
      this.stopMusicLoop();
      return;
    }
    this.startMusicLoop();
  }

  public playUiAdvance(): void {
    this.playToneAt(0, 620, 920, 0.075, 'triangle', 0.14);
    this.triggerHaptic('light');
  }

  public playHoldTick(slot: number): void {
    if (this.settings.sfxVolume <= 0.01 || this.settings.masterVolume <= 0.01) return;
    this.unlock();
    const base = 420 + slot * 75;
    this.playToneAt(0, base, base * 1.16, 0.055, 'triangle', 0.14);
  }

  public handleEvents(events: readonly SimEvent[]): void {
    if (events.length === 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.settings.sfxVolume <= 0.01 || this.settings.masterVolume <= 0.01) return;

    for (const event of events) {
      switch (event.type) {
        case 'pulse_fire': {
          const gt = event.gunType ?? 'pulse_rifle';
          if (gt === 'scatter_shotgun') {
            if (this.canTrigger('pulse_fire_shotgun', 100)) {
              this.playToneAt(0, 195, 54, 0.14, 'triangle', 0.15);
              this.playNoiseBurst(0, 0.09, 'bandpass', 1550, 0.85, 0.14);
              this.playNoiseBurst(0, 0.014, 'highpass', 3400, 1.2, 0.09);
            }
          } else if (gt === 'neon_smg') {
            if (this.canTrigger('pulse_fire_smg', 60)) {
              this.playToneAt(0, 260, 110, 0.04, 'triangle', 0.075);
              this.playNoiseBurst(0, 0.018, 'bandpass', 2600, 1.3, 0.065);
            }
          } else if (gt === 'rail_cannon') {
            if (this.canTrigger('pulse_fire_rail', 135)) {
              this.playFilteredZap(1800, 210, 0.17, 0.15);
              this.playNoiseBurst(0, 0.11, 'bandpass', 2400, 1.3, 0.12);
              this.playToneAt(0, 185, 52, 0.18, 'triangle', 0.16);
            }
          } else if (this.canTrigger('pulse_fire', 85)) {
            this.playToneAt(0, 220, 82, 0.065, 'triangle', 0.1);
            this.playNoiseBurst(0, 0.02, 'bandpass', 2300, 1.2, 0.085);
            this.playFilteredZap(980, 360, 0.055, 0.055);
          }
          break;
        }
        case 'gun_switch':
          this.playNoiseBurst(0, 0.03, 'highpass', 3200, 1.8, 0.07);
          this.playToneAt(0.025, 520, 880, 0.06, 'triangle', 0.08);
          break;
        case 'orbit_slice':
          if (this.canTrigger('orbit_slice', 130)) {
            this.playNoiseBurst(0, 0.04, 'highpass', 3200, 2.0, 0.032);
            this.playToneAt(0, 1320, 880, 0.045, 'sine', 0.055);
          }
          break;
        case 'sky_lance_fire':
          if (this.canTrigger('sky_lance_fire', 120)) {
            this.playFilteredZap(1280, 420, 0.1, 0.09);
            this.playNoiseBurst(0, 0.055, 'bandpass', 2400, 1.8, 0.035);
          }
          break;
        case 'chain_arc':
          if (this.canTrigger('chain_arc', 120)) {
            this.playNoiseBurst(0, 0.05, 'bandpass', 3200, 2.2, 0.05);
            this.playToneAt(0, 960, 540, 0.05, 'sine', 0.06);
          }
          break;
        case 'enemy_hit':
          if (this.canTrigger('enemy_hit', 65)) {
            this.playToneAt(0, 2900, 2100, 0.022, 'sine', 0.058);
            this.playToneAt(
              0,
              event.isBoss ? 190 : 280,
              event.isBoss ? 115 : 165,
              0.035,
              'triangle',
              event.isBoss ? 0.055 : 0.042
            );
          }
          break;
        case 'enemy_death':
          if (event.isElite || event.archetype === 'bulwark' || event.archetype === 'mine_weaver') {
            if (this.canTrigger('elite_death', 120)) {
              this.playExplosion('small');
            }
          } else if (this.canTrigger('enemy_death', 70)) {
            this.playNoiseBurst(0, 0.055, 'lowpass', 1100, 0.9, 0.04);
            this.playToneAt(0, 240, 82, 0.065, 'triangle', 0.055);
          }
          break;
        case 'volatile_armed':
          if (this.canTrigger('volatile_armed', 150)) {
            this.playToneAt(0, 440, 780, 0.14, 'sine', 0.08);
          }
          break;
        case 'volatile_explode':
          if (this.canTrigger('volatile_explode', 80)) {
            this.playExplosion(event.isElite ? 'medium' : 'small');
            this.triggerHaptic(event.isElite ? 'medium' : 'light');
          }
          break;
        case 'mine_explode':
          if (this.canTrigger('mine_explode', 80)) {
            this.playExplosion('small');
            this.triggerHaptic('medium');
          }
          break;
        case 'nova_burst':
          if (this.canTrigger('nova_burst', 130)) {
            this.playExplosion('small');
            this.playToneAt(0, 280, 520, 0.12, 'triangle', 0.07);
          }
          break;
        case 'pylon_overcharge':
          if (this.canTrigger('pylon_overcharge', 160)) {
            this.playExplosion('medium');
            this.playArpeggio([587.33, 880, 1174.66], 0.045, 0.08, 'triangle');
          }
          break;
        case 'xp_pickup':
          if (this.canTrigger('xp_pickup', 55)) {
            const pitch = XP_PENTATONIC_HZ[this.xpChimeIndex % XP_PENTATONIC_HZ.length] ?? 587.33;
            this.xpChimeIndex++;
            this.playToneAt(0, pitch, pitch * 1.18, 0.05, 'sine', 0.042);
          }
          break;
        case 'pickup_collect':
          this.playArpeggio(
            event.kind === 'overdrive'
              ? [440, 587.33, 880, 1174.66]
              : event.kind === 'magnet'
                ? [392, 523.25, 659.25]
                : [523.25, 659.25, 783.99],
            0.045,
            0.095,
            'triangle'
          );
          break;
        case 'pickup_destroyed':
          if (this.canTrigger('pickup_destroyed', 160)) {
            this.playToneAt(0, 260, 110, 0.1, 'triangle', 0.06);
          }
          break;
        case 'player_dash':
          this.playNoiseBurst(0, 0.1, 'bandpass', 1600, 1.4, 0.06);
          this.playToneAt(0, 420, 760, 0.1, 'sine', 0.07);
          this.triggerHaptic('light');
          break;
        case 'phase_dodge':
          this.playArpeggio([659.25, 987.77, 1318.5], 0.032, 0.08, 'sine');
          this.triggerHaptic('light');
          break;
        case 'boost_pad_trigger':
        case 'launch_pad_trigger':
          if (this.canTrigger('pad_trigger', 140)) {
            this.playFilteredZap(320, 980, 0.12, 0.08);
          }
          break;
        case 'player_jump':
          this.playToneAt(0, 290, 610, 0.11, 'sine', 0.085);
          break;
        case 'player_land':
          if (this.canTrigger('player_land', 120)) {
            this.playKickDrum(this.ctx.currentTime, 0.11);
          }
          break;
        case 'jump_unlocked':
          this.playArpeggio([440, 587.33, 659.25, 880], 0.06, 0.1, 'triangle');
          break;
        case 'shield_hit':
          if (this.canTrigger('shield_hit', 90)) {
            this.playNoiseBurst(0, 0.06, 'bandpass', 2100, 1.5, 0.15);
            this.playToneAt(0, 760, 390, 0.085, 'triangle', 0.22);
            this.triggerHaptic('light');
          }
          break;
        case 'shield_break':
          this.playNoiseBurst(0, 0.17, 'bandpass', 1850, 1.2, 0.24);
          this.playToneAt(0, 620, 140, 0.22, 'triangle', 0.26);
          this.triggerHaptic('medium');
          break;
        case 'shield_recharged':
          this.playArpeggio([440, 659.25, 880], 0.05, 0.075, 'sine');
          break;
        case 'player_hit':
          if (this.canTrigger('player_hit', 90)) {
            this.playPlayerHitCue();
            this.triggerHaptic('medium');
          }
          break;
        case 'emergency_shield':
          this.playArpeggio([349.23, 523.25, 698.46, 880], 0.04, 0.13, 'triangle');
          this.triggerHaptic('heavy');
          break;
        case 'upgrade_box_appear':
          this.playArpeggio([440, 554.37, 659.25], 0.045, 0.1, 'triangle');
          break;
        case 'upgrade_expired':
          this.playToneAt(0, 320, 180, 0.12, 'triangle', 0.06);
          break;
        case 'story_cutscene':
          if (this.canTrigger('story_cutscene', 180)) {
            this.playNoiseBurst(0, 0.04, 'bandpass', 2200, 2.5, 0.025);
            this.playArpeggio([440, 587.33, 880], 0.05, 0.075, 'sine', false);
          }
          break;
        case 'hero_evolved':
        case 'weapon_evolved':
          this.playChord([293.66, 440, 587.33, 739.99, 880], 0.45, 0.11, true);
          this.triggerHaptic('heavy');
          break;
        case 'synergy_trigger':
        case 'arena_phase_change':
          this.playArpeggio([293.66, 440, 587.33, 659.25], 0.05, 0.075, 'triangle', false);
          break;
        case 'level_up':
          this.playArpeggio([440, 587.33, 659.25, 880], 0.055, 0.11, 'triangle', false);
          this.triggerHaptic('light');
          break;
        case 'upgrade_selected':
          this.playArpeggio([587.33, 880, 1174.66], 0.045, 0.09, 'sine');
          this.triggerHaptic('light');
          break;
        case 'boss_warning':
          this.playBossSiren();
          this.triggerHaptic('heavy');
          break;
        case 'boss_spawn':
          this.playExplosion('large');
          this.playChord([146.83, 220, 293.66, 349.23], 0.6, 0.14, true);
          this.triggerHaptic('heavy');
          break;
        case 'boss_phase_change':
          this.playExplosion('large');
          this.playBossSiren();
          this.triggerHaptic('heavy');
          break;
        case 'boss_ground_pulse_hit':
          if (this.canTrigger('boss_ground_pulse_hit', 140)) {
            this.playExplosion('medium');
            this.triggerHaptic('heavy');
          }
          break;
        case 'boss_attack':
          if (this.canTrigger('boss_attack', 140)) {
            this.playFilteredZap(340, 110, 0.2, 0.13);
          }
          break;
        case 'miniboss_defeat':
          this.playExplosion('large');
          this.playArpeggio([293.66, 440, 587.33, 880], 0.06, 0.11, 'triangle', true);
          this.triggerHaptic('heavy');
          break;
        case 'bird_eye_start':
          this.playNoiseBurst(0, 0.2, 'bandpass', 1800, 1.4, 0.05);
          this.playArpeggio([587.33, 880, 1174.66], 0.055, 0.09, 'sine', false);
          this.triggerHaptic('light');
          break;
        case 'earthquake_trigger':
          this.playEarthquake();
          this.triggerHaptic('heavy');
          break;
        case 'barrel_explode':
          this.playExplosion('large');
          this.triggerHaptic('heavy');
          break;
        case 'supply_node_trigger':
          this.playArpeggio([523.25, 659.25, 783.99, 1046.5], 0.04, 0.11, 'triangle', true);
          this.triggerHaptic('light');
          break;
        case 'boss_defeat':
          this.playExplosion('boss');
          this.playChord([293.66, 440, 587.33, 739.99, 880], 0.85, 0.24, true);
          this.triggerHaptic('heavy');
          break;
        case 'damage_number':
        case 'xp_gain_popup':
        case 'enemy_spawn':
        case 'elite_spawn':
          break;
      }
    }
  }

  private playExplosion(intensity: ExplosionIntensity): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    const cfg =
      intensity === 'boss'
        ? { crackVol: 0.28, bodyVol: 0.34, tailDur: 0.85, tailCut: 2400, bodyDur: 0.44, subEnd: 34 }
        : intensity === 'large'
          ? { crackVol: 0.22, bodyVol: 0.26, tailDur: 0.5, tailCut: 2000, bodyDur: 0.32, subEnd: 38 }
          : intensity === 'medium'
            ? { crackVol: 0.13, bodyVol: 0.16, tailDur: 0.28, tailCut: 1550, bodyDur: 0.22, subEnd: 44 }
            : { crackVol: 0.085, bodyVol: 0.11, tailDur: 0.18, tailCut: 1300, bodyDur: 0.16, subEnd: 48 };

    const triggerBoom = (offsetSeconds: number, gainScale: number) => {
      const t = ctx.currentTime + offsetSeconds;

      // Layer 1: Crisp bandpass crack transient
      this.playNoiseBurst(offsetSeconds, 0.05, 'bandpass', 1850, 1.3, cfg.crackVol * gainScale);

      // Layer 2: Soft-clipped triangle + sine sub punch (clearly audible on phone speakers)
      const bodyOsc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      if (this.softClipCurve) {
        shaper.curve = this.softClipCurve;
      }

      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(168, t);
      bodyOsc.frequency.exponentialRampToValueAtTime(cfg.subEnd, t + cfg.bodyDur);

      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(92, t);
      subOsc.frequency.exponentialRampToValueAtTime(Math.max(30, cfg.subEnd - 6), t + cfg.bodyDur);

      bodyGain.gain.setValueAtTime(0.001, t);
      bodyGain.gain.linearRampToValueAtTime(cfg.bodyVol * gainScale, t + 0.008);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + cfg.bodyDur);

      bodyOsc.connect(shaper);
      subOsc.connect(shaper);
      shaper.connect(bodyGain);
      bodyGain.connect(sfx);

      bodyOsc.start(t);
      subOsc.start(t);
      bodyOsc.stop(t + cfg.bodyDur + 0.02);
      subOsc.stop(t + cfg.bodyDur + 0.02);

      // Layer 3: Sweeping low-pass noise debris & rumble tail
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.setValueAtTime(1.8, t);
        filter.frequency.setValueAtTime(cfg.tailCut, t);
        filter.frequency.exponentialRampToValueAtTime(110, t + cfg.tailDur);

        const tailGain = ctx.createGain();
        tailGain.gain.setValueAtTime(0.001, t);
        tailGain.gain.linearRampToValueAtTime(cfg.bodyVol * 0.85 * gainScale, t + 0.015);
        tailGain.gain.exponentialRampToValueAtTime(0.0001, t + cfg.tailDur);

        src.connect(filter);
        filter.connect(tailGain);
        tailGain.connect(sfx);

        const startOffset = Math.random() * 0.4;
        src.start(t, startOffset, cfg.tailDur + 0.02);
      }
    };

    triggerBoom(0, 1.0);
    if (intensity === 'boss') {
      triggerBoom(0.18, 0.72);
      triggerBoom(0.38, 0.56);
    }
  }

  private playFilteredZap(startHz: number, endHz: number, duration: number, peakGain: number): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + duration);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(Math.min(4500, startHz * 2.2), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, endHz * 1.4), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfx);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playBossSiren(): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    for (let i = 0; i < 2; i++) {
      const start = ctx.currentTime + i * 0.22;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, start);
      osc.frequency.exponentialRampToValueAtTime(440, start + 0.11);
      osc.frequency.exponentialRampToValueAtTime(195, start + 0.21);

      filter.type = 'lowpass';
      filter.Q.setValueAtTime(3.2, start);
      filter.frequency.setValueAtTime(1400, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.21);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfx);

      osc.start(start);
      osc.stop(start + 0.22);
    }
  }

  /**
   * Plays a sharp, multi-band impact cue (midrange saw crunch + sub thud + grit)
   * so enemy hits stay unmistakable on phone speakers above combat SFX.
   */
  private playPlayerHitCue(): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    const now = ctx.currentTime;
    const crunch = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const crunchGain = ctx.createGain();

    crunch.type = 'sawtooth';
    crunch.frequency.setValueAtTime(520, now);
    crunch.frequency.exponentialRampToValueAtTime(135, now + 0.14);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.Q.setValueAtTime(1.4, now);

    crunchGain.gain.setValueAtTime(0.0001, now);
    crunchGain.gain.linearRampToValueAtTime(0.24, now + 0.006);
    crunchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    crunch.connect(filter);
    filter.connect(crunchGain);
    crunchGain.connect(sfx);
    crunch.start(now);
    crunch.stop(now + 0.16);

    this.playToneAt(0, 180, 62, 0.16, 'triangle', 0.34);
    this.playNoiseBurst(0, 0.12, 'bandpass', 1100, 1.1, 0.24);
  }

  private playNoiseBurst(
    offsetSeconds: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    peakGain: number,
    toMusicBus = false
  ): void {
    const ctx = this.ctx;
    const bus = toMusicBus ? this.musicBus : this.sfxBus;
    if (!ctx || !bus || !this.noiseBuffer) return;

    const t = ctx.currentTime + offsetSeconds;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    const offset = Math.random() * 0.5;
    src.start(t, offset, duration + 0.02);
  }

  private startMusicLoop(): void {
    this.stopMusicLoop();
    if (typeof window === 'undefined' || !this.ctx) return;

    this.stepIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.04;

    const scheduleWindow = () => {
      if (!this.ctx || this.musicMode === 'none') return;
      if (this.ctx.state !== 'running') {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
        return;
      }
      if (this.settings.musicVolume <= 0.01 || this.settings.masterVolume <= 0.01) {
        this.nextNoteTime = this.ctx.currentTime + 0.1;
        return;
      }

      const track = ARENA_MUSIC_TRACKS[this.musicIntensity] ?? ARENA_MUSIC_TRACKS[1];
      const bossStep = Math.max(0.1, track.stepSeconds * 0.9);
      const stepSeconds =
        this.musicMode === 'menu'
          ? 0.156
          : this.musicMode === 'boss'
            ? bossStep
            : track.stepSeconds;

      // Catch up cleanly if frame lagged
      if (this.nextNoteTime < this.ctx.currentTime - 0.25) {
        this.nextNoteTime = this.ctx.currentTime + 0.03;
      }

      while (this.nextNoteTime < this.ctx.currentTime + 0.11) {
        this.scheduleMusicStep(this.stepIndex, this.nextNoteTime, stepSeconds);
        this.nextNoteTime += stepSeconds;
        this.stepIndex = (this.stepIndex + 1) % 64;
      }
    };

    scheduleWindow();
    this.lookaheadTimer = window.setInterval(scheduleWindow, 25);
  }

  private stopMusicLoop(): void {
    if (this.lookaheadTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.lookaheadTimer);
      this.lookaheadTimer = null;
    }
  }

  private scheduleMusicStep(step: number, time: number, stepSeconds: number): void {
    const track =
      this.musicMode === 'menu'
        ? ARENA_MUSIC_TRACKS[1]
        : (ARENA_MUSIC_TRACKS[this.musicIntensity] ?? ARENA_MUSIC_TRACKS[1]);
    const barIdx = Math.floor(step / 16) % track.bars.length;
    const bar = track.bars[barIdx]!;
    const beatStep = step % 16;

    // 1. Atmosphere pad per chord bar
    if (beatStep === 0) {
      this.playPadChord(
        time,
        bar.padMidis,
        stepSeconds * 15.5,
        this.musicMode === 'menu' ? 0.11 : track.padGain
      );
    }

    // 2. Menu ambient theme
    if (this.musicMode === 'menu') {
      if (beatStep % 4 === 0) {
        this.playSynthBass(time, midiToHz(bar.bassMidi), stepSeconds * 3.4, 0.17, 640);
      }
      if (beatStep % 2 === 0) {
        const arpMidi = bar.arpMidis[Math.floor(beatStep / 2) % bar.arpMidis.length]!;
        this.playArpPluck(time, midiToHz(arpMidi), stepSeconds * 1.9, 0.09, true);
      }
      if (beatStep === 6 || beatStep === 14) {
        this.playHiHat(time, 0.032);
      }
      return;
    }

    const isBoss = this.musicMode === 'boss';
    const stage = this.musicIntensity;

    // Distinct melodic lead phrase every 2nd step
    if (beatStep % 2 === 0) {
      const leadMidi = bar.leadMidis[beatStep / 2];
      if (leadMidi !== null && leadMidi !== undefined) {
        const leadVol = stage === 1 ? 0.055 : stage === 2 ? 0.068 : 0.075;
        this.playLeadNote(
          time,
          midiToHz(isBoss && beatStep % 8 === 6 ? leadMidi + 12 : leadMidi),
          stepSeconds * 1.75,
          leadVol,
          track.leadWave
        );
      }
    }

    // Stage 1: Chill half-time ambient groove
    if (stage === 1 && !isBoss) {
      if (beatStep % 8 === 0) this.playKickDrum(time, 0.18);
      if (beatStep === 8) this.playSnareDrum(time, 0.095);
      if (beatStep % 4 === 2) this.playHiHat(time, 0.025);
      if (beatStep % 4 === 0) {
        this.playSynthBass(time, midiToHz(bar.bassMidi), stepSeconds * 2.8, 0.16, 620);
      }
      if (beatStep % 4 === 0 || beatStep === 14) {
        const arpNote = bar.arpMidis[Math.floor(beatStep / 2) % bar.arpMidis.length]!;
        this.playArpPluck(time, midiToHz(arpNote), stepSeconds * 2.2, 0.075, true);
      }
      return;
    }

    // Stage 2: Phrygian industrial syncopated groove
    if (stage === 2 && !isBoss) {
      if (beatStep === 0 || beatStep === 6 || beatStep === 10) this.playKickDrum(time, 0.24);
      if (beatStep === 4 || beatStep === 12) this.playSnareDrum(time, 0.14);
      if (beatStep % 2 === 1) this.playHiHat(time, beatStep % 4 === 3 ? 0.048 : 0.028);
      if (beatStep % 2 === 0) {
        const lift = beatStep === 6 || beatStep === 14 ? 12 : 0;
        this.playSynthBass(time, midiToHz(bar.bassMidi + lift), stepSeconds * 1.35, 0.19, 980);
      }
      if (beatStep % 2 === 0) {
        const arpNote = bar.arpMidis[Math.floor(beatStep / 2) % bar.arpMidis.length]!;
        this.playArpPluck(time, midiToHz(arpNote), stepSeconds * 1.4, 0.078, true);
      }
      return;
    }

    // Stage 3: Driving Outrun 4-on-the-floor
    if (stage === 3 && !isBoss) {
      if (beatStep % 4 === 0) this.playKickDrum(time, 0.27);
      if (beatStep === 4 || beatStep === 12) this.playSnareDrum(time, 0.17);
      if (beatStep % 2 === 1) this.playHiHat(time, 0.048);
      const lift = beatStep % 4 === 2 ? 12 : 0;
      const accent = beatStep % 4 === 0 || beatStep === 14;
      this.playSynthBass(time, midiToHz(bar.bassMidi + lift), stepSeconds * 0.9, accent ? 0.22 : 0.15, accent ? 1320 : 780);
      if (beatStep % 2 === 0) {
        const arpNote = bar.arpMidis[Math.floor(beatStep / 2) % bar.arpMidis.length]!;
        this.playArpPluck(time, midiToHz(arpNote), stepSeconds * 1.3, 0.088, true);
      }
      return;
    }

    // Stage 4 & Boss Mode: Syncopated Breakbeat Anthem / Urgent Double-Kick
    if (beatStep === 0 || beatStep === 3 || beatStep === 8 || beatStep === 10 || (isBoss && beatStep === 14)) {
      this.playKickDrum(time, isBoss ? 0.31 : 0.28);
    }
    if (beatStep === 4 || beatStep === 12) {
      this.playSnareDrum(time, isBoss ? 0.21 : 0.19);
    }
    if (beatStep % 2 === 1 || beatStep === 14) {
      this.playHiHat(time, beatStep % 4 === 3 ? 0.065 : 0.042);
    }

    const octaveLift = beatStep % 4 === 2 || beatStep === 15 ? 12 : 0;
    const accent = beatStep === 0 || beatStep === 3 || beatStep === 8 || beatStep === 10;
    this.playSynthBass(
      time,
      midiToHz(bar.bassMidi + octaveLift),
      stepSeconds * 0.88,
      accent ? 0.23 : 0.16,
      accent ? 1560 : 840
    );

    if (beatStep % 2 === 0 || (isBoss && beatStep % 4 === 3)) {
      const arpNote = bar.arpMidis[Math.floor(beatStep / 2) % bar.arpMidis.length]!;
      const midi = isBoss && beatStep % 4 === 3 ? arpNote + 12 : arpNote;
      this.playArpPluck(time, midiToHz(midi), stepSeconds * 1.25, isBoss ? 0.1 : 0.085, true);
    }
  }

  private playLeadNote(
    time: number,
    hz: number,
    duration: number,
    peakGain: number,
    wave: OscillatorType
  ): void {
    const ctx = this.ctx;
    const music = this.musicBus;
    if (!ctx || !music) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(hz, time);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.6, time);
    filter.frequency.setValueAtTime(Math.min(4200, hz * 3.0), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(480, hz * 1.3), time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(music);
    if (this.delayInput) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(0.28, time);
      gain.connect(send);
      send.connect(this.delayInput);
    }
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  private playEarthquake(): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    this.playExplosion('boss');
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.9);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, t);
    filter.frequency.exponentialRampToValueAtTime(75, t + 0.9);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.38, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfx);
    osc.start(t);
    osc.stop(t + 1.0);
    this.playNoiseBurst(0.12, 0.78, 'lowpass', 620, 1.4, 0.26);
  }

  private playPadChord(time: number, midis: readonly number[], duration: number, peakGain: number): void {
    const ctx = this.ctx;
    const music = this.musicBus;
    if (!ctx || !music) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.1, time);
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.linearRampToValueAtTime(920, time + duration * 0.42);
    filter.frequency.linearRampToValueAtTime(360, time + duration);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, time);
    chordGain.gain.linearRampToValueAtTime(peakGain, time + Math.min(0.45, duration * 0.25));
    chordGain.gain.linearRampToValueAtTime(peakGain * 0.72, time + duration * 0.72);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    filter.connect(chordGain);
    chordGain.connect(music);
    if (this.delayInput) {
      chordGain.connect(this.delayInput);
    }

    const perVoiceGain = 1 / Math.max(1, midis.length);
    for (let i = 0; i < midis.length; i++) {
      const osc = ctx.createOscillator();
      const vg = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiToHz(midis[i]!), time);
      osc.detune.setValueAtTime(i % 2 === 0 ? -6 : 6, time);
      vg.gain.setValueAtTime(perVoiceGain, time);
      osc.connect(vg);
      vg.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }
  }

  private playSynthBass(
    time: number,
    hz: number,
    duration: number,
    peakGain: number,
    filterPeakHz: number
  ): void {
    const ctx = this.ctx;
    const music = this.musicBus;
    if (!ctx || !music) return;

    const oscSub = ctx.createOscillator();
    const oscSaw = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(hz, time);
    oscSaw.type = 'sawtooth';
    oscSaw.frequency.setValueAtTime(hz, time);
    oscSaw.detune.setValueAtTime(5, time);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.0, time);
    filter.frequency.setValueAtTime(filterPeakHz, time);
    filter.frequency.exponentialRampToValueAtTime(210, time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscSub.connect(filter);
    oscSaw.connect(filter);
    filter.connect(gain);
    gain.connect(music);

    oscSub.start(time);
    oscSaw.start(time);
    oscSub.stop(time + duration + 0.02);
    oscSaw.stop(time + duration + 0.02);
  }

  private playArpPluck(
    time: number,
    hz: number,
    duration: number,
    peakGain: number,
    sendDelay: boolean
  ): void {
    const ctx = this.ctx;
    const music = this.musicBus;
    if (!ctx || !music) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, time);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.8, time);
    filter.frequency.setValueAtTime(Math.min(4800, hz * 3.4), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, hz * 1.1), time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(music);
    if (sendDelay && this.delayInput) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(0.45, time);
      gain.connect(send);
      send.connect(this.delayInput);
    }

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playKickDrum(time: number, peakGain: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private playSnareDrum(time: number, peakGain: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    // Punchy triangle body
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(110, time + 0.08);
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(peakGain * 0.72, time + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.095);
    body.connect(bodyGain);
    bodyGain.connect(bus);
    body.start(time);
    body.stop(time + 0.11);

    // Crackle noise snap
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650, time);
      filter.Q.setValueAtTime(0.9, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peakGain, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(time, Math.random() * 0.3, 0.14);
    }
  }

  private playHiHat(time: number, peakGain: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || !this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.038);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(time, Math.random() * 0.4, 0.045);
  }

  private playToneAt(
    offsetSeconds: number,
    startHz: number,
    endHz: number,
    duration: number,
    wave: OscillatorType,
    peakGain: number
  ): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    const start = ctx.currentTime + offsetSeconds;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(startHz, start);
    if (startHz !== endHz) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endHz), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(sfx);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playArpeggio(
    notes: readonly number[],
    step: number,
    peakGain: number,
    wave: OscillatorType,
    withDelay = false
  ): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);

      osc.connect(gain);
      gain.connect(sfx);
      if (withDelay && this.delayInput) {
        const send = ctx.createGain();
        send.gain.setValueAtTime(0.32, start);
        gain.connect(send);
        send.connect(this.delayInput);
      }
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  private playChord(notes: readonly number[], duration: number, peakGain: number, withDelay = false): void {
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(650, now + duration);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(peakGain, now + 0.025);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(chordGain);
    chordGain.connect(sfx);
    if (withDelay && this.delayInput) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(0.38, now);
      chordGain.connect(send);
      send.connect(this.delayInput);
    }

    const perVoice = 1 / Math.max(1, notes.length);
    for (const freq of notes) {
      const osc = ctx.createOscillator();
      const vg = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      vg.gain.setValueAtTime(perVoice, now);
      osc.connect(vg);
      vg.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }
  }

  private canTrigger(key: string, cooldownMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayedAt.get(key) ?? 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayedAt.set(key, now);
    return true;
  }

  private triggerHaptic(kind: 'light' | 'medium' | 'heavy'): void {
    if (!this.settings.hapticsEnabled) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastHapticAt < 95) return;
    this.lastHapticAt = now;
    try {
      navigator.vibrate(kind === 'heavy' ? [26, 18, 22] : kind === 'medium' ? 18 : 9);
    } catch {
      // Ignore platforms that disallow vibrate
    }
  }
}
