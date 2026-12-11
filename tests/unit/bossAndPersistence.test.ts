import { describe, expect, it } from 'vitest';
import { ARENA_CONFIG } from '../../src/data/config';
import { PersistenceService, createDefaultPersistentData, sanitizePersistentData } from '../../src/core/persistence';
import { createReactorWarden, updateBoss } from '../../src/systems/bossSystem';
import type { BossAttackType, ProjectileEntity, SimEvent } from '../../src/core/types';
import { GameSimulation } from '../../src/gameplay/simulation';

describe('Reactor Warden Boss and Local Persistence', () => {
  it('cycles through Volley, Ground Pulse, and bounded Charge attacks', () => {
    const sim = new GameSimulation(createDefaultPersistentData());
    sim.startNewRun(909);
    const boss = createReactorWarden();
    boss.x = 0;
    boss.z = -8;
    const projectiles: ProjectileEntity[] = [];
    const events: SimEvent[] = [];
    let nextId = 1;

    const observedAttacks = new Set<BossAttackType>();
    for (let i = 0; i < 320; i++) {
      updateBoss(0.05, boss, sim.player, projectiles, events, () => nextId++);
      for (const ev of events) {
        if (ev.type === 'boss_attack') {
          observedAttacks.add(ev.attack);
        }
      }
      expect(Math.abs(boss.x)).toBeLessThanOrEqual(ARENA_CONFIG.playableHalfExtent);
      expect(Math.abs(boss.z)).toBeLessThanOrEqual(ARENA_CONFIG.playableHalfExtent);
    }

    expect(observedAttacks.has('volley')).toBe(true);
    expect(observedAttacks.has('ground_pulse')).toBe(true);
    expect(observedAttacks.has('charge')).toBe(true);
  });

  it('handles corrupt localStorage safely and persists valid records', () => {
    const mem = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
      removeItem: (k: string) => {
        mem.delete(k);
      }
    };

    storage.setItem('neon_survivor_save_v1', '{broken-json');
    const svc = new PersistenceService(storage);
    const loadedCorrupt = svc.load();
    expect(loadedCorrupt.bestScore).toBe(0);
    expect(loadedCorrupt.settings.quality).toBe('high');

    const custom = sanitizePersistentData({
      bestScore: 4200,
      bestTimeSeconds: 310,
      settings: { masterVolume: 0.4, quality: 'low', hapticsEnabled: false }
    });
    svc.save(custom);
    const reloaded = svc.load();
    expect(reloaded.bestScore).toBe(4200);
    expect(reloaded.settings.masterVolume).toBe(0.4);
    expect(reloaded.settings.quality).toBe('low');
    expect(reloaded.settings.hapticsEnabled).toBe(false);
  });
});
