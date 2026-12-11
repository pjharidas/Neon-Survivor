import { PLAYER_CONFIG } from '../data/config';
import { GUN_DEFINITIONS } from '../data/guns';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type { RngSource } from '../core/rng';
import type {
  AimPlatformMode,
  ArenaCoverPanel,
  ArenaInteractable,
  ArenaPickup,
  ArenaPylon,
  BossEntity,
  CorridorBarricade,
  EnemyEntity,
  LevelBounds,
  PlayerState,
  ProjectileEntity,
  SimEvent,
  WeaponLoadoutState
} from '../core/types';
import { FULL_GAUNTLET_PROJECTILE_BOUNDS, isPointInSolidObstacle } from './levelLayout';

export interface CombatContext {
  player: PlayerState;
  weapons: WeaponLoadoutState;
  enemies: EnemyEntity[];
  boss: BossEntity | null;
  projectiles: ProjectileEntity[];
  arenaPickups?: ArenaPickup[];
  interactables?: ArenaInteractable[];
  coverPanels?: readonly ArenaCoverPanel[];
  pylons?: readonly ArenaPylon[];
  barricades?: readonly CorridorBarricade[];
  projectileBounds?: LevelBounds;
  aimYaw?: number;
  aimPitch?: number;
  fireHeld?: boolean;
  aimMode?: AimPlatformMode;
  isAiming?: boolean;
  events: SimEvent[];
  rng?: RngSource;
  nextId: () => number;
  lastPulseTargetId: number | null;
  onEnemyKilled: (enemy: EnemyEntity) => void;
  onBossDefeated: () => void;
  onBarrelDetonate?: (barrel: ArenaInteractable) => void;
  onSupplyNodeTrigger?: (node: ArenaInteractable) => void;
  onPlayerHitLanded?: (isCrit: boolean) => void;
}

function distPointToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 1e-6) {
    return Math.hypot(px - ax, pz - az);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return Math.hypot(px - cx, pz - cz);
}

export function calculateDamage(rawDamage: number, damageMultiplier: number): number {
  return Math.max(1, Math.round(rawDamage * damageMultiplier));
}

function rollHitDamage(
  rawDamage: number,
  player: PlayerState,
  rng?: RngSource,
  bonusCrit = 0
): { amount: number; isCrit: boolean } {
  const base = calculateDamage(rawDamage, player.damageMultiplier);
  if (rng && rng.next() < Math.min(0.85, player.critChance + bonusCrit)) {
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
  let shieldBroke = false;
  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, remainingDamage);
    player.shield = Math.max(0, player.shield - absorbed);
    remainingDamage -= absorbed;
    if (player.shield === 0) {
      shieldBroke = true;
      events.push({ type: 'shield_break', x: player.x, z: player.z });
    }
  }

  if (remainingDamage <= 0) {
    player.invulnerableTimer = PLAYER_CONFIG.hitInvulnerabilityDuration * 0.6;
    player.hitFlashTimer = 0.1;
    if (!shieldBroke) {
      events.push({ type: 'shield_hit', x: player.x, z: player.z });
    }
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
  previousTargetId: number | null,
  aimYaw?: number
): { id: number; x: number; y: number; z: number; isFlying: boolean } | null {
  let bestId: number | null = null;
  let bestX = 0;
  let bestY = 0.85;
  let bestZ = 0;
  let bestScore = Infinity;
  let bestIsFlying = false;

  const hasLook = aimYaw !== undefined;
  const lookX = hasLook ? -Math.sin(aimYaw) : 0;
  const lookZ = hasLook ? -Math.cos(aimYaw) : -1;

  const scoreTarget = (tx: number, tz: number, baseDist: number, isPrev: boolean): number => {
    let s = isPrev ? baseDist * 0.9 : baseDist;
    if (hasLook && baseDist > 0.2) {
      const dot = ((tx - player.x) / baseDist) * lookX + ((tz - player.z) / baseDist) * lookZ;
      if (dot > 0.35) {
        s *= 0.62;
      }
    }
    return s;
  };

  // Priority 1: ground target (prioritizing aim cone when present)
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.isFlying) continue;
    const dist = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    if (dist <= range) {
      const effective = scoreTarget(enemy.x, enemy.z, dist, enemy.id === previousTargetId);
      if (effective < bestScore) {
        bestScore = effective;
        bestId = enemy.id;
        bestX = enemy.x;
        bestY = 0.85;
        bestZ = enemy.z;
      }
    }
  }

  if (boss && boss.active && boss.hp > 0 && !boss.isFlying) {
    const rawDist = Math.hypot(boss.x - player.x, boss.z - player.z);
    const dist = rawDist - boss.hitRadius * 0.5;
    if (dist <= range) {
      const effective = scoreTarget(boss.x, boss.z, dist, previousTargetId === -999);
      if (effective < bestScore) {
        bestScore = effective;
        bestId = -999;
        bestX = boss.x;
        bestY = 0.9;
        bestZ = boss.z;
      }
    }
  }

  // Priority 2: elevate anti-air Pulse Bolts when no ground targets are in range
  if (bestId === null) {
    const airRange = range + 4.5;
    bestScore = Infinity;
    for (const enemy of enemies) {
      if (enemy.hp <= 0 || !enemy.isFlying) continue;
      const dist = Math.hypot(enemy.x - player.x, enemy.z - player.z);
      if (dist <= airRange) {
        const effective = scoreTarget(enemy.x, enemy.z, dist, enemy.id === previousTargetId);
        if (effective < bestScore) {
          bestScore = effective;
          bestId = enemy.id;
          bestX = enemy.x;
          bestY = enemy.altitude + 0.9;
          bestZ = enemy.z;
          bestIsFlying = true;
        }
      }
    }
    if (boss && boss.active && boss.hp > 0 && boss.isFlying) {
      const rawDist = Math.hypot(boss.x - player.x, boss.z - player.z);
      const dist = rawDist - boss.hitRadius * 0.5;
      if (dist <= airRange) {
        const effective = scoreTarget(boss.x, boss.z, dist, previousTargetId === -999);
        if (effective < bestScore) {
          bestScore = effective;
          bestId = -999;
          bestX = boss.x;
          bestY = boss.altitude + 0.8;
          bestZ = boss.z;
          bestIsFlying = true;
        }
      }
    }
  }

  if (bestId === null) return null;
  return { id: bestId, x: bestX, y: bestY, z: bestZ, isFlying: bestIsFlying };
}

function damageEnemy(
  ctx: Pick<CombatContext, 'events' | 'onEnemyKilled'>,
  enemy: EnemyEntity,
  amount: number,
  isCrit: boolean
): void {
  const effectiveAmount = enemy.shieldedByAegis ? Math.max(1, Math.round(amount * 0.65)) : amount;
  enemy.hp -= effectiveAmount;
  enemy.hitFlashTimer = 0.1;
  ctx.events.push({ type: 'enemy_hit', x: enemy.x, z: enemy.z, isBoss: false });
  ctx.events.push({
    type: 'damage_number',
    x: enemy.x,
    z: enemy.z,
    amount: effectiveAmount,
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
  const effective = boss.isFlying && amount < 1000 ? Math.max(1, Math.round(amount * 0.45)) : amount;
  boss.hp = Math.max(0, boss.hp - effective);
  boss.hitFlashTimer = 0.08;
  ctx.events.push({ type: 'enemy_hit', x: boss.x, z: boss.z, isBoss: true });
  ctx.events.push({
    type: 'damage_number',
    x: boss.x,
    z: boss.z,
    amount: effective,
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
  const {
    player,
    weapons,
    enemies,
    boss,
    projectiles,
    arenaPickups,
    interactables,
    coverPanels,
    pylons,
    barricades,
    projectileBounds,
    aimYaw,
    aimPitch,
    fireHeld,
    aimMode = 'web',
    isAiming = false,
    events,
    rng
  } = ctx;
  // Synergy 5: Overdrive Circuit amplifies Overdrive attack rate
  const overdriveMult = player.overdriveTimer > 0 ? 1.45 : 1.0;
  const rateScale = overdriveMult * player.globalRechargeMultiplier;
  const bossActive = Boolean(boss && boss.active && boss.hp > 0);
  const bossGroundFull = Boolean(bossActive && boss && !boss.isFlying);

  // 1. Manual Gun Trigger (platform aim assist in tight reticle cone, ADS tightening & real recoil/bloom)
  if (weapons.pulseBolt.unlocked) {
    weapons.pulseBolt.cooldownTimer = Math.max(
      0,
      weapons.pulseBolt.cooldownTimer - dt * rateScale
    );
    if (weapons.pulseBolt.cooldownTimer <= 0 && fireHeld) {
      const gunType = weapons.pulseBolt.activeGun;
      const gun = GUN_DEFINITIONS[gunType];
      const effectiveRange = weapons.pulseBolt.range * gun.rangeMult * (isAiming ? 1.15 : 1.0);
      const aimYawVal = aimYaw ?? Math.atan2(-player.facingX, -player.facingZ);
      const manualAimAngle = Math.atan2(-Math.sin(aimYawVal), -Math.cos(aimYawVal));
      const rawTarget = selectNearestTarget(
        player,
        enemies,
        bossActive ? boss : null,
        effectiveRange,
        ctx.lastPulseTargetId,
        aimYawVal
      );
      const assistConeDot = aimMode === 'touch' ? 0.92 : 0.96;
      const assistPull = aimMode === 'touch' ? 0.65 : 0.35;
      let alignedTarget = rawTarget;
      if (rawTarget) {
        const tDist = Math.hypot(rawTarget.x - player.x, rawTarget.z - player.z) || 1;
        const dot =
          ((rawTarget.x - player.x) / tDist) * -Math.sin(aimYawVal) +
          ((rawTarget.z - player.z) / tDist) * -Math.cos(aimYawVal);
        if (dot <= assistConeDot) {
          alignedTarget = null;
        }
      }

      let baseAngle = manualAimAngle;
      if (alignedTarget) {
        ctx.lastPulseTargetId = alignedTarget.id;
        const targetAngle = Math.atan2(alignedTarget.x - player.x, alignedTarget.z - player.z);
        const diff = Math.atan2(
          Math.sin(targetAngle - manualAimAngle),
          Math.cos(targetAngle - manualAimAngle)
        );
        baseAngle = manualAimAngle + diff * assistPull;
      }

      weapons.pulseBolt.cooldownTimer = Math.max(0.08, weapons.pulseBolt.interval * gun.intervalMult);

      const count = weapons.pulseBolt.projectileCount + gun.extraPellets;
      const adsSpreadMult = isAiming ? 0.45 : 1.0;
      const spread = gun.spreadRadians * adsSpreadMult;
      const speed = weapons.pulseBolt.projectileSpeed * gun.speedMult;
      const batteryBoost = weapons.pulseBolt.phaseBatteryCharged ? 1.75 : 1.0;
      if (weapons.pulseBolt.phaseBatteryCharged) {
        weapons.pulseBolt.phaseBatteryCharged = false;
        events.push({ type: 'synergy_trigger', name: 'PHASE BATTERY', x: player.x, z: player.z });
      }

      const hDist = alignedTarget
        ? Math.max(0.5, Math.hypot(alignedTarget.x - player.x, alignedTarget.z - player.z))
        : 10;
      const travelTime = Math.max(0.06, hDist / speed);
      let climbVy = 0;
      if (alignedTarget?.isFlying) {
        climbVy = (alignedTarget.y - 1.05) / travelTime;
      } else if (aimPitch !== undefined) {
        const pitchLift = -(aimPitch - 0.24);
        climbVy = Math.sin(pitchLift) * speed * 0.72;
      }

      const muzzleX = player.x + Math.sin(baseAngle) * 0.92 - Math.cos(baseAngle) * 0.42;
      const muzzleZ = player.z + Math.cos(baseAngle) * 0.92 + Math.sin(baseAngle) * 0.42;
      const projectileDamage = Math.max(
        1,
        Math.round(weapons.pulseBolt.damage * gun.damageMult * batteryBoost)
      );
      const totalPierce = weapons.pulseBolt.pierce + gun.extraPierce;
      const hitsFlying = Boolean(alignedTarget?.isFlying || climbVy > 1.1);
      const bloomJitterRange = 0.07 * player.aimBloom * adsSpreadMult;

      for (let i = 0; i < count; i++) {
        const fanOffset = count > 1 ? (i - (count - 1) / 2) * spread : 0;
        const bloomJitter = rng ? (rng.next() - 0.5) * bloomJitterRange : 0;
        const angle = baseAngle + fanOffset + bloomJitter;
        const dirX = Math.sin(angle);
        const dirZ = Math.cos(angle);
        projectiles.push({
          id: ctx.nextId(),
          fromPlayer: true,
          x: muzzleX,
          y: 1.05,
          z: muzzleZ,
          vx: dirX * speed,
          vy: climbVy,
          vz: dirZ * speed,
          radius: WEAPON_DEFAULTS.pulseBolt.projectileRadius * gun.boltScale,
          damage: projectileDamage,
          remainingLife: alignedTarget?.isFlying ? 1.5 : 1.1,
          remainingPierce: totalPierce,
          hitEnemyIds: [],
          hitsFlying,
          gunType
        });
      }

      // Real per-gun recoil kick & dynamic spread bloom
      const adsRecoilScale = isAiming ? 0.7 : 1.0;
      player.recoilPitchOffset = Math.min(
        0.24,
        player.recoilPitchOffset + gun.recoilPitchKick * adsRecoilScale
      );
      const yawSign = rng ? (rng.next() < 0.5 ? -1 : 1) : 1;
      player.recoilYawOffset = Math.max(
        -0.08,
        Math.min(0.08, player.recoilYawOffset + yawSign * gun.recoilYawJitter * adsRecoilScale)
      );
      player.aimBloom = Math.min(
        gun.maxBloom,
        player.aimBloom + gun.bloomPerShot * (isAiming ? 0.55 : 1.0)
      );

      player.facingX = -Math.sin(aimYawVal);
      player.facingZ = -Math.cos(aimYawVal);
      player.gunAimLockTimer = 0.38;
      player.gunRecoilTimer =
        gunType === 'rail_cannon' ? 0.22 : gunType === 'scatter_shotgun' ? 0.18 : 0.12;
      const gunTier = weapons.pulseBolt.evolved
        ? 3
        : weapons.pulseBolt.projectileCount > 1 || weapons.pulseBolt.pierce > 0
          ? 2
          : 1;
      events.push({
        type: 'pulse_fire',
        x: muzzleX,
        z: muzzleZ,
        toX: alignedTarget ? alignedTarget.x : muzzleX + Math.sin(baseAngle) * effectiveRange,
        toZ: alignedTarget ? alignedTarget.z : muzzleZ + Math.cos(baseAngle) * effectiveRange,
        tier: gunTier,
        gunType
      });
    }
  }

  // 2. Arc Orbit rotating blades (+ Singularity Ring evo & Turbo Arc synergy)
  if (weapons.arcOrbit.unlocked && weapons.arcOrbit.bladeCount > 0) {
    const orbit = weapons.arcOrbit;
    if (orbit.turboArcTimer > 0) {
      orbit.turboArcTimer = Math.max(0, orbit.turboArcTimer - dt);
    }
    if (orbit.evolved) {
      if (orbit.expandTimer > 0) {
        orbit.expandTimer = Math.max(0, orbit.expandTimer - dt);
      } else {
        orbit.expandCooldownTimer = Math.max(0, orbit.expandCooldownTimer - dt);
        if (orbit.expandCooldownTimer <= 0) {
          orbit.expandCooldownTimer = 4.5;
          orbit.expandTimer = 1.25;
        }
      }
    }
    const radiusMult =
      (orbit.turboArcTimer > 0 ? 1.4 : 1.0) * (orbit.expandTimer > 0 ? 1.6 : 1.0);
    const effectiveRadius = orbit.radius * radiusMult;
    orbit.angle = (orbit.angle + orbit.angularSpeed * rateScale * dt) % (Math.PI * 2);
    const bladeHitRadius = WEAPON_DEFAULTS.arcOrbit.hitRadius;

    for (let b = 0; b < orbit.bladeCount; b++) {
      const a = orbit.angle + (b / orbit.bladeCount) * Math.PI * 2;
      const bx = player.x + Math.cos(a) * effectiveRadius;
      const bz = player.z + Math.sin(a) * effectiveRadius;

      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        if (!enemy || enemy.hp <= 0 || enemy.isFlying || enemy.orbitHitCooldownTimer > 0) continue;
        const dist = Math.hypot(enemy.x - bx, enemy.z - bz);
        if (dist <= enemy.hitRadius + bladeHitRadius) {
          enemy.orbitHitCooldownTimer = WEAPON_DEFAULTS.arcOrbit.perTargetCooldown;
          applyKnockback(enemy, player.x, player.z, WEAPON_DEFAULTS.arcOrbit.knockbackForce);
          const hit = rollHitDamage(orbit.damage, player, rng);
          events.push({ type: 'orbit_slice', x: enemy.x, z: enemy.z });
          damageEnemy(ctx, enemy, hit.amount, hit.isCrit);
        }
      }

      if (bossGroundFull && boss && boss.orbitHitCooldownTimer <= 0) {
        const dist = Math.hypot(boss.x - bx, boss.z - bz);
        if (dist <= boss.hitRadius + bladeHitRadius) {
          boss.orbitHitCooldownTimer = WEAPON_DEFAULTS.arcOrbit.perTargetCooldown;
          const hit = rollHitDamage(orbit.damage, player, rng);
          damageBoss(ctx, boss, hit.amount, hit.isCrit);
        }
      }
    }
  }

  // 3. Nova Burst area pulse (+ Reactor Collapse evo & Reactor Rhythm synergy)
  if (weapons.novaBurst.unlocked) {
    const nova = weapons.novaBurst;
    if (nova.evolved && nova.aftershockPending) {
      nova.aftershockTimer -= dt;
      if (nova.aftershockTimer <= 0) {
        nova.aftershockPending = false;
        events.push({
          type: 'nova_burst',
          x: nova.aftershockX,
          z: nova.aftershockZ,
          radius: nova.aftershockRadius
        });
        triggerRadialBlast(
          nova.aftershockX,
          nova.aftershockZ,
          nova.aftershockRadius,
          Math.round(nova.damage * 0.55),
          WEAPON_DEFAULTS.novaBurst.knockbackForce * 0.7,
          {
            player,
            enemies,
            boss: bossGroundFull ? boss : null,
            events,
            rng,
            onEnemyKilled: ctx.onEnemyKilled,
            onBossDefeated: ctx.onBossDefeated
          }
        );
      }
    }

    nova.cooldownTimer = Math.max(0, nova.cooldownTimer - dt * rateScale);
    if (nova.cooldownTimer <= 0) {
      let hasThreat = false;
      for (const enemy of enemies) {
        if (
          enemy.hp > 0 &&
          Math.hypot(enemy.x - player.x, enemy.z - player.z) <= nova.radius
        ) {
          hasThreat = true;
          break;
        }
      }
      if (!hasThreat && bossActive && boss) {
        if (Math.hypot(boss.x - player.x, boss.z - player.z) - boss.hitRadius <= nova.radius) {
          hasThreat = true;
        }
      }

      if (hasThreat) {
        nova.cooldownTimer = nova.cooldown;
        events.push({ type: 'nova_burst', x: player.x, z: player.z, radius: nova.radius });
        let hitHighValue = false;

        for (let i = enemies.length - 1; i >= 0; i--) {
          const enemy = enemies[i];
          if (!enemy || enemy.hp <= 0) continue;
          const dist = Math.hypot(enemy.x - player.x, enemy.z - player.z);
          if (dist <= nova.radius + enemy.hitRadius * 0.5) {
            if (enemy.isElite || enemy.archetype === 'bulwark') hitHighValue = true;
            applyKnockback(enemy, player.x, player.z, WEAPON_DEFAULTS.novaBurst.knockbackForce);
            const hit = rollHitDamage(
              enemy.isFlying ? Math.round(nova.damage * 0.65) : nova.damage,
              player,
              rng
            );
            damageEnemy(ctx, enemy, hit.amount, hit.isCrit);
          }
        }

        if (bossGroundFull && boss) {
          const dist = Math.hypot(boss.x - player.x, boss.z - player.z);
          if (dist <= nova.radius + boss.hitRadius) {
            hitHighValue = true;
            const hit = rollHitDamage(nova.damage, player, rng);
            damageBoss(ctx, boss, hit.amount, hit.isCrit);
          }
        }

        // Synergy 4: Reactor Rhythm refunds 20% cooldown when Nova hits Elites/Boss
        if (hitHighValue) {
          nova.cooldownTimer *= 0.8;
          events.push({ type: 'synergy_trigger', name: 'REACTOR RHYTHM', x: player.x, z: player.z });
        }

        if (nova.evolved) {
          nova.aftershockPending = true;
          nova.aftershockTimer = 0.35;
          nova.aftershockX = player.x;
          nova.aftershockZ = player.z;
          nova.aftershockRadius = nova.radius * 0.7;
        }
      }
    }
  }

  // 4. Heavy Auto-Tracking Sky Lance (360° anti-air turret + +40% Aim-Lock & Air Chain)
  if (weapons.skyLance.unlocked) {
    const lance = weapons.skyLance;
    lance.cooldownTimer = Math.max(0, lance.cooldownTimer - dt * rateScale);

    const minDot = Math.cos(lance.aimConeRadians);
    let aimedEnemy: EnemyEntity | null = null;
    let aimedBoss = false;
    let bestAimedDist = lance.range;

    let anyEnemy: EnemyEntity | null = null;
    let anyBoss = false;
    let bestAnyDist = lance.range;

    for (const enemy of enemies) {
      if (enemy.hp <= 0 || !enemy.isFlying) continue;
      const dx = enemy.x - player.x;
      const dz = enemy.z - player.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist > lance.range) continue;
      const dot = (dx / dist) * player.facingX + (dz / dist) * player.facingZ;
      if (dot >= minDot && dist < bestAimedDist) {
        bestAimedDist = dist;
        aimedEnemy = enemy;
      }
      if (dist < bestAnyDist) {
        bestAnyDist = dist;
        anyEnemy = enemy;
      }
    }

    if (boss && boss.active && boss.hp > 0 && boss.isFlying) {
      const dx = boss.x - player.x;
      const dz = boss.z - player.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist <= lance.range + boss.hitRadius) {
        const dot = (dx / dist) * player.facingX + (dz / dist) * player.facingZ;
        if (dot >= minDot && dist <= bestAimedDist) {
          aimedEnemy = null;
          aimedBoss = true;
        }
        if (dist <= bestAnyDist) {
          anyEnemy = null;
          anyBoss = true;
        }
      }
    }

    const lockedBoss = aimedBoss || (!aimedEnemy && anyBoss);
    const lockedEnemy = lockedBoss ? null : aimedEnemy ?? anyEnemy;
    const isAimedLock = Boolean(aimedEnemy || aimedBoss);

    lance.lockedTargetId = lockedBoss ? -999 : lockedEnemy ? lockedEnemy.id : null;
    if ((lockedEnemy || lockedBoss) && lance.cooldownTimer <= 0) {
      lance.cooldownTimer = lance.interval;
      const aerialBonus = player.y > 0.2 ? 1.5 : isAimedLock ? 1.4 : 1.0;
      const hit = rollHitDamage(Math.round(lance.damage * aerialBonus), player, rng);
      if (player.y > 0.2) {
        events.push({ type: 'synergy_trigger', name: 'AERIAL LOCK', x: player.x, z: player.z });
      }

      if (lockedBoss && boss) {
        events.push({
          type: 'sky_lance_fire',
          fromX: player.x,
          fromZ: player.z,
          toX: boss.x,
          toY: boss.altitude,
          toZ: boss.z
        });
        const prevFlying = boss.isFlying;
        boss.isFlying = false;
        damageBoss(ctx, boss, hit.amount, hit.isCrit);
        if (!boss.defeated) boss.isFlying = prevFlying;
      } else if (lockedEnemy) {
        const primaryX = lockedEnemy.x;
        const primaryY = lockedEnemy.altitude;
        const primaryZ = lockedEnemy.z;
        events.push({
          type: 'sky_lance_fire',
          fromX: player.x,
          fromZ: player.z,
          toX: primaryX,
          toY: primaryY,
          toZ: primaryZ
        });
        damageEnemy(ctx, lockedEnemy, hit.amount, hit.isCrit);

        // Aim-Lock bonus: chain a secondary anti-air blast to 1 nearby flying enemy within 6.5u
        if (isAimedLock) {
          let arcTarget: EnemyEntity | null = null;
          let arcDist = 6.5;
          for (const cand of enemies) {
            if (!cand || cand.hp <= 0 || !cand.isFlying || cand.id === lockedEnemy.id) continue;
            const d = Math.hypot(cand.x - primaryX, cand.z - primaryZ);
            if (d < arcDist) {
              arcDist = d;
              arcTarget = cand;
            }
          }
          if (arcTarget) {
            events.push({
              type: 'sky_lance_fire',
              fromX: primaryX,
              fromZ: primaryZ,
              toX: arcTarget.x,
              toY: arcTarget.altitude,
              toZ: arcTarget.z
            });
            damageEnemy(ctx, arcTarget, Math.max(8, Math.round(hit.amount * 0.6)), false);
          }
        }
      }
    }
  }

  // 5. Projectile movement & collision resolution
  const pBounds = projectileBounds ?? {
    minX: -FULL_GAUNTLET_PROJECTILE_BOUNDS.maxX,
    maxX: FULL_GAUNTLET_PROJECTILE_BOUNDS.maxX,
    minZ: -20,
    maxZ: 20,
    centerZ: 0
  };
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    if (!proj) continue;
    const prevX = proj.x;
    const prevZ = proj.z;
    proj.x += proj.vx * dt;
    proj.y = Math.max(0.85, proj.y + proj.vy * dt);
    proj.z += proj.vz * dt;
    proj.remainingLife -= dt;

    if (
      proj.remainingLife <= 0 ||
      proj.x < pBounds.minX ||
      proj.x > pBounds.maxX ||
      proj.z < pBounds.minZ ||
      proj.z > pBounds.maxZ
    ) {
      projectiles.splice(i, 1);
      continue;
    }

    if (proj.fromPlayer) {
      let consumed = false;
      const adsCritBonus = isAiming ? 0.15 : 0;
      if (interactables && interactables.length > 0 && proj.y <= 1.8) {
        for (let k = 0; k < interactables.length; k++) {
          const item = interactables[k];
          if (!item || !item.active) continue;
          const dist = distPointToSegment2D(item.x, item.z, prevX, prevZ, proj.x, proj.z);
          if (dist <= item.radius + proj.radius + 0.18) {
            if (item.kind === 'plasma_barrel') {
              item.hp -= proj.damage;
              events.push({ type: 'enemy_hit', x: item.x, z: item.z, isBoss: false });
              ctx.onPlayerHitLanded?.(false);
              if (item.hp <= 0) {
                ctx.onBarrelDetonate?.(item);
              }
            } else {
              ctx.onSupplyNodeTrigger?.(item);
            }
            if (proj.remainingPierce > 0) {
              proj.remainingPierce -= 1;
            } else {
              consumed = true;
            }
            break;
          }
        }
        if (consumed) {
          projectiles.splice(i, 1);
          continue;
        }
      }
      for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
        const enemy = enemies[eIdx];
        if (!enemy || enemy.hp <= 0 || (enemy.isFlying && !proj.hitsFlying)) continue;
        if (proj.hitEnemyIds.includes(enemy.id)) continue;

        const dist = distPointToSegment2D(enemy.x, enemy.z, prevX, prevZ, proj.x, proj.z);
        if (dist <= enemy.hitRadius + proj.radius) {
          proj.hitEnemyIds.push(enemy.id);
          applyKnockback(
            enemy,
            prevX,
            prevZ,
            WEAPON_DEFAULTS.pulseBolt.knockbackForce *
              GUN_DEFINITIONS[proj.gunType ?? 'pulse_rifle'].knockbackMult
          );
          const hit = rollHitDamage(proj.damage, player, rng, adsCritBonus);
          const effectiveHit = enemy.isFlying ? Math.max(1, Math.round(hit.amount * 0.8)) : hit.amount;
          damageEnemy(ctx, enemy, effectiveHit, hit.isCrit);
          ctx.onPlayerHitLanded?.(hit.isCrit);

          // Chain Reactor evolution: chain lightning arcs up to 3 matching-tier targets
          if (weapons.pulseBolt.evolved) {
            const arcPoints: Array<{ x: number; z: number }> = [{ x: enemy.x, z: enemy.z }];
            let lastX = enemy.x;
            let lastZ = enemy.z;
            const chainDmg = Math.max(4, Math.round(effectiveHit * 0.6));
            for (let hop = 0; hop < 3; hop++) {
              let nextHop: EnemyEntity | null = null;
              let nextDist = 5.2;
              for (const cand of enemies) {
                if (
                  !cand ||
                  cand.hp <= 0 ||
                  cand.isFlying !== enemy.isFlying ||
                  cand.id === enemy.id
                ) {
                  continue;
                }
                if (proj.hitEnemyIds.includes(cand.id)) continue;
                const cd = Math.hypot(cand.x - lastX, cand.z - lastZ);
                if (cd < nextDist) {
                  nextDist = cd;
                  nextHop = cand;
                }
              }
              if (!nextHop) break;
              proj.hitEnemyIds.push(nextHop.id);
              arcPoints.push({ x: nextHop.x, z: nextHop.z });
              lastX = nextHop.x;
              lastZ = nextHop.z;
              damageEnemy(ctx, nextHop, chainDmg, false);
            }
            if (arcPoints.length > 1) {
              events.push({ type: 'chain_arc', points: arcPoints });
            }
          }

          if (proj.remainingPierce > 0) {
            proj.remainingPierce -= 1;
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (!consumed && bossActive && boss && !proj.hitEnemyIds.includes(-999)) {
        const dist = distPointToSegment2D(boss.x, boss.z, prevX, prevZ, proj.x, proj.z);
        if (dist <= boss.hitRadius + proj.radius) {
          proj.hitEnemyIds.push(-999);
          const hit = rollHitDamage(proj.damage, player, rng, adsCritBonus);
          ctx.onPlayerHitLanded?.(hit.isCrit);
          if (boss.isFlying && proj.hitsFlying) {
            const prevFlying = boss.isFlying;
            boss.isFlying = false;
            damageBoss(ctx, boss, Math.max(1, Math.round(hit.amount * 0.75)), hit.isCrit);
            if (!boss.defeated) boss.isFlying = prevFlying;
          } else {
            damageBoss(ctx, boss, hit.amount, hit.isCrit);
          }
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

      // Retractable arena cover, corridor barricades, gate pillars, Boss Chamber C pillars & pylons block ground-level projectiles
      if (
        proj.y <= 1.55 &&
        isPointInSolidObstacle(proj.x, proj.z, barricades, coverPanels, pylons, 0.2)
      ) {
        events.push({ type: 'enemy_hit', x: proj.x, z: proj.z, isBoss: false });
        projectiles.splice(i, 1);
        continue;
      }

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
