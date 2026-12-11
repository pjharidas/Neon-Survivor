import type { EnemyArchetype } from '../core/types';

export interface EnemyDefinition {
  archetype: EnemyArchetype;
  name: string;
  maxHp: number;
  speed: number;
  contactDamage: number;
  hitRadius: number;
  altitude: number;
  clearanceHeight: number;
  isFlying: boolean;
  xpReward: number;
  scoreReward: number;
  preferredRange?: number;
  retreatRange?: number;
  attackInterval?: number;
  windupDuration?: number;
  projectileSpeed?: number;
  projectileDamage?: number;
  projectileRadius?: number;
}

export const ENEMY_DEFINITIONS: Record<EnemyArchetype, EnemyDefinition> = {
  scrapper: {
    archetype: 'scrapper',
    name: 'Scrapper',
    maxHp: 28,
    speed: 2.5,
    contactDamage: 10,
    hitRadius: 0.5,
    altitude: 0,
    clearanceHeight: 1.15,
    isFlying: false,
    xpReward: 4,
    scoreReward: 15
  },
  needle: {
    archetype: 'needle',
    name: 'Needle',
    maxHp: 18,
    speed: 4.1,
    contactDamage: 8,
    hitRadius: 0.42,
    altitude: 0,
    clearanceHeight: 1.05,
    isFlying: false,
    xpReward: 5,
    scoreReward: 20
  },
  sentry: {
    archetype: 'sentry',
    name: 'Sentry',
    maxHp: 40,
    speed: 1.5,
    contactDamage: 8,
    hitRadius: 0.58,
    altitude: 4.2,
    clearanceHeight: 99,
    isFlying: true,
    xpReward: 8,
    scoreReward: 35,
    preferredRange: 8.5,
    retreatRange: 5.5,
    attackInterval: 2.2,
    windupDuration: 0.65,
    projectileSpeed: 5.2,
    projectileDamage: 12,
    projectileRadius: 0.24
  },
  bulwark: {
    archetype: 'bulwark',
    name: 'Bulwark',
    maxHp: 145,
    speed: 1.3,
    contactDamage: 22,
    hitRadius: 0.95,
    altitude: 0,
    clearanceHeight: 2.35,
    isFlying: false,
    xpReward: 16,
    scoreReward: 75
  }
};

export const BOSS_CONFIG = {
  name: 'REACTOR WARDEN',
  maxHp: 1800,
  moveSpeed: 2.1,
  hitRadius: 1.75,
  contactDamage: 20,
  recoveryDuration: 1.35,
  chaseDuration: 1.8,
  volley: {
    windupDuration: 0.75,
    projectileCount: 5,
    spreadRadians: 0.72,
    projectileSpeed: 5.2,
    projectileDamage: 12,
    projectileRadius: 0.3
  },
  groundPulse: {
    windupDuration: 1.1,
    radius: 4.6,
    damage: 22
  },
  charge: {
    windupDuration: 0.9,
    speed: 14.0,
    duration: 0.85,
    laneHalfWidth: 1.65,
    damage: 24
  }
} as const;
