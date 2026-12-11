import { ARENA_CONFIG, PLAYER_CONFIG, SIMULATION_CONFIG } from '../data/config';
import { ENEMY_DEFINITIONS } from '../data/enemies';
import type { RngSource } from '../core/rng';
import type {
  EnemyArchetype,
  EnemyEntity,
  PlayerState,
  ProjectileEntity,
  SimEvent
} from '../core/types';
import { applyDamageToPlayer } from './combatSystem';

export function pickSafePerimeterPoint(
  rng: RngSource,
  player: PlayerState
): { x: number; z: number } {
  const edge = ARENA_CONFIG.playableHalfExtent - 0.3;
  const minDist = ARENA_CONFIG.safeSpawnDistanceFromPlayer;

  for (let attempt = 0; attempt < 16; attempt++) {
    const side = rng.int(0, 4);
    const t = rng.range(-edge, edge);
    let x = 0;
    let z = 0;
    if (side === 0) {
      x = t;
      z = -edge;
    } else if (side === 1) {
      x = t;
      z = edge;
    } else if (side === 2) {
      x = -edge;
      z = t;
    } else {
      x = edge;
      z = t;
    }

    if (Math.hypot(x - player.x, z - player.z) >= minDist) {
      return { x, z };
    }
  }

  const fx = player.x >= 0 ? -edge : edge;
  const fz = player.z >= 0 ? -edge : edge;
  return { x: fx, z: fz };
}

export function spawnEnemy(
  enemies: EnemyEntity[],
  rng: RngSource,
  nextId: () => number,
  player: PlayerState,
  archetype: EnemyArchetype,
  hpScale = 1,
  damageScale = 1,
  events?: SimEvent[],
  isElite = false
): EnemyEntity | null {
  if (enemies.length >= SIMULATION_CONFIG.normalEnemyCap) {
    return null;
  }

  const def = ENEMY_DEFINITIONS[archetype];
  const pos = pickSafePerimeterPoint(rng, player);
  const eliteHpMult = isElite ? 2.2 : 1.0;
  const eliteSpeedMult = isElite ? 1.2 : 1.0;
  const eliteRewardMult = isElite ? 3 : 1;
  const maxHp = Math.round(def.maxHp * hpScale * eliteHpMult);
  const angleToPlayer = Math.atan2(player.x - pos.x, player.z - pos.z);

  const entity: EnemyEntity = {
    id: nextId(),
    archetype,
    isElite,
    isFlying: def.isFlying,
    altitude: def.altitude,
    clearanceHeight: def.clearanceHeight,
    x: pos.x,
    z: pos.z,
    vx: 0,
    vz: 0,
    knockbackX: 0,
    knockbackZ: 0,
    facingAngle: angleToPlayer,
    hp: maxHp,
    maxHp,
    speed: def.speed * eliteSpeedMult,
    contactDamage: def.contactDamage,
    hitRadius: def.hitRadius * (isElite ? 1.25 : 1.0),
    xpReward: def.xpReward * eliteRewardMult,
    scoreReward: def.scoreReward * eliteRewardMult,
    damageScale,
    hitFlashTimer: 0,
    spawnFlashTimer: 0.35,
    phaseOffset: rng.range(0, Math.PI * 2),
    attackCooldownTimer: def.attackInterval ? rng.range(0.8, def.attackInterval) : 0,
    windupTimer: 0,
    aimDirX: 0,
    aimDirZ: 1,
    orbitHitCooldownTimer: 0
  };

  enemies.push(entity);
  events?.push({ type: 'enemy_spawn', x: pos.x, z: pos.z, archetype });
  if (isElite) {
    events?.push({ type: 'elite_spawn', x: pos.x, z: pos.z });
  }
  return entity;
}

export function updateEnemies(
  dt: number,
  elapsedSeconds: number,
  player: PlayerState,
  enemies: EnemyEntity[],
  projectiles: ProjectileEntity[],
  events: SimEvent[],
  nextId: () => number,
  onEmergencyShieldBlast?: () => void
): void {
  const limit = ARENA_CONFIG.playableHalfExtent;
  const kbDecay = Math.exp(-8.5 * dt);

  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy || enemy.hp <= 0) continue;

    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    enemy.spawnFlashTimer = Math.max(0, enemy.spawnFlashTimer - dt);
    enemy.orbitHitCooldownTimer = Math.max(0, enemy.orbitHitCooldownTimer - dt);

    const toPlayerX = player.x - enemy.x;
    const toPlayerZ = player.z - enemy.z;
    const distToPlayer = Math.hypot(toPlayerX, toPlayerZ) || 0.001;
    const dirX = toPlayerX / distToPlayer;
    const dirZ = toPlayerZ / distToPlayer;

    enemy.facingAngle = Math.atan2(dirX, dirZ);

    let moveX = dirX;
    let moveZ = dirZ;

    if (enemy.archetype === 'needle') {
      const perpX = -dirZ;
      const perpZ = dirX;
      const curve = Math.sin(elapsedSeconds * 4.2 + enemy.phaseOffset) * 0.52;
      moveX = dirX + perpX * curve;
      moveZ = dirZ + perpZ * curve;
    } else if (enemy.archetype === 'sentry') {
      const def = ENEMY_DEFINITIONS.sentry;
      const pref = def.preferredRange ?? 8.5;
      const retreat = def.retreatRange ?? 5.5;

      if (enemy.windupTimer > 0) {
        enemy.windupTimer -= dt;
        moveX = 0;
        moveZ = 0;
        if (enemy.windupTimer <= 0) {
          const speed = def.projectileSpeed ?? 5.2;
          const dmg = Math.round((def.projectileDamage ?? 12) * enemy.damageScale);
          const startY = enemy.isFlying ? enemy.altitude : 0.85;
          const travelTime = Math.max(0.25, distToPlayer / speed);
          const vy = enemy.isFlying ? (0.85 - startY) / travelTime : 0;
          projectiles.push({
            id: nextId(),
            fromPlayer: false,
            x: enemy.x + enemy.aimDirX * 0.65,
            y: startY,
            z: enemy.z + enemy.aimDirZ * 0.65,
            vx: enemy.aimDirX * speed,
            vy,
            vz: enemy.aimDirZ * speed,
            radius: def.projectileRadius ?? 0.24,
            damage: dmg,
            remainingLife: 3.8,
            remainingPierce: 0,
            hitEnemyIds: []
          });
          enemy.attackCooldownTimer = def.attackInterval ?? 2.2;
        }
      } else {
        enemy.attackCooldownTimer = Math.max(0, enemy.attackCooldownTimer - dt);
        if (distToPlayer < retreat) {
          moveX = -dirX;
          moveZ = -dirZ;
        } else if (distToPlayer <= pref + 1.2) {
          moveX = -dirZ * 0.45;
          moveZ = dirX * 0.45;
        }

        if (enemy.attackCooldownTimer <= 0 && distToPlayer <= 13.5) {
          enemy.windupTimer = def.windupDuration ?? 0.65;
          enemy.aimDirX = dirX;
          enemy.aimDirZ = dirZ;
        }
      }
    }

    let sepX = 0;
    let sepZ = 0;
    for (let j = 0; j < enemies.length; j++) {
      if (i === j) continue;
      const other = enemies[j];
      if (!other || other.hp <= 0) continue;
      const dx = enemy.x - other.x;
      const dz = enemy.z - other.z;
      const d = Math.hypot(dx, dz);
      const desired = enemy.hitRadius + other.hitRadius + 0.15;
      if (d > 0.001 && d < desired) {
        const push = (desired - d) / desired;
        sepX += (dx / d) * push * 1.45;
        sepZ += (dz / d) * push * 1.45;
      }
    }

    const totalX = moveX + sepX;
    const totalZ = moveZ + sepZ;
    const totalLen = Math.hypot(totalX, totalZ);
    if (totalLen > 0.001) {
      const nx = totalX / totalLen;
      const nz = totalZ / totalLen;
      enemy.vx = nx * enemy.speed;
      enemy.vz = nz * enemy.speed;
    } else {
      enemy.vx = 0;
      enemy.vz = 0;
    }

    enemy.x = Math.max(-limit, Math.min(limit, enemy.x + (enemy.vx + enemy.knockbackX) * dt));
    enemy.z = Math.max(-limit, Math.min(limit, enemy.z + (enemy.vz + enemy.knockbackZ) * dt));
    enemy.knockbackX *= kbDecay;
    enemy.knockbackZ *= kbDecay;

    // Ground contact check respects jump clearance!
    // Flying enemies hover high overhead and never deal ground contact damage.
    const postDist = Math.hypot(player.x - enemy.x, player.z - enemy.z);
    if (
      !enemy.isFlying &&
      player.y <= enemy.clearanceHeight &&
      postDist <= PLAYER_CONFIG.hitRadius + enemy.hitRadius
    ) {
      const dmg = Math.round(enemy.contactDamage * enemy.damageScale);
      applyDamageToPlayer(player, dmg, events, onEmergencyShieldBlast);
    }
  }
}
