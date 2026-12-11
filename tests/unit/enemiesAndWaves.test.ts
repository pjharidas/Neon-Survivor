import { describe, expect, it } from 'vitest';
import { ARENA_CONFIG, SIMULATION_CONFIG } from '../../src/data/config';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { GameSimulation } from '../../src/gameplay/simulation';
import { WaveDirector } from '../../src/systems/waveDirector';

describe('Enemies, Safe Spawning, and Wave Director', () => {
  it('spawns enemies at safe perimeter distance and enforces the active cap', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(707)
    });
    sim.startNewRun(707);

    for (let i = 0; i < 60; i++) {
      const spawned = sim.spawnEnemyForTest(i % 2 === 0 ? 'scrapper' : 'needle');
      if (spawned) {
        const dist = Math.hypot(spawned.x - sim.player.x, spawned.z - sim.player.z);
        expect(dist).toBeGreaterThanOrEqual(ARENA_CONFIG.safeSpawnDistanceFromPlayer - 0.01);
        expect(Math.abs(spawned.x)).toBeLessThanOrEqual(ARENA_CONFIG.playableHalfExtent);
        expect(Math.abs(spawned.z)).toBeLessThanOrEqual(ARENA_CONFIG.playableHalfExtent);
      }
    }

    expect(sim.enemies.length).toBe(SIMULATION_CONFIG.normalEnemyCap);
  });

  it('progresses phases in order across the 8-minute schedule and triggers boss at 420s', () => {
    const director = new WaveDirector();
    expect(director.getPhaseAt(10).id).toBe('warmup');
    expect(director.getPhaseAt(70).id).toBe('first_pressure');
    expect(director.getPhaseAt(130).id).toBe('ranged_threat');
    expect(director.getPhaseAt(200).id).toBe('heavy_pressure');
    expect(director.getPhaseAt(300).id).toBe('survival_test');
    expect(director.getPhaseAt(380).id).toBe('pre_boss');
    expect(director.isWarningActive(412)).toBe(true);
    expect(director.getPhaseAt(425).id).toBe('boss_encounter');
  });

  it('fires dodgeable projectile after wind-up for Sentry ranged enemy', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(808)
    });
    sim.startNewRun(808);
    const sentry = sim.spawnEnemyForTest('sentry');
    expect(sentry).not.toBeNull();
    sentry!.x = sim.player.x + 8;
    sentry!.z = sim.player.z;
    sentry!.attackCooldownTimer = 0.05;

    // Step forward ~1s so Sentry completes wind-up and fires
    for (let i = 0; i < 25; i++) {
      sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
    }

    expect(sim.projectiles.some((p) => !p.fromPlayer)).toBe(true);
  });
});
