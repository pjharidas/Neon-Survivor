import type { EnemyArchetype } from '../core/types';

export interface WavePhase {
  id: string;
  label: string;
  startSeconds: number;
  endSeconds: number;
  spawnInterval: number;
  batchSize: number;
  hpScale: number;
  damageScale: number;
  weights: Partial<Record<EnemyArchetype, number>>;
}

export const DEFAULT_WAVE_SCHEDULE: readonly WavePhase[] = [
  {
    id: 'warmup',
    label: 'WARM-UP',
    startSeconds: 0,
    endSeconds: 35,
    spawnInterval: 1.05,
    batchSize: 2,
    hpScale: 1.0,
    damageScale: 1.0,
    weights: { scrapper: 1 }
  },
  {
    id: 'first_pressure',
    label: 'FIRST PRESSURE',
    startSeconds: 35,
    endSeconds: 85,
    spawnInterval: 0.95,
    batchSize: 2,
    hpScale: 1.15,
    damageScale: 1.05,
    weights: { scrapper: 0.68, needle: 0.32 }
  },
  {
    id: 'ranged_threat',
    label: 'RANGED THREAT',
    startSeconds: 85,
    endSeconds: 145,
    spawnInterval: 0.9,
    batchSize: 3,
    hpScale: 1.3,
    damageScale: 1.12,
    weights: { scrapper: 0.52, needle: 0.3, sentry: 0.1, aegis_node: 0.08 }
  },
  {
    id: 'heavy_pressure',
    label: 'HEAVY PRESSURE',
    startSeconds: 145,
    endSeconds: 230,
    spawnInterval: 0.85,
    batchSize: 3,
    hpScale: 1.5,
    damageScale: 1.2,
    weights: {
      scrapper: 0.36,
      needle: 0.24,
      sentry: 0.14,
      bulwark: 0.12,
      aegis_node: 0.07,
      mine_weaver: 0.07
    }
  },
  {
    id: 'survival_test',
    label: 'SURVIVAL TEST',
    startSeconds: 230,
    endSeconds: 330,
    spawnInterval: 0.75,
    batchSize: 4,
    hpScale: 1.72,
    damageScale: 1.3,
    weights: {
      scrapper: 0.28,
      needle: 0.22,
      sentry: 0.19,
      bulwark: 0.14,
      aegis_node: 0.09,
      mine_weaver: 0.08
    }
  },
  {
    id: 'pre_boss',
    label: 'PRE-BOSS ESCALATION',
    startSeconds: 330,
    endSeconds: 420,
    spawnInterval: 0.68,
    batchSize: 4,
    hpScale: 1.95,
    damageScale: 1.4,
    weights: {
      scrapper: 0.22,
      needle: 0.21,
      sentry: 0.23,
      bulwark: 0.16,
      aegis_node: 0.09,
      mine_weaver: 0.09
    }
  },
  {
    id: 'boss_encounter',
    label: 'REACTOR WARDEN',
    startSeconds: 420,
    endSeconds: 99999,
    spawnInterval: 6.5,
    batchSize: 1,
    hpScale: 1.65,
    damageScale: 1.25,
    weights: { scrapper: 0.65, needle: 0.35 }
  }
];
