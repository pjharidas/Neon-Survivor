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
  },
  aegis_node: {
    archetype: 'aegis_node',
    name: 'Aegis Node',
    maxHp: 34,
    speed: 1.9,
    contactDamage: 6,
    hitRadius: 0.52,
    altitude: 1.35,
    clearanceHeight: 1.5,
    isFlying: false,
    xpReward: 9,
    scoreReward: 40
  },
  mine_weaver: {
    archetype: 'mine_weaver',
    name: 'Mine Weaver',
    maxHp: 44,
    speed: 2.1,
    contactDamage: 9,
    hitRadius: 0.56,
    altitude: 0,
    clearanceHeight: 1.1,
    isFlying: false,
    xpReward: 10,
    scoreReward: 45
  }
};

export const MINI_BOSS_CONFIG = {
  foundryBreaker: {
    spawnSeconds: 150,
    name: 'FOUNDRY BREAKER',
    maxHp: 2200,
    moveSpeed: 2.85,
    hitRadius: 2.15,
    contactDamage: 24,
    hammerRadius: 6.4,
    hammerDamage: 28,
    coreDischargeRadius: 5.6,
    coreDischargeDamage: 30,
    chargeSpeed: 14.5,
    chargeDuration: 0.78,
    scrapRadius: 2.5,
    scrapDamage: 24
  },
  aerialHarvester: {
    spawnSeconds: 300,
    name: 'AERIAL HARVESTER',
    maxHp: 2600,
    moveSpeed: 3.2,
    altitude: 3.8,
    hitRadius: 2.1,
    contactDamage: 20,
    diveRadius: 4.4,
    diveDamage: 28,
    sweepLength: 13.5,
    sweepDamage: 24
  }
} as const;

export const BOSS_CONFIG = {
  name: 'REACTOR WARDEN',
  maxHp: 4600,
  moveSpeed: 2.55,
  hitRadius: 2.65,
  contactDamage: 28,
  recoveryDuration: 0.95,
  chaseDuration: 1.45,
  volley: {
    windupDuration: 0.72,
    projectileCount: 7,
    spreadRadians: 0.85,
    projectileSpeed: 6.2,
    projectileDamage: 16,
    projectileRadius: 0.34
  },
  groundPulse: {
    windupDuration: 1.0,
    radius: 5.8,
    damage: 28
  },
  charge: {
    windupDuration: 0.85,
    speed: 16.0,
    duration: 0.85,
    laneHalfWidth: 1.85,
    damage: 30
  },
  sweeper: {
    windupDuration: 0.9,
    duration: 2.4,
    angularSpeed: 2.55,
    length: 15.0,
    damage: 25
  },
  energyWall: {
    windupDuration: 0.95,
    duration: 3.4,
    halfLength: 9.2,
    damage: 22
  },
  reactorCollapse: {
    windupDuration: 1.4,
    safeRadius: 5.4,
    damage: 34
  }
} as const;
