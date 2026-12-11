import { ARENA_CONFIG, PLAYER_CONFIG, SIMULATION_CONFIG } from '../data/config';
import { ENEMY_DEFINITIONS } from '../data/enemies';
import type { RngSource } from '../core/rng';
import type {
  ArenaCoverPanel,
  ArenaPylon,
  CorridorBarricade,
  EnemyArchetype,
  EnemyEntity,
  LevelBounds,
  MineEntity,
  PlayerState,
  ProjectileEntity,
  SectorStagePhase,
  SimEvent
} from '../core/types';
import { applyDamageToPlayer } from './combatSystem';
import {
  GAUNTLET_LAYOUT,
  resolveMapObstacles,
  ZONE_A_BOUNDS
} from './levelLayout';

export function pickSafePerimeterPoint(
  rng: RngSource,
  player: PlayerState,
  bounds: LevelBounds = ZONE_A_BOUNDS
): { x: number; z: number } {
  const minX = bounds.minX + 0.3;
  const maxX = bounds.maxX - 0.3;
  const minZ = bounds.minZ + 0.3;
  const maxZ = bounds.maxZ - 0.3;
  const minDist = ARENA_CONFIG.safeSpawnDistanceFromPlayer;

  for (let attempt = 0; attempt < 16; attempt++) {
    const side = rng.int(0, 4);
    let x = 0;
    let z = 0;
    if (side === 0) {
      x = rng.range(minX, maxX);
      z = minZ;
    } else if (side === 1) {
      x = rng.range(minX, maxX);
      z = maxZ;
    } else if (side === 2) {
      x = minX;
      z = rng.range(minZ, maxZ);
    } else {
      x = maxX;
      z = rng.range(minZ, maxZ);
    }

    if (Math.hypot(x - player.x, z - player.z) >= minDist) {
      return { x, z };
    }
  }

  const fx = player.x >= (minX + maxX) * 0.5 ? minX : maxX;
  const fz = player.z >= bounds.centerZ ? minZ : maxZ;
  return { x: fx, z: fz };
}

export function spawnEnemyAt(
  enemies: EnemyEntity[],
  rng: RngSource,
  nextId: () => number,
  player: PlayerState,
  archetype: EnemyArchetype,
  pos: { x: number; z: number },
  hpScale = 1,
  damageScale = 1,
  events?: SimEvent[],
  isElite = false,
  speedScale = 1
): EnemyEntity | null {
  if (enemies.length >= SIMULATION_CONFIG.normalEnemyCap) {
    return null;
  }

  const def = ENEMY_DEFINITIONS[archetype];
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
    speed: def.speed * eliteSpeedMult * speedScale,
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
    orbitHitCooldownTimer: 0,
    shieldedByAegis: false,
    mineCooldownTimer: archetype === 'mine_weaver' ? 2.4 : 0
  };

  enemies.push(entity);
  events?.push({ type: 'enemy_spawn', x: pos.x, z: pos.z, archetype });
  if (isElite) {
    events?.push({ type: 'elite_spawn', x: pos.x, z: pos.z });
  }
  return entity;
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
  isElite = false,
  speedScale = 1,
  bounds: LevelBounds = ZONE_A_BOUNDS
): EnemyEntity | null {
  const pos = pickSafePerimeterPoint(rng, player, bounds);
  return spawnEnemyAt(
    enemies,
    rng,
    nextId,
    player,
    archetype,
    pos,
    hpScale,
    damageScale,
    events,
    isElite,
    speedScale
  );
}

export function spawnCorridorAmbushEnemy(
  enemies: EnemyEntity[],
  rng: RngSource,
  nextId: () => number,
  player: PlayerState,
  archetype: EnemyArchetype,
  hpScale = 1,
  damageScale = 1,
  events?: SimEvent[],
  isElite = false,
  speedScale = 1
): EnemyEntity | null {
  const x = rng.range(-4.1, 4.1);
  const z = Math.max(
    GAUNTLET_LAYOUT.corridorMinZ + 2.0,
    Math.min(GAUNTLET_LAYOUT.corridorMaxZ - 2.0, player.z - rng.range(9.5, 14.5))
  );
  return spawnEnemyAt(
    enemies,
    rng,
    nextId,
    player,
    archetype,
    { x, z },
    hpScale,
    damageScale,
    events,
    isElite,
    speedScale
  );
}

export function updateEnemies(
  dt: number,
  elapsedSeconds: number,
  player: PlayerState,
  enemies: EnemyEntity[],
  projectiles: ProjectileEntity[],
  events: SimEvent[],
  nextId: () => number,
  onEmergencyShieldBlast?: () => void,
  mines?: MineEntity[],
  sectorPhase: SectorStagePhase = 'arena_hold',
  barricades?: readonly CorridorBarricade[],
  coverPanels?: readonly ArenaCoverPanel[],
  pylons?: readonly ArenaPylon[]
): void {
  const kbDecay = Math.exp(-8.5 * dt);

  // Update Aegis Node protective shield aura on nearby ground/aerial allies
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e || e.hp <= 0) continue;
    e.shieldedByAegis = false;
  }
  for (let i = 0; i < enemies.length; i++) {
    const node = enemies[i];
    if (!node || node.hp <= 0 || node.archetype !== 'aegis_node') continue;
    for (let j = 0; j < enemies.length; j++) {
      if (i === j) continue;
      const ally = enemies[j];
      if (!ally || ally.hp <= 0 || ally.archetype === 'aegis_node') continue;
      if (Math.hypot(ally.x - node.x, ally.z - node.z) <= 3.8) {
        ally.shieldedByAegis = true;
      }
    }
  }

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
    } else if (enemy.archetype === 'aegis_node') {
      // Escort nearest non-aegis enemy while keeping medium distance from player
      let anchorX = player.x + dirZ * 3.5;
      let anchorZ = player.z - dirX * 3.5;
      let bestAllyDist = Infinity;
      for (let j = 0; j < enemies.length; j++) {
        const ally = enemies[j];
        if (!ally || ally.hp <= 0 || ally.archetype === 'aegis_node') continue;
        const d = Math.hypot(ally.x - enemy.x, ally.z - enemy.z);
        if (d < bestAllyDist) {
          bestAllyDist = d;
          anchorX = ally.x;
          anchorZ = ally.z;
        }
      }
      const ax = anchorX - enemy.x;
      const az = anchorZ - enemy.z;
      const aLen = Math.hypot(ax, az) || 1;
      if (distToPlayer < 4.5) {
        moveX = -dirX;
        moveZ = -dirZ;
      } else {
        moveX = ax / aLen;
        moveZ = az / aLen;
      }
    } else if (enemy.archetype === 'mine_weaver') {
      // Strafe at medium range and lay telegraphed mines (never right under player)
      if (distToPlayer < 6.0) {
        moveX = -dirX + -dirZ * 0.4;
        moveZ = -dirZ + dirX * 0.4;
      } else if (distToPlayer <= 10.5) {
        moveX = -dirZ * 0.7;
        moveZ = dirX * 0.7;
      }
      enemy.mineCooldownTimer = Math.max(0, (enemy.mineCooldownTimer ?? 0) - dt);
      if (mines && enemy.mineCooldownTimer <= 0 && mines.length < 6 && distToPlayer >= 2.2) {
        enemy.mineCooldownTimer = 4.6;
        mines.push({
          id: nextId(),
          x: enemy.x,
          z: enemy.z,
          radius: 2.3,
          damage: Math.round(16 * enemy.damageScale),
          state: 'armed',
          timer: 5.5,
          maxTimer: 5.5
        });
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

    const rawX = enemy.x + (enemy.vx + enemy.knockbackX) * dt;
    const rawZ = enemy.z + (enemy.vz + enemy.knockbackZ) * dt;
    if (!enemy.isFlying) {
      const resolved = resolveMapObstacles(
        rawX,
        rawZ,
        enemy.hitRadius,
        sectorPhase,
        barricades,
        coverPanels,
        pylons
      );
      enemy.x = resolved.x;
      enemy.z = resolved.z;
    } else {
      const flyResolved = resolveMapObstacles(rawX, rawZ, 0, sectorPhase);
      enemy.x = flyResolved.x;
      enemy.z = flyResolved.z;
    }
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
