export const ARENA_CONFIG = {
  size: 40,
  halfExtent: 20,
  playableHalfExtent: 18.6,
  safeSpawnDistanceFromPlayer: 9.0,
  bossSpawnPosition: { x: 0, z: -13.5 }
} as const;

export const PLAYER_CONFIG = {
  maxHp: 100,
  baseMaxShield: 15,
  baseShieldRechargeRate: 4.5,
  baseShieldRechargeDelay: 5.0,
  moveSpeed: 5.4,
  hitRadius: 0.55,
  pickupRadius: 2.0,
  dashCooldown: 1.5,
  dashDuration: 0.2,
  dashSpeed: 16.5,
  dashBurstRadius: 2.6,
  dashBurstDamage: 12,
  dashBurstKnockback: 3.0,
  momentumBuildRate: 0.4,
  momentumDecayRate: 0.85,
  momentumMaxSpeedBonus: 0.18,
  boostPadDuration: 0.95,
  boostPadSpeedMultiplier: 1.65,
  boostPadCooldown: 4.0,
  boostPadRadius: 1.35,
  phaseDodgeTriggerRadius: 1.9,
  phaseDodgeShieldRefund: 8,
  phaseDodgeOverdriveBonus: 1.2,
  jumpGravity: 24.0,
  baseJumpHeight: 1.65,
  maxJumpHeightCap: 3.3,
  jumpCooldown: 1.55,
  jumpUnlockLevel: 3,
  jumpUnlockTimeSeconds: 60,
  hitInvulnerabilityDuration: 0.45,
  baseDamageMultiplier: 1.0,
  baseCritChance: 0.15,
  baseCritMultiplier: 1.75
} as const;

export const SIMULATION_CONFIG = {
  maxDeltaSeconds: 0.05,
  normalEnemyCap: 45,
  hudSnapshotIntervalSeconds: 1 / 15,
  upgradeChoiceDurationSeconds: 5.0,
  upgradeHoldDurationSeconds: 0.55,
  bossWarningSecondsBeforeSpawn: 10,
  bossSpawnTimeSeconds: 420,
  targetRunSeconds: 480,
  overdriveDurationSeconds: 4.5,
  overdriveAttackRateMultiplier: 1.35,
  eliteKillInterval: 18,
  periodicPickupIntervalSeconds: 40,
  pickupLifetimeSeconds: 28,
  initialHealthDropCount: 0,
  maxHealthDropsOnMap: 2,
  healthDropRespawnSeconds: 18,
  healthDropHpThresholdRatio: 0.75,
  bulwarkExplosionRadius: 3.8,
  bulwarkExplosionDamage: 26,
  bulwarkExplosionFuse: 0.85,
  eliteExplosionRadius: 3.3,
  eliteExplosionDamage: 22,
  eliteExplosionFuse: 0.8,
  boostPadPositions: [
    [-8.5, -8.5],
    [8.5, -8.5],
    [-8.5, 8.5],
    [8.5, 8.5]
  ]
} as const;

export const SCORE_CONFIG = {
  bossKillBonus: 1500,
  pointsPerSecond: 5,
  pointsPerLevelAboveOne: 50
} as const;
