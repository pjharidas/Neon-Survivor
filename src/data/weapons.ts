export const WEAPON_DEFAULTS = {
  pulseBolt: {
    damage: 18,
    interval: 0.62,
    minInterval: 0.14,
    range: 12.0,
    projectileSpeed: 15.5,
    projectileRadius: 0.26,
    projectileCount: 1,
    pierce: 0,
    spreadRadians: 0.14,
    knockbackForce: 1.6
  },
  arcOrbit: {
    damage: 28,
    radius: 2.4,
    angularSpeed: 3.4,
    unlockBlades: 2,
    maxBlades: 6,
    hitRadius: 0.62,
    perTargetCooldown: 0.65,
    knockbackForce: 2.4
  },
  novaBurst: {
    damage: 50,
    radius: 4.5,
    cooldown: 3.6,
    minCooldown: 1.1,
    knockbackForce: 4.5
  },
  skyLance: {
    damage: 52,
    interval: 0.52,
    minInterval: 0.22,
    range: 18.5,
    aimConeRadians: 0.78
  }
} as const;
