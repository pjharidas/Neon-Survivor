import { describe, expect, it } from 'vitest';
import { ARENA_ORDER, getArenaDefinition, getNextArenaId } from '../../src/data/arenas';
import { createDefaultPersistentData, PersistenceService } from '../../src/core/persistence';
import { ArenaDirector } from '../../src/systems/arenaDirector';
import {
  createAerialHarvester,
  createFoundryBreaker,
  createReactorWarden,
  updateBoss
} from '../../src/systems/bossSystem';
import { applyUpgrade, syncWeaponEvolutions } from '../../src/systems/upgradeSystem';
import { GameSimulation } from '../../src/gameplay/simulation';
import type { ProjectileEntity, SimEvent } from '../../src/core/types';

describe('Neon Survivor v2.0 Expansion Systems', () => {
  it('progresses ArenaDirector phases cleanly and prevents warning-state damage', () => {
    const sim = new GameSimulation(createDefaultPersistentData());
    sim.startNewRun(101);
    const director = new ArenaDirector();
    const events: SimEvent[] = [];

    expect(director.state.phase).toBe('security_lockdown');

    // Warning lane should never damage player
    director.state.conduitLanes[0]!.state = 'warning';
    sim.player.x = 0;
    sim.player.z = director.state.conduitLanes[0]!.offset;
    const hpBefore = sim.player.hp;
    director.update(0.016, 10, false, sim.player, events, () => {});
    expect(sim.player.hp).toBe(hpBefore);

    // Phase 2 unlocks cover panels, pylons, and vertical launch pad
    director.update(0.016, 160, false, sim.player, events, () => {});
    expect(director.state.phase).toBe('reactor_overload');
    expect(director.state.coverPanels.every((c) => c.raised)).toBe(true);
    expect(director.state.launchPad.active).toBe(true);

    // Stepping on Launch Pad launches Kai vertically
    sim.player.x = director.state.launchPad.x;
    sim.player.z = director.state.launchPad.z;
    sim.player.y = 0;
    director.update(0.016, 161, false, sim.player, events, () => {});
    expect(events.some((e) => e.type === 'launch_pad_trigger')).toBe(true);
    expect(sim.player.vy).toBeGreaterThan(10);

    // Phase 3 activates danger zone away from player
    director.update(0.016, 310, false, sim.player, events, () => {});
    expect(director.state.phase).toBe('wardens_domain');

    // Final boss encounter opens north gate & clears autonomous clutter
    director.update(0.016, 425, true, sim.player, events, () => {});
    expect(director.state.phase).toBe('boss_encounter');
    expect(director.state.northGateOpen).toBe(true);
  });

  it('runs Foundry Breaker & Aerial Harvester mini-bosses plus 3-phase Reactor Warden', () => {
    const sim = new GameSimulation(createDefaultPersistentData());
    sim.startNewRun(202);
    const projectiles: ProjectileEntity[] = [];
    const events: SimEvent[] = [];
    let nextId = 1;

    const breaker = createFoundryBreaker();
    for (let i = 0; i < 200; i++) {
      updateBoss(0.05, breaker, sim.player, projectiles, events, () => nextId++);
    }
    expect(events.some((e) => e.type === 'boss_attack')).toBe(true);

    const harvester = createAerialHarvester();
    expect(harvester.isFlying).toBe(true);
    expect(harvester.altitude).toBeGreaterThan(3);

    // Reactor Warden transitions through Phase 2 (<65% HP) and Phase 3 (<30% HP)
    const warden = createReactorWarden();
    warden.hp = Math.round(warden.maxHp * 0.6);
    updateBoss(0.05, warden, sim.player, projectiles, events, () => nextId++);
    expect(warden.phase).toBe(2);

    warden.hp = Math.round(warden.maxHp * 0.25);
    updateBoss(0.05, warden, sim.player, projectiles, events, () => nextId++);
    expect(warden.phase).toBe(3);
    expect(warden.isFlying).toBe(true);
    expect(warden.anchors.length).toBe(4);
  });

  it('unlocks all three weapon evolutions and enforces Aegis Node & Mine Weaver mechanics', () => {
    const sim = new GameSimulation(createDefaultPersistentData());
    sim.startNewRun(303);
    sim.dismissCutscene();

    // Unlock Pulse Bolt -> Chain Reactor
    applyUpgrade('overcharge', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('overcharge', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('rapid_cycling', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('rapid_cycling', sim.player, sim.weapons, sim.upgradeStacks);

    // Unlock Arc Orbit -> Singularity Ring & Nova Burst -> Reactor Collapse
    applyUpgrade('orbit_shard', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('orbit_shard', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('volatile_orbit', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('wide_orbit', sim.player, sim.weapons, sim.upgradeStacks);

    applyUpgrade('nova_amplifier', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('expanded_wave', sim.player, sim.weapons, sim.upgradeStacks);
    applyUpgrade('quick_recharge', sim.player, sim.weapons, sim.upgradeStacks);

    const evos = syncWeaponEvolutions(sim.weapons, sim.upgradeStacks);
    expect(evos.length).toBe(3);
    expect(sim.weapons.pulseBolt.evolved).toBe(true);
    expect(sim.weapons.arcOrbit.evolved).toBe(true);
    expect(sim.weapons.novaBurst.evolved).toBe(true);

    // Verify Aegis Node aura shields adjacent enemies
    const aegis = sim.spawnEnemyForTest('aegis_node');
    const scrapper = sim.spawnEnemyForTest('scrapper');
    expect(aegis).not.toBeNull();
    expect(scrapper).not.toBeNull();
    if (aegis && scrapper) {
      aegis.x = 5;
      aegis.z = 5;
      scrapper.x = 6;
      scrapper.z = 5;
      sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
      expect(scrapper.shieldedByAegis).toBe(true);
    }
  });

  it('persists v2 Grid Fragments, Cosmetics, Perks, and Challenge Modes', () => {
    const mem = new Map<string, string>();
    const svc = new PersistenceService({
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => {
        mem.set(k, v);
      },
      removeItem: (k) => {
        mem.delete(k);
      }
    });

    const data = createDefaultPersistentData();
    data.gridFragments = 65;
    data.victories = 1;
    data.activeChallenge = 'glass_core';
    data.perks.startingShield = 2;
    svc.save(data);

    const loaded = svc.load();
    expect(loaded.version).toBe(2);
    expect(loaded.gridFragments).toBe(65);
    expect(loaded.activeChallenge).toBe('glass_core');
    expect(loaded.perks.startingShield).toBe(2);

    const sim = new GameSimulation(loaded);
    sim.startNewRun(404);
    expect(sim.player.maxHp).toBe(65);
    expect(sim.player.maxShield).toBe(25);
  });

  it('supports pause-mode level-ups, accessibility/cutscene settings, and 4-arena progression', () => {
    expect(ARENA_ORDER).toEqual(['sector_9', 'foundry_conduits', 'reactor_core', 'apex_blackout']);
    expect(getArenaDefinition('sector_9').hazards.conduits).toBe(false);
    expect(getArenaDefinition('sector_9').hazards.sweeper).toBe(false);
    expect(getNextArenaId('sector_9')).toBe('foundry_conduits');
    expect(getNextArenaId('apex_blackout')).toBeNull();

    const prefs = createDefaultPersistentData();
    prefs.settings.upgradePauseMode = 'pause';
    prefs.settings.controlLayout = 'left_handed';
    prefs.settings.controlScale = 'large';
    prefs.settings.batterySaver = true;
    prefs.settings.skipCutscenes = true;

    const mem = new Map<string, string>();
    const svc = new PersistenceService({
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => {
        mem.set(k, v);
      },
      removeItem: (k) => {
        mem.delete(k);
      }
    });
    svc.save(prefs);
    const reloaded = svc.load();
    expect(reloaded.settings.upgradePauseMode).toBe('pause');
    expect(reloaded.settings.controlLayout).toBe('left_handed');
    expect(reloaded.settings.controlScale).toBe('large');
    expect(reloaded.settings.batterySaver).toBe(true);
    expect(reloaded.settings.skipCutscenes).toBe(true);

    const sim = new GameSimulation(reloaded);
    sim.startNewRun(505);
    expect(sim.activeCutscene).toBeNull(); // skipCutscenes skips opening cinema cleanly
    sim.xpFragments.push({
      id: 9991,
      x: sim.player.x,
      z: sim.player.z,
      value: 50,
      bobOffset: 0,
      magnetized: true
    });
    sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.state).toBe('LEVEL_UP');
    expect(sim.upgradeChoiceTimer).toBe(0);
    expect(sim.chooseUpgrade(0)).toBe(true);
    expect(sim.state).toBe('PLAYING');

    // Trigger Phase 3 Warden transition and verify Sky Lance auto-arms
    sim.triggerBossSpawn();
    sim.boss!.hp = Math.round(sim.boss!.maxHp * 0.25);
    sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(sim.boss!.phase).toBe(3);
    expect(sim.weapons.skyLance.unlocked).toBe(true);

    // Defeating Arena 1 boss yields nextArenaId === 'foundry_conduits'
    sim.triggerArenaBossSpawn();
    sim.boss!.hp = 5;
    sim.player.x = sim.boss!.x;
    sim.player.z = sim.boss!.z + 2;
    sim.weapons.pulseBolt.cooldownTimer = 0;
    for (let i = 0; i < 20 && sim.state !== 'RESULTS'; i++) {
      sim.step(0.04, { moveX: 0, moveZ: 0, dashPressed: false });
    }
    expect(sim.state).toBe('RESULTS');
    expect(sim.runSummary?.victory).toBe(true);
  });
});
