import { describe, expect, it } from 'vitest';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { ARENA_ORDER } from '../../src/data/arenas';
import { SIMULATION_CONFIG } from '../../src/data/config';
import { BOSS_CONFIG, MINI_BOSS_CONFIG } from '../../src/data/enemies';
import {
  getArenaIntroSequence,
  getCorridorBreachBeat,
  getSectorClearedSequence,
  VICTORY_FINALE_SEQUENCE
} from '../../src/data/story';
import { GameSimulation } from '../../src/gameplay/simulation';
import {
  BOSS_CHAMBER_PILLARS,
  GATE_PILLAR_OBSTACLES,
  GAUNTLET_LAYOUT,
  resolveMapObstacles
} from '../../src/systems/levelLayout';
import { applyUpgrade } from '../../src/systems/upgradeSystem';
import { applyDamageToPlayer, updateCombat } from '../../src/systems/combatSystem';
import type { SimEvent } from '../../src/core/types';

describe('v3.0.0 Superpower, Bird-Eye Flyover, Bosses, Map Obstacles & Story', () => {
  it('charges Earthquake at 100 kills, annihilates small bots, halves & pushes drones, damages bosses, and does not self-recharge', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(5001),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(5001, 'sector_9');
    sim.dismissCutscene();

    // Refuses activation below 100 kills
    sim.chargeEarthquakeForTest(99);
    expect(sim.triggerEarthquake()).toBe(false);
    expect(sim.player.earthquakeCharge).toBe(99);

    sim.enemies = [];
    const scrapper = sim.spawnEnemyForTest('scrapper');
    const needle = sim.spawnEnemyForTest('needle');
    const fullDrone = sim.spawnEnemyForTest('sentry');
    const halfDrone = sim.spawnEnemyForTest('sentry');
    if (scrapper) {
      scrapper.x = 2;
      scrapper.z = 2;
    }
    if (needle) {
      needle.x = -2;
      needle.z = 2;
    }
    if (fullDrone) {
      fullDrone.x = 3;
      fullDrone.z = -3;
      fullDrone.hp = fullDrone.maxHp;
    }
    if (halfDrone) {
      halfDrone.x = -3;
      halfDrone.z = -3;
      halfDrone.hp = Math.floor(halfDrone.maxHp * 0.5);
    }

    sim.triggerArenaBossSpawn(0);
    sim.dismissCutscene();
    const startBossHp = sim.boss!.hp;

    sim.chargeEarthquakeForTest(100);
    const events = (() => {
      const ok = sim.triggerEarthquake();
      expect(ok).toBe(true);
      return sim.flushEvents();
    })();

    // Charge resets cleanly and does not self-refill from Earthquake kills
    expect(sim.player.earthquakeCharge).toBe(0);
    expect(events.some((e) => e.type === 'earthquake_trigger')).toBe(true);

    // Small ground bots killed instantly; half-HP drone killed cleanly; full-HP drone pushed far away at 50% HP
    expect(sim.enemies.some((e) => e.id === scrapper?.id)).toBe(false);
    expect(sim.enemies.some((e) => e.id === needle?.id)).toBe(false);
    expect(sim.enemies.some((e) => e.id === halfDrone?.id)).toBe(false);

    const survivorDrone = sim.enemies.find((e) => e.id === fullDrone?.id);
    expect(survivorDrone).toBeDefined();
    expect(survivorDrone!.hp).toBe(Math.floor(survivorDrone!.maxHp * 0.5));
    expect(Math.hypot(survivorDrone!.x - sim.player.x, survivorDrone!.z - sim.player.z)).toBeGreaterThan(8);

    // Boss took severe damage (>= 35% of maxHp)
    expect(startBossHp - sim.boss!.hp).toBeGreaterThanOrEqual(Math.round(sim.boss!.maxHp * 0.35));
  });

  it('activates a timed 3-second Bird-Eye sky flyover that returns cleanly and re-triggers after cooldown', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(3030),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(3030, 'sector_9');
    sim.dismissCutscene();

    expect(applyUpgrade('recon_optics', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.birdEyeTimer).toBeCloseTo(3.0, 2);
    expect(sim.getHudSnapshot().birdEyeActive).toBe(true);

    // Cannot re-trigger while flyover is already active
    expect(sim.triggerBirdEyeView()).toBe(false);

    // Step 3.05 seconds -> flyover finishes and starts cooldown
    for (let i = 0; i < 62; i++) {
      sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
      if (sim.pendingChoices.length > 0) sim.chooseUpgrade(0);
    }
    expect(sim.player.birdEyeTimer).toBe(0);
    expect(sim.player.birdEyeCooldownTimer).toBeGreaterThan(0);
    expect(sim.getHudSnapshot().birdEyeActive).toBe(false);

    // Fast-forward cooldown -> re-trigger succeeds
    sim.player.birdEyeCooldownTimer = 0;
    expect(sim.triggerBirdEyeView()).toBe(true);
    expect(sim.player.birdEyeTimer).toBeCloseTo(3.0, 2);
  });

  it('features scaled-up bosses with Foundry Breaker & Aerial Harvester Phase 2 enrage at 50% HP', () => {
    expect(MINI_BOSS_CONFIG.foundryBreaker.maxHp).toBeGreaterThanOrEqual(2200);
    expect(MINI_BOSS_CONFIG.aerialHarvester.maxHp).toBeGreaterThanOrEqual(2600);
    expect(BOSS_CONFIG.maxHp).toBeGreaterThanOrEqual(4600);

    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(7070),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(7070, 'sector_9');
    sim.dismissCutscene();
    sim.triggerMiniBossSpawn('foundry_breaker');
    sim.dismissCutscene();
    expect(sim.boss!.phase).toBe(1);

    sim.boss!.hp = Math.floor(sim.boss!.maxHp * 0.45);
    const events = sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.boss!.phase).toBe(2);
    expect(events.some((e) => e.type === 'boss_phase_change' && e.phase === 2)).toBe(true);
  });

  it('prevents clipping through solid map walls, raised cover panels, gate pillars, Boss Chamber C columns, and pylons', () => {
    const coverPanels = [{ id: 1, x: -11.5, z: 0, halfW: 0.72, halfD: 2.35, raised: true }];
    const pylons = [{ id: 1, x: -12.5, z: -12.5, active: true, charge: 0, cooldownTimer: 0 }];

    // Raised cover panel blocks walking inside
    const vsCover = resolveMapObstacles(-11.5, 0, 0.62, 'arena_hold', [], coverPanels, pylons);
    expect(Math.abs(vsCover.x - -11.5)).toBeGreaterThanOrEqual(0.72 + 0.62 - 0.01);

    // Gate pillar blocks clipping inside doorway post
    const post = GATE_PILLAR_OBSTACLES[0]!;
    const vsPost = resolveMapObstacles(post.x, post.z, 0.62, 'corridor_run');
    expect(
      Math.abs(vsPost.x - post.x) >= post.halfW + 0.62 - 0.02 ||
        Math.abs(vsPost.z - post.z) >= post.halfD + 0.62 - 0.02
    ).toBe(true);

    // Boss Chamber C permanent column blocks movement inside
    const col = BOSS_CHAMBER_PILLARS[0]!;
    const vsCol = resolveMapObstacles(col.x, col.z, 0.62, 'boss_fight');
    expect(
      Math.abs(vsCol.x - col.x) >= col.halfW + 0.62 - 0.02 ||
        Math.abs(vsCol.z - col.z) >= col.halfD + 0.62 - 0.02
    ).toBe(true);

    // Active pylon pedestal blocks walking through its core cylinder
    const vsPylon = resolveMapObstacles(-12.5, -12.5, 0.62, 'arena_hold', [], coverPanels, pylons);
    expect(Math.hypot(vsPylon.x - -12.5, vsPylon.z - -12.5)).toBeGreaterThanOrEqual(0.72 + 0.62 - 0.02);
  });

  it('rotates movement cleanly by cameraYaw and provides rich multi-beat story chapters', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(9191),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(9191, 'sector_9');
    sim.dismissCutscene();

    // Turning right (-PI/2) and pressing forward (moveZ = -1) moves Kai East (+X)
    sim.setCameraYawForTest(-Math.PI / 2);
    const startX = sim.player.x;
    sim.step(0.05, { moveX: 0, moveZ: -1, dashPressed: false });
    expect(sim.player.x).toBeGreaterThan(startX + 0.15);

    for (const arenaId of ARENA_ORDER) {
      expect(getArenaIntroSequence(arenaId).beats.length).toBeGreaterThanOrEqual(4);
      expect(getCorridorBreachBeat(arenaId).line.length).toBeGreaterThan(20);
    }
    expect(getSectorClearedSequence('sector_9').beats.length).toBeGreaterThanOrEqual(2);
    expect(VICTORY_FINALE_SEQUENCE.beats.length).toBeGreaterThanOrEqual(4);
  });

  it('emits audible damage events on shield absorb (shield_hit), shield depletion (shield_break), and HP damage (player_hit)', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(3010),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(3010, 'sector_9');
    sim.dismissCutscene();

    sim.player.maxShield = 30;
    sim.player.shield = 30;
    sim.player.invulnerableTimer = 0;

    // 1) Partial shield absorb emits shield_hit (not silent)
    const shieldHitEvents: SimEvent[] = [];
    expect(applyDamageToPlayer(sim.player, 10, shieldHitEvents)).toBe(true);
    expect(sim.player.shield).toBe(20);
    expect(shieldHitEvents.some((e) => e.type === 'shield_hit')).toBe(true);
    expect(shieldHitEvents.some((e) => e.type === 'shield_break')).toBe(false);
    expect(shieldHitEvents.some((e) => e.type === 'player_hit')).toBe(false);

    // 2) Full remaining shield depleted exactly emits shield_break without player_hit
    sim.player.invulnerableTimer = 0;
    const shieldBreakEvents: SimEvent[] = [];
    expect(applyDamageToPlayer(sim.player, 20, shieldBreakEvents)).toBe(true);
    expect(sim.player.shield).toBe(0);
    expect(shieldBreakEvents.some((e) => e.type === 'shield_break')).toBe(true);
    expect(shieldBreakEvents.some((e) => e.type === 'shield_hit')).toBe(false);

    // 3) Unshielded hit emits player_hit
    sim.player.invulnerableTimer = 0;
    const hpHitEvents: SimEvent[] = [];
    expect(applyDamageToPlayer(sim.player, 12, hpHitEvents)).toBe(true);
    expect(hpHitEvents.some((e) => e.type === 'player_hit')).toBe(true);
  });

  it('provides switchable 3D gun arsenal, unlock upgrades, aim lock, and vertical cameraPitch aiming', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(3100),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(3100, 'sector_9');
    sim.dismissCutscene();

    // Starts with Pulse Carbine active & Scatter Shotgun unlocked
    expect(sim.weapons.pulseBolt.activeGun).toBe('pulse_rifle');
    expect(sim.weapons.pulseBolt.unlockedGuns).toEqual(['pulse_rifle', 'scatter_shotgun']);

    // Cycle to Scatter Shotgun -> emits gun_switch & fires 5-pellet volley when holding fire
    sim.weapons.pulseBolt.cooldownTimer = 0;
    const switchEvents = sim.step(0.05, {
      moveX: 0,
      moveZ: 0,
      dashPressed: false,
      cycleGunDelta: 1,
      fireHeld: true
    });
    expect(sim.weapons.pulseBolt.activeGun).toBe('scatter_shotgun');
    expect(switchEvents.some((e) => e.type === 'gun_switch' && e.gunType === 'scatter_shotgun')).toBe(true);
    expect(switchEvents.some((e) => e.type === 'pulse_fire' && e.gunType === 'scatter_shotgun')).toBe(true);
    expect(sim.projectiles.filter((p) => p.fromPlayer && p.gunType === 'scatter_shotgun').length).toBe(6);
    expect(sim.player.gunAimLockTimer).toBeGreaterThan(0);

    // Unlock Neon SMG & Rail Cannon via upgrade cards
    const smgStacks: Record<string, number> = {};
    expect(applyUpgrade('gun_unlock_smg', sim.player, sim.weapons, smgStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.unlockedGuns).toContain('neon_smg');
    expect(sim.weapons.pulseBolt.activeGun).toBe('neon_smg');

    expect(applyUpgrade('gun_unlock_rail', sim.player, sim.weapons, smgStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.unlockedGuns).toContain('rail_cannon');
    expect(sim.weapons.pulseBolt.activeGun).toBe('rail_cannon');

    // Vertical look clamping [-0.42, 0.88] + looking up pitches manual shots upward (hitsFlying)
    sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false, lookDeltaY: -1000 });
    expect(sim.player.cameraPitch).toBe(-0.42);
    sim.weapons.pulseBolt.cooldownTimer = 0;
    sim.projectiles.length = 0;
    sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false, fireHeld: true });
    const railProj = sim.projectiles.find((p) => p.fromPlayer && p.gunType === 'rail_cannon');
    expect(railProj).toBeDefined();
    expect(railProj!.vy).toBeGreaterThan(5);
    expect(railProj!.hitsFlying).toBe(true);
    expect(railProj!.remainingPierce).toBeGreaterThanOrEqual(4);

    sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false, lookDeltaY: 2000 });
    expect(sim.player.cameraPitch).toBe(0.88);
  });

  it('provides 60x60 arena, 6 permanent cover bunkers blocking hostile bolts, shootable barrels, supply nodes & true manual aim', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(3200),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(3200, 'sector_9');
    sim.dismissCutscene();

    // Bigger 60x60 arena + 6 always-raised cover bunkers
    expect(GAUNTLET_LAYOUT.zoneAHalfW).toBe(28.4);
    expect(sim.arenaDirector.state.coverPanels.length).toBe(6);
    expect(sim.arenaDirector.state.coverPanels.every((c) => c.raised)).toBe(true);

    // Enemy bullet hitting a cover bunker is blocked
    const bunker = sim.arenaDirector.state.coverPanels[0]!;
    sim.projectiles.push({
      id: 88801,
      fromPlayer: false,
      x: bunker.x,
      y: 0.9,
      z: bunker.z,
      vx: 0,
      vy: 0,
      vz: 4,
      radius: 0.25,
      damage: 15,
      remainingLife: 2,
      remainingPierce: 0,
      hitEnemyIds: []
    });
    const covEvents: SimEvent[] = [];
    updateCombat(0.02, {
      player: sim.player,
      weapons: sim.weapons,
      enemies: [],
      boss: null,
      projectiles: sim.projectiles,
      coverPanels: sim.arenaDirector.state.coverPanels,
      events: covEvents,
      nextId: () => 99001,
      lastPulseTargetId: null,
      onEnemyKilled: () => {},
      onBossDefeated: () => {}
    });
    expect(sim.projectiles.some((p) => p.id === 88801)).toBe(false);

    // Shootable plasma barrel detonates from player bullets & blasts nearby enemies
    const barrel = sim.interactables.find((i) => i.kind === 'plasma_barrel')!;
    expect(barrel).toBeDefined();
    barrel.hp = 10;
    const nearbyEnemy = sim.spawnEnemyForTest('scrapper')!;
    nearbyEnemy.x = barrel.x + 2.0;
    nearbyEnemy.z = barrel.z;
    const preEnemyHp = nearbyEnemy.hp;
    sim.projectiles.push({
      id: 88802,
      fromPlayer: true,
      x: barrel.x,
      y: 1.05,
      z: barrel.z,
      vx: 0,
      vy: 0,
      vz: -10,
      radius: 0.3,
      damage: 25,
      remainingLife: 1.0,
      remainingPierce: 0,
      hitEnemyIds: []
    });
    const barrelEvents = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(barrelEvents.some((e) => e.type === 'barrel_explode')).toBe(true);
    expect(barrel.active).toBe(false);
    expect(nearbyEnemy.hp < preEnemyHp || nearbyEnemy.hp <= 0).toBe(true);

    // Supply node restores shield/HP & triggers overdrive
    const supply = sim.interactables.find((i) => i.kind === 'supply_node')!;
    expect(supply).toBeDefined();
    sim.player.hp = 60;
    sim.player.shield = 0;
    sim.player.x = supply.x;
    sim.player.z = supply.z;
    const supEvents = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(supEvents.some((e) => e.type === 'supply_node_trigger')).toBe(true);
    expect(sim.player.hp).toBeGreaterThan(60);
    expect(sim.player.shield).toBeGreaterThan(0);
    expect(sim.player.overdriveTimer).toBeGreaterThan(0);

    // True manual fire shoots along crosshair (-Z) even when an enemy is directly behind Kai (+Z)
    sim.enemies = [];
    const rearEnemy = sim.spawnEnemyForTest('scrapper')!;
    rearEnemy.x = sim.player.x;
    rearEnemy.z = sim.player.z + 4.0;
    const frontEnemy = sim.spawnEnemyForTest('scrapper')!;
    frontEnemy.x = sim.player.x;
    frontEnemy.z = sim.player.z - 4.0;

    // Never auto-fires when trigger (fireHeld) is omitted, even with enemy straight ahead
    sim.projectiles.length = 0;
    sim.weapons.pulseBolt.cooldownTimer = 0;
    sim.setCameraYawForTest(0);
    const silentEvents = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(silentEvents.some((e) => e.type === 'pulse_fire')).toBe(false);
    expect(sim.projectiles.some((p) => p.fromPlayer)).toBe(false);

    // Strafe sideways/backward keeps facing locked forward along cameraYaw
    sim.step(0.02, { moveX: 1, moveZ: 1, dashPressed: false });
    expect(sim.player.facingX).toBeCloseTo(0, 4);
    expect(sim.player.facingZ).toBeCloseTo(-1, 4);

    // Pulling manual trigger fires cleanly down crosshair (-Z)
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false, fireHeld: true });
    const fired = sim.projectiles.find((p) => p.fromPlayer);
    expect(fired).toBeDefined();
    expect(fired!.vz).toBeLessThan(0);
  });

  it('enforces reduced enemy cap (18), swept high-velocity bullets, ADS, recoil recovery, and platform aim assist', () => {
    expect(SIMULATION_CONFIG.normalEnemyCap).toBe(18);
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(6330),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(6330, 'sector_9');
    sim.dismissCutscene();

    // Opening pack starts manageable (2 enemies instead of 4)
    expect(sim.enemies.length).toBe(2);

    // High-velocity projectile (42+ m/s) collides cleanly via swept segment and triggers hitmarker
    sim.enemies = [];
    const target = sim.spawnEnemyForTest('scrapper')!;
    target.x = sim.player.x;
    target.z = sim.player.z - 8.5;
    target.hp = 60;
    sim.setCameraYawForTest(0);
    sim.weapons.pulseBolt.cooldownTimer = 0;

    // Trigger manual shot -> kicks recoilPitchOffset and aimBloom upward
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false, fireHeld: true, aimMode: 'web' });
    const bullet = sim.projectiles.find((p) => p.fromPlayer);
    expect(bullet).toBeDefined();
    const speed = Math.hypot(bullet!.vx, bullet!.vz);
    expect(speed).toBeGreaterThanOrEqual(40);
    const peakRecoil = sim.player.recoilPitchOffset;
    const peakBloom = sim.player.aimBloom;
    expect(peakRecoil).toBeGreaterThan(0);
    expect(peakBloom).toBeGreaterThan(0);

    // Advance simulation frames so bullet traverses through target and settles recoil
    let sawHitMarker = false;
    for (let i = 0; i < 20; i++) {
      sim.step(0.03, { moveX: 0, moveZ: 0, dashPressed: false, fireHeld: false, aimMode: 'web' });
      if (sim.player.hitMarkerTimer > 0) sawHitMarker = true;
    }
    expect(target.hp).toBeLessThan(60);
    expect(sawHitMarker).toBe(true);
    expect(sim.player.recoilPitchOffset).toBeLessThan(peakRecoil);
    expect(sim.player.aimBloom).toBeLessThan(peakBloom);

    // Holding ADS (aimHeld) tightens bloom & applies lower recoil than hip-fire
    sim.enemies = [];
    const adsTarget = sim.spawnEnemyForTest('scrapper')!;
    adsTarget.x = sim.player.x;
    adsTarget.z = sim.player.z - 12.0;
    sim.player.recoilPitchOffset = 0;
    sim.player.aimBloom = 0;
    sim.weapons.pulseBolt.cooldownTimer = 0;
    sim.step(0.05, {
      moveX: 0,
      moveZ: 0,
      dashPressed: false,
      fireHeld: true,
      aimHeld: true,
      aimMode: 'web'
    });
    expect(sim.player.isAiming).toBe(true);
    expect(sim.player.aimBlend).toBeGreaterThan(0);
    expect(sim.player.targetInSight).toBe(true);
    expect(sim.player.recoilPitchOffset).toBeLessThan(peakRecoil);

    // Touch aim assist nudges slightly wider off-axis target (e.g. 16 deg) more gently toward enemy than web
    sim.projectiles = [];
    sim.enemies = [];
    const offAxis = sim.spawnEnemyForTest('scrapper')!;
    offAxis.x = sim.player.x + 2.8;
    offAxis.z = sim.player.z - 10.0;
    sim.setCameraYawForTest(0);
    sim.weapons.pulseBolt.cooldownTimer = 0;
    sim.step(0.02, {
      moveX: 0,
      moveZ: 0,
      dashPressed: false,
      fireHeld: true,
      aimHeld: false,
      aimMode: 'touch'
    });
    const touchBullet = sim.projectiles.find((p) => p.fromPlayer);
    expect(touchBullet).toBeDefined();
    expect(touchBullet!.vx).toBeGreaterThan(0.5);
  });
});
