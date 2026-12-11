import { describe, expect, it } from 'vitest';
import { ARENA_CONFIG } from '../../src/data/config';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { GameSimulation } from '../../src/gameplay/simulation';

describe('Full Game Loop Integration', () => {
  it('clamps player inside arena, freezes on pause, and resets cleanly on restart', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(1111)
    });
    expect(sim.state).toBe('MAIN_MENU');

    sim.startNewRun(1111);
    sim.dismissCutscene();
    expect(sim.state).toBe('PLAYING');
    // Immediate opening pack of 2 Scrappers, and 0 health drops at full HP
    expect(sim.enemies.length).toBe(2);
    expect(sim.arenaPickups.filter((p) => p.kind === 'repair').length).toBe(0);

    for (let i = 0; i < 160; i++) {
      sim.step(0.05, { moveX: 1, moveZ: -1, dashPressed: false });
      if (sim.pendingChoices.length > 0) sim.chooseUpgrade(0);
    }
    expect(sim.player.x).toBeLessThanOrEqual(ARENA_CONFIG.playableHalfExtent);
    expect(sim.player.z).toBeGreaterThanOrEqual(-ARENA_CONFIG.playableHalfExtent);

    const timeBeforePause = sim.elapsedSeconds;
    expect(sim.pause()).toBe(true);
    expect(sim.state).toBe('PAUSED');
    sim.step(0.05, { moveX: -1, moveZ: 0, dashPressed: true });
    expect(sim.elapsedSeconds).toBe(timeBeforePause);

    expect(sim.resume()).toBe(true);
    expect(sim.state).toBe('PLAYING');

    sim.startNewRun(2222);
    sim.dismissCutscene();
    expect(sim.elapsedSeconds).toBe(0);
    expect(sim.kills).toBe(0);
    expect(sim.enemies.length).toBe(2);
    expect(sim.projectiles.length).toBe(0);
    expect(sim.boss).toBeNull();
  });

  it('spawns an Elite every 18 kills and enables Jump & anti-air combat in Arena 2', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(2525),
      arenaId: 'foundry_conduits'
    });
    sim.startNewRun(2525);
    sim.dismissCutscene();
    sim.enemies = [];

    // Spawn 18 weak enemies clustered in Nova Burst range and detonate
    for (let i = 0; i < 18; i++) {
      sim.enemies.push({
        id: 500 + i,
        archetype: 'scrapper',
        isElite: false,
        x: sim.player.x + 1.5,
        z: sim.player.z,
        vx: 0,
        vz: 0,
        knockbackX: 0,
        knockbackZ: 0,
        facingAngle: 0,
        hp: 5,
        maxHp: 5,
        speed: 0,
        contactDamage: 0,
        hitRadius: 0.4,
        xpReward: 1,
        scoreReward: 15,
        damageScale: 1,
        isFlying: false,
        altitude: 0,
        clearanceHeight: 1.15,
        hitFlashTimer: 0,
        spawnFlashTimer: 0,
        phaseOffset: 0,
        attackCooldownTimer: 0,
        windupTimer: 0,
        aimDirX: 0,
        aimDirZ: 1,
        orbitHitCooldownTimer: 0
      });
    }

    sim.weapons.novaBurst.unlocked = true;
    sim.weapons.novaBurst.cooldownTimer = 0;
    const events = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });

    expect(sim.kills).toBe(18);
    expect(events.some((e) => e.type === 'elite_spawn')).toBe(true);
    expect(sim.enemies.some((e) => e.isElite)).toBe(true);

    expect(sim.player.jumpUnlocked).toBe(true);
    const jumpEvs = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false, jumpPressed: true });
    expect(jumpEvs.some((e) => e.type === 'player_jump')).toBe(true);
    expect(sim.player.y).toBeGreaterThan(0);
  });

  it('transitions to Victory and Results when Boss is defeated (accelerated fixture)', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(3333),
      bossSpawnSeconds: 2.0,
      bossWarningLeadSeconds: 0.5
    });
    sim.startNewRun(3333);
    sim.dismissCutscene();

    for (let i = 0; i < 60; i++) {
      sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
      if (sim.activeCutscene) sim.dismissCutscene();
      if (sim.pendingChoices.length > 0) sim.chooseUpgrade(0);
    }
    expect(sim.boss).not.toBeNull();
    expect(sim.boss!.active).toBe(true);

    sim.enemies = [];
    sim.boss!.hp = 10;
    sim.boss!.x = 0;
    sim.boss!.z = 0;
    sim.player.x = 0;
    sim.player.z = 3;
    sim.weapons.pulseBolt.cooldownTimer = 0;

    let finishedVictory = false;
    sim.setCameraYawForTest(0);
    for (let i = 0; i < 30; i++) {
      sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false, fireHeld: true }, (summary) => {
        finishedVictory = summary.victory;
      });
      if (sim.state === 'RESULTS') break;
    }

    expect(sim.state).toBe('RESULTS');
    expect(finishedVictory).toBe(true);
    expect(sim.runSummary?.bossDefeated).toBe(true);
    expect(sim.runSummary?.score).toBeGreaterThanOrEqual(1500);
  });

  it('transitions to Defeat and Results when player HP reaches 0', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(4444)
    });
    sim.startNewRun(4444);
    sim.dismissCutscene();
    sim.player.hp = 0;

    let summaryVictory: boolean | null = null;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false }, (summary) => {
      summaryVictory = summary.victory;
    });

    expect(sim.state).toBe('RESULTS');
    expect(summaryVictory).toBe(false);
    expect(sim.runSummary?.victory).toBe(false);
  });

  it('supports Momentum Sprint, Boost Pads, and Phase Dodge during dash', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(5555)
    });
    sim.startNewRun(5555);
    sim.dismissCutscene();
    sim.enemies = [];

    // 1. Continuous movement ramps Momentum Sprint up to 1.0
    for (let i = 0; i < 60; i++) {
      sim.step(0.05, { moveX: 1, moveZ: 0, dashPressed: false });
    }
    expect(sim.player.momentum).toBeGreaterThan(0.9);

    // 2. Stepping on a Boost Pad triggers boostTimer and puts pad on cooldown
    const pad = sim.boostPads[0]!;
    sim.player.x = pad.x;
    sim.player.z = pad.z;
    const boostEvents = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(boostEvents.some((e) => e.type === 'boost_pad_trigger')).toBe(true);
    expect(sim.player.boostTimer).toBeGreaterThan(0);
    expect(pad.cooldownTimer).toBeGreaterThan(0);

    // 3. Dashing near an enemy projectile triggers Phase Dodge (shield + overdrive + cooldown refund)
    sim.player.shield = 5;
    sim.player.dashCooldownTimer = 0;
    sim.player.dashTimer = 0;
    sim.projectiles.push({
      id: 9911,
      fromPlayer: false,
      x: sim.player.x + 1.0,
      y: 0.85,
      z: sim.player.z,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 0.24,
      damage: 10,
      remainingLife: 2,
      remainingPierce: 0,
      hitEnemyIds: []
    });
    const dodgeEvents = sim.step(0.02, { moveX: 0, moveZ: 1, dashPressed: true });
    expect(dodgeEvents.some((e) => e.type === 'phase_dodge')).toBe(true);
    expect(sim.player.shield).toBeGreaterThanOrEqual(13);
    expect(sim.player.overdriveTimer).toBeGreaterThan(0);
  });
});
