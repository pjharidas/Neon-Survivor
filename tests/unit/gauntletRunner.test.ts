import { describe, expect, it } from 'vitest';
import { createDefaultPersistentData } from '../../src/core/persistence';
import { SeededRng } from '../../src/core/rng';
import { ARENA_DEFINITIONS, ARENA_ORDER } from '../../src/data/arenas';
import { GameSimulation } from '../../src/gameplay/simulation';
import {
  clampToWalkableSpace,
  GAUNTLET_LAYOUT,
  isPointInBarricade,
  resolveBarricadeCollision
} from '../../src/systems/levelLayout';

describe('Campaign Gauntlet Runner & Multi-Biome Arenas', () => {
  it('enforces zone-aware walkable bounds across arena_hold, corridor_run, boss_fight, and sector_exit', () => {
    const hold = clampToWalkableSpace(0, -40, 'arena_hold');
    expect(hold.z).toBeCloseTo(GAUNTLET_LAYOUT.zoneAMinZ, 4);

    // Gate doorway allows moving from Zone A into Corridor B when corridor_run is active
    const gatePass = clampToWalkableSpace(0, GAUNTLET_LAYOUT.gate1Z, 'corridor_run');
    expect(gatePass.z).toBe(GAUNTLET_LAYOUT.gate1Z);

    // Gate shoulders block Z back inside Zone A when |x| > gateHalfW at z = gate1Z
    const shoulder = clampToWalkableSpace(12, GAUNTLET_LAYOUT.gate1Z, 'corridor_run');
    expect(shoulder.z).toBeCloseTo(GAUNTLET_LAYOUT.zoneAMinZ, 4);

    // Mid-corridor clamps X to corridorHalfW
    const midCorridor = clampToWalkableSpace(-15, -43, 'corridor_run');
    expect(midCorridor.x).toBe(-GAUNTLET_LAYOUT.corridorHalfW);

    // Sealed Boss Chamber C blocks going south back through Gate 2 and stops at Exit Gate 3
    const chamberNorth = clampToWalkableSpace(0, -140, 'boss_fight');
    expect(chamberNorth.z).toBeCloseTo(GAUNTLET_LAYOUT.zoneCMinZ, 4);
    const chamberSouth = clampToWalkableSpace(0, -50, 'boss_fight');
    expect(chamberSouth.z).toBeCloseTo(GAUNTLET_LAYOUT.zoneCMaxZ, 4);

    // Exit open lets player step into the North Extraction Portal
    const exitWalk = clampToWalkableSpace(0, GAUNTLET_LAYOUT.exitPortalTriggerZ - 0.5, 'sector_exit');
    expect(exitWalk.z).toBeCloseTo(GAUNTLET_LAYOUT.exitPortalTriggerZ - 0.5, 4);
  });

  it('pushes characters around physical corridor barricades and blocks hostile bolts', () => {
    const barricades = [
      { id: 1, x: -2.0, z: -32.0, halfW: 1.5, halfD: 0.7 }
    ];
    const pushed = resolveBarricadeCollision(-2.0, -32.2, 0.55, barricades);
    expect(isPointInBarricade(pushed.x, pushed.z, barricades, 0.5)).toBe(false);
    expect(isPointInBarricade(-2.0, -32.0, barricades, 0)).toBe(true);
  });

  it('runs complete Sector 1 -> Corridor B -> Boss Chamber C -> Exit Portal -> Sector 2 carry-over loop', () => {
    const sim = new GameSimulation(createDefaultPersistentData(), {
      rng: new SeededRng(4242)
    });
    sim.startNewRun(4242, 'sector_9');
    sim.dismissCutscene();

    expect(sim.currentArena.id).toBe('sector_9');
    expect(sim.sectorPhase).toBe('arena_hold');

    // Grant Kai upgrades and camera view level before Gate 1 opens to verify carry-over
    sim.player.cameraViewLevel = 1;
    sim.player.level = 4;
    sim.player.jumpUnlocked = true;
    sim.weapons.arcOrbit.unlocked = true;
    sim.weapons.arcOrbit.bladeCount = 2;

    // Advance past Arena Hold duration (45s) -> Gate 1 opens
    sim.player.invulnerableTimer = 99;
    let opened = false;
    for (let i = 0; i < 1000; i++) {
      sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
      if (sim.pendingChoices.length > 0) sim.chooseUpgrade(0);
      if (sim.activeCutscene) sim.dismissCutscene();
      if (sim.sectorPhase === 'corridor_run') {
        opened = true;
        break;
      }
    }
    expect(opened).toBe(true);
    expect(sim.getHudSnapshot().arenaObjectiveText).toContain('RUN NORTH');

    // Sprint north through Corridor B -> triggers ambush squad
    sim.player.x = 0;
    const preAmbushEnemies = sim.enemies.length;
    for (let i = 0; i < 250; i++) {
      sim.step(0.05, { moveX: 0, moveZ: -1, dashPressed: false });
      if (sim.activeCutscene) sim.dismissCutscene();
      if (sim.sectorPhase === 'boss_fight') break;
    }
    expect(sim.enemies.length + sim.kills).toBeGreaterThanOrEqual(preAmbushEnemies);

    // Continue running north until crossing bossTriggerZ -> seals Boss Chamber C
    for (let i = 0; i < 600 && (sim.sectorPhase as string) !== 'boss_fight'; i++) {
      sim.player.x = 0;
      sim.step(0.05, { moveX: 0, moveZ: -1, dashPressed: false });
      if (sim.activeCutscene) sim.dismissCutscene();
      if (sim.pendingChoices.length > 0) sim.chooseUpgrade(0);
    }

    expect(sim.sectorPhase).toBe('boss_fight');
    expect(sim.boss).not.toBeNull();
    expect(sim.boss?.kind).toBe('foundry_breaker');
    expect(sim.boss!.z).toBeLessThan(-70);

    // Defeat Boss -> opens Extraction Gate 3 and unlocks Arena 2 mid-run
    sim.boss!.hp = 1;
    sim.projectiles.push({
      id: 777777,
      fromPlayer: true,
      x: sim.boss!.x,
      y: 0.85,
      z: sim.boss!.z,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 1.5,
      damage: 50,
      remainingLife: 0.5,
      remainingPierce: 0,
      hitEnemyIds: []
    });
    const events = sim.step(0.05, { moveX: 0, moveZ: 0, dashPressed: false });
    expect(events.some((e) => e.type === 'sector_unlocked' && e.arenaId === 'foundry_conduits')).toBe(true);
    expect(sim.sectorPhase).toBe('sector_exit');
    expect(sim.activeCutscene?.mode).toBe('cinematic');
    sim.dismissCutscene();

    // Step north into Extraction Portal -> seamlessly transitions to Sector 2 carrying upgrades & camera view
    const levelBeforeTransition = sim.player.level;
    sim.player.x = 0;
    sim.player.z = GAUNTLET_LAYOUT.exitPortalTriggerZ + 0.1;
    const transitionEvents = sim.step(0.05, { moveX: 0, moveZ: -1, dashPressed: false });
    expect(transitionEvents.some((e) => e.type === 'sector_changed' && e.arenaId === 'foundry_conduits')).toBe(true);
    expect(sim.currentArena.id).toBe('foundry_conduits');
    expect(sim.sectorPhase).toBe('arena_hold');
    expect(sim.player.level).toBe(levelBeforeTransition);
    expect(sim.player.level).toBeGreaterThanOrEqual(4);
    expect(sim.player.cameraViewLevel).toBe(1);
    expect(sim.weapons.arcOrbit.unlocked).toBe(true);
    expect(sim.player.z).toBeCloseTo(3.2, 2);
  });

  it('gives every arena a visually distinct biome palette', () => {
    const themes = ARENA_ORDER.map((id) => ARENA_DEFINITIONS[id].theme);
    const floorColors = new Set(themes.map((t) => t.floorBaseHex));
    const primaryNeons = new Set(themes.map((t) => t.neonPrimaryHex));
    const keyLights = new Set(themes.map((t) => t.keyLightHex));
    const voidColors = new Set(themes.map((t) => t.voidHex));

    expect(floorColors.size).toBe(4);
    expect(primaryNeons.size).toBe(4);
    expect(keyLights.size).toBe(4);
    expect(voidColors.size).toBe(4);
  });
});
