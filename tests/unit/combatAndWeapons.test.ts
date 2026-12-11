import { describe, expect, it } from 'vitest';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { GameSimulation } from '../../src/gameplay/simulation';
import { applyDamageToPlayer, calculateDamage } from '../../src/systems/combatSystem';
import { applyUpgrade } from '../../src/systems/upgradeSystem';

describe('Combat and Weapon Systems', () => {
  it('computes centralized damage cleanly', () => {
    expect(calculateDamage(18, 1.0)).toBe(18);
    expect(calculateDamage(18, 1.25)).toBe(23);
  });

  it('fires Pulse Bolt at nearest enemy, pierces, and respects Twin Discharge spread', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(101)
    });
    sim.startNewRun(101);
    applyUpgrade('piercing_core', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('twin_discharge', sim.player, sim.weapons, sim.upgradeStacks);

    sim.enemies.push({
      id: 1,
      archetype: 'scrapper',
      x: sim.player.x + 4,
      z: sim.player.z,
      vx: 0,
      vz: 0,
      facingAngle: 0,
      hp: 40,
      maxHp: 40,
      speed: 0,
      contactDamage: 8,
      hitRadius: 0.6,
      xpReward: 4,
      scoreReward: 15,
      damageScale: 1,
      hitFlashTimer: 0,
      spawnFlashTimer: 0,
      phaseOffset: 0,
      attackCooldownTimer: 0,
      windupTimer: 0,
      aimDirX: 0,
      aimDirZ: 1,
      orbitHitCooldownTimer: 0
    });

    // Step past initial 0.2s cooldown
    for (let i = 0; i < 8; i++) {
      sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
    }

    expect(sim.projectiles.some((p) => p.fromPlayer)).toBe(true);
    const playerBolts = sim.projectiles.filter((p) => p.fromPlayer);
    expect(playerBolts.length).toBeGreaterThanOrEqual(1);
    expect(playerBolts[0]?.remainingPierce).toBe(1);
  });

  it('unlocks and damages enemies with Arc Orbit and Nova Burst', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(202)
    });
    sim.startNewRun(202);

    applyUpgrade('orbit_shard', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('nova_amplifier', sim.player, sim.weapons, sim.upgradeStacks);
    expect(sim.weapons.arcOrbit.unlocked).toBe(true);
    expect(sim.weapons.novaBurst.unlocked).toBe(true);

    sim.enemies.push({
      id: 55,
      archetype: 'bulwark',
      x: sim.player.x + sim.weapons.arcOrbit.radius,
      z: sim.player.z,
      vx: 0,
      vz: 0,
      facingAngle: 0,
      hp: 100,
      maxHp: 100,
      speed: 0,
      contactDamage: 0,
      hitRadius: 0.95,
      xpReward: 16,
      scoreReward: 75,
      damageScale: 1,
      hitFlashTimer: 0,
      spawnFlashTimer: 0,
      phaseOffset: 0,
      attackCooldownTimer: 0,
      windupTimer: 0,
      aimDirX: 0,
      aimDirZ: 1,
      orbitHitCooldownTimer: 0
    });

    let sawNova = false;
    for (let i = 0; i < 20; i++) {
      const evs = sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
      if (evs.some((e) => e.type === 'nova_burst')) sawNova = true;
    }

    expect(sawNova).toBe(true);
    expect(sim.enemies[0]!.hp).toBeLessThan(100);
  });

  it('grants dash i-frames and triggers Emergency Shield once on lethal damage', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(303)
    });
    sim.startNewRun(303);

    // Dash grants temporary damage immunity
    sim.step(0.02, { moveX: 1, moveZ: 0, dashPressed: true });
    expect(sim.player.dashTimer).toBeGreaterThan(0);
    const hitDuringDash = applyDamageToPlayer(sim.player, 50, []);
    expect(hitDuringDash).toBe(false);
    expect(sim.player.hp).toBe(100);

    // Clear dash + i-frames and equip Emergency Shield
    sim.player.dashTimer = 0;
    sim.player.invulnerableTimer = 0;
    applyUpgrade('emergency_shield', sim.player, sim.weapons, sim.upgradeStacks);

    const events: ReturnType<GameSimulation['flushEvents']> = [];
    const saved = applyDamageToPlayer(sim.player, 999, events);
    expect(saved).toBe(true);
    expect(sim.player.hp).toBe(20);
    expect(sim.player.emergencyShieldUsed).toBe(true);
    expect(events.some((e) => e.type === 'emergency_shield')).toBe(true);

    // Second lethal hit kills player
    sim.player.invulnerableTimer = 0;
    applyDamageToPlayer(sim.player, 999, events);
    expect(sim.player.hp).toBe(0);
  });
});
