export const WEAPON_DEFAULTS = {
  pulseBolt: {
    damage: 18,
    interval: 0.8,
    minInterval: 0.2,
    range: 10.0,
    projectileSpeed: 12.0,
    projectileRadius: 0.22,
    projectileCount: 1,
    pierce: 0,
    spreadRadians: 0.16
  },
  arcOrbit: {
    damage: 24,
    radius: 2.2,
    angularSpeed: 2.8,
    bladeCount: 1,
    maxBlades: 5,
    hitRadius: 0.55,
    perTargetCooldown: 1.0
  },
  novaBurst: {
    damage: 35,
    radius: 4.0,
    cooldown: 5.0,
    minCooldown: 1.5
  }
} as const;
