import type {
  CorridorBarricade,
  LevelBounds,
  SectorStagePhase
} from '../core/types';

export const GAUNTLET_LAYOUT = {
  zoneAHalfW: 18.6,
  zoneAMinZ: -18.6,
  zoneAMaxZ: 18.6,
  gate1Z: -20.0,
  gateHalfW: 4.4,
  corridorHalfW: 5.4,
  corridorMinZ: -66.5,
  corridorMaxZ: -19.2,
  gate2Z: -66.5,
  zoneCHalfW: 17.2,
  zoneCMinZ: -101.0,
  zoneCMaxZ: -67.6,
  zoneCCenterZ: -84.0,
  bossSpawnZ: -92.0,
  bossTriggerZ: -70.0,
  exitGateZ: -102.0,
  exitPortalTriggerZ: -103.5,
  exitMaxNorthZ: -106.0
} as const;

export const ZONE_A_BOUNDS: LevelBounds = {
  minX: -GAUNTLET_LAYOUT.zoneAHalfW,
  maxX: GAUNTLET_LAYOUT.zoneAHalfW,
  minZ: GAUNTLET_LAYOUT.zoneAMinZ,
  maxZ: GAUNTLET_LAYOUT.zoneAMaxZ,
  centerZ: 0
};

export const CORRIDOR_B_BOUNDS: LevelBounds = {
  minX: -GAUNTLET_LAYOUT.corridorHalfW,
  maxX: GAUNTLET_LAYOUT.corridorHalfW,
  minZ: GAUNTLET_LAYOUT.corridorMinZ,
  maxZ: GAUNTLET_LAYOUT.corridorMaxZ,
  centerZ: -43.0
};

export const ZONE_C_BOUNDS: LevelBounds = {
  minX: -GAUNTLET_LAYOUT.zoneCHalfW,
  maxX: GAUNTLET_LAYOUT.zoneCHalfW,
  minZ: GAUNTLET_LAYOUT.zoneCMinZ,
  maxZ: GAUNTLET_LAYOUT.zoneCMaxZ,
  centerZ: GAUNTLET_LAYOUT.zoneCCenterZ
};

export const FULL_GAUNTLET_PROJECTILE_BOUNDS: LevelBounds = {
  minX: -20.5,
  maxX: 20.5,
  minZ: -106.0,
  maxZ: 21.0,
  centerZ: -42.5
};

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getActiveZoneBounds(phase: SectorStagePhase): LevelBounds {
  if (phase === 'corridor_run') return CORRIDOR_B_BOUNDS;
  if (phase === 'boss_fight' || phase === 'sector_exit') return ZONE_C_BOUNDS;
  return ZONE_A_BOUNDS;
}

export function getProjectileBounds(phase: SectorStagePhase): LevelBounds {
  if (phase === 'arena_hold') {
    return { minX: -20, maxX: 20, minZ: -20, maxZ: 20, centerZ: 0 };
  }
  if (phase === 'corridor_run') {
    return FULL_GAUNTLET_PROJECTILE_BOUNDS;
  }
  return {
    minX: -19.5,
    maxX: 19.5,
    minZ: -104,
    maxZ: -66,
    centerZ: GAUNTLET_LAYOUT.zoneCCenterZ
  };
}

export function clampToWalkableSpace(
  x: number,
  z: number,
  phase: SectorStagePhase,
  radius = 0
): { x: number; z: number } {
  const L = GAUNTLET_LAYOUT;

  if (phase === 'arena_hold') {
    const limX = L.zoneAHalfW - radius;
    return {
      x: clampVal(x, -limX, limX),
      z: clampVal(z, L.zoneAMinZ + radius, L.zoneAMaxZ - radius)
    };
  }

  if (phase === 'boss_fight') {
    const limX = L.zoneCHalfW - radius;
    return {
      x: clampVal(x, -limX, limX),
      z: clampVal(z, L.zoneCMinZ + radius, L.zoneCMaxZ - radius)
    };
  }

  if (phase === 'sector_exit') {
    const gateLimX = L.gateHalfW - radius;
    if (z < L.zoneCMinZ + radius) {
      if (Math.abs(x) <= gateLimX) {
        return {
          x: clampVal(x, -gateLimX, gateLimX),
          z: clampVal(z, L.exitMaxNorthZ + radius, L.zoneCMaxZ - radius)
        };
      }
      return {
        x: clampVal(x, -(L.zoneCHalfW - radius), L.zoneCHalfW - radius),
        z: L.zoneCMinZ + radius
      };
    }
    return {
      x: clampVal(x, -(L.zoneCHalfW - radius), L.zoneCHalfW - radius),
      z: clampVal(z, L.zoneCMinZ + radius, L.zoneCMaxZ - radius)
    };
  }

  // 'corridor_run': Zone A + Gate 1 + Corridor B + Gate 2 + entry into Zone C
  const gateLimX = L.gateHalfW - radius;
  const corrLimX = L.corridorHalfW - radius;

  if (z >= L.zoneAMinZ + radius) {
    return {
      x: clampVal(x, -(L.zoneAHalfW - radius), L.zoneAHalfW - radius),
      z: Math.min(L.zoneAMaxZ - radius, z)
    };
  }

  // Crossing Zone A North wall into Gate 1 doorway
  if (z >= -20.6) {
    if (Math.abs(x) <= gateLimX) {
      return { x: clampVal(x, -gateLimX, gateLimX), z };
    }
    return {
      x: clampVal(x, -(L.zoneAHalfW - radius), L.zoneAHalfW - radius),
      z: L.zoneAMinZ + radius
    };
  }

  // Inside Corridor B bridge
  if (z >= -65.8) {
    return {
      x: clampVal(x, -corrLimX, corrLimX),
      z
    };
  }

  // Crossing Gate 2 into Boss Chamber C
  if (z >= L.zoneCMaxZ) {
    return {
      x: clampVal(x, -gateLimX, gateLimX),
      z
    };
  }

  return {
    x: clampVal(x, -(L.zoneCHalfW - radius), L.zoneCHalfW - radius),
    z: clampVal(z, L.zoneCMinZ + radius, L.zoneCMaxZ)
  };
}

export function resolveBarricadeCollision(
  x: number,
  z: number,
  radius: number,
  barricades: readonly CorridorBarricade[]
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (let i = 0; i < barricades.length; i++) {
    const b = barricades[i];
    if (!b) continue;
    const dx = rx - b.x;
    const dz = rz - b.z;
    const minW = b.halfW + radius;
    const minD = b.halfD + radius;
    if (Math.abs(dx) < minW && Math.abs(dz) < minD) {
      const penX = minW - Math.abs(dx);
      const penZ = minD - Math.abs(dz);
      if (penX < penZ) {
        rx = b.x + (dx >= 0 ? minW : -minW);
      } else {
        rz = b.z + (dz >= 0 ? minD : -minD);
      }
    }
  }
  return { x: rx, z: rz };
}

export function isPointInBarricade(
  x: number,
  z: number,
  barricades: readonly CorridorBarricade[],
  pad = 0.22
): boolean {
  for (let i = 0; i < barricades.length; i++) {
    const b = barricades[i];
    if (!b) continue;
    if (Math.abs(x - b.x) <= b.halfW + pad && Math.abs(z - b.z) <= b.halfD + pad) {
      return true;
    }
  }
  return false;
}

export function getGoalDistanceMeters(z: number, phase: SectorStagePhase): number | null {
  if (phase === 'corridor_run') {
    return Math.max(0, Math.round(z - GAUNTLET_LAYOUT.bossTriggerZ));
  }
  if (phase === 'sector_exit') {
    return Math.max(0, Math.round(z - GAUNTLET_LAYOUT.exitPortalTriggerZ));
  }
  return null;
}
