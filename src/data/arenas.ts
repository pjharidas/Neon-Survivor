import type {
  ArenaId,
  BossKind,
  CorridorAmbush,
  CorridorBarricade
} from '../core/types';
import type { WavePhase } from './waves';

export interface ArenaHazardsConfig {
  conduits: boolean;
  cover: boolean;
  pylons: boolean;
  launchPad: boolean;
  sweeper: boolean;
  dualSweeper: boolean;
  dangerZone: boolean;
}

export interface ArenaThemeConfig {
  voidHex: number;
  fogDensity: number;
  floorBaseHex: number;
  floorAltHex: number;
  floorSeamHex: number;
  structureHex: number;
  skylineHex: number;
  neonPrimaryHex: number;
  neonSecondaryHex: number;
  accentHex: number;
  keyLightHex: number;
  rimLightHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  dustCount: number;
}

export interface ArenaDefinition {
  id: ArenaId;
  number: 1 | 2 | 3 | 4;
  name: string;
  shortName: string;
  difficultyLabel: string;
  stars: number;
  summary: string;
  arenaHoldSeconds: number;
  corridorName: string;
  bossChamberName: string;
  corridorBarricades: readonly Omit<CorridorBarricade, 'id'>[];
  corridorBoostPads: ReadonlyArray<readonly [number, number]>;
  bossChamberBoostPads: ReadonlyArray<readonly [number, number]>;
  corridorAmbushes: ReadonlyArray<Omit<CorridorAmbush, 'triggered'>>;
  bossKind: BossKind;
  bossName: string;
  bossSpawnSeconds: number;
  bossHpScale: number;
  enemySpeedScale: number;
  fragmentMultiplier: number;
  enableJump: boolean;
  enableSkyLance: boolean;
  boostPadPositions: ReadonlyArray<readonly [number, number]>;
  hazards: ArenaHazardsConfig;
  waveSchedule: readonly WavePhase[];
  theme: ArenaThemeConfig;
}

export const ARENA_ORDER: readonly ArenaId[] = [
  'sector_9',
  'foundry_conduits',
  'reactor_core',
  'apex_blackout'
];

export const ARENA_DEFINITIONS: Record<ArenaId, ArenaDefinition> = {
  sector_9: {
    id: 'sector_9',
    number: 1,
    name: 'OUTSKIRTS GATE',
    shortName: 'GATE',
    difficultyLabel: 'I · INITIATE',
    stars: 1,
    summary: 'Break past outer guard bots, sprint the Skybridge, defeat Foundry Breaker',
    arenaHoldSeconds: 45,
    corridorName: 'SKYBRIDGE RUN',
    bossChamberName: 'CRUSHER YARD',
    corridorBarricades: [
      { x: -2.8, z: -40, halfW: 1.75, halfD: 0.85 },
      { x: 2.8, z: -54, halfW: 1.75, halfD: 0.85 },
      { x: -2.4, z: -67, halfW: 1.75, halfD: 0.85 }
    ],
    corridorBoostPads: [
      [3.4, -38],
      [-3.4, -58]
    ],
    bossChamberBoostPads: [
      [-13.5, -101.8],
      [13.5, -101.8]
    ],
    corridorAmbushes: [
      { id: 's9_amb1', triggerZ: -34, spawns: [{ archetype: 'scrapper', count: 4 }] },
      { id: 's9_amb2', triggerZ: -49, spawns: [{ archetype: 'scrapper', count: 3 }, { archetype: 'needle', count: 2 }] },
      { id: 's9_amb3', triggerZ: -64, spawns: [{ archetype: 'bulwark', count: 1 }, { archetype: 'scrapper', count: 3 }] }
    ],
    bossKind: 'foundry_breaker',
    bossName: 'FOUNDRY BREAKER',
    bossSpawnSeconds: 105,
    bossHpScale: 1.0,
    enemySpeedScale: 0.95,
    fragmentMultiplier: 1.0,
    enableJump: false,
    enableSkyLance: false,
    boostPadPositions: [
      [-13.5, 0],
      [13.5, 0]
    ],
    hazards: {
      conduits: false,
      cover: true,
      pylons: true,
      launchPad: true,
      sweeper: false,
      dualSweeper: false,
      dangerZone: false
    },
    waveSchedule: [
      {
        id: 's9_warmup',
        label: 'WAVE 1 · PATROL DRONES',
        startSeconds: 0,
        endSeconds: 35,
        spawnInterval: 1.15,
        batchSize: 2,
        hpScale: 0.95,
        damageScale: 0.9,
        weights: { scrapper: 1.0 }
      },
      {
        id: 's9_surge',
        label: 'WAVE 2 · SNIPER INTERCEPT',
        startSeconds: 35,
        endSeconds: 70,
        spawnInterval: 1.05,
        batchSize: 2,
        hpScale: 1.08,
        damageScale: 0.98,
        weights: { scrapper: 0.68, needle: 0.32 }
      },
      {
        id: 's9_vanguard',
        label: 'WAVE 3 · ARMORED VANGUARD',
        startSeconds: 70,
        endSeconds: 105,
        spawnInterval: 0.95,
        batchSize: 3,
        hpScale: 1.22,
        damageScale: 1.06,
        weights: { scrapper: 0.54, needle: 0.28, bulwark: 0.18 }
      },
      {
        id: 's9_boss',
        label: 'FOUNDRY BREAKER',
        startSeconds: 105,
        endSeconds: 99999,
        spawnInterval: 5.5,
        batchSize: 1,
        hpScale: 1.1,
        damageScale: 1.0,
        weights: { scrapper: 0.7, needle: 0.3 }
      }
    ],
    theme: {
      voidHex: 0x070a12,
      fogDensity: 0.009,
      floorBaseHex: 0x1c263b,
      floorAltHex: 0x25334f,
      floorSeamHex: 0x0d121f,
      structureHex: 0x202b42,
      skylineHex: 0x12192a,
      neonPrimaryHex: 0x00f0ff,
      neonSecondaryHex: 0x2cf2d6,
      accentHex: 0x00f0ff,
      keyLightHex: 0xcbe8ff,
      rimLightHex: 0x8b5cf6,
      hemiSkyHex: 0x3a5a96,
      hemiGroundHex: 0x131a2c,
      dustCount: 16
    }
  },

  foundry_conduits: {
    id: 'foundry_conduits',
    number: 2,
    name: 'POWER TUNNELS',
    shortName: 'TUNNELS',
    difficultyLabel: 'II · SURGE',
    stars: 2,
    summary: 'Live floor rails & air ships · Boss: Aerial Harvester',
    arenaHoldSeconds: 52,
    corridorName: 'CONDUIT GAUNTLET',
    bossChamberName: 'SKY DECK',
    corridorBarricades: [
      { x: 2.8, z: -39, halfW: 1.75, halfD: 0.85 },
      { x: -2.8, z: -52, halfW: 1.75, halfD: 0.85 },
      { x: 0, z: -65, halfW: 2.0, halfD: 0.9 }
    ],
    corridorBoostPads: [
      [-3.5, -37],
      [3.5, -53],
      [-3.5, -67]
    ],
    bossChamberBoostPads: [
      [-13.5, -93],
      [13.5, -93],
      [-13.5, -110.5],
      [13.5, -110.5]
    ],
    corridorAmbushes: [
      { id: 'fc_amb1', triggerZ: -35, spawns: [{ archetype: 'needle', count: 3 }, { archetype: 'sentry', count: 1 }] },
      { id: 'fc_amb2', triggerZ: -50, spawns: [{ archetype: 'aegis_node', count: 1 }, { archetype: 'scrapper', count: 4 }, { archetype: 'sentry', count: 1 }] },
      { id: 'fc_amb3', triggerZ: -65, spawns: [{ archetype: 'bulwark', count: 1 }, { archetype: 'sentry', count: 2 }] }
    ],
    bossKind: 'aerial_harvester',
    bossName: 'AERIAL HARVESTER',
    bossSpawnSeconds: 135,
    bossHpScale: 1.15,
    enemySpeedScale: 1.05,
    fragmentMultiplier: 1.15,
    enableJump: true,
    enableSkyLance: true,
    boostPadPositions: [
      [-12.0, -12.0],
      [12.0, -12.0],
      [-12.0, 12.0],
      [12.0, 12.0]
    ],
    hazards: {
      conduits: true,
      cover: true,
      pylons: true,
      launchPad: true,
      sweeper: false,
      dualSweeper: false,
      dangerZone: false
    },
    waveSchedule: [
      {
        id: 'fc_skywatch',
        label: 'WAVE 1 · SKYWATCH',
        startSeconds: 0,
        endSeconds: 45,
        spawnInterval: 1.02,
        batchSize: 2,
        hpScale: 1.12,
        damageScale: 1.05,
        weights: { scrapper: 0.56, needle: 0.24, sentry: 0.2 }
      },
      {
        id: 'fc_shieldwall',
        label: 'WAVE 2 · AEGIS ESCORT',
        startSeconds: 45,
        endSeconds: 90,
        spawnInterval: 0.92,
        batchSize: 3,
        hpScale: 1.3,
        damageScale: 1.12,
        weights: { scrapper: 0.42, needle: 0.24, sentry: 0.22, aegis_node: 0.12 }
      },
      {
        id: 'fc_breach',
        label: 'WAVE 3 · FOUNDRY BREACH',
        startSeconds: 90,
        endSeconds: 135,
        spawnInterval: 0.85,
        batchSize: 3,
        hpScale: 1.48,
        damageScale: 1.2,
        weights: {
          scrapper: 0.34,
          needle: 0.22,
          sentry: 0.22,
          bulwark: 0.12,
          aegis_node: 0.1
        }
      },
      {
        id: 'fc_boss',
        label: 'AERIAL HARVESTER',
        startSeconds: 135,
        endSeconds: 99999,
        spawnInterval: 5.5,
        batchSize: 1,
        hpScale: 1.35,
        damageScale: 1.15,
        weights: { scrapper: 0.5, needle: 0.25, sentry: 0.25 }
      }
    ],
    theme: {
      voidHex: 0x150b06,
      fogDensity: 0.0105,
      floorBaseHex: 0x33241d,
      floorAltHex: 0x453025,
      floorSeamHex: 0x180e0a,
      structureHex: 0x3d291f,
      skylineHex: 0x21140e,
      neonPrimaryHex: 0xffb020,
      neonSecondaryHex: 0xff6b1a,
      accentHex: 0xffb020,
      keyLightHex: 0xffddb0,
      rimLightHex: 0xff6b1a,
      hemiSkyHex: 0x8a522a,
      hemiGroundHex: 0x26140c,
      dustCount: 36
    }
  },

  reactor_core: {
    id: 'reactor_core',
    number: 3,
    name: 'MAIN GENERATOR',
    shortName: 'GENERATOR',
    difficultyLabel: 'III · OVERLOAD',
    stars: 3,
    summary: 'Sweeper beams & mines · Final Boss: Warden-09',
    arenaHoldSeconds: 58,
    corridorName: 'REACTOR CAUSEWAY',
    bossChamberName: 'WARDEN SANCTUM',
    corridorBarricades: [
      { x: -2.6, z: -38, halfW: 1.75, halfD: 0.9 },
      { x: 2.6, z: -49, halfW: 1.75, halfD: 0.9 },
      { x: -2.6, z: -60, halfW: 1.75, halfD: 0.9 },
      { x: 2.6, z: -70, halfW: 1.75, halfD: 0.9 }
    ],
    corridorBoostPads: [
      [3.4, -37],
      [-3.4, -54],
      [3.4, -69]
    ],
    bossChamberBoostPads: [
      [-13.5, -93],
      [13.5, -93],
      [-13.5, -110.5],
      [13.5, -110.5]
    ],
    corridorAmbushes: [
      { id: 'rc_amb1', triggerZ: -35, spawns: [{ archetype: 'scrapper', count: 4 }, { archetype: 'mine_weaver', count: 1 }] },
      { id: 'rc_amb2', triggerZ: -51, spawns: [{ archetype: 'bulwark', count: 1 }, { archetype: 'aegis_node', count: 1 }, { archetype: 'sentry', count: 2 }] },
      { id: 'rc_amb3', triggerZ: -66, spawns: [{ archetype: 'needle', count: 3, isElite: false }, { archetype: 'bulwark', count: 1, isElite: true }] }
    ],
    bossKind: 'reactor_warden',
    bossName: 'WARDEN-09',
    bossSpawnSeconds: 165,
    bossHpScale: 1.15,
    enemySpeedScale: 1.12,
    fragmentMultiplier: 1.3,
    enableJump: true,
    enableSkyLance: true,
    boostPadPositions: [
      [-12.0, -12.0],
      [12.0, -12.0],
      [-12.0, 12.0],
      [12.0, 12.0]
    ],
    hazards: {
      conduits: true,
      cover: true,
      pylons: true,
      launchPad: true,
      sweeper: true,
      dualSweeper: false,
      dangerZone: false
    },
    waveSchedule: [
      {
        id: 'rc_lockdown',
        label: 'WAVE 1 · INNER RING',
        startSeconds: 0,
        endSeconds: 50,
        spawnInterval: 0.94,
        batchSize: 3,
        hpScale: 1.28,
        damageScale: 1.12,
        weights: { scrapper: 0.44, needle: 0.24, sentry: 0.16, aegis_node: 0.08, mine_weaver: 0.08 }
      },
      {
        id: 'rc_overload',
        label: 'WAVE 2 · REACTOR SURGE',
        startSeconds: 50,
        endSeconds: 105,
        spawnInterval: 0.84,
        batchSize: 3,
        hpScale: 1.52,
        damageScale: 1.24,
        weights: {
          scrapper: 0.32,
          needle: 0.22,
          sentry: 0.18,
          bulwark: 0.12,
          aegis_node: 0.08,
          mine_weaver: 0.08
        }
      },
      {
        id: 'rc_escalation',
        label: 'WAVE 3 · WARDEN APPROACH',
        startSeconds: 105,
        endSeconds: 165,
        spawnInterval: 0.74,
        batchSize: 4,
        hpScale: 1.75,
        damageScale: 1.32,
        weights: {
          scrapper: 0.25,
          needle: 0.22,
          sentry: 0.2,
          bulwark: 0.15,
          aegis_node: 0.09,
          mine_weaver: 0.09
        }
      },
      {
        id: 'rc_boss',
        label: 'WARDEN-09',
        startSeconds: 165,
        endSeconds: 99999,
        spawnInterval: 6.2,
        batchSize: 1,
        hpScale: 1.6,
        damageScale: 1.25,
        weights: { scrapper: 0.65, needle: 0.35 }
      }
    ],
    theme: {
      voidHex: 0x0b0618,
      fogDensity: 0.0115,
      floorBaseHex: 0x21193d,
      floorAltHex: 0x2e2354,
      floorSeamHex: 0x100b24,
      structureHex: 0x2a204d,
      skylineHex: 0x160f30,
      neonPrimaryHex: 0xff2bd6,
      neonSecondaryHex: 0x34f59a,
      accentHex: 0xc084fc,
      keyLightHex: 0xead8ff,
      rimLightHex: 0x34f59a,
      hemiSkyHex: 0x6b3fa8,
      hemiGroundHex: 0x1b1233,
      dustCount: 54
    }
  },

  apex_blackout: {
    id: 'apex_blackout',
    number: 4,
    name: 'BLACKOUT OVERRIDE',
    shortName: 'NIGHTMARE',
    difficultyLabel: 'IV · NIGHTMARE',
    stars: 4,
    summary: 'Dual beams & heat zones · Overclocked Warden-09 · 1.6× Shards',
    arenaHoldSeconds: 65,
    corridorName: 'NIGHTMARE EXPRESSWAY',
    bossChamberName: 'APEX CORE',
    corridorBarricades: [
      { x: 0, z: -38, halfW: 2.0, halfD: 0.9 },
      { x: -2.8, z: -49, halfW: 1.75, halfD: 0.9 },
      { x: 2.8, z: -60, halfW: 1.75, halfD: 0.9 },
      { x: 0, z: -70, halfW: 2.0, halfD: 0.9 }
    ],
    corridorBoostPads: [
      [-3.8, -38],
      [3.8, -55],
      [-3.8, -70]
    ],
    bossChamberBoostPads: [
      [-13.5, -93],
      [13.5, -93],
      [-13.5, -110.5],
      [13.5, -110.5]
    ],
    corridorAmbushes: [
      { id: 'ab_amb1', triggerZ: -35, spawns: [{ archetype: 'needle', count: 4 }, { archetype: 'mine_weaver', count: 2 }] },
      { id: 'ab_amb2', triggerZ: -51, spawns: [{ archetype: 'bulwark', count: 1, isElite: true }, { archetype: 'aegis_node', count: 2 }, { archetype: 'sentry', count: 2 }] },
      { id: 'ab_amb3', triggerZ: -66, spawns: [{ archetype: 'bulwark', count: 2 }, { archetype: 'sentry', count: 3 }] }
    ],
    bossKind: 'reactor_warden',
    bossName: 'WARDEN-09 APEX',
    bossSpawnSeconds: 195,
    bossHpScale: 1.45,
    enemySpeedScale: 1.22,
    fragmentMultiplier: 1.6,
    enableJump: true,
    enableSkyLance: true,
    boostPadPositions: [
      [-12.0, -12.0],
      [12.0, -12.0],
      [-12.0, 12.0],
      [12.0, 12.0]
    ],
    hazards: {
      conduits: true,
      cover: true,
      pylons: true,
      launchPad: true,
      sweeper: true,
      dualSweeper: true,
      dangerZone: true
    },
    waveSchedule: [
      {
        id: 'ab_shock',
        label: 'WAVE 1 · BLACKOUT SHOCK',
        startSeconds: 0,
        endSeconds: 60,
        spawnInterval: 0.85,
        batchSize: 3,
        hpScale: 1.52,
        damageScale: 1.24,
        weights: {
          scrapper: 0.34,
          needle: 0.24,
          sentry: 0.18,
          bulwark: 0.1,
          aegis_node: 0.07,
          mine_weaver: 0.07
        }
      },
      {
        id: 'ab_domain',
        label: 'WAVE 2 · GRID COLLAPSE',
        startSeconds: 60,
        endSeconds: 125,
        spawnInterval: 0.74,
        batchSize: 4,
        hpScale: 1.82,
        damageScale: 1.36,
        weights: {
          scrapper: 0.26,
          needle: 0.22,
          sentry: 0.2,
          bulwark: 0.14,
          aegis_node: 0.09,
          mine_weaver: 0.09
        }
      },
      {
        id: 'ab_apex',
        label: 'WAVE 3 · NIGHTMARE SURGE',
        startSeconds: 125,
        endSeconds: 195,
        spawnInterval: 0.65,
        batchSize: 4,
        hpScale: 2.1,
        damageScale: 1.48,
        weights: {
          scrapper: 0.2,
          needle: 0.2,
          sentry: 0.22,
          bulwark: 0.18,
          aegis_node: 0.1,
          mine_weaver: 0.1
        }
      },
      {
        id: 'ab_boss',
        label: 'WARDEN-09 APEX',
        startSeconds: 195,
        endSeconds: 99999,
        spawnInterval: 5.5,
        batchSize: 1,
        hpScale: 1.85,
        damageScale: 1.38,
        weights: { scrapper: 0.55, needle: 0.25, sentry: 0.2 }
      }
    ],
    theme: {
      voidHex: 0x160409,
      fogDensity: 0.0125,
      floorBaseHex: 0x29141c,
      floorAltHex: 0x3a1c27,
      floorSeamHex: 0x14070c,
      structureHex: 0x331720,
      skylineHex: 0x1d0a11,
      neonPrimaryHex: 0xff2e4c,
      neonSecondaryHex: 0xff6b1a,
      accentHex: 0xff2e4c,
      keyLightHex: 0xffd0d8,
      rimLightHex: 0xff2e4c,
      hemiSkyHex: 0x8c243a,
      hemiGroundHex: 0x210910,
      dustCount: 70
    }
  }
};

export function getArenaDefinition(id: ArenaId | undefined): ArenaDefinition {
  if (id && id in ARENA_DEFINITIONS) {
    return ARENA_DEFINITIONS[id];
  }
  return ARENA_DEFINITIONS.sector_9;
}

export function getNextArenaId(id: ArenaId): ArenaId | null {
  const idx = ARENA_ORDER.indexOf(id);
  if (idx === -1 || idx + 1 >= ARENA_ORDER.length) return null;
  return ARENA_ORDER[idx + 1] ?? null;
}
