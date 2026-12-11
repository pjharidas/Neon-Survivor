import { describe, expect, it } from 'vitest';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { GameSimulation } from '../../src/gameplay/simulation';
import { applyDamageToPlayer, calculateDamage } from '../../src/systems/combatSystem';
import { applyUpgrade } from '../../src/systems/upgradeSystem';

describe('Combat, Shield Recharge, Health Drops & Weapons', () => {
  it('computes centralized damage cleanly', () => {
    expect(calculateDamage(20, 1.0)).toBe(20);
    expect(calculateDamage(20, 1.25)).toBe(25);
  });

  it('fires Pulse Bolt at nearest enemy, pierces, and applies knockback', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(101)
    });
    sim.startNewRun(101);
    sim.dismissCutscene();
    sim.enemies = []; // Clear opening squad for isolated target test
    applyUpgrade('piercing_core', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('twin_discharge', sim.player, sim.weapons, sim.upgradeStacks);

    sim.enemies.push({
      id: 1,
      archetype: 'scrapper',
      isElite: false,
      x: sim.player.x + 4,
      z: sim.player.z,
      vx: 0,
      vz: 0,
      knockbackX: 0,
      knockbackZ: 0,
      facingAngle: 0,
      hp: 80,
      maxHp: 80,
      speed: 0,
      contactDamage: 8,
      hitRadius: 0.6,
      xpReward: 4,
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

    // Aim camera east (+X) toward the enemy and pull manual trigger
    sim.setCameraYawForTest(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false, fireHeld: true });
    }

    const playerBolts = sim.projectiles.filter((p) => p.fromPlayer);
    expect(playerBolts.length).toBeGreaterThanOrEqual(1);
    // Started with 2 pierce, pierced through the enemy once -> 1 remaining, and dealt knockback
    expect(playerBolts[0]?.remainingPierce).toBe(1);
    expect(sim.enemies[0]!.hp).toBeLessThan(80);
    expect(sim.enemies[0]!.x).toBeGreaterThan(sim.player.x + 4);
  });

  it('unlocks and damages enemies with Arc Orbit (2 blades) and Nova Burst', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(202)
    });
    sim.startNewRun(202);
    sim.dismissCutscene();
    sim.enemies = [];

    applyUpgrade('orbit_shard', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('nova_amplifier', sim.player, sim.weapons, sim.upgradeStacks);
    expect(sim.weapons.arcOrbit.unlocked).toBe(true);
    expect(sim.weapons.arcOrbit.bladeCount).toBe(2);
    expect(sim.weapons.novaBurst.unlocked).toBe(true);

    sim.enemies.push({
      id: 55,
      archetype: 'bulwark',
      isElite: false,
      x: sim.player.x + sim.weapons.arcOrbit.radius,
      z: sim.player.z,
      vx: 0,
      vz: 0,
      knockbackX: 0,
      knockbackZ: 0,
      facingAngle: 0,
      hp: 150,
      maxHp: 150,
      speed: 0,
      contactDamage: 0,
      hitRadius: 0.95,
      xpReward: 16,
      scoreReward: 75,
      damageScale: 1,
      isFlying: false,
      altitude: 0,
      clearanceHeight: 2.35,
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
    expect(sim.enemies[0]!.hp).toBeLessThan(150);
  });

  it('absorbs hits with Aegis Shield first, recharges over time, and triggers Emergency Shield once', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(303)
    });
    sim.startNewRun(303);
    sim.dismissCutscene();
    sim.enemies = [];

    // Initial shield (15) absorbs 10 dmg cleanly without touching HP
    const events: ReturnType<GameSimulation['flushEvents']> = [];
    expect(sim.player.shield).toBe(15);
    applyDamageToPlayer(sim.player, 10, events);
    expect(sim.player.shield).toBe(5);
    expect(sim.player.hp).toBe(100);

    // Wait out recharge delay + recharge window
    sim.player.invulnerableTimer = 0;
    for (let i = 0; i < 180; i++) {
      sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
    }
    expect(sim.player.shield).toBe(15);

    // Dash i-frames block damage
    sim.step(0.02, { moveX: 1, moveZ: 0, dashPressed: true });
    expect(sim.player.dashTimer).toBeGreaterThan(0);
    expect(applyDamageToPlayer(sim.player, 50, [])).toBe(false);

    // Emergency Shield saves from lethal overflow and heals to 40 HP
    sim.player.dashTimer = 0;
    sim.player.invulnerableTimer = 0;
    sim.player.level = 4;
    applyUpgrade('emergency_shield', sim.player, sim.weapons, sim.upgradeStacks);

    applyDamageToPlayer(sim.player, 999, events);
    expect(sim.player.hp).toBe(40);
    expect(sim.player.emergencyShieldUsed).toBe(true);
    expect(events.some((e) => e.type === 'emergency_shield')).toBe(true);

    // Second lethal hit kills player
    sim.player.invulnerableTimer = 0;
    applyDamageToPlayer(sim.player, 999, events);
    expect(sim.player.hp).toBe(0);
  });

  it('spawns scattered health drops only when HP depletes and lets enemy bullets destroy them', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(350)
    });
    sim.startNewRun(350);
    sim.dismissCutscene();

    // At 100% HP, zero health drops exist
    expect(sim.arenaPickups.filter((p) => p.kind === 'repair').length).toBe(0);

    // Once HP drops <= 75%, a scattered health pod deploys automatically
    sim.player.hp = 70;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.arenaPickups.filter((p) => p.kind === 'repair').length).toBe(1);

    // Collecting a health drop boosts Max HP +5 and heals +25 HP
    sim.player.hp = 60;
    const drop = sim.spawnArenaPickupForTest('repair', sim.player.x, sim.player.z);
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.player.maxHp).toBe(105);
    expect(sim.player.hp).toBe(85);
    expect(sim.arenaPickups.some((p) => p.id === drop.id)).toBe(false);

    // Enemy bullet destroys scattered drop; player bullet does not
    sim.enemies = [];
    const targetDrop = sim.spawnArenaPickupForTest('repair', 5, 5);
    sim.projectiles.push({
      id: 9001,
      fromPlayer: true,
      x: 5,
      y: 0.85,
      z: 5,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 0.3,
      damage: 20,
      remainingLife: 1.0,
      remainingPierce: 0,
      hitEnemyIds: []
    });
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.arenaPickups.some((p) => p.id === targetDrop.id)).toBe(true);

    sim.projectiles.push({
      id: 9002,
      fromPlayer: false,
      x: 5,
      y: 0.85,
      z: 5,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 0.3,
      damage: 10,
      remainingLife: 1.0,
      remainingPierce: 0,
      hitEnemyIds: []
    });
    const evs = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.arenaPickups.some((p) => p.id === targetDrop.id)).toBe(false);
    expect(evs.some((e) => e.type === 'pickup_destroyed')).toBe(true);
  });

  it('arms volatile explosion on Bulwark/Elite death that damages the player inside blast radius', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(380)
    });
    sim.startNewRun(380);
    sim.dismissCutscene();
    sim.enemies = [];

    sim.enemies.push({
      id: 777,
      archetype: 'bulwark',
      isElite: false,
      x: sim.player.x + 2.2,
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
      hitRadius: 0.95,
      xpReward: 16,
      scoreReward: 75,
      damageScale: 1,
      isFlying: false,
      altitude: 0,
      clearanceHeight: 2.35,
      hitFlashTimer: 0,
      spawnFlashTimer: 0,
      phaseOffset: 0,
      attackCooldownTimer: 0,
      windupTimer: 0,
      aimDirX: 0,
      aimDirZ: 1,
      orbitHitCooldownTimer: 0
    });

    // Kill Bulwark via Nova Burst -> arms VolatileExplosion
    sim.weapons.novaBurst.unlocked = true;
    sim.weapons.novaBurst.cooldownTimer = 0;
    const armEvents = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(armEvents.some((e) => e.type === 'volatile_armed')).toBe(true);
    expect(sim.volatileExplosions.length).toBe(1);

    // Step past 0.85s fuse while standing inside radius -> takes 26 dmg (15 shield + 11 HP)
    let exploded = false;
    for (let i = 0; i < 25; i++) {
      const evs = sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
      if (evs.some((e) => e.type === 'volatile_explode')) exploded = true;
    }
    expect(exploded).toBe(true);
    expect(sim.player.shield).toBe(0);
    expect(sim.player.hp).toBe(89);
  });

  it('vaults small bots at base jump and Bulwarks after Aero Thrusters, while Sky Lance aims high fliers', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(410),
      arenaId: 'foundry_conduits'
    });
    sim.startNewRun(410);
    sim.dismissCutscene();
    sim.enemies = [];
    sim.player.level = 3;

    // 1. Jump unlocked in Arena 2 -> jump over a Scrapper without contact damage
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.player.jumpUnlocked).toBe(true);

    const scrapper = sim.spawnEnemyForTest('scrapper')!;
    scrapper.x = sim.player.x;
    scrapper.z = sim.player.z;
    sim.player.shield = 15;
    sim.player.y = 1.4; // mid-jump above scrapper (clearanceHeight 1.15)
    sim.player.vy = 2.0;
    sim.player.invulnerableTimer = 0;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.player.shield).toBe(15);

    // 2. Bulwark (clearanceHeight 2.35) hits at y=1.8, cleared after Aero Thrusters at y=2.55
    sim.enemies = [];
    const bulwark = sim.spawnEnemyForTest('bulwark')!;
    bulwark.x = sim.player.x;
    bulwark.z = sim.player.z;
    sim.player.y = 1.8;
    sim.player.vy = 1.0;
    sim.player.invulnerableTimer = 0;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.player.shield).toBeLessThan(15);

    expect(applyUpgrade('jump_thrusters', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.jumpMaxHeight).toBeCloseTo(2.6, 1);
    sim.player.shield = 15;
    sim.player.y = 2.55;
    sim.player.vy = 1.0;
    sim.player.invulnerableTimer = 0;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.player.shield).toBe(15);

    // 3. Anti-air combat: Pulse Bolt elevates for air ships when ground is clear, and 360° Sky Lance locks + fires
    sim.enemies = [];
    const sentry = sim.spawnEnemyForTest('sentry')!;
    expect(sentry.isFlying).toBe(true);
    expect(sentry.altitude).toBeGreaterThanOrEqual(4.0);
    sentry.x = sim.player.x + 6;
    sentry.z = sim.player.z;
    sentry.speed = 0;
    sentry.hp = 300;
    sentry.maxHp = 300;
    const startHp = sentry.hp;

    // Facing opposite direction (+X target while aiming west): Sky Lance auto-tracks, gun stays silent without trigger
    sim.setCameraYawForTest(Math.PI / 2);
    sim.weapons.skyLance.unlocked = true;
    sim.weapons.skyLance.cooldownTimer = 0;
    sim.weapons.pulseBolt.cooldownTimer = 0;
    const autoEvents = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.weapons.skyLance.unlocked).toBe(true);
    expect(autoEvents.some((e) => e.type === 'sky_lance_fire')).toBe(true);
    expect(autoEvents.some((e) => e.type === 'pulse_fire')).toBe(false);
    expect(sentry.hp).toBeLessThan(startHp);

    // Aim toward Sentry (+X -> yaw -PI/2) and pull manual trigger -> elevated gun shots + Sky Lance Aim-Lock
    const midHp = sentry.hp;
    sim.setCameraYawForTest(-Math.PI / 2);
    sim.weapons.skyLance.cooldownTimer = 0;
    sim.weapons.pulseBolt.cooldownTimer = 0;
    const events = sim.step(0.02, { moveX: 1, moveZ: 0, dashPressed: false, fireHeld: true });
    expect(events.some((e) => e.type === 'sky_lance_fire')).toBe(true);
    expect(events.some((e) => e.type === 'pulse_fire')).toBe(true);
    expect(sim.projectiles.some((p) => p.fromPlayer && p.hitsFlying)).toBe(true);
    expect(sentry.hp).toBeLessThan(midHp);
  });
});
