import { describe, expect, it } from 'vitest';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { UPGRADE_POOL } from '../../src/data/upgrades';
import { SIMULATION_CONFIG } from '../../src/data/config';
import { InputManager } from '../../src/input/inputManager';
import { GameSimulation } from '../../src/gameplay/simulation';
import { applyUpgrade, rollUpgradeChoices } from '../../src/systems/upgradeSystem';
import { magnetizeAllXp, updateXpPickups, xpRequiredForLevel } from '../../src/systems/xpSystem';

describe('XP, Magnet Vacuum, Live Upgrades, and 20-Upgrade Pool', () => {
  it('increases XP requirements monotonically, pauses by default, and supports optional live mode', () => {
    expect(xpRequiredForLevel(2)).toBeGreaterThan(xpRequiredForLevel(1));
    expect(xpRequiredForLevel(5)).toBeGreaterThan(xpRequiredForLevel(4));

    const liveData = createDefaultPersistentData();
    liveData.settings.upgradePauseMode = 'live';
    const sim = new GameSimulation(liveData, {
      rng: new SeededRng(404)
    });
    sim.startNewRun(404);
    sim.dismissCutscene();
    sim.xpFragments.push({
      id: 1,
      x: sim.player.x,
      z: sim.player.z,
      value: 110,
      bobOffset: 0,
      magnetized: true
    });

    const events = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.state).toBe('PLAYING');
    expect(sim.player.level).toBeGreaterThanOrEqual(3);
    expect(sim.pendingLevelUps).toBeGreaterThanOrEqual(2);
    expect(sim.pendingChoices.length).toBe(3);
    expect(events.filter((e) => e.type === 'level_up').length).toBeGreaterThanOrEqual(2);

    while (sim.pendingLevelUps > 0) {
      expect(sim.chooseUpgrade(0)).toBe(true);
    }
    expect(sim.pendingChoices.length).toBe(0);
    expect(sim.state).toBe('PLAYING');
  });

  it('never rolls duplicate upgrade choices, shows stat previews, and gates dependent weapon upgrades', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(505)
    });
    sim.startNewRun(505);

    const rng = new SeededRng(505);
    const initialRoll = rollUpgradeChoices(rng, sim.upgradeStacks, sim.weapons, sim.player, 3);
    expect(initialRoll.length).toBe(3);
    expect(new Set(initialRoll.map((u) => u.id)).size).toBe(3);
    expect(initialRoll.some((u) => u.requiresWeapon === 'arcOrbit')).toBe(false);
    expect(initialRoll.some((u) => u.requiresWeapon === 'novaBurst')).toBe(false);
    expect(initialRoll.every((u) => u.statPreview.length > 0)).toBe(true);

    // Regen & sustain upgrades are strictly gated out of early levels (1–3)
    for (let lvl = 1; lvl <= 3; lvl++) {
      sim.player.level = lvl;
      for (let s = 0; s < 25; s++) {
        const roll = rollUpgradeChoices(new SeededRng(505 + s), sim.upgradeStacks, sim.weapons, sim.player, 3);
        expect(roll.some((u) => u.id === 'nano_regenerator')).toBe(false);
        expect(roll.some((u) => u.id === 'aegis_capacitor')).toBe(false);
        expect(roll.some((u) => u.id === 'emergency_shield')).toBe(false);
      }
    }
    const arena1Roll = rollUpgradeChoices(rng, sim.upgradeStacks, sim.weapons, sim.player, 3, {
      enableJump: false,
      enableSkyLance: false
    });
    expect(arena1Roll.some((u) => u.id === 'jump_thrusters')).toBe(false);
    expect(arena1Roll.some((u) => u.id === 'sky_lance_overclock')).toBe(false);
  });

  it('applies exact buff and trade-off effects for all 23 upgrades including Bird’s-Eye View and Gun Unlocks', () => {
    expect(UPGRADE_POOL.length).toBe(23);
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(606),
      arenaId: 'foundry_conduits'
    });
    sim.startNewRun(606);
    sim.dismissCutscene();

    const basePulseDmg = sim.weapons.pulseBolt.damage;
    const basePulseInt = sim.weapons.pulseBolt.interval;
    const baseHp = sim.player.maxHp;
    const baseSpeed = sim.player.speed;
    const basePickup = sim.player.pickupRadius;

    // Overcharge: +40% Bolt DMG / +12% interval (slower fire rate trade-off)
    expect(applyUpgrade('overcharge', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.damage).toBeCloseTo(basePulseDmg * 1.4, 1);
    const afterOverchargeInt = sim.weapons.pulseBolt.interval;
    expect(afterOverchargeInt).toBeCloseTo(basePulseInt * 1.12, 3);

    // Rapid Cycling: 0.68x interval / 0.9x Bolt DMG trade-off
    expect(applyUpgrade('rapid_cycling', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.interval).toBeCloseTo(afterOverchargeInt * 0.68, 3);
    expect(sim.weapons.pulseBolt.damage).toBeCloseTo(basePulseDmg * 1.4 * 0.9, 1);

    expect(applyUpgrade('piercing_core', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.pierce).toBe(2);

    expect(applyUpgrade('twin_discharge', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.projectileCount).toBe(2);

    expect(applyUpgrade('orbit_shard', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.arcOrbit.unlocked).toBe(true);
    expect(sim.weapons.arcOrbit.bladeCount).toBe(2);

    const baseOrbitRadius = sim.weapons.arcOrbit.radius;
    const baseOrbitDmg = sim.weapons.arcOrbit.damage;
    expect(applyUpgrade('wide_orbit', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.arcOrbit.radius).toBeCloseTo(baseOrbitRadius * 1.25, 2);

    expect(applyUpgrade('volatile_orbit', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.arcOrbit.damage).toBeCloseTo(baseOrbitDmg * 1.4, 1);

    expect(applyUpgrade('nova_amplifier', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.novaBurst.unlocked).toBe(true);
    const baseNovaDmg = sim.weapons.novaBurst.damage;
    expect(applyUpgrade('nova_amplifier', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.novaBurst.damage).toBeCloseTo(baseNovaDmg * 1.4, 1);

    const baseNovaRadius = sim.weapons.novaBurst.radius;
    const baseNovaCd = sim.weapons.novaBurst.cooldown;
    expect(applyUpgrade('expanded_wave', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.novaBurst.radius).toBeCloseTo(baseNovaRadius * 1.3, 2);

    expect(applyUpgrade('quick_recharge', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.novaBurst.cooldown).toBeCloseTo(baseNovaCd * 0.75, 2);

    // Titan Plating: +35 Max HP, +10% Armor / -6% Move Speed trade-off
    sim.player.hp = 60;
    expect(applyUpgrade('reinforced_plating', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.maxHp).toBe(baseHp + 35);
    expect(sim.player.hp).toBe(95);
    expect(sim.player.damageReduction).toBeCloseTo(0.1, 2);
    expect(sim.player.speed).toBeCloseTo(baseSpeed * 0.94, 2);

    const platedSpeed = sim.player.speed;
    expect(applyUpgrade('kinetic_servos', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.speed).toBeCloseTo(platedSpeed * 1.16, 2);

    expect(applyUpgrade('energy_magnet', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.pickupRadius).toBeCloseTo(basePickup * 1.75, 2);

    sim.player.level = 5;
    expect(applyUpgrade('emergency_shield', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.emergencyShieldAvailable).toBe(true);

    expect(applyUpgrade('scavenger_protocol', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.xpMultiplier).toBeCloseTo(1.3, 2);

    expect(applyUpgrade('aegis_capacitor', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.maxShield).toBe(40);
    expect(sim.player.shield).toBe(40);

    expect(applyUpgrade('nano_regenerator', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.hpRegenPerSec).toBeCloseTo(1.8, 2);

    // Overclock Core: +25% haste / -10 Max HP trade-off
    const beforeFluxMaxHp = sim.player.maxHp;
    expect(applyUpgrade('flux_capacitor', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.globalRechargeMultiplier).toBeCloseTo(1.25, 2);
    expect(sim.player.maxHp).toBe(beforeFluxMaxHp - 10);

    expect(applyUpgrade('jump_thrusters', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.jumpMaxHeight).toBeCloseTo(2.6, 2);
    expect(applyUpgrade('jump_thrusters', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.jumpMaxHeight).toBeCloseTo(3.25, 2);

    sim.weapons.skyLance.unlocked = true;
    const baseSkyDmg = sim.weapons.skyLance.damage;
    expect(applyUpgrade('sky_lance_overclock', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.skyLance.damage).toBeCloseTo(baseSkyDmg * 1.35, 1);

    // Bird's-Eye View: elevates camera (0 -> 1 -> 2), +12% weapon range, +6% crit
    const basePulseRange = sim.weapons.pulseBolt.range;
    const baseCrit = sim.player.critChance;
    expect(sim.player.cameraViewLevel).toBe(0);
    expect(applyUpgrade('recon_optics', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.cameraViewLevel).toBe(1);
    expect(sim.weapons.pulseBolt.range).toBeGreaterThan(basePulseRange);
    expect(sim.player.critChance).toBeCloseTo(baseCrit + 0.06, 3);
    expect(applyUpgrade('recon_optics', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.player.cameraViewLevel).toBe(2);

    // Gun Unlocks: Neon SMG & Rail Cannon
    expect(applyUpgrade('gun_unlock_smg', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.unlockedGuns).toContain('neon_smg');
    expect(applyUpgrade('gun_unlock_rail', sim.player, sim.weapons, sim.upgradeStacks)).toBe(true);
    expect(sim.weapons.pulseBolt.unlockedGuns).toContain('rail_cannon');

    sim.player.hp = 70;
    sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.player.hp).toBeGreaterThan(70);

    const frags = [{ id: 1, x: sim.player.x, z: sim.player.z, value: 10, bobOffset: 0, magnetized: false }];
    magnetizeAllXp(frags);
    expect(frags[0]!.magnetized).toBe(true);
    sim.player.xp = 0;
    updateXpPickups(0.02, sim.player, frags, []);
    expect(sim.player.xp).toBe(13);
  });

  it('expires unpicked live upgrades after 5 seconds when configured in live mode', () => {
    const liveData = createDefaultPersistentData();
    liveData.settings.upgradePauseMode = 'live';
    const sim = new GameSimulation(liveData, {
      rng: new SeededRng(912)
    });
    sim.startNewRun(912);
    sim.dismissCutscene();
    sim.enemies = [];

    sim.xpFragments.push({
      id: 10,
      x: sim.player.x,
      z: sim.player.z,
      value: 35,
      bobOffset: 0,
      magnetized: true
    });
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.pendingChoices.length).toBe(3);
    expect(sim.upgradeChoiceTimer).toBeCloseTo(SIMULATION_CONFIG.upgradeChoiceDurationSeconds, 1);
    expect(sim.activeCutscene?.id).toBe('level_2');
    sim.dismissCutscene();
    expect(sim.activeCutscene).toBeNull();

    let sawExpired = false;
    for (let i = 0; i < 110; i++) {
      const evs = sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
      if (evs.some((e) => e.type === 'upgrade_expired')) {
        sawExpired = true;
      }
    }

    expect(sawExpired).toBe(true);
    expect(sim.pendingChoices.length).toBe(0);
    expect(sim.pendingLevelUps).toBe(0);
    expect(Object.keys(sim.upgradeStacks).length).toBe(0);
  });

  it('requires holding 1, 2, or 3 for full hold duration before selecting an upgrade', () => {
    const input = new InputManager();
    const picked: number[] = [];
    input.setCallbacks(
      () => {},
      (idx) => picked.push(idx)
    );

    // Quick press + release should not trigger
    input.pressKey('Digit1');
    const partial = input.updateUpgradeHold(0.25, true, SIMULATION_CONFIG.upgradeHoldDurationSeconds);
    expect(partial.slot).toBe(0);
    expect(partial.completedIndex).toBeNull();
    input.releaseKey('Digit1');
    expect(picked.length).toBe(0);

    // Releasing resets progress; holding >= 0.55s picks slot 1 ('Digit2')
    input.pressKey('Digit2');
    input.updateUpgradeHold(0.3, true, SIMULATION_CONFIG.upgradeHoldDurationSeconds);
    const completed = input.updateUpgradeHold(0.3, true, SIMULATION_CONFIG.upgradeHoldDurationSeconds);
    expect(completed.completedIndex).toBe(1);
    expect(picked).toEqual([1]);
  });

  it('emits upgrade_box_appear, upgrade_selected, and hero_evolved stages 0->1->2->3', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(990)
    });
    sim.startNewRun(990);
    sim.dismissCutscene();
    sim.enemies = [];
    expect(sim.player.evolutionStage).toBe(0);

    sim.xpFragments.push({
      id: 99,
      x: sim.player.x,
      z: sim.player.z,
      value: 650,
      bobOffset: 0,
      magnetized: true
    });
    const ev1 = sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(ev1.some((e) => e.type === 'upgrade_box_appear')).toBe(true);

    const stagesSeen = new Set<number>();
    while (sim.pendingChoices.length > 0) {
      expect(sim.chooseUpgrade(0)).toBe(true);
      const evs = sim.flushEvents();
      if (evs.some((e) => e.type === 'hero_evolved')) {
        stagesSeen.add(sim.player.evolutionStage);
      }
    }
    expect(sim.player.upgradesTaken).toBeGreaterThanOrEqual(4);
    expect(sim.player.evolutionStage).toBe(3);
    expect(stagesSeen.size).toBeGreaterThanOrEqual(1);
  });

  it('runs multi-beat cinema cutscenes, advanceCutscene, and boss intro sequences', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(1001)
    });
    sim.startNewRun(1001);
    expect(sim.activeCutscene?.mode).toBe('cinematic');
    expect(sim.activeCutscene?.id).toBe('run_start_1');
    expect(sim.activeCutscene?.beatIndex).toBe(0);
    expect(sim.activeCutscene?.beatCount).toBe(4);

    sim.advanceCutscene();
    expect(sim.activeCutscene?.id).toBe('run_start_2');
    expect(sim.activeCutscene?.beatIndex).toBe(1);

    sim.advanceCutscene();
    expect(sim.activeCutscene?.id).toBe('run_start_3');
    expect(sim.activeCutscene?.beatIndex).toBe(2);

    sim.advanceCutscene();
    expect(sim.activeCutscene?.id).toBe('run_start_4');
    expect(sim.activeCutscene?.beatIndex).toBe(3);

    sim.advanceCutscene();
    expect(sim.activeCutscene).toBeNull();

    sim.triggerBossSpawn();
    expect(sim.activeCutscene?.mode).toBe('cinematic');
    expect(sim.activeCutscene?.id).toBe('boss_spawn_1');
    expect(sim.activeCutscene?.speaker).toBe('warden');
    sim.dismissCutscene();
    expect(sim.activeCutscene).toBeNull();
  });

  it('completely pauses simulation during cinematic cutscenes and grants post-cutscene grace invulnerability', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(1002)
    });
    sim.startNewRun(1002);
    expect(sim.activeCutscene?.mode).toBe('cinematic');

    // Place a touching Scrapper and an inbound projectile directly beside Kai
    const foe = sim.enemies[0]!;
    foe.x = sim.player.x;
    foe.z = sim.player.z;
    sim.projectiles.push({
      id: 7777,
      fromPlayer: false,
      x: sim.player.x + 1.0,
      y: 0.85,
      z: sim.player.z,
      vx: -8,
      vy: 0,
      vz: 0,
      radius: 0.25,
      damage: 25,
      remainingLife: 2,
      remainingPierce: 0,
      hitEnemyIds: []
    });

    for (let i = 0; i < 10; i++) {
      sim.step(0.05, { moveX: 1, moveZ: 0, dashPressed: false });
    }

    expect(sim.elapsedSeconds).toBe(0);
    expect(sim.player.hp).toBe(100);
    expect(sim.player.shield).toBe(15);
    expect(sim.projectiles[0]!.x).toBeCloseTo(sim.player.x + 1.0, 5);

    sim.dismissCutscene();
    expect(sim.activeCutscene).toBeNull();

    // Mid-run boss cutscene also freezes simulation and grants 1.0s post-cutscene grace i-frames
    for (let i = 0; i < 4; i++) {
      sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
    }
    sim.triggerBossSpawn();
    sim.dismissCutscene();
    expect(sim.player.invulnerableTimer).toBeGreaterThanOrEqual(1.0);
  });

  it('triggers a one-time cinematic cutscene and recovery pod when HP drops critically low', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(1003)
    });
    sim.startNewRun(1003);
    sim.dismissCutscene();
    sim.enemies = [];

    // Drop HP to 25 (<= 30% of 100 maxHp) -> triggers CRITICAL_HP_SEQUENCE + health drop once
    sim.player.hp = 25;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.activeCutscene?.mode).toBe('cinematic');
    expect(sim.activeCutscene?.id).toBe('critical_hp_1');
    expect(sim.arenaPickups.some((p) => p.kind === 'repair')).toBe(true);

    // Heal and drop below 30% again -> must NOT trigger a second time in the same run
    sim.dismissCutscene();
    sim.player.hp = 85;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    sim.player.hp = 20;
    sim.step(0.02, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.activeCutscene).toBeNull();
  });
});
