import { ARENA_CONFIG, PLAYER_CONFIG } from '../data/config';
import { BOSS_CONFIG, MINI_BOSS_CONFIG } from '../data/enemies';
import type { RngSource } from '../core/rng';
import type {
  BossAttackType,
  BossEntity,
  EnemyEntity,
  LevelBounds,
  PlayerState,
  ProjectileEntity,
  SimEvent
} from '../core/types';
import { applyDamageToPlayer } from './combatSystem';
import { spawnEnemy } from './enemySystem';
import { ZONE_A_BOUNDS } from './levelLayout';

const WARDEN_P1_SEQ: readonly BossAttackType[] = ['volley', 'ground_pulse', 'charge'];
const WARDEN_P2_SEQ: readonly BossAttackType[] = [
  'volley',
  'rotating_sweeper',
  'energy_wall',
  'charge'
];
const WARDEN_P3_SEQ: readonly BossAttackType[] = ['volley', 'reactor_collapse', 'tracking_orb'];
const BREAKER_SEQ: readonly BossAttackType[] = [
  'hammer_sweep',
  'core_discharge',
  'foundry_charge',
  'scrap_burst'
];
const HARVESTER_SEQ: readonly BossAttackType[] = [
  'tracking_volley',
  'dive_strike',
  'sweep_beam',
  'drone_deploy'
];

export interface BossUpdateOptions {
  rng?: RngSource;
  enemies?: EnemyEntity[];
  bounds?: LevelBounds;
  onEmergencyShieldBlast?: () => void;
  onDefeated?: () => void;
}

function pointToSegmentDist(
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
  if (lenSq <= 0.0001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function createReactorWarden(centerZ = 0): BossEntity {
  return {
    kind: 'reactor_warden',
    name: BOSS_CONFIG.name,
    isMiniBoss: false,
    phase: 1,
    active: true,
    defeated: false,
    x: ARENA_CONFIG.bossSpawnPosition.x,
    z: centerZ === 0 ? ARENA_CONFIG.bossSpawnPosition.z : centerZ - 8.5,
    altitude: 0,
    isFlying: false,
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
    sweepAngle: 0,
    scrapZones: [],
    anchors: [],
    wallAngle: 0,
    wallActive: false,
    staggerTimer: 0,
    hitFlashTimer: 0,
    orbitHitCooldownTimer: 0,
    pulseDidDamage: false,
    volleyFired: false
  };
}

export function createFoundryBreaker(centerZ = 0): BossEntity {
  const cfg = MINI_BOSS_CONFIG.foundryBreaker;
  return {
    kind: 'foundry_breaker',
    name: cfg.name,
    isMiniBoss: true,
    phase: 1,
    active: true,
    defeated: false,
    x: 0,
    z: centerZ === 0 ? -14.0 : centerZ - 8.5,
    altitude: 0,
    isFlying: false,
    vx: 0,
    vz: 0,
    facingAngle: 0,
    hp: cfg.maxHp,
    maxHp: cfg.maxHp,
    hitRadius: cfg.hitRadius,
    phaseState: 'CHASE',
    stateTimer: 1.2,
    nextAttackIndex: 0,
    currentAttack: 'hammer_sweep',
    targetX: 0,
    targetZ: 0,
    chargeDirX: 0,
    chargeDirZ: 1,
    sweepAngle: 0,
    scrapZones: [],
    anchors: [],
    wallAngle: 0,
    wallActive: false,
    staggerTimer: 0,
    hitFlashTimer: 0,
    orbitHitCooldownTimer: 0,
    pulseDidDamage: false,
    volleyFired: false
  };
}

export function createAerialHarvester(centerZ = 0): BossEntity {
  const cfg = MINI_BOSS_CONFIG.aerialHarvester;
  return {
    kind: 'aerial_harvester',
    name: cfg.name,
    isMiniBoss: true,
    phase: 1,
    active: true,
    defeated: false,
    x: 0,
    z: centerZ === 0 ? -13.0 : centerZ - 8.0,
    altitude: cfg.altitude,
    isFlying: true,
    vx: 0,
    vz: 0,
    facingAngle: 0,
    hp: cfg.maxHp,
    maxHp: cfg.maxHp,
    hitRadius: cfg.hitRadius,
    phaseState: 'CHASE',
    stateTimer: 1.2,
    nextAttackIndex: 0,
    currentAttack: 'tracking_volley',
    targetX: 0,
    targetZ: 0,
    chargeDirX: 0,
    chargeDirZ: 1,
    sweepAngle: 0,
    scrapZones: [],
    anchors: [],
    wallAngle: 0,
    wallActive: false,
    staggerTimer: 0,
    hitFlashTimer: 0,
    orbitHitCooldownTimer: 0,
    pulseDidDamage: false,
    volleyFired: false
  };
}

function getAttackSequence(boss: BossEntity): readonly BossAttackType[] {
  if (boss.kind === 'foundry_breaker') return BREAKER_SEQ;
  if (boss.kind === 'aerial_harvester') return HARVESTER_SEQ;
  if (boss.phase === 3) return WARDEN_P3_SEQ;
  if (boss.phase === 2) return WARDEN_P2_SEQ;
  return WARDEN_P1_SEQ;
}

export function updateBoss(
  dt: number,
  boss: BossEntity,
  player: PlayerState,
  projectiles: ProjectileEntity[],
  events: SimEvent[],
  nextId: () => number,
  opts: BossUpdateOptions = {}
): void {
  if (!boss.active || boss.defeated) return;

  const bounds = opts.bounds ?? ZONE_A_BOUNDS;
  const minX = bounds.minX + 0.8;
  const maxX = bounds.maxX - 0.8;
  const minZ = bounds.minZ + 0.8;
  const maxZ = bounds.maxZ - 0.8;
  const cz = bounds.centerZ;
  const clampX = (v: number): number => Math.max(minX, Math.min(maxX, v));
  const clampZ = (v: number): number => Math.max(minZ, Math.min(maxZ, v));
  boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  boss.orbitHitCooldownTimer = Math.max(0, boss.orbitHitCooldownTimer - dt);

  // Reactor Warden 3-Phase Progression (check Phase 3 threshold first in case of heavy burst)
  if (boss.kind === 'reactor_warden') {
    const hpRatio = boss.hp / Math.max(1, boss.maxHp);
    if (boss.phase < 3 && hpRatio <= 0.3) {
      boss.phase = 3;
      boss.phaseState = 'CHASE';
      boss.stateTimer = 1.0;
      boss.nextAttackIndex = 0;
      boss.wallActive = false;
      boss.isFlying = true;
      boss.altitude = 3.4;
      boss.anchors = [
        { id: 1, x: -9, z: cz - 9, active: true },
        { id: 2, x: 9, z: cz - 9, active: true },
        { id: 3, x: -9, z: cz + 9, active: true },
        { id: 4, x: 9, z: cz + 9, active: true }
      ];
      events.push({
        type: 'boss_phase_change',
        kind: 'reactor_warden',
        phase: 3,
        x: boss.x,
        z: boss.z
      });
    } else if (boss.phase === 1 && hpRatio <= 0.65) {
      boss.phase = 2;
      boss.phaseState = 'CHASE';
      boss.stateTimer = 0.9;
      boss.nextAttackIndex = 0;
      boss.wallActive = false;
      events.push({
        type: 'boss_phase_change',
        kind: 'reactor_warden',
        phase: 2,
        x: boss.x,
        z: boss.z
      });
    }

    // Energy Anchors overload interaction in Phase 3
    if (boss.phase === 3 && boss.staggerTimer <= 0 && boss.anchors.length > 0) {
      let remainingAnchors = 0;
      for (const anchor of boss.anchors) {
        if (!anchor.active) continue;
        if (Math.hypot(player.x - anchor.x, player.z - anchor.z) <= 1.65) {
          anchor.active = false;
          boss.hp = Math.max(1, boss.hp - 75);
          boss.hitFlashTimer = 0.14;
          events.push({ type: 'pylon_overcharge', x: anchor.x, z: anchor.z, radius: 3.5 });
          events.push({ type: 'synergy_trigger', name: 'ANCHOR OVERLOAD', x: anchor.x, z: anchor.z });
        } else {
          remainingAnchors++;
        }
      }
      if (remainingAnchors === 0) {
        boss.staggerTimer = 3.2;
        boss.isFlying = false;
        boss.altitude = 0;
        boss.phaseState = 'RECOVERY';
        boss.stateTimer = 3.2;
        events.push({ type: 'synergy_trigger', name: 'WARDEN GROUNDED!', x: boss.x, z: boss.z });
      }
    }

    if (boss.staggerTimer > 0) {
      boss.staggerTimer = Math.max(0, boss.staggerTimer - dt);
      if (boss.staggerTimer <= 0 && boss.phase === 3) {
        boss.isFlying = true;
        boss.altitude = 3.4;
        for (const a of boss.anchors) a.active = true;
      }
    }
  } else if (boss.phase === 1) {
    // Phase 2 Enrage at <= 50% HP for Foundry Breaker & Aerial Harvester
    const hpRatio = boss.hp / Math.max(1, boss.maxHp);
    if (hpRatio <= 0.5) {
      boss.phase = 2;
      boss.phaseState = 'CHASE';
      boss.stateTimer = 0.7;
      boss.nextAttackIndex = 0;
      events.push({
        type: 'boss_phase_change',
        kind: boss.kind,
        phase: 2,
        x: boss.x,
        z: boss.z
      });
    }
  }

  boss.stateTimer -= dt;

  const toPlayerX = player.x - boss.x;
  const toPlayerZ = player.z - boss.z;
  const distToPlayer = Math.hypot(toPlayerX, toPlayerZ) || 0.001;
  const dirX = toPlayerX / distToPlayer;
  const dirZ = toPlayerZ / distToPlayer;

  const spawnBoltsFan = (
    count: number,
    spread: number,
    speed: number,
    dmg: number,
    aimedAtPlayer = false
  ): void => {
    const baseAngle = Math.atan2(boss.targetX - boss.x, boss.targetZ - boss.z);
    const startY = boss.isFlying ? boss.altitude : 0.85;
    const targetDist = Math.hypot(boss.targetX - boss.x, boss.targetZ - boss.z) || 6;
    const vy = boss.isFlying ? (0.85 - startY) / Math.max(0.35, targetDist / speed) : 0;

    for (let i = 0; i < count; i++) {
      const offset = count > 1 ? (i / (count - 1) - 0.5) * spread : 0;
      const a = baseAngle + offset;
      const sx = aimedAtPlayer ? dirX : Math.sin(a);
      const sz = aimedAtPlayer ? dirZ : Math.cos(a);
      const ang = aimedAtPlayer ? Math.atan2(sx, sz) + offset : a;
      const vx = Math.sin(ang) * speed;
      const vz = Math.cos(ang) * speed;
      projectiles.push({
        id: nextId(),
        fromPlayer: false,
        x: boss.x + Math.sin(ang) * (boss.hitRadius + 0.4),
        y: startY,
        z: boss.z + Math.cos(ang) * (boss.hitRadius + 0.4),
        vx,
        vy,
        vz,
        radius: BOSS_CONFIG.volley.projectileRadius,
        damage: dmg,
        remainingLife: 4.5,
        remainingPierce: 0,
        hitEnemyIds: []
      });
    }
  };

  switch (boss.phaseState) {
    case 'CHASE': {
      boss.wallActive = false;
      boss.scrapZones = [];

      if (boss.kind === 'aerial_harvester') {
        boss.altitude = MINI_BOSS_CONFIG.aerialHarvester.altitude;
        boss.isFlying = true;
      }

      boss.facingAngle = Math.atan2(dirX, dirZ);
      const miniEnrageMult = boss.phase >= 2 ? 1.22 : 1.0;
      const moveSpeed =
        boss.kind === 'foundry_breaker'
          ? MINI_BOSS_CONFIG.foundryBreaker.moveSpeed * miniEnrageMult
          : boss.kind === 'aerial_harvester'
            ? MINI_BOSS_CONFIG.aerialHarvester.moveSpeed * miniEnrageMult
            : BOSS_CONFIG.moveSpeed * (boss.phase >= 2 ? 1.15 : 1.0);

      if (boss.isFlying && distToPlayer < 6.5) {
        boss.vx = -dirX * moveSpeed;
        boss.vz = -dirZ * moveSpeed;
      } else {
        boss.vx = dirX * moveSpeed;
        boss.vz = dirZ * moveSpeed;
      }
      boss.x = clampX(boss.x + boss.vx * dt);
      boss.z = clampZ(boss.z + boss.vz * dt);

      if (boss.stateTimer <= 0) {
        const seq = getAttackSequence(boss);
        const attack = seq[boss.nextAttackIndex % seq.length]!;
        boss.nextAttackIndex += 1;
        boss.currentAttack = attack;
        boss.phaseState = 'WINDUP';
        boss.vx = 0;
        boss.vz = 0;
        boss.pulseDidDamage = false;
        boss.volleyFired = false;
        boss.targetX = player.x;
        boss.targetZ = player.z;
        boss.sweepAngle = Math.atan2(dirZ, dirX);

        switch (attack) {
          case 'volley':
            boss.stateTimer = BOSS_CONFIG.volley.windupDuration;
            break;
          case 'ground_pulse':
            boss.stateTimer = BOSS_CONFIG.groundPulse.windupDuration;
            break;
          case 'charge':
          case 'foundry_charge':
            boss.stateTimer = BOSS_CONFIG.charge.windupDuration;
            boss.chargeDirX = dirX;
            boss.chargeDirZ = dirZ;
            boss.facingAngle = Math.atan2(dirX, dirZ);
            break;
          case 'rotating_sweeper':
          case 'sweep_beam':
            boss.stateTimer = BOSS_CONFIG.sweeper.windupDuration;
            break;
          case 'energy_wall':
            boss.stateTimer = BOSS_CONFIG.energyWall.windupDuration;
            boss.wallAngle = Math.atan2(dirX, dirZ) + Math.PI / 2;
            break;
          case 'tracking_orb':
          case 'tracking_volley':
          case 'drone_deploy':
            boss.stateTimer = 0.72;
            break;
          case 'reactor_collapse':
            boss.stateTimer = BOSS_CONFIG.reactorCollapse.windupDuration;
            boss.targetX = 0;
            boss.targetZ = cz;
            break;
          case 'hammer_sweep':
            boss.stateTimer = 0.85;
            boss.chargeDirX = dirX;
            boss.chargeDirZ = dirZ;
            boss.facingAngle = Math.atan2(dirX, dirZ);
            break;
          case 'core_discharge':
            boss.stateTimer = 1.05;
            break;
          case 'scrap_burst': {
            boss.stateTimer = 1.1;
            const rng = opts.rng;
            boss.scrapZones = [0, 1, 2].map((idx) => {
              const ang = idx * ((Math.PI * 2) / 3) + (rng ? rng.range(-0.3, 0.3) : 0);
              const dist = 2.8 + (idx % 2) * 1.4;
              return {
                x: clampX(player.x + Math.cos(ang) * dist),
                z: clampZ(player.z + Math.sin(ang) * dist),
                radius: MINI_BOSS_CONFIG.foundryBreaker.scrapRadius
              };
            });
            break;
          }
          case 'dive_strike':
            boss.stateTimer = 1.0;
            boss.targetX = clampX(player.x);
            boss.targetZ = clampZ(player.z);
            break;
        }
        if (boss.kind !== 'reactor_warden' && boss.phase >= 2) {
          boss.stateTimer *= 0.8;
        }
        events.push({ type: 'boss_attack', attack, x: boss.x, z: boss.z });
      }
      break;
    }

    case 'WINDUP': {
      if (
        boss.currentAttack !== 'charge' &&
        boss.currentAttack !== 'foundry_charge' &&
        boss.currentAttack !== 'hammer_sweep'
      ) {
        boss.facingAngle = Math.atan2(boss.targetX - boss.x, boss.targetZ - boss.z);
      }

      if (boss.stateTimer <= 0) {
        boss.phaseState = 'EXECUTE';
        switch (boss.currentAttack) {
          case 'charge':
            boss.stateTimer = BOSS_CONFIG.charge.duration;
            break;
          case 'foundry_charge':
            boss.stateTimer = MINI_BOSS_CONFIG.foundryBreaker.chargeDuration;
            break;
          case 'rotating_sweeper':
          case 'sweep_beam':
            boss.stateTimer = BOSS_CONFIG.sweeper.duration;
            break;
          case 'energy_wall':
            boss.stateTimer = BOSS_CONFIG.energyWall.duration;
            boss.wallActive = true;
            break;
          case 'dive_strike':
            boss.stateTimer = 0.35;
            boss.x = boss.targetX;
            boss.z = boss.targetZ;
            boss.isFlying = false;
            boss.altitude = 0.4;
            break;
          default:
            boss.stateTimer = 0.3;
            break;
        }
      }
      break;
    }

    case 'EXECUTE': {
      switch (boss.currentAttack) {
        case 'volley':
          if (!boss.volleyFired) {
            boss.volleyFired = true;
            const count = boss.phase >= 2 ? 6 : BOSS_CONFIG.volley.projectileCount;
            spawnBoltsFan(
              count,
              BOSS_CONFIG.volley.spreadRadians,
              BOSS_CONFIG.volley.projectileSpeed * (boss.phase >= 2 ? 1.15 : 1),
              BOSS_CONFIG.volley.projectileDamage
            );
          }
          break;

        case 'tracking_orb':
        case 'tracking_volley':
          if (!boss.volleyFired) {
            boss.volleyFired = true;
            const count = boss.kind === 'aerial_harvester' && boss.phase >= 2 ? 5 : 3;
            spawnBoltsFan(count, 0.52, 6.4, 15, true);
          }
          break;

        case 'ground_pulse':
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
              applyDamageToPlayer(
                player,
                BOSS_CONFIG.groundPulse.damage,
                events,
                opts.onEmergencyShieldBlast
              );
            }
          }
          break;

        case 'core_discharge':
          if (!boss.pulseDidDamage) {
            boss.pulseDidDamage = true;
            const r = MINI_BOSS_CONFIG.foundryBreaker.coreDischargeRadius;
            events.push({ type: 'boss_ground_pulse_hit', x: boss.x, z: boss.z, radius: r });
            if (Math.hypot(player.x - boss.x, player.z - boss.z) <= r + PLAYER_CONFIG.hitRadius * 0.5) {
              applyDamageToPlayer(
                player,
                MINI_BOSS_CONFIG.foundryBreaker.coreDischargeDamage,
                events,
                opts.onEmergencyShieldBlast
              );
            }
          }
          break;

        case 'hammer_sweep':
          if (!boss.pulseDidDamage) {
            boss.pulseDidDamage = true;
            const cfg = MINI_BOSS_CONFIG.foundryBreaker;
            events.push({
              type: 'boss_ground_pulse_hit',
              x: boss.x + boss.chargeDirX * 1.4,
              z: boss.z + boss.chargeDirZ * 1.4,
              radius: cfg.hammerRadius
            });
            if (player.y <= 0.85) {
              const dist = Math.hypot(player.x - boss.x, player.z - boss.z);
              if (dist <= cfg.hammerRadius + PLAYER_CONFIG.hitRadius && dist > 0.01) {
                const dot =
                  ((player.x - boss.x) / dist) * boss.chargeDirX +
                  ((player.z - boss.z) / dist) * boss.chargeDirZ;
                if (dot >= Math.cos(1.25)) {
                  applyDamageToPlayer(player, cfg.hammerDamage, events, opts.onEmergencyShieldBlast);
                }
              }
            }
          }
          break;

        case 'scrap_burst':
          if (!boss.pulseDidDamage) {
            boss.pulseDidDamage = true;
            for (const sz of boss.scrapZones) {
              events.push({
                type: 'boss_ground_pulse_hit',
                x: sz.x,
                z: sz.z,
                radius: sz.radius
              });
              if (
                Math.hypot(player.x - sz.x, player.z - sz.z) <=
                sz.radius + PLAYER_CONFIG.hitRadius * 0.5
              ) {
                applyDamageToPlayer(
                  player,
                  MINI_BOSS_CONFIG.foundryBreaker.scrapDamage,
                  events,
                  opts.onEmergencyShieldBlast
                );
              }
            }
            boss.scrapZones = [];
          }
          break;

        case 'charge':
        case 'foundry_charge': {
          const spd =
            boss.currentAttack === 'foundry_charge'
              ? MINI_BOSS_CONFIG.foundryBreaker.chargeSpeed
              : BOSS_CONFIG.charge.speed;
          const nextX = boss.x + boss.chargeDirX * spd * dt;
          const nextZ = boss.z + boss.chargeDirZ * spd * dt;
          boss.x = clampX(nextX);
          boss.z = clampZ(nextZ);
          const hitWall = nextX <= minX || nextX >= maxX || nextZ <= minZ || nextZ >= maxZ;
          if (
            Math.hypot(player.x - boss.x, player.z - boss.z) <=
            BOSS_CONFIG.charge.laneHalfWidth + PLAYER_CONFIG.hitRadius
          ) {
            applyDamageToPlayer(
              player,
              BOSS_CONFIG.charge.damage,
              events,
              opts.onEmergencyShieldBlast
            );
          }
          if (hitWall) {
            boss.stateTimer = 0;
          }
          break;
        }

        case 'rotating_sweeper':
        case 'sweep_beam': {
          const len =
            boss.currentAttack === 'sweep_beam'
              ? MINI_BOSS_CONFIG.aerialHarvester.sweepLength
              : BOSS_CONFIG.sweeper.length;
          boss.sweepAngle = (boss.sweepAngle + BOSS_CONFIG.sweeper.angularSpeed * dt) % (Math.PI * 2);
          boss.facingAngle = boss.sweepAngle;
          if (player.y <= 0.75) {
            const ex = boss.x + Math.cos(boss.sweepAngle) * len;
            const ez = boss.z + Math.sin(boss.sweepAngle) * len;
            if (pointToSegmentDist(player.x, player.z, boss.x, boss.z, ex, ez) <= 0.6) {
              applyDamageToPlayer(
                player,
                BOSS_CONFIG.sweeper.damage,
                events,
                opts.onEmergencyShieldBlast
              );
            }
          }
          break;
        }

        case 'energy_wall': {
          if (!boss.volleyFired) {
            boss.volleyFired = true;
            spawnBoltsFan(3, 0.5, 5.5, 12, true);
          }
          const hw = BOSS_CONFIG.energyWall.halfLength;
          const dx = Math.sin(boss.wallAngle) * hw;
          const dz = Math.cos(boss.wallAngle) * hw;
          if (
            player.y <= 1.2 &&
            pointToSegmentDist(
              player.x,
              player.z,
              boss.x - dx,
              boss.z - dz,
              boss.x + dx,
              boss.z + dz
            ) <= 0.68
          ) {
            applyDamageToPlayer(
              player,
              BOSS_CONFIG.energyWall.damage,
              events,
              opts.onEmergencyShieldBlast
            );
          }
          break;
        }

        case 'dive_strike':
          if (!boss.pulseDidDamage) {
            boss.pulseDidDamage = true;
            const r = MINI_BOSS_CONFIG.aerialHarvester.diveRadius;
            events.push({ type: 'boss_ground_pulse_hit', x: boss.x, z: boss.z, radius: r });
            if (Math.hypot(player.x - boss.x, player.z - boss.z) <= r + PLAYER_CONFIG.hitRadius * 0.5) {
              applyDamageToPlayer(
                player,
                MINI_BOSS_CONFIG.aerialHarvester.diveDamage,
                events,
                opts.onEmergencyShieldBlast
              );
            }
          }
          break;

        case 'drone_deploy':
          if (!boss.volleyFired) {
            boss.volleyFired = true;
            if (opts.enemies && opts.rng) {
              const deployCount = boss.phase >= 2 ? 3 : 2;
              for (let i = 0; i < deployCount; i++) {
                spawnEnemy(
                  opts.enemies,
                  opts.rng,
                  nextId,
                  player,
                  'sentry',
                  1.25,
                  1.15,
                  events,
                  false,
                  1,
                  bounds
                );
              }
            }
          }
          break;

        case 'reactor_collapse':
          if (!boss.pulseDidDamage) {
            boss.pulseDidDamage = true;
            const safeR = BOSS_CONFIG.reactorCollapse.safeRadius;
            events.push({
              type: 'boss_ground_pulse_hit',
              x: 0,
              z: cz,
              radius: 15.0
            });
            if (Math.hypot(player.x, player.z - cz) > safeR) {
              applyDamageToPlayer(
                player,
                BOSS_CONFIG.reactorCollapse.damage,
                events,
                opts.onEmergencyShieldBlast
              );
            }
          }
          break;
      }

      if (boss.stateTimer <= 0) {
        boss.wallActive = false;
        boss.phaseState = 'RECOVERY';
        const baseRec =
          boss.currentAttack === 'dive_strike' ? 1.5 : BOSS_CONFIG.recoveryDuration;
        boss.stateTimer = boss.kind !== 'reactor_warden' && boss.phase >= 2 ? baseRec * 0.8 : baseRec;
      }
      break;
    }

    case 'RECOVERY': {
      if (boss.stateTimer <= 0) {
        boss.phaseState = 'CHASE';
        boss.stateTimer = BOSS_CONFIG.chaseDuration;
        if (boss.kind === 'aerial_harvester') {
          boss.isFlying = true;
          boss.altitude = MINI_BOSS_CONFIG.aerialHarvester.altitude;
        }
      }
      break;
    }
  }

  // Ground contact damage
  if (
    !boss.isFlying &&
    player.y <= 1.8 &&
    Math.hypot(player.x - boss.x, player.z - boss.z) <= PLAYER_CONFIG.hitRadius + boss.hitRadius
  ) {
    applyDamageToPlayer(player, BOSS_CONFIG.contactDamage, events, opts.onEmergencyShieldBlast);
  }
}
