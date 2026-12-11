import { ARENA_CONFIG, PLAYER_CONFIG } from '../data/config';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type {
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
  events: SimEvent[];
  nextId: () => number;
  lastPulseTargetId: number | null;
  onEnemyKilled: (enemy: EnemyEntity) => void;
  onBossDefeated: () => void;
}

export function calculateDamage(rawDamage: number, damageMultiplier: number): number {
  return Math.max(1, Math.round(rawDamage * damageMultiplier));
}

export function applyDamageToPlayer(
  player: PlayerState,
  amount: number,
  events: SimEvent[]
): boolean {
  if (player.hp <= 0) return false;
  if (player.dashTimer > 0 || player.invulnerableTimer > 0) return false;

  const nextHp = player.hp - amount;
  if (nextHp <= 0 && player.emergencyShieldAvailable && !player.emergencyShieldUsed) {
    player.emergencyShieldAvailable = false;
    player.emergencyShieldUsed = true;
    player.hp = Math.min(player.maxHp, 20);
    player.invulnerableTimer = 1.25;
    player.hitFlashTimer = 0.25;
    events.push({ type: 'emergency_shield', x: player.x, z: player.z });
    return true;
  }

  player.hp = Math.max(0, nextHp);
  player.invulnerableTimer = PLAYER_CONFIG.hitInvulnerabilityDuration;
  player.hitFlashTimer = 0.16;
  events.push({ type: 'player_hit', x: player.x, z: player.z });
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
    if (enemy.hp <= 0) continue;
    const dist = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    // Small 10% stickiness bonus prevents frame-to-frame target jitter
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
  ctx: CombatContext,
  enemy: EnemyEntity,
  amount: number
): void {
  enemy.hp -= amount;
  enemy.hitFlashTimer = 0.1;
  ctx.events.push({ type: 'enemy_hit', x: enemy.x, z: enemy.z, isBoss: false });
  if (enemy.hp <= 0) {
    ctx.onEnemyKilled(enemy);
  }
}

function damageBoss(ctx: CombatContext, boss: BossEntity, amount: number): void {
  if (!boss.active || boss.defeated) return;
  boss.hp = Math.max(0, boss.hp - amount);
  boss.hitFlashTimer = 0.08;
  ctx.events.push({ type: 'enemy_hit', x: boss.x, z: boss.z, isBoss: true });
  if (boss.hp <= 0) {
    boss.defeated = true;
    boss.active = false;
    ctx.onBossDefeated();
  }
}

export function updateCombat(dt: number, ctx: CombatContext): number | null {
  const { player, weapons, enemies, boss, projectiles, events } = ctx;

  // 1. Pulse Bolt automatic targeting & firing
  if (weapons.pulseBolt.unlocked) {
    weapons.pulseBolt.cooldownTimer = Math.max(0, weapons.pulseBolt.cooldownTimer - dt);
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
        const dmg = calculateDamage(weapons.pulseBolt.damage, player.damageMultiplier);

        for (let i = 0; i < count; i++) {
          const offset = count > 1 ? (i - (count - 1) / 2) * spread : 0;
          const angle = baseAngle + offset;
          const dirX = Math.sin(angle);
          const dirZ = Math.cos(angle);
          projectiles.push({
            id: ctx.nextId(),
            fromPlayer: true,
            x: player.x + dirX * 0.55,
            z: player.z + dirZ * 0.55,
            vx: dirX * weapons.pulseBolt.projectileSpeed,
            vz: dirZ * weapons.pulseBolt.projectileSpeed,
            radius: WEAPON_DEFAULTS.pulseBolt.projectileRadius,
            damage: dmg,
            remainingLife: 1.35,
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
    orbit.angle = (orbit.angle + orbit.angularSpeed * dt) % (Math.PI * 2);
    const bladeHitRadius = WEAPON_DEFAULTS.arcOrbit.hitRadius;
    const dmg = calculateDamage(orbit.damage, player.damageMultiplier);

    for (let b = 0; b < orbit.bladeCount; b++) {
      const a = orbit.angle + (b / orbit.bladeCount) * Math.PI * 2;
      const bx = player.x + Math.cos(a) * orbit.radius;
      const bz = player.z + Math.sin(a) * orbit.radius;

      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        if (!enemy || enemy.hp <= 0 || enemy.orbitHitCooldownTimer > 0) continue;
        const dist = Math.hypot(enemy.x - bx, enemy.z - bz);
        if (dist <= enemy.hitRadius + bladeHitRadius) {
          enemy.orbitHitCooldownTimer = WEAPON_DEFAULTS.arcOrbit.perTargetCooldown;
          damageEnemy(ctx, enemy, dmg);
        }
      }

      if (boss && boss.active && boss.hp > 0 && boss.orbitHitCooldownTimer <= 0) {
        const dist = Math.hypot(boss.x - bx, boss.z - bz);
        if (dist <= boss.hitRadius + bladeHitRadius) {
          boss.orbitHitCooldownTimer = WEAPON_DEFAULTS.arcOrbit.perTargetCooldown;
          damageBoss(ctx, boss, dmg);
        }
      }
    }
  }

  // 3. Nova Burst area pulse when enemies are in range
  if (weapons.novaBurst.unlocked) {
    const nova = weapons.novaBurst;
    nova.cooldownTimer = Math.max(0, nova.cooldownTimer - dt);
    if (nova.cooldownTimer <= 0) {
      let hasThreat = false;
      for (const enemy of enemies) {
        if (enemy.hp > 0 && Math.hypot(enemy.x - player.x, enemy.z - player.z) <= nova.radius) {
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
        const dmg = calculateDamage(nova.damage, player.damageMultiplier);
        events.push({ type: 'nova_burst', x: player.x, z: player.z, radius: nova.radius });

        for (let i = enemies.length - 1; i >= 0; i--) {
          const enemy = enemies[i];
          if (!enemy || enemy.hp <= 0) continue;
          const dist = Math.hypot(enemy.x - player.x, enemy.z - player.z);
          if (dist <= nova.radius + enemy.hitRadius * 0.5) {
            damageEnemy(ctx, enemy, dmg);
          }
        }

        if (boss && boss.active && boss.hp > 0) {
          const dist = Math.hypot(boss.x - player.x, boss.z - player.z);
          if (dist <= nova.radius + boss.hitRadius) {
            damageBoss(ctx, boss, dmg);
          }
        }
      }
    }
  }

  // 4. Projectile movement & collision resolution
  const bound = ARENA_CONFIG.halfExtent;
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    if (!proj) continue;
    proj.x += proj.vx * dt;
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
        if (!enemy || enemy.hp <= 0) continue;
        if (proj.hitEnemyIds.includes(enemy.id)) continue;

        const dist = Math.hypot(enemy.x - proj.x, enemy.z - proj.z);
        if (dist <= enemy.hitRadius + proj.radius) {
          proj.hitEnemyIds.push(enemy.id);
          damageEnemy(ctx, enemy, proj.damage);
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
          damageBoss(ctx, boss, proj.damage);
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
      // Hostile projectile vs Player
      const dist = Math.hypot(player.x - proj.x, player.z - proj.z);
      if (dist <= PLAYER_CONFIG.hitRadius + proj.radius) {
        applyDamageToPlayer(player, proj.damage, events);
        projectiles.splice(i, 1);
      }
    }
  }

  return ctx.lastPulseTargetId;
}
