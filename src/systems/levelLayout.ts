import type {
  ArenaCoverPanel,
  ArenaInteractable,
  ArenaPylon,
  CorridorBarricade,
  LevelBounds,
  SectorStagePhase
} from '../core/types';

export const GAUNTLET_LAYOUT = {
  zoneAHalfW: 28.4,
  zoneAMinZ: -28.4,
  zoneAMaxZ: 28.4,
  gate1Z: -30.0,
  gateHalfW: 5.2,
  corridorHalfW: 7.4,
  corridorMinZ: -78.5,
  corridorMaxZ: -29.2,
  gate2Z: -78.5,
  zoneCHalfW: 25.0,
  zoneCMinZ: -124.0,
  zoneCMaxZ: -79.6,
  zoneCCenterZ: -101.8,
  bossSpawnZ: -112.0,
  bossTriggerZ: -82.5,
  exitGateZ: -125.0,
  exitPortalTriggerZ: -126.5,
  exitMaxNorthZ: -129.0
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
  centerZ: -54.0
};

export const ZONE_C_BOUNDS: LevelBounds = {
  minX: -GAUNTLET_LAYOUT.zoneCHalfW,
  maxX: GAUNTLET_LAYOUT.zoneCHalfW,
  minZ: GAUNTLET_LAYOUT.zoneCMinZ,
  maxZ: GAUNTLET_LAYOUT.zoneCMaxZ,
  centerZ: GAUNTLET_LAYOUT.zoneCCenterZ
};

export const FULL_GAUNTLET_PROJECTILE_BOUNDS: LevelBounds = {
  minX: -31.0,
  maxX: 31.0,
  minZ: -129.0,
  maxZ: 31.0,
  centerZ: -49.0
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
    return { minX: -30, maxX: 30, minZ: -30, maxZ: 30, centerZ: 0 };
  }
  if (phase === 'corridor_run') {
    return FULL_GAUNTLET_PROJECTILE_BOUNDS;
  }
  return {
    minX: -27,
    maxX: 27,
    minZ: -127,
    maxZ: -78,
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
  if (z >= L.gate1Z - 0.6) {
    if (Math.abs(x) <= gateLimX) {
      return { x: clampVal(x, -gateLimX, gateLimX), z };
    }
    return {
      x: clampVal(x, -(L.zoneAHalfW - radius), L.zoneAHalfW - radius),
      z: L.zoneAMinZ + radius
    };
  }

  // Inside Corridor B bridge
  if (z >= L.gate2Z + 0.7) {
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

export const GATE_PILLAR_OBSTACLES: readonly CorridorBarricade[] = [
  { id: -101, x: -5.95, z: GAUNTLET_LAYOUT.gate1Z, halfW: 0.75, halfD: 0.75 },
  { id: -102, x: 5.95, z: GAUNTLET_LAYOUT.gate1Z, halfW: 0.75, halfD: 0.75 },
  { id: -103, x: -5.95, z: GAUNTLET_LAYOUT.gate2Z, halfW: 0.75, halfD: 0.75 },
  { id: -104, x: 5.95, z: GAUNTLET_LAYOUT.gate2Z, halfW: 0.75, halfD: 0.75 },
  { id: -105, x: -5.95, z: GAUNTLET_LAYOUT.exitGateZ, halfW: 0.75, halfD: 0.75 },
  { id: -106, x: 5.95, z: GAUNTLET_LAYOUT.exitGateZ, halfW: 0.75, halfD: 0.75 }
];

export const BOSS_CHAMBER_PILLARS: readonly CorridorBarricade[] = [
  { id: -201, x: -13.5, z: -93.0, halfW: 1.6, halfD: 1.6 },
  { id: -202, x: 13.5, z: -93.0, halfW: 1.6, halfD: 1.6 },
  { id: -203, x: -13.5, z: -110.5, halfW: 1.6, halfD: 1.6 },
  { id: -204, x: 13.5, z: -110.5, halfW: 1.6, halfD: 1.6 }
];

function pushOutAabb(
  x: number,
  z: number,
  radius: number,
  bx: number,
  bz: number,
  halfW: number,
  halfD: number
): { x: number; z: number } {
  const dx = x - bx;
  const dz = z - bz;
  const minW = halfW + radius;
  const minD = halfD + radius;
  if (Math.abs(dx) < minW && Math.abs(dz) < minD) {
    const penX = minW - Math.abs(dx);
    const penZ = minD - Math.abs(dz);
    if (penX < penZ) {
      return { x: bx + (dx >= 0 ? minW : -minW), z };
    }
    return { x, z: bz + (dz >= 0 ? minD : -minD) };
  }
  return { x, z };
}

export function resolveMapObstacles(
  x: number,
  z: number,
  radius: number,
  phase: SectorStagePhase,
  barricades?: readonly CorridorBarricade[],
  coverPanels?: readonly ArenaCoverPanel[],
  pylons?: readonly ArenaPylon[],
  interactables?: readonly ArenaInteractable[]
): { x: number; z: number } {
  let pos = clampToWalkableSpace(x, z, phase, radius);

  if (barricades && barricades.length > 0) {
    for (let i = 0; i < barricades.length; i++) {
      const b = barricades[i];
      if (!b) continue;
      pos = pushOutAabb(pos.x, pos.z, radius, b.x, b.z, b.halfW, b.halfD);
    }
  }

  for (let i = 0; i < GATE_PILLAR_OBSTACLES.length; i++) {
    const g = GATE_PILLAR_OBSTACLES[i];
    if (!g) continue;
    pos = pushOutAabb(pos.x, pos.z, radius, g.x, g.z, g.halfW, g.halfD);
  }

  if (phase === 'corridor_run' || phase === 'boss_fight' || phase === 'sector_exit') {
    for (let i = 0; i < BOSS_CHAMBER_PILLARS.length; i++) {
      const col = BOSS_CHAMBER_PILLARS[i];
      if (!col) continue;
      pos = pushOutAabb(pos.x, pos.z, radius, col.x, col.z, col.halfW, col.halfD);
    }
  }

  if (coverPanels && coverPanels.length > 0) {
    for (let i = 0; i < coverPanels.length; i++) {
      const cp = coverPanels[i];
      if (!cp || !cp.raised) continue;
      pos = pushOutAabb(pos.x, pos.z, radius, cp.x, cp.z, cp.halfW, cp.halfD);
    }
  }

  if (pylons && pylons.length > 0) {
    const pylonCoreR = 0.72 + radius;
    for (let i = 0; i < pylons.length; i++) {
      const py = pylons[i];
      if (!py || !py.active) continue;
      const dx = pos.x - py.x;
      const dz = pos.z - py.z;
      const d = Math.hypot(dx, dz);
      if (d < pylonCoreR) {
        if (d > 0.001) {
          pos = {
            x: py.x + (dx / d) * pylonCoreR,
            z: py.z + (dz / d) * pylonCoreR
          };
        } else {
          pos = { x: py.x + pylonCoreR, z: py.z };
        }
      }
    }
  }

  if (interactables && interactables.length > 0) {
    for (let i = 0; i < interactables.length; i++) {
      const item = interactables[i];
      if (!item || !item.active || item.kind !== 'plasma_barrel') continue;
      const minR = item.radius + radius;
      const dx = pos.x - item.x;
      const dz = pos.z - item.z;
      const d = Math.hypot(dx, dz);
      if (d < minR) {
        if (d > 0.001) {
          pos = {
            x: item.x + (dx / d) * minR,
            z: item.z + (dz / d) * minR
          };
        } else {
          pos = { x: item.x + minR, z: item.z };
        }
      }
    }
  }

  return clampToWalkableSpace(pos.x, pos.z, phase, radius);
}

export function isPointInSolidObstacle(
  x: number,
  z: number,
  barricades?: readonly CorridorBarricade[],
  coverPanels?: readonly ArenaCoverPanel[],
  pylons?: readonly ArenaPylon[],
  pad = 0.22
): boolean {
  if (barricades && isPointInBarricade(x, z, barricades, pad)) return true;
  if (isPointInBarricade(x, z, GATE_PILLAR_OBSTACLES, pad)) return true;
  if (isPointInBarricade(x, z, BOSS_CHAMBER_PILLARS, pad)) return true;
  if (coverPanels) {
    for (let i = 0; i < coverPanels.length; i++) {
      const cp = coverPanels[i];
      if (!cp || !cp.raised) continue;
      if (Math.abs(x - cp.x) <= cp.halfW + pad && Math.abs(z - cp.z) <= cp.halfD + pad) {
        return true;
      }
    }
  }
  if (pylons) {
    for (let i = 0; i < pylons.length; i++) {
      const py = pylons[i];
      if (!py || !py.active) continue;
      if (Math.hypot(x - py.x, z - py.z) <= 0.72 + pad) return true;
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
