export const ARENA_CONFIG = {
  size: 40,
  halfExtent: 20,
  playableHalfExtent: 18.6,
  safeSpawnDistanceFromPlayer: 9.0,
  bossSpawnPosition: { x: 0, z: -13.5 }
} as const;

export const PLAYER_CONFIG = {
  maxHp: 100,
  moveSpeed: 5.0,
  hitRadius: 0.55,
  pickupRadius: 1.6,
  dashCooldown: 1.8,
  dashDuration: 0.18,
  dashSpeed: 15.5,
  hitInvulnerabilityDuration: 0.45,
  baseDamageMultiplier: 1.0
} as const;

export const SIMULATION_CONFIG = {
  maxDeltaSeconds: 0.05,
  normalEnemyCap: 45,
  hudSnapshotIntervalSeconds: 1 / 15,
  bossWarningSecondsBeforeSpawn: 10,
  bossSpawnTimeSeconds: 420,
  targetRunSeconds: 480
} as const;

export const SCORE_CONFIG = {
  bossKillBonus: 1500,
  pointsPerSecond: 5,
  pointsPerLevelAboveOne: 50
} as const;
