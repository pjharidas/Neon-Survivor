import { ARENA_CONFIG, PLAYER_CONFIG, SIMULATION_CONFIG } from '../data/config';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type { RngSource } from '../core/rng';
import type {
  ArenaPickup,
  BossEntity,
  EnemyEntity,
  PlayerState,
  ProjectileEntity,
  SimEvent,
  WeaponLoadoutState
} from '../core/types';

export interface CombatContext {
  player: PlayerState;
  weapons: WeaponLoadoutState;
  enemies: EnemyEntity[];
  boss: BossEntity | null;
  projectiles: ProjectileEntity[];
  arenaPickups?: ArenaPickup[];
  events: SimEvent[];
  rng?: RngSource;
  nextId: () => number;
  lastPulseTargetId: number | null;
  onEnemyKilled: (enemy: EnemyEntity) => void;
  onBossDefeated: () => void;
}

export function calculateDamage(rawDamage: number, damageMultiplier: number): number {
  return Math.max(1, Math.round(rawDamage * damageMultiplier));
}

function rollHitDamage(
  rawDamage: number,
  player: PlayerState,
  rng?: RngSource
): { amount: number; isCrit: boolean } {
  const base = calculateDamage(rawDamage, player.damageMultiplier);
  if (rng && rng.next() < player.critChance) {
    return {
      amount: Math.max(1, Math.round(base * player.critMultiplier)),
      isCrit: true
    };
  }
  return { amount: base, isCrit: false };
}

function applyKnockback(
  enemy: EnemyEntity,
  fromX: number,
  fromZ: number,
  force: number
): void {
  if (force <= 0) return;
  const dx = enemy.x - fromX;
  const dz = enemy.z - fromZ;
  const dist = Math.hypot(dx, dz) || 0.001;
  const resist = enemy.archetype === 'bulwark' ? 0.35 : enemy.isElite ? 0.5 : 1.0;
  enemy.knockbackX += (dx / dist) * force * resist;
  enemy.knockbackZ += (dz / dist) * force * resist;
}

export function triggerRadialBlast(
  x: number,
  z: number,
  radius: number,
  rawDamage: number,
  knockbackForce: number,
  ctx: Pick<
    CombatContext,
    'player' | 'enemies' | 'boss' | 'events' | 'rng' | 'onEnemyKilled' | 'onBossDefeated'
  >
): void {
  const dmg = calculateDamage(rawDamage, ctx.player.damageMultiplier);
  for (let i = ctx.enemies.length - 1; i >= 0; i--) {
    const enemy = ctx.enemies[i];
    if (!enemy || enemy.hp <= 0 || enemy.isFlying) continue;
    const dist = Math.hypot(enemy.x - x, enemy.z - z);
    if (dist <= radius + enemy.hitRadius * 0.5) {
      applyKnockback(enemy, x, z, knockbackForce);
      damageEnemy(ctx, enemy, dmg, false);
    }
  }
  if (ctx.boss && ctx.boss.active && ctx.boss.hp > 0) {
    const dist = Math.hypot(ctx.boss.x - x, ctx.boss.z - z);
    if (dist <= radius + ctx.boss.hitRadius) {
      damageBoss(ctx, ctx.boss, dmg, false);
    }
  }
}

export function applyDamageToPlayer(
  player: PlayerState,
  amount: number,
  events: SimEvent[],
  onEmergencyShieldBlast?: () => void
): boolean {
  if (amount <= 0 || player.hp <= 0) return false;
  if (player.dashTimer > 0 || player.invulnerableTimer > 0) return false;

  const reducedAmount = Math.max(1, Math.round(amount * (1 - player.damageReduction)));
  player.shieldDelayTimer = player.shieldRechargeDelay;

  let remainingDamage = reducedAmount;
  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, remainingDamage);
    player.shield = Math.max(0, player.shield - absorbed);
    remainingDamage -= absorbed;
    if (player.shield === 0) {
      events.push({ type: 'shield_break', x: player.x, z: player.z });
    }
  }

  if (remainingDamage <= 0) {
    player.invulnerableTimer = PLAYER_CONFIG.hitInvulnerabilityDuration * 0.6;
    player.hitFlashTimer = 0.1;
    events.push({
      type: 'damage_number',
      x: player.x,
      z: player.z,
      amount: reducedAmount,
      isCrit: false,
      isPlayer: true
    });
    return true;
  }

  const nextHp = player.hp - remainingDamage;
  if (nextHp <= 0 && player.emergencyShieldAvailable && !player.emergencyShieldUsed) {
    player.emergencyShieldAvailable = false;
    player.emergencyShieldUsed = true;
    player.hp = Math.min(player.maxHp, 40);
    player.invulnerableTimer = 1.5;
    player.hitFlashTimer = 0.25;
    events.push({ type: 'emergency_shield', x: player.x, z: player.z });
    onEmergencyShieldBlast?.();
    return true;
  }

  player.hp = Math.max(0, nextHp);
  player.invulnerableTimer = PLAYER_CONFIG.hitInvulnerabilityDuration;
  player.hitFlashTimer = 0.16;
  events.push({ type: 'player_hit', x: player.x, z: player.z });
  events.push({
    type: 'damage_number',
    x: player.x,
    z: player.z,
    amount: remainingDamage,
    isCrit: false,
    isPlayer: true
  });
  return true;
}

function selectNearestTarget(
  player: PlayerState,
  enemies: readonly EnemyEntity[],
  boss: BossEntity | null,
  range: number,
  previousTargetId: number | null
): { id: number; x: number; z: number } | null {
  let bestId: number | null = null;
  let bestX = 0;
  let bestZ = 0;
  let bestDist = range;

  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.isFlying) continue;
    const dist = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    const effective = enemy.id === previousTargetId ? dist * 0.9 : dist;
    if (dist <= range && effective < bestDist) {
      bestDist = effective;
      bestId = enemy.id;
      bestX = enemy.x;
      bestZ = enemy.z;
    }
  }

  if (boss && boss.active && boss.hp > 0) {
    const dist = Math.hypot(boss.x - player.x, boss.z - player.z) - boss.hitRadius * 0.5;
    const effective = previousTargetId === -999 ? dist * 0.9 : dist;
    if (dist <= range && effective < bestDist) {
      bestId = -999;
      bestX = boss.x;
      bestZ = boss.z;
    }
  }

  if (bestId === null) return null;
  return { id: bestId, x: bestX, z: bestZ };
}

function damageEnemy(
  ctx: Pick<CombatContext, 'events' | 'onEnemyKilled'>,
  enemy: EnemyEntity,
  amount: number,
  isCrit: boolean
): void {
  enemy.hp -= amount;
  enemy.hitFlashTimer = 0.1;
  ctx.events.push({ type: 'enemy_hit', x: enemy.x, z: enemy.z, isBoss: false });
  ctx.events.push({
    type: 'damage_number',
    x: enemy.x,
    z: enemy.z,
    amount,
    isCrit,
    isPlayer: false
  });
  if (enemy.hp <= 0) {
    ctx.onEnemyKilled(enemy);
  }
}

function damageBoss(
  ctx: Pick<CombatContext, 'events' | 'onBossDefeated'>,
  boss: BossEntity,
  amount: number,
  isCrit: boolean
): void {
  if (!boss.active || boss.defeated) return;
  boss.hp = Math.max(0, boss.hp - amount);
  boss.hitFlashTimer = 0.08;
  ctx.events.push({ type: 'enemy_hit', x: boss.x, z: boss.z, isBoss: true });
  ctx.events.push({
    type: 'damage_number',
    x: boss.x,
    z: boss.z,
    amount,
    isCrit,
    isPlayer: false
  });
  if (boss.hp <= 0) {
    boss.defeated = true;
    boss.active = false;
    ctx.onBossDefeated();
  }
}

export function updateCombat(dt: number, ctx: CombatContext): number | null {
  const { player, weapons, enemies, boss, projectiles, arenaPickups, events, rng } = ctx;
  const overdriveScale =
    player.overdriveTimer > 0 ? SIMULATION_CONFIG.overdriveAttackRateMultiplier : 1.0;
  const rateScale = overdriveScale * player.globalRechargeMultiplier;

  // 1. Pulse Bolt automatic targeting & firing
  if (weapons.pulseBolt.unlocked) {
    weapons.pulseBolt.cooldownTimer = Math.max(
      0,
      weapons.pulseBolt.cooldownTimer - dt * rateScale
    );
    if (weapons.pulseBolt.cooldownTimer <= 0) {
      const target = selectNearestTarget(
        player,
        enemies,
        boss,
        weapons.pulseBolt.range,
        ctx.lastPulseTargetId
      );
      if (target) {
        ctx.lastPulseTargetId = target.id;
        weapons.pulseBolt.cooldownTimer = weapons.pulseBolt.interval;

        const baseAngle = Math.atan2(target.x - player.x, target.z - player.z);
        const count = weapons.pulseBolt.projectileCount;
        const spread = WEAPON_DEFAULTS.pulseBolt.spreadRadians;

        for (let i = 0; i < count; i++) {
          const offset = count > 1 ? (i - (count - 1) / 2) * spread : 0;
          const angle = baseAngle + offset;
          const dirX = Math.sin(angle);
          const dirZ = Math.cos(angle);
          projectiles.push({
            id: ctx.nextId(),
            fromPlayer: true,
            x: player.x + dirX * 0.55,
            y: 0.85,
            z: player.z + dirZ * 0.55,
            vx: dirX * weapons.pulseBolt.projectileSpeed,
            vy: 0,
            vz: dirZ * weapons.pulseBolt.projectileSpeed,
            radius: WEAPON_DEFAULTS.pulseBolt.projectileRadius,
            damage: weapons.pulseBolt.damage,
            remainingLife: 1.4,
            remainingPierce: weapons.pulseBolt.pierce,
            hitEnemyIds: []
          });
        }

        events.push({ type: 'pulse_fire', x: player.x, z: player.z });
      }
    }
  }

  // 2. Arc Orbit rotating blades
  if (weapons.arcOrbit.unlocked && weapons.arcOrbit.bladeCount > 0) {
    const orbit = weapons.arcOrbit;
    orbit.angle = (orbit.angle + orbit.angularSpeed * rateScale * dt) % (Math.PI * 2);
    const bladeHitRadius = WEAPON_DEFAULTS.arcOrbit.hitRadius;

    for (let b = 0; b < orbit.bladeCount; b++) {
      const a = orbit.angle + (b / orbit.bladeCount) * Math.PI * 2;
      const bx = player.x + Math.cos(a) * orbit.radius;
      const bz = player.z + Math.sin(a) * orbit.radius;

      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        if (!enemy || enemy.hp <= 0 || enemy.isFlying || enemy.orbitHitCooldownTimer > 0) continue;
        const dist = Math.hypot(enemy.x - bx, enemy.z - bz);
        if (dist <= enemy.hitRadius + bladeHitRadius) {
          enemy.orbitHitCooldownTimer = WEAPON_DEFAULTS.arcOrbit.perTargetCooldown;
          applyKnockback(enemy, player.x, player.z, WEAPON_DEFAULTS.arcOrbit.knockbackForce);
          const hit = rollHitDamage(orbit.damage, player, rng);
          damageEnemy(ctx, enemy, hit.amount, hit.isCrit);
        }
      }

      if (boss && boss.active && boss.hp > 0 && boss.orbitHitCooldownTimer <= 0) {
        const dist = Math.hypot(boss.x - bx, boss.z - bz);
        if (dist <= boss.hitRadius + bladeHitRadius) {
          boss.orbitHitCooldownTimer = WEAPON_DEFAULTS.arcOrbit.perTargetCooldown;
          const hit = rollHitDamage(orbit.damage, player, rng);
          damageBoss(ctx, boss, hit.amount, hit.isCrit);
        }
      }
    }
  }

  // 3. Nova Burst area pulse when enemies are in range
  if (weapons.novaBurst.unlocked) {
    const nova = weapons.novaBurst;
    nova.cooldownTimer = Math.max(0, nova.cooldownTimer - dt * rateScale);
    if (nova.cooldownTimer <= 0) {
      let hasThreat = false;
      for (const enemy of enemies) {
        if (
          enemy.hp > 0 &&
          !enemy.isFlying &&
          Math.hypot(enemy.x - player.x, enemy.z - player.z) <= nova.radius
        ) {
          hasThreat = true;
          break;
        }
      }
      if (!hasThreat && boss && boss.active && boss.hp > 0) {
        if (Math.hypot(boss.x - player.x, boss.z - player.z) - boss.hitRadius <= nova.radius) {
          hasThreat = true;
        }
      }

      if (hasThreat) {
        nova.cooldownTimer = nova.cooldown;
        events.push({ type: 'nova_burst', x: player.x, z: player.z, radius: nova.radius });

        for (let i = enemies.length - 1; i >= 0; i--) {
          const enemy = enemies[i];
          if (!enemy || enemy.hp <= 0 || enemy.isFlying) continue;
          const dist = Math.hypot(enemy.x - player.x, enemy.z - player.z);
          if (dist <= nova.radius + enemy.hitRadius * 0.5) {
            applyKnockback(enemy, player.x, player.z, WEAPON_DEFAULTS.novaBurst.knockbackForce);
            const hit = rollHitDamage(nova.damage, player, rng);
            damageEnemy(ctx, enemy, hit.amount, hit.isCrit);
          }
        }

        if (boss && boss.active && boss.hp > 0) {
          const dist = Math.hypot(boss.x - player.x, boss.z - player.z);
          if (dist <= nova.radius + boss.hitRadius) {
            const hit = rollHitDamage(nova.damage, player, rng);
            damageBoss(ctx, boss, hit.amount, hit.isCrit);
          }
        }
      }
    }
  }

  // 4. Aimed Sky Lance anti-air laser (requires facing alignment within aim cone)
  if (weapons.skyLance.unlocked) {
    const lance = weapons.skyLance;
    lance.cooldownTimer = Math.max(0, lance.cooldownTimer - dt * rateScale);

    const minDot = Math.cos(lance.aimConeRadians);
    let lockedEnemy: EnemyEntity | null = null;
    let bestDist = lance.range;

    for (const enemy of enemies) {
      if (enemy.hp <= 0 || !enemy.isFlying) continue;
      const dx = enemy.x - player.x;
      const dz = enemy.z - player.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist > lance.range) continue;
      const dot = (dx / dist) * player.facingX + (dz / dist) * player.facingZ;
      if (dot >= minDot && dist < bestDist) {
        bestDist = dist;
        lockedEnemy = enemy;
      }
    }

    lance.lockedTargetId = lockedEnemy ? lockedEnemy.id : null;
    if (lockedEnemy && lance.cooldownTimer <= 0) {
      lance.cooldownTimer = lance.interval;
      const hit = rollHitDamage(lance.damage, player, rng);
      events.push({
        type: 'sky_lance_fire',
        fromX: player.x,
        fromZ: player.z,
        toX: lockedEnemy.x,
        toY: lockedEnemy.altitude,
        toZ: lockedEnemy.z
      });
      damageEnemy(ctx, lockedEnemy, hit.amount, hit.isCrit);
    }
  }

  // 5. Projectile movement & collision resolution
  const bound = ARENA_CONFIG.halfExtent;
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    if (!proj) continue;
    proj.x += proj.vx * dt;
    proj.y = Math.max(0.85, proj.y + proj.vy * dt);
    proj.z += proj.vz * dt;
    proj.remainingLife -= dt;

    if (
      proj.remainingLife <= 0 ||
      Math.abs(proj.x) > bound ||
      Math.abs(proj.z) > bound
    ) {
      projectiles.splice(i, 1);
      continue;
    }

    if (proj.fromPlayer) {
      let consumed = false;
      for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
        const enemy = enemies[eIdx];
        if (!enemy || enemy.hp <= 0 || enemy.isFlying) continue;
        if (proj.hitEnemyIds.includes(enemy.id)) continue;

        const dist = Math.hypot(enemy.x - proj.x, enemy.z - proj.z);
        if (dist <= enemy.hitRadius + proj.radius) {
          proj.hitEnemyIds.push(enemy.id);
          applyKnockback(
            enemy,
            proj.x - proj.vx * 0.05,
            proj.z - proj.vz * 0.05,
            WEAPON_DEFAULTS.pulseBolt.knockbackForce
          );
          const hit = rollHitDamage(proj.damage, player, rng);
          damageEnemy(ctx, enemy, hit.amount, hit.isCrit);
          if (proj.remainingPierce > 0) {
            proj.remainingPierce -= 1;
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (!consumed && boss && boss.active && boss.hp > 0 && !proj.hitEnemyIds.includes(-999)) {
        const dist = Math.hypot(boss.x - proj.x, boss.z - proj.z);
        if (dist <= boss.hitRadius + proj.radius) {
          proj.hitEnemyIds.push(-999);
          const hit = rollHitDamage(proj.damage, player, rng);
          damageBoss(ctx, boss, hit.amount, hit.isCrit);
          if (proj.remainingPierce > 0) {
            proj.remainingPierce -= 1;
          } else {
            consumed = true;
          }
        }
      }

      if (consumed) {
        projectiles.splice(i, 1);
      }
    } else {
      // High-altitude enemy bolts don't hit ground pickups or player until descending near ground level
      if (proj.y > 1.75) continue;

      // Hostile projectile vs scattered ArenaPickups (enemy bullets destroy health/arena drops!)
      let hitPickup = false;
      if (arenaPickups && arenaPickups.length > 0) {
        for (let pIdx = arenaPickups.length - 1; pIdx >= 0; pIdx--) {
          const drop = arenaPickups[pIdx];
          if (!drop) continue;
          const distToDrop = Math.hypot(drop.x - proj.x, drop.z - proj.z);
          if (distToDrop <= proj.radius + 0.68) {
            events.push({
              type: 'pickup_destroyed',
              kind: drop.kind,
              x: drop.x,
              z: drop.z
            });
            arenaPickups.splice(pIdx, 1);
            projectiles.splice(i, 1);
            hitPickup = true;
            break;
          }
        }
      }
      if (hitPickup) continue;

      // Hostile projectile vs Player
      const dist = Math.hypot(player.x - proj.x, player.z - proj.z);
      if (dist <= PLAYER_CONFIG.hitRadius + proj.radius) {
        applyDamageToPlayer(player, proj.damage, events, () => {
          triggerRadialBlast(player.x, player.z, 6.0, 60, 6.5, ctx);
        });
        projectiles.splice(i, 1);
      }
    }
  }

  return ctx.lastPulseTargetId;
}
