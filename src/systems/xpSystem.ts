import type { LevelBounds, PlayerState, SimEvent, XpFragment } from '../core/types';
import { ZONE_A_BOUNDS } from './levelLayout';

export function xpRequiredForLevel(level: number): number {
  const lvl = Math.max(1, Math.floor(level));
  return Math.round(28 + (lvl - 1) * 24 + Math.pow(lvl - 1, 1.55) * 10);
}

export interface XpUpdateResult {
  leveledUpCount: number;
}

export function spawnXpFragment(
  fragments: XpFragment[],
  nextId: () => number,
  x: number,
  z: number,
  value: number,
  bounds: LevelBounds = ZONE_A_BOUNDS
): void {
  const clampedX = Math.max(bounds.minX, Math.min(bounds.maxX, x));
  const clampedZ = Math.max(bounds.minZ, Math.min(bounds.maxZ, z));
  fragments.push({
    id: nextId(),
    x: clampedX,
    z: clampedZ,
    value,
    bobOffset: (fragments.length * 0.73) % (Math.PI * 2),
    magnetized: false
  });
}

export function magnetizeAllXp(fragments: XpFragment[]): void {
  for (const frag of fragments) {
    frag.magnetized = true;
  }
}

export function updateXpPickups(
  dt: number,
  player: PlayerState,
  fragments: XpFragment[],
  events: SimEvent[]
): XpUpdateResult {
  const magnetRange = player.pickupRadius * 2.8;
  const collectRadius = Math.max(0.85, player.pickupRadius * 0.68);
  const pullSpeed = 16.5;
  let leveledUpCount = 0;

  for (let i = fragments.length - 1; i >= 0; i--) {
    const frag = fragments[i];
    if (!frag) continue;
    const dx = player.x - frag.x;
    const dz = player.z - frag.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= magnetRange) {
      frag.magnetized = true;
    }

    if (frag.magnetized && dist > 0.001) {
      const step = Math.min(dist, pullSpeed * dt);
      frag.x += (dx / dist) * step;
      frag.z += (dz / dist) * step;
    }

    if (dist <= collectRadius) {
      const gained = Math.max(1, Math.round(frag.value * player.xpMultiplier));
      player.xp += gained;
      events.push({ type: 'xp_pickup', x: frag.x, z: frag.z });
      events.push({ type: 'xp_gain_popup', x: frag.x, z: frag.z, amount: gained });
      fragments.splice(i, 1);

      while (player.xp >= player.xpToNext) {
        player.xp -= player.xpToNext;
        player.level += 1;
        player.xpToNext = xpRequiredForLevel(player.level);
        leveledUpCount += 1;
        events.push({ type: 'level_up', level: player.level });
      }
    }
  }

  return { leveledUpCount };
}
