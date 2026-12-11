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
    expect(sim.state).toBe('PLAYING');

    // Run towards top-right corner well beyond boundary
    for (let i = 0; i < 160; i++) {
      sim.step(0.05, { moveX: 1, moveZ: -1, dashPressed: false });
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

    // Restart clears state completely
    sim.startNewRun(2222);
    expect(sim.elapsedSeconds).toBe(0);
    expect(sim.kills).toBe(0);
    expect(sim.enemies.length).toBe(0);
    expect(sim.projectiles.length).toBe(0);
    expect(sim.boss).toBeNull();
  });

  it('transitions to Victory and Results when Reactor Warden is defeated (accelerated fixture)', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(3333),
      bossSpawnSeconds: 2.0,
      bossWarningLeadSeconds: 0.5
    });
    sim.startNewRun(3333);

    // Advance past accelerated boss spawn time
    for (let i = 0; i < 60; i++) {
      sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
    }
    expect(sim.boss).not.toBeNull();
    expect(sim.boss!.active).toBe(true);

    // Bring boss to 10 HP and finish via Pulse Bolt
    sim.boss!.hp = 10;
    sim.player.x = sim.boss!.x;
    sim.player.z = sim.boss!.z + 4;
    sim.weapons.pulseBolt.cooldownTimer = 0;

    let finishedVictory = false;
    for (let i = 0; i < 30; i++) {
      sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false }, (summary) => {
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
    sim.player.hp = 0;

    let summaryVictory: boolean | null = null;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false }, (summary) => {
      summaryVictory = summary.victory;
    });

    expect(sim.state).toBe('RESULTS');
    expect(summaryVictory).toBe(false);
    expect(sim.runSummary?.victory).toBe(false);
  });
});
