import { describe, expect, it } from 'vitest';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { ARENA_ORDER } from '../../src/data/arenas';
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
  resolveMapObstacles
} from '../../src/systems/levelLayout';
import { applyUpgrade } from '../../src/systems/upgradeSystem';

describe('v3.0.0 Superpower, Bird-Eye Flyover, Bosses, Map Obstacles & Story', () => {
  it('charges Earthquake at 500 kills, annihilates small bots, halves & pushes drones, damages bosses, and does not self-recharge', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(5001),
      bossSpawnSeconds: 9999
    });
    sim.startNewRun(5001, 'sector_9');
    sim.dismissCutscene();

    // Refuses activation below 500 kills
    sim.chargeEarthquakeForTest(499);
    expect(sim.triggerEarthquake()).toBe(false);
    expect(sim.player.earthquakeCharge).toBe(499);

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

    sim.chargeEarthquakeForTest(500);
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
});
