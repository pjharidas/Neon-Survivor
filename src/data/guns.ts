import type { GunType } from '../core/types';

export interface GunDefinition {
  id: GunType;
  name: string;
  shortName: string;
  accent: string;
  damageMult: number;
  intervalMult: number;
  extraPellets: number;
  spreadRadians: number;
  speedMult: number;
  extraPierce: number;
  knockbackMult: number;
  rangeMult: number;
  boltScale: number;
  recoilPitchKick: number;
  recoilYawJitter: number;
  bloomPerShot: number;
  maxBloom: number;
  recoilRecovery: number;
  tracerLength: number;
}

export const GUN_ORDER: readonly GunType[] = [
  'pulse_rifle',
  'scatter_shotgun',
  'neon_smg',
  'rail_cannon'
] as const;

export const GUN_DEFINITIONS: Record<GunType, GunDefinition> = {
  pulse_rifle: {
    id: 'pulse_rifle',
    name: 'Pulse Carbine',
    shortName: 'CARBINE',
    accent: '#00F0FF',
    damageMult: 1.0,
    intervalMult: 1.0,
    extraPellets: 0,
    spreadRadians: 0.12,
    speedMult: 1.0,
    extraPierce: 0,
    knockbackMult: 1.0,
    rangeMult: 1.0,
    boltScale: 1.0,
    recoilPitchKick: 0.022,
    recoilYawJitter: 0.008,
    bloomPerShot: 0.14,
    maxBloom: 0.72,
    recoilRecovery: 5.8,
    tracerLength: 1.9
  },
  scatter_shotgun: {
    id: 'scatter_shotgun',
    name: 'Scatter Shotgun',
    shortName: 'SHOTGUN',
    accent: '#FF6B1A',
    damageMult: 0.56,
    intervalMult: 1.45,
    extraPellets: 5,
    spreadRadians: 0.13,
    speedMult: 0.88,
    extraPierce: 0,
    knockbackMult: 2.2,
    rangeMult: 0.78,
    boltScale: 0.95,
    recoilPitchKick: 0.068,
    recoilYawJitter: 0.02,
    bloomPerShot: 0.42,
    maxBloom: 1.0,
    recoilRecovery: 3.8,
    tracerLength: 1.15
  },
  neon_smg: {
    id: 'neon_smg',
    name: 'Neon SMG',
    shortName: 'SMG',
    accent: '#FF2BD6',
    damageMult: 0.48,
    intervalMult: 0.4,
    extraPellets: 0,
    spreadRadians: 0.16,
    speedMult: 1.1,
    extraPierce: 0,
    knockbackMult: 0.65,
    rangeMult: 0.92,
    boltScale: 0.8,
    recoilPitchKick: 0.015,
    recoilYawJitter: 0.014,
    bloomPerShot: 0.1,
    maxBloom: 0.9,
    recoilRecovery: 6.4,
    tracerLength: 1.35
  },
  rail_cannon: {
    id: 'rail_cannon',
    name: 'Rail Cannon',
    shortName: 'RAILGUN',
    accent: '#8B5CF6',
    damageMult: 2.85,
    intervalMult: 2.15,
    extraPellets: 0,
    spreadRadians: 0.04,
    speedMult: 1.85,
    extraPierce: 4,
    knockbackMult: 2.8,
    rangeMult: 1.45,
    boltScale: 1.65,
    recoilPitchKick: 0.095,
    recoilYawJitter: 0.005,
    bloomPerShot: 0.55,
    maxBloom: 1.0,
    recoilRecovery: 2.8,
    tracerLength: 3.2
  }
};
