import { ARENA_CONFIG, PLAYER_CONFIG } from '../data/config';
import { BOSS_CONFIG } from '../data/enemies';
import type {
  BossAttackType,
  BossEntity,
  PlayerState,
  ProjectileEntity,
  SimEvent
} from '../core/types';
import { applyDamageToPlayer } from './combatSystem';

const ATTACK_SEQUENCE: readonly BossAttackType[] = ['volley', 'ground_pulse', 'charge'];

export function createReactorWarden(): BossEntity {
  return {
    active: true,
    defeated: false,
    x: ARENA_CONFIG.bossSpawnPosition.x,
    z: ARENA_CONFIG.bossSpawnPosition.z,
    vx: 0,
    vz: 0,
    facingAngle: 0,
    hp: BOSS_CONFIG.maxHp,
    maxHp: BOSS_CONFIG.maxHp,
    hitRadius: BOSS_CONFIG.hitRadius,
    phaseState: 'CHASE',
    stateTimer: 1.4,
    nextAttackIndex: 0,
    currentAttack: 'volley',
    targetX: 0,
    targetZ: 0,
    chargeDirX: 0,
    chargeDirZ: 1,
    hitFlashTimer: 0,
    orbitHitCooldownTimer: 0,
    pulseDidDamage: false,
    volleyFired: false
  };
}

export function updateBoss(
  dt: number,
  boss: BossEntity,
  player: PlayerState,
  projectiles: ProjectileEntity[],
  events: SimEvent[],
  nextId: () => number
): void {
  if (!boss.active || boss.defeated) return;

  const limit = ARENA_CONFIG.playableHalfExtent - 0.8;
  boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  boss.orbitHitCooldownTimer = Math.max(0, boss.orbitHitCooldownTimer - dt);
  boss.stateTimer -= dt;

  const toPlayerX = player.x - boss.x;
  const toPlayerZ = player.z - boss.z;
  const distToPlayer = Math.hypot(toPlayerX, toPlayerZ) || 0.001;
  const dirX = toPlayerX / distToPlayer;
  const dirZ = toPlayerZ / distToPlayer;

  switch (boss.phaseState) {
    case 'CHASE': {
      boss.facingAngle = Math.atan2(dirX, dirZ);
      boss.vx = dirX * BOSS_CONFIG.moveSpeed;
      boss.vz = dirZ * BOSS_CONFIG.moveSpeed;
      boss.x = Math.max(-limit, Math.min(limit, boss.x + boss.vx * dt));
      boss.z = Math.max(-limit, Math.min(limit, boss.z + boss.vz * dt));

      if (boss.stateTimer <= 0) {
        const attack = ATTACK_SEQUENCE[boss.nextAttackIndex % ATTACK_SEQUENCE.length]!;
        boss.nextAttackIndex += 1;
        boss.currentAttack = attack;
        boss.phaseState = 'WINDUP';
        boss.vx = 0;
        boss.vz = 0;
        boss.pulseDidDamage = false;
        boss.volleyFired = false;
        boss.targetX = player.x;
        boss.targetZ = player.z;

        if (attack === 'volley') {
          boss.stateTimer = BOSS_CONFIG.volley.windupDuration;
        } else if (attack === 'ground_pulse') {
          boss.stateTimer = BOSS_CONFIG.groundPulse.windupDuration;
        } else {
          boss.stateTimer = BOSS_CONFIG.charge.windupDuration;
          boss.chargeDirX = dirX;
          boss.chargeDirZ = dirZ;
          boss.facingAngle = Math.atan2(dirX, dirZ);
        }
        events.push({ type: 'boss_attack', attack, x: boss.x, z: boss.z });
      }
      break;
    }

    case 'WINDUP': {
      if (boss.currentAttack !== 'charge') {
        boss.facingAngle = Math.atan2(boss.targetX - boss.x, boss.targetZ - boss.z);
      }

      if (boss.stateTimer <= 0) {
        boss.phaseState = 'EXECUTE';
        if (boss.currentAttack === 'volley') {
          boss.stateTimer = 0.25;
        } else if (boss.currentAttack === 'ground_pulse') {
          boss.stateTimer = 0.3;
        } else {
          boss.stateTimer = BOSS_CONFIG.charge.duration;
        }
      }
      break;
    }

    case 'EXECUTE': {
      if (boss.currentAttack === 'volley') {
        if (!boss.volleyFired) {
          boss.volleyFired = true;
          const baseAngle = Math.atan2(boss.targetX - boss.x, boss.targetZ - boss.z);
          const count = BOSS_CONFIG.volley.projectileCount;
          const spread = BOSS_CONFIG.volley.spreadRadians;
          for (let i = 0; i < count; i++) {
            const offset = count > 1 ? (i / (count - 1) - 0.5) * spread : 0;
            const a = baseAngle + offset;
            const vx = Math.sin(a) * BOSS_CONFIG.volley.projectileSpeed;
            const vz = Math.cos(a) * BOSS_CONFIG.volley.projectileSpeed;
            projectiles.push({
              id: nextId(),
              fromPlayer: false,
              x: boss.x + Math.sin(a) * (boss.hitRadius + 0.4),
              y: 0.85,
              z: boss.z + Math.cos(a) * (boss.hitRadius + 0.4),
              vx,
              vy: 0,
              vz,
              radius: BOSS_CONFIG.volley.projectileRadius,
              damage: BOSS_CONFIG.volley.projectileDamage,
              remainingLife: 4.5,
              remainingPierce: 0,
              hitEnemyIds: []
            });
          }
        }
      } else if (boss.currentAttack === 'ground_pulse') {
        if (!boss.pulseDidDamage) {
          boss.pulseDidDamage = true;
          events.push({
            type: 'boss_ground_pulse_hit',
            x: boss.targetX,
            z: boss.targetZ,
            radius: BOSS_CONFIG.groundPulse.radius
          });
          const dist = Math.hypot(player.x - boss.targetX, player.z - boss.targetZ);
          if (dist <= BOSS_CONFIG.groundPulse.radius + PLAYER_CONFIG.hitRadius * 0.5) {
            applyDamageToPlayer(player, BOSS_CONFIG.groundPulse.damage, events);
          }
        }
      } else {
        // Charge along locked lane; stop cleanly at arena bounds
        const nextX = boss.x + boss.chargeDirX * BOSS_CONFIG.charge.speed * dt;
        const nextZ = boss.z + boss.chargeDirZ * BOSS_CONFIG.charge.speed * dt;
        boss.x = Math.max(-limit, Math.min(limit, nextX));
        boss.z = Math.max(-limit, Math.min(limit, nextZ));
        const hitWall = Math.abs(nextX) >= limit || Math.abs(nextZ) >= limit;
        if (
          Math.hypot(player.x - boss.x, player.z - boss.z) <=
          BOSS_CONFIG.charge.laneHalfWidth + PLAYER_CONFIG.hitRadius
        ) {
          applyDamageToPlayer(player, BOSS_CONFIG.charge.damage, events);
        }
        if (hitWall) {
          boss.stateTimer = 0;
        }
      }

      if (boss.stateTimer <= 0) {
        boss.phaseState = 'RECOVERY';
        boss.stateTimer = BOSS_CONFIG.recoveryDuration;
      }
      break;
    }

    case 'RECOVERY': {
      if (boss.stateTimer <= 0) {
        boss.phaseState = 'CHASE';
        boss.stateTimer = BOSS_CONFIG.chaseDuration;
      }
      break;
    }
  }

  // Contact damage
  if (
    Math.hypot(player.x - boss.x, player.z - boss.z) <=
    PLAYER_CONFIG.hitRadius + boss.hitRadius
  ) {
    applyDamageToPlayer(player, BOSS_CONFIG.contactDamage, events);
  }
}
