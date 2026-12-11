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
    endSeconds: 60,
    spawnInterval: 1.55,
    batchSize: 1,
    hpScale: 1.0,
    damageScale: 1.0,
    weights: { scrapper: 1 }
  },
  {
    id: 'first_pressure',
    label: 'FIRST PRESSURE',
    startSeconds: 60,
    endSeconds: 120,
    spawnInterval: 1.25,
    batchSize: 2,
    hpScale: 1.05,
    damageScale: 1.0,
    weights: { scrapper: 0.72, needle: 0.28 }
  },
  {
    id: 'ranged_threat',
    label: 'RANGED THREAT',
    startSeconds: 120,
    endSeconds: 180,
    spawnInterval: 1.15,
    batchSize: 2,
    hpScale: 1.12,
    damageScale: 1.05,
    weights: { scrapper: 0.56, needle: 0.24, sentry: 0.2 }
  },
  {
    id: 'heavy_pressure',
    label: 'HEAVY PRESSURE',
    startSeconds: 180,
    endSeconds: 270,
    spawnInterval: 1.0,
    batchSize: 3,
    hpScale: 1.2,
    damageScale: 1.1,
    weights: { scrapper: 0.45, needle: 0.24, sentry: 0.18, bulwark: 0.13 }
  },
  {
    id: 'survival_test',
    label: 'SURVIVAL TEST',
    startSeconds: 270,
    endSeconds: 360,
    spawnInterval: 0.85,
    batchSize: 3,
    hpScale: 1.32,
    damageScale: 1.15,
    weights: { scrapper: 0.38, needle: 0.26, sentry: 0.2, bulwark: 0.16 }
  },
  {
    id: 'pre_boss',
    label: 'PRE-BOSS ESCALATION',
    startSeconds: 360,
    endSeconds: 420,
    spawnInterval: 0.78,
    batchSize: 4,
    hpScale: 1.42,
    damageScale: 1.2,
    weights: { scrapper: 0.34, needle: 0.26, sentry: 0.22, bulwark: 0.18 }
  },
  {
    id: 'boss_encounter',
    label: 'REACTOR WARDEN',
    startSeconds: 420,
    endSeconds: 99999,
    spawnInterval: 7.5,
    batchSize: 1,
    hpScale: 1.35,
    damageScale: 1.15,
    weights: { scrapper: 0.65, needle: 0.35 }
  }
];
