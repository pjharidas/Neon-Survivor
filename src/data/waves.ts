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
    hpScale: 1.05,
    damageScale: 1.0,
    weights: { scrapper: 0.68, needle: 0.32 }
  },
  {
    id: 'ranged_threat',
    label: 'RANGED THREAT',
    startSeconds: 85,
    endSeconds: 145,
    spawnInterval: 0.9,
    batchSize: 3,
    hpScale: 1.12,
    damageScale: 1.05,
    weights: { scrapper: 0.52, needle: 0.26, sentry: 0.22 }
  },
  {
    id: 'heavy_pressure',
    label: 'HEAVY PRESSURE',
    startSeconds: 145,
    endSeconds: 230,
    spawnInterval: 0.85,
    batchSize: 3,
    hpScale: 1.2,
    damageScale: 1.1,
    weights: { scrapper: 0.42, needle: 0.25, sentry: 0.19, bulwark: 0.14 }
  },
  {
    id: 'survival_test',
    label: 'SURVIVAL TEST',
    startSeconds: 230,
    endSeconds: 330,
    spawnInterval: 0.75,
    batchSize: 4,
    hpScale: 1.32,
    damageScale: 1.15,
    weights: { scrapper: 0.36, needle: 0.27, sentry: 0.2, bulwark: 0.17 }
  },
  {
    id: 'pre_boss',
    label: 'PRE-BOSS ESCALATION',
    startSeconds: 330,
    endSeconds: 420,
    spawnInterval: 0.68,
    batchSize: 4,
    hpScale: 1.42,
    damageScale: 1.2,
    weights: { scrapper: 0.32, needle: 0.27, sentry: 0.22, bulwark: 0.19 }
  },
  {
    id: 'boss_encounter',
    label: 'REACTOR WARDEN',
    startSeconds: 420,
    endSeconds: 99999,
    spawnInterval: 6.5,
    batchSize: 1,
    hpScale: 1.35,
    damageScale: 1.15,
    weights: { scrapper: 0.65, needle: 0.35 }
  }
];
