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
    boltScale: 1.0
  },
  scatter_shotgun: {
    id: 'scatter_shotgun',
    name: 'Scatter Shotgun',
    shortName: 'SHOTGUN',
    accent: '#FF6B1A',
    damageMult: 0.58,
    intervalMult: 1.45,
    extraPellets: 4,
    spreadRadians: 0.14,
    speedMult: 0.95,
    extraPierce: 0,
    knockbackMult: 2.1,
    rangeMult: 0.78,
    boltScale: 0.95
  },
  neon_smg: {
    id: 'neon_smg',
    name: 'Neon SMG',
    shortName: 'SMG',
    accent: '#FF2BD6',
    damageMult: 0.48,
    intervalMult: 0.4,
    extraPellets: 0,
    spreadRadians: 0.18,
    speedMult: 1.12,
    extraPierce: 0,
    knockbackMult: 0.65,
    rangeMult: 0.92,
    boltScale: 0.8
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
    boltScale: 1.65
  }
};
