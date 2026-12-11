import { PLAYER_CONFIG } from '../data/config';
import type { ArenaHazardsConfig } from '../data/arenas';
import type {
  ArenaCoverPanel,
  ArenaHazardState,
  ArenaPhaseId,
  PlayerState,
  SectorStagePhase,
  SimEvent
} from '../core/types';
import { applyDamageToPlayer } from './combatSystem';

export function isBlockedByCover(
  x: number,
  z: number,
  coverPanels: readonly ArenaCoverPanel[]
): boolean {
  for (let i = 0; i < coverPanels.length; i++) {
    const c = coverPanels[i];
    if (!c || !c.raised) continue;
    if (Math.abs(x - c.x) <= c.halfW + 0.25 && Math.abs(z - c.z) <= c.halfD + 0.25) {
      return true;
    }
  }
  return false;
}

function pointToOriginSegmentDist(
  px: number,
  pz: number,
  angle: number,
  length: number
): number {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  const proj = Math.max(0, Math.min(length, px * dx + pz * dz));
  const cx = dx * proj;
  const cz = dz * proj;
  return Math.hypot(px - cx, pz - cz);
}

export class ArenaDirector {
  public readonly state: ArenaHazardState;
  private hazardsConfig: ArenaHazardsConfig | null = null;

  public constructor() {
    this.state = this.createInitialState();
  }

  public reset(): void {
    const fresh = this.createInitialState();
    Object.assign(this.state, fresh);
    this.hazardsConfig = null;
  }

  public configure(config?: ArenaHazardsConfig): void {
    this.hazardsConfig = config ? { ...config } : null;
  }

  private createInitialState(): ArenaHazardState {
    return {
      phase: 'security_lockdown',
      phaseLabel: 'SECURITY LOCKDOWN',
      conduitLanes: [
        { id: 1, axis: 'z', offset: -9.5, state: 'cooldown', timer: 3.5, maxTimer: 3.5 },
        { id: 2, axis: 'x', offset: 9.5, state: 'cooldown', timer: 6.0, maxTimer: 6.0 }
      ],
      sweeperLaser: {
        active: false,
        state: 'cooldown',
        angle: 0.4,
        angularSpeed: 0.42,
        length: 16.5,
        dual: false,
        timer: 4.0
      },
      pylons: [
        { id: 1, x: -19.5, z: -19.5, active: false, charge: 0, cooldownTimer: 0 },
        { id: 2, x: 19.5, z: -19.5, active: false, charge: 0, cooldownTimer: 0 },
        { id: 3, x: -19.5, z: 19.5, active: false, charge: 0, cooldownTimer: 0 },
        { id: 4, x: 19.5, z: 19.5, active: false, charge: 0, cooldownTimer: 0 }
      ],
      coverPanels: [
        { id: 1, x: -14.5, z: -6.0, halfW: 0.85, halfD: 3.0, raised: true },
        { id: 2, x: 14.5, z: -6.0, halfW: 0.85, halfD: 3.0, raised: true },
        { id: 3, x: -14.5, z: 9.0, halfW: 0.85, halfD: 3.0, raised: true },
        { id: 4, x: 14.5, z: 9.0, halfW: 0.85, halfD: 3.0, raised: true },
        { id: 5, x: -7.5, z: -17.5, halfW: 3.0, halfD: 0.85, raised: true },
        { id: 6, x: 7.5, z: -17.5, halfW: 3.0, halfD: 0.85, raised: true }
      ],
      launchPad: {
        x: 0,
        z: 18.5,
        radius: 1.45,
        active: false,
        cooldownTimer: 0
      },
      dangerZone: {
        state: 'inactive',
        x: -14,
        z: -14,
        radius: 5.5,
        timer: 3.5,
        maxTimer: 3.5
      },
      northGateOpen: false,
      reactorRingEnergy: 0.25
    };
  }

  public update(
    dt: number,
    elapsedSeconds: number,
    finalBossActive: boolean,
    player: PlayerState,
    events: SimEvent[],
    onPylonBlast: (x: number, z: number, radius: number, damage: number, knockback: number) => void,
    onEmergencyShieldBlast?: () => void,
    sectorPhase: SectorStagePhase = 'arena_hold'
  ): void {
    const nextPhase = this.resolvePhase(elapsedSeconds, finalBossActive);
    if (nextPhase.phase !== this.state.phase) {
      this.state.phase = nextPhase.phase;
      this.state.phaseLabel = nextPhase.label;
      events.push({
        type: 'arena_phase_change',
        phase: nextPhase.phase,
        label: nextPhase.label
      });
    }

    const phase = this.state.phase;
    const isBoss = phase === 'boss_encounter' || sectorPhase === 'boss_fight' || sectorPhase === 'sector_exit';
    this.state.northGateOpen = isBoss || sectorPhase === 'corridor_run';
    this.state.reactorRingEnergy =
      phase === 'boss_encounter'
        ? 1.0
        : phase === 'wardens_domain'
          ? 0.85
          : phase === 'reactor_overload'
            ? 0.55
            : 0.25;

    const hc = this.hazardsConfig;

    // Permanent tactical cover bunkers & vertical launch pad
    const phase2OrLater = phase !== 'security_lockdown';
    const coverEnabled = hc ? hc.cover : true;
    for (const cover of this.state.coverPanels) {
      cover.raised = coverEnabled;
    }

    const lp = this.state.launchPad;
    lp.active = hc ? hc.launchPad : phase2OrLater;
    if (lp.cooldownTimer > 0) {
      lp.cooldownTimer = Math.max(0, lp.cooldownTimer - dt);
    }
    if (lp.active && lp.cooldownTimer <= 0 && player.y <= 0.25) {
      if (Math.hypot(player.x - lp.x, player.z - lp.z) <= lp.radius) {
        lp.cooldownTimer = 5.5;
        const launchHeight = 3.6;
        player.vy = Math.sqrt(2 * PLAYER_CONFIG.jumpGravity * launchHeight);
        player.y = 0.06;
        events.push({ type: 'launch_pad_trigger', x: lp.x, z: lp.z });
      }
    }

    // Overchargeable Pylons
    const pylonsEnabled = hc ? hc.pylons : phase === 'reactor_overload' || phase === 'wardens_domain';
    for (const pylon of this.state.pylons) {
      pylon.active = pylonsEnabled;
      if (!pylonsEnabled) {
        pylon.charge = 0;
        continue;
      }
      if (pylon.cooldownTimer > 0) {
        pylon.cooldownTimer = Math.max(0, pylon.cooldownTimer - dt);
        pylon.charge = 0;
        continue;
      }
      const dist = Math.hypot(player.x - pylon.x, player.z - pylon.z);
      if (dist <= 2.8) {
        pylon.charge = Math.min(1, pylon.charge + dt / 1.4);
        if (pylon.charge >= 1) {
          pylon.charge = 0;
          pylon.cooldownTimer = 12.0;
          player.shield = Math.min(player.maxShield, player.shield + 12);
          events.push({
            type: 'pylon_overcharge',
            x: pylon.x,
            z: pylon.z,
            radius: 7.5
          });
          onPylonBlast(pylon.x, pylon.z, 7.5, 55, 5.5);
        }
      } else if (pylon.charge > 0) {
        pylon.charge = Math.max(0, pylon.charge - dt * 0.5);
      }
    }

    // Keep autonomous floor hazards clear during Corridor Run & Boss/Exit so runner & boss telegraphs stay unmistakable
    if (isBoss || sectorPhase === 'corridor_run') {
      for (const lane of this.state.conduitLanes) {
        lane.state = 'inactive';
      }
      this.state.sweeperLaser.state = 'inactive';
      this.state.sweeperLaser.active = false;
      this.state.dangerZone.state = 'inactive';
      return;
    }

    // 1. Telegraphed Conduit Lanes
    const conduitsEnabled = hc ? hc.conduits : true;
    if (!conduitsEnabled) {
      for (const lane of this.state.conduitLanes) {
        lane.state = 'inactive';
      }
    } else {
      const laneSpeedMult = phase === 'reactor_overload' ? 1.15 : phase === 'wardens_domain' ? 1.25 : 1.0;
      for (let i = 0; i < this.state.conduitLanes.length; i++) {
        const lane = this.state.conduitLanes[i];
        if (!lane) continue;
        if (lane.state === 'inactive') {
          lane.state = 'cooldown';
          lane.timer = 2.0 + i * 1.8;
          lane.maxTimer = lane.timer;
        }
        lane.timer -= dt * laneSpeedMult;
        if (lane.timer <= 0) {
          if (lane.state === 'cooldown') {
            lane.state = 'warning';
            lane.maxTimer = 1.3;
            lane.timer = 1.3;
            if (phase !== 'security_lockdown') {
              lane.offset = i === 0 ? (lane.offset < 0 ? 9.5 : -9.5) : lane.offset > 0 ? -9.5 : 9.5;
            }
          } else if (lane.state === 'warning') {
            lane.state = 'active';
            lane.maxTimer = 2.1;
            lane.timer = 2.1;
          } else {
            lane.state = 'cooldown';
            lane.maxTimer = 3.8;
            lane.timer = 3.8;
          }
        }

        if (lane.state === 'active' && player.y <= 0.75) {
          const perp = lane.axis === 'z' ? Math.abs(player.z - lane.offset) : Math.abs(player.x - lane.offset);
          if (perp <= 0.92 && Math.abs(player.x) <= 24.5 && Math.abs(player.z) <= 24.5) {
            applyDamageToPlayer(player, 14, events, onEmergencyShieldBlast);
          }
        }
      }
    }

    // 2. Low Sweeper Laser
    const sw = this.state.sweeperLaser;
    const sweeperAllowed = hc ? hc.sweeper : elapsedSeconds >= 35;
    if (!sweeperAllowed) {
      sw.active = false;
      sw.state = 'inactive';
    } else {
      if (sw.state === 'inactive') {
        sw.state = 'cooldown';
        sw.timer = 2.5;
      }
      sw.dual = hc ? hc.dualSweeper : phase === 'wardens_domain';
      sw.angularSpeed = sw.dual ? 0.58 : phase === 'reactor_overload' ? 0.5 : 0.42;
      sw.length = sw.dual ? 18.5 : 16.5;
      sw.timer -= dt;
      if (sw.timer <= 0) {
        if (sw.state === 'cooldown') {
          sw.state = 'warning';
          sw.timer = 1.5;
        } else if (sw.state === 'warning') {
          sw.state = 'active';
          sw.timer = 4.2;
        } else {
          sw.state = 'cooldown';
          sw.timer = 3.4;
        }
      }
      sw.active = sw.state === 'warning' || sw.state === 'active';
      if (sw.state === 'active') {
        sw.angle = (sw.angle + sw.angularSpeed * dt) % (Math.PI * 2);
        if (player.y <= 0.75 && Math.hypot(player.x, player.z) >= 1.8) {
          const d1 = pointToOriginSegmentDist(player.x, player.z, sw.angle, sw.length);
          const d2 = sw.dual
            ? pointToOriginSegmentDist(player.x, player.z, sw.angle + Math.PI, sw.length)
            : 99;
          if (Math.min(d1, d2) <= 0.52) {
            applyDamageToPlayer(player, 16, events, onEmergencyShieldBlast);
          }
        }
      }
    }

    // 3. Temporary Danger Zone
    const dz = this.state.dangerZone;
    const dangerAllowed = hc ? hc.dangerZone : phase === 'wardens_domain';
    if (!dangerAllowed) {
      dz.state = 'inactive';
    } else {
      if (dz.state === 'inactive') {
        dz.state = 'cooldown';
        dz.maxTimer = 3.2;
        dz.timer = 3.2;
      }
      dz.timer -= dt;
      if (dz.timer <= 0) {
        if (dz.state === 'cooldown') {
          dz.state = 'warning';
          dz.maxTimer = 1.6;
          dz.timer = 1.6;
          // Place away from player's current quadrant so there is always a wide open escape
          dz.x = player.x >= 0 ? -9.5 : 9.5;
          dz.z = player.z >= 0 ? -9.5 : 9.5;
        } else if (dz.state === 'warning') {
          dz.state = 'active';
          dz.maxTimer = 2.8;
          dz.timer = 2.8;
        } else {
          dz.state = 'cooldown';
          dz.maxTimer = 4.0;
          dz.timer = 4.0;
        }
      }

      if (dz.state === 'active' && player.y <= 1.2) {
        if (Math.hypot(player.x - dz.x, player.z - dz.z) <= dz.radius) {
          applyDamageToPlayer(player, 18, events, onEmergencyShieldBlast);
        }
      }
    }
  }

  private resolvePhase(
    elapsedSeconds: number,
    finalBossActive: boolean
  ): { phase: ArenaPhaseId; label: string } {
    if (finalBossActive) {
      return { phase: 'boss_encounter', label: 'WARDEN ENCOUNTER' };
    }
    if (elapsedSeconds >= 300) {
      return { phase: 'wardens_domain', label: "WARDEN'S DOMAIN" };
    }
    if (elapsedSeconds >= 150) {
      return { phase: 'reactor_overload', label: 'REACTOR OVERLOAD' };
    }
    return { phase: 'security_lockdown', label: 'SECURITY LOCKDOWN' };
  }
}
