import * as THREE from 'three';
import type { ArenaThemeConfig } from '../../data/arenas';
import { ARENA_CONFIG, SIMULATION_CONFIG } from '../../data/config';
import { PALETTE } from '../../data/palette';
import { SeededRng } from '../../core/rng';
import type {
  ArenaHazardState,
  ArenaInteractable,
  BoostPad,
  CorridorBarricade,
  GraphicsQuality,
  SectorStagePhase
} from '../../core/types';
import { BOSS_CHAMBER_PILLARS, GAUNTLET_LAYOUT } from '../../systems/levelLayout';
import type { MaterialBank } from '../materials';

export interface ArenaVisualHandle {
  group: THREE.Group;
  setTheme: (theme: ArenaThemeConfig) => void;
  update: (
    elapsedSeconds: number,
    quality: GraphicsQuality,
    evolutionStage?: number,
    cityRestoration?: number
  ) => void;
  syncBoostPads: (pads: readonly BoostPad[], elapsedSeconds: number) => void;
  syncInteractables: (items: readonly ArenaInteractable[], elapsedSeconds: number) => void;
  syncArenaHazards: (arena: ArenaHazardState, elapsedSeconds: number) => void;
  syncGauntlet: (
    sectorPhase: SectorStagePhase,
    barricades: readonly CorridorBarricade[],
    elapsedSeconds: number
  ) => void;
  dispose: () => void;
}

interface DustMote {
  idx: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
}

interface BoostPadVisual {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  haloRing: THREE.Mesh;
  glowMesh: THREE.Mesh;
}

interface ConduitPulse {
  mesh: THREE.Mesh;
  axis: 'x' | 'z';
  sign: 1 | -1;
  phase: number;
}

export function buildNeonFoundryArena(materials: MaterialBank): ArenaVisualHandle {
  const group = new THREE.Group();
  group.name = 'NeonFoundryArena';
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const instancedMeshes: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  const track = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const buildInstancedBatch = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: readonly THREE.Matrix4[],
    receiveShadow = false
  ): THREE.InstancedMesh => {
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    inst.receiveShadow = receiveShadow;
    for (let i = 0; i < matrices.length; i++) {
      const m = matrices[i];
      if (m) inst.setMatrixAt(i, m);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    instancedMeshes.push(inst);
    return inst;
  };

  const arenaNeonPrimaryMat = new THREE.MeshStandardMaterial({
    color: PALETTE.primaryCyan,
    emissive: PALETTE.primaryCyan,
    emissiveIntensity: 1.5,
    roughness: 0.28,
    metalness: 0.15,
    flatShading: true
  });
  const arenaNeonSecondaryMat = new THREE.MeshStandardMaterial({
    color: PALETTE.secondaryMagenta,
    emissive: PALETTE.secondaryMagenta,
    emissiveIntensity: 1.35,
    roughness: 0.28,
    metalness: 0.15,
    flatShading: true
  });
  const arenaGlowMat = new THREE.MeshBasicMaterial({
    map: materials.glowCyanMat.map,
    color: PALETTE.primaryCyan,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const gateLaserMat = new THREE.MeshBasicMaterial({
    color: PALETTE.dangerOrange,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const exitPortalMat = new THREE.MeshBasicMaterial({
    color: PALETTE.xpTeal,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const chevronMat = new THREE.MeshBasicMaterial({
    color: PALETTE.xpTeal,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  extraMaterials.push(
    arenaNeonPrimaryMat,
    arenaNeonSecondaryMat,
    arenaGlowMat,
    gateLaserMat,
    exitPortalMat,
    chevronMat
  );

  // Sub-deck base slabs (Zone A + Corridor B + Boss Chamber C)
  const baseGeo = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 4, 2.0, ARENA_CONFIG.size + 4));
  const baseSlab = new THREE.Mesh(baseGeo, materials.floorSeam);
  baseSlab.position.set(0, -1.05, 0);
  baseSlab.receiveShadow = true;
  group.add(baseSlab);

  const corridorSlabGeo = track(new THREE.BoxGeometry(16.8, 2.0, 50.0));
  const corridorSlab = new THREE.Mesh(corridorSlabGeo, materials.floorSeam);
  corridorSlab.position.set(0, -1.05, -54.0);
  corridorSlab.receiveShadow = true;
  group.add(corridorSlab);

  const bossChamberSlabGeo = track(new THREE.BoxGeometry(54.0, 2.0, 48.0));
  const bossChamberSlab = new THREE.Mesh(bossChamberSlabGeo, materials.floorSeam);
  bossChamberSlab.position.set(0, -1.05, GAUNTLET_LAYOUT.zoneCCenterZ);
  bossChamberSlab.receiveShadow = true;
  group.add(bossChamberSlab);

  // Modular 4x4 textured floor panels across 60x60 Zone A + Corridor B + Boss Chamber C (batched into 2 InstancedMesh draws)
  const tileGeo = track(new THREE.BoxGeometry(3.84, 0.14, 3.84));
  const tileCountPerAxis = 15;
  const tileSpacing = 4.0;
  const startCoord = -((tileCountPerAxis - 1) * tileSpacing) / 2;
  const floorBaseMatrices: THREE.Matrix4[] = [];
  const floorAltMatrices: THREE.Matrix4[] = [];

  for (let gx = 0; gx < tileCountPerAxis; gx++) {
    for (let gz = 0; gz < tileCountPerAxis; gz++) {
      const isChecker = (gx + gz) % 2 === 0;
      dummy.position.set(startCoord + gx * tileSpacing, -0.07, startCoord + gz * tileSpacing);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      if (isChecker) {
        floorBaseMatrices.push(dummy.matrix.clone());
      } else {
        floorAltMatrices.push(dummy.matrix.clone());
      }
    }
  }
  // Corridor B floor tiles (4 columns x 12 rows)
  const corridorXs = [-5.7, -1.9, 1.9, 5.7];
  for (let row = 0; row < 12; row++) {
    const cz = -32 - row * 4.0;
    for (let col = 0; col < corridorXs.length; col++) {
      dummy.position.set(corridorXs[col] ?? 0, -0.07, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      if ((row + col) % 2 === 0) {
        floorBaseMatrices.push(dummy.matrix.clone());
      } else {
        floorAltMatrices.push(dummy.matrix.clone());
      }
    }
  }
  // Boss Chamber C floor tiles (13x12 centered around z = -101.8)
  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = 0; gz < 12; gz++) {
      dummy.position.set(gx * 4.0, -0.07, -80 - gz * 4.0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      if ((gx + gz + 12) % 2 === 0) {
        floorBaseMatrices.push(dummy.matrix.clone());
      } else {
        floorAltMatrices.push(dummy.matrix.clone());
      }
    }
  }
  if (floorBaseMatrices.length > 0) {
    group.add(buildInstancedBatch(tileGeo, materials.floorBase, floorBaseMatrices, true));
  }
  if (floorAltMatrices.length > 0) {
    group.add(buildInstancedBatch(tileGeo, materials.floorAlt, floorAltMatrices, true));
  }

  // Cardinal glowing conduit guide strips radiating from center reactor
  const laneGeo = track(new THREE.BoxGeometry(0.18, 0.02, 20.5));
  const laneOffsets: Array<{ x: number; z: number; rotY: number; isBoss: boolean }> = [
    { x: 0, z: -15.0, rotY: 0, isBoss: true },
    { x: 0, z: 15.0, rotY: 0, isBoss: false },
    { x: -15.0, z: 0, rotY: Math.PI / 2, isBoss: false },
    { x: 15.0, z: 0, rotY: Math.PI / 2, isBoss: false }
  ];
  for (const lane of laneOffsets) {
    const strip = new THREE.Mesh(
      laneGeo,
      lane.isBoss ? arenaNeonSecondaryMat : arenaNeonPrimaryMat
    );
    strip.position.set(lane.x, 0.012, lane.z);
    strip.rotation.y = lane.rotY;
    group.add(strip);
  }

  // Traveling conduit pulse beads (gates -> central reactor)
  const pulseBeadGeo = track(new THREE.BoxGeometry(0.28, 0.06, 0.62));
  const conduitPulses: ConduitPulse[] = [];
  const pulseConfigs: Array<{ axis: 'x' | 'z'; sign: 1 | -1; boss: boolean; phase: number }> = [
    { axis: 'z', sign: -1, boss: true, phase: 0 },
    { axis: 'z', sign: 1, boss: false, phase: 0.25 },
    { axis: 'x', sign: -1, boss: false, phase: 0.5 },
    { axis: 'x', sign: 1, boss: false, phase: 0.75 }
  ];
  for (const pc of pulseConfigs) {
    const bead = new THREE.Mesh(
      pulseBeadGeo,
      pc.boss ? arenaNeonSecondaryMat : arenaNeonPrimaryMat
    );
    if (pc.axis === 'x') bead.rotation.y = Math.PI / 2;
    group.add(bead);
    conduitPulses.push({ mesh: bead, axis: pc.axis, sign: pc.sign, phase: pc.phase });
  }

  // Center reactor landmark (flush/low-relief octagonal pad, non-blocking)
  const reactorGroup = new THREE.Group();
  const padGeo = track(new THREE.CylinderGeometry(3.4, 3.7, 0.08, 8));
  const padMesh = new THREE.Mesh(padGeo, materials.charcoalArmor);
  padMesh.position.y = 0.04;
  padMesh.receiveShadow = true;
  reactorGroup.add(padMesh);

  const outerRingGeo = track(new THREE.RingGeometry(2.72, 2.98, 8));
  const outerRing = new THREE.Mesh(outerRingGeo, arenaNeonPrimaryMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.092;
  reactorGroup.add(outerRing);

  const innerRingGeo = track(new THREE.RingGeometry(1.75, 2.15, 8));
  const innerRing = new THREE.Mesh(innerRingGeo, arenaNeonSecondaryMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.096;
  reactorGroup.add(innerRing);

  // 8 radial cooling vent spokes on the octagonal reactor pad (instanced)
  const spokeGeo = track(new THREE.BoxGeometry(0.14, 0.03, 1.3));
  const spokeMatrices: THREE.Matrix4[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    dummy.position.set(Math.sin(angle) * 2.55, 0.085, Math.cos(angle) * 2.55);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    spokeMatrices.push(dummy.matrix.clone());
  }
  reactorGroup.add(buildInstancedBatch(spokeGeo, arenaNeonPrimaryMat, spokeMatrices));

  const coreDiscGeo = track(new THREE.CylinderGeometry(0.95, 1.1, 0.11, 8));
  const coreDisc = new THREE.Mesh(coreDiscGeo, arenaNeonPrimaryMat);
  coreDisc.position.y = 0.06;
  reactorGroup.add(coreDisc);

  const reactorGlowGeo = track(new THREE.PlaneGeometry(8.2, 8.2));
  const reactorGlow = new THREE.Mesh(reactorGlowGeo, arenaGlowMat);
  reactorGlow.rotation.x = -Math.PI / 2;
  reactorGlow.position.y = 0.11;
  reactorGroup.add(reactorGlow);
  group.add(reactorGroup);

  // Pooled Boost Pads (10 slots covering Zone A, Corridor B, and Boss Chamber C)
  const boostPadVisuals: BoostPadVisual[] = [];
  const boostFrameGeo = track(new THREE.CylinderGeometry(1.35, 1.48, 0.07, 8));
  const boostCoreGeo = track(new THREE.CylinderGeometry(0.82, 0.9, 0.09, 6));
  const boostHaloGeo = track(new THREE.RingGeometry(1.06, 1.24, 6));
  const boostGlowGeo = track(new THREE.PlaneGeometry(3.8, 3.8));
  const boostReadyMat = new THREE.MeshBasicMaterial({
    color: PALETTE.xpTeal,
    transparent: true,
    opacity: 0.9
  });
  const boostCooldownMat = new THREE.MeshBasicMaterial({
    color: 0x26324d,
    transparent: true,
    opacity: 0.55
  });
  extraMaterials.push(boostReadyMat, boostCooldownMat);

  for (let i = 0; i < 10; i++) {
    const padGrp = new THREE.Group();
    const fallback = SIMULATION_CONFIG.boostPadPositions[i];
    if (fallback) {
      padGrp.position.set(fallback[0], 0, fallback[1]);
    } else {
      padGrp.visible = false;
    }

    const frame = new THREE.Mesh(boostFrameGeo, materials.darkArmor);
    frame.position.y = 0.035;
    padGrp.add(frame);

    const core = new THREE.Mesh(boostCoreGeo, boostReadyMat);
    core.position.y = 0.05;
    padGrp.add(core);

    const haloRing = new THREE.Mesh(boostHaloGeo, arenaNeonPrimaryMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.08;
    padGrp.add(haloRing);

    const glow = new THREE.Mesh(boostGlowGeo, arenaGlowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.09;
    padGrp.add(glow);

    group.add(padGrp);
    boostPadVisuals.push({ group: padGrp, coreMesh: core, haloRing, glowMesh: glow });
  }

  // Zone A Perimeter Curbs (North wall split around 10.8m Gate 1 opening x in [-5.4, 5.4])
  const curbGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 1.2, 0.55, 0.8));
  const railGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 0.6, 0.14, 0.24));
  const barrierGeoH = track(new THREE.PlaneGeometry(ARENA_CONFIG.size + 0.4, 0.52));
  const curbGeoV = track(new THREE.BoxGeometry(0.8, 0.55, ARENA_CONFIG.size + 1.2));
  const railGeoV = track(new THREE.BoxGeometry(0.24, 0.14, ARENA_CONFIG.size + 0.6));
  const barrierGeoV = track(new THREE.PlaneGeometry(ARENA_CONFIG.size + 0.4, 0.52));

  const half = ARENA_CONFIG.halfExtent + 0.15;
  const gateOpenHalf = 5.4;
  const northSegLen = half + 0.45 - gateOpenHalf;
  const northSegCenter = gateOpenHalf + northSegLen / 2;
  const curbGeoNSeg = track(new THREE.BoxGeometry(northSegLen, 0.55, 0.8));
  const railGeoNSeg = track(new THREE.BoxGeometry(northSegLen - 0.2, 0.14, 0.24));
  const barrierGeoNSeg = track(new THREE.PlaneGeometry(northSegLen - 0.2, 0.52));

  const wallPositions: Array<{
    geo: THREE.BufferGeometry;
    railGeo: THREE.BufferGeometry;
    barrierGeo: THREE.BufferGeometry;
    barrierRotY: number;
    x: number;
    z: number;
  }> = [
    { geo: curbGeoNSeg, railGeo: railGeoNSeg, barrierGeo: barrierGeoNSeg, barrierRotY: 0, x: -northSegCenter, z: -half },
    { geo: curbGeoNSeg, railGeo: railGeoNSeg, barrierGeo: barrierGeoNSeg, barrierRotY: 0, x: northSegCenter, z: -half },
    { geo: curbGeoH, railGeo: railGeoH, barrierGeo: barrierGeoH, barrierRotY: 0, x: 0, z: half },
    { geo: curbGeoV, railGeo: railGeoV, barrierGeo: barrierGeoV, barrierRotY: Math.PI / 2, x: -half, z: 0 },
    { geo: curbGeoV, railGeo: railGeoV, barrierGeo: barrierGeoV, barrierRotY: Math.PI / 2, x: half, z: 0 }
  ];

  for (const w of wallPositions) {
    const curb = new THREE.Mesh(w.geo, materials.charcoalArmor);
    curb.position.set(w.x, 0.26, w.z);
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);

    const rail = new THREE.Mesh(w.railGeo, arenaNeonPrimaryMat);
    rail.position.set(w.x, 0.58, w.z);
    group.add(rail);

    const barrier = new THREE.Mesh(w.barrierGeo, materials.hologramBarrierMat);
    barrier.position.set(w.x, 0.9, w.z);
    barrier.rotation.y = w.barrierRotY;
    group.add(barrier);
  }

  // Corridor B Walls (z = -30.0 .. -78.5, x = +-8.1), Gantries, Chevrons, Barricades
  const corridorLen = 48.5;
  const corridorCurbGeo = track(new THREE.BoxGeometry(0.8, 0.65, corridorLen));
  const corridorRailGeo = track(new THREE.BoxGeometry(0.24, 0.16, corridorLen));
  const corridorBarrierGeo = track(new THREE.PlaneGeometry(corridorLen, 0.65));
  for (const sideX of [-8.1, 8.1]) {
    const curb = new THREE.Mesh(corridorCurbGeo, materials.charcoalArmor);
    curb.position.set(sideX, 0.32, -54.25);
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);

    const rail = new THREE.Mesh(corridorRailGeo, arenaNeonPrimaryMat);
    rail.position.set(sideX, 0.68, -54.25);
    group.add(rail);

    const barrier = new THREE.Mesh(corridorBarrierGeo, materials.hologramBarrierMat);
    barrier.position.set(sideX, 1.05, -54.25);
    barrier.rotation.y = Math.PI / 2;
    group.add(barrier);
  }

  const gantryLegGeo = track(new THREE.BoxGeometry(0.75, 3.8, 0.75));
  const gantryBeamGeo = track(new THREE.BoxGeometry(16.8, 0.55, 0.75));
  const gantryStripGeo = track(new THREE.BoxGeometry(15.4, 0.14, 0.82));
  for (const gz of [-33, -43, -54, -65, -75]) {
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, gz);
    for (const lx of [-8.0, 8.0]) {
      const leg = new THREE.Mesh(gantryLegGeo, materials.darkArmor);
      leg.position.set(lx, 1.9, 0);
      gantry.add(leg);
    }
    const beam = new THREE.Mesh(gantryBeamGeo, materials.darkArmor);
    beam.position.y = 3.75;
    const strip = new THREE.Mesh(gantryStripGeo, arenaNeonSecondaryMat);
    strip.position.y = 3.52;
    gantry.add(beam, strip);
    group.add(gantry);
  }

  // Animated North Chevrons along Corridor B
  const chevronArmGeo = track(new THREE.BoxGeometry(2.0, 0.04, 0.3));
  const chevronMeshes: THREE.Group[] = [];
  for (const cz of [-28, -37, -46, -55, -64, -72]) {
    const cg = new THREE.Group();
    cg.position.set(0, 0.03, cz);
    const leftArm = new THREE.Mesh(chevronArmGeo, chevronMat);
    leftArm.position.set(-0.62, 0, 0);
    leftArm.rotation.y = Math.PI / 4;
    const rightArm = new THREE.Mesh(chevronArmGeo, chevronMat);
    rightArm.position.set(0.62, 0, 0);
    rightArm.rotation.y = -Math.PI / 4;
    cg.add(leftArm, rightArm);
    cg.visible = false;
    group.add(cg);
    chevronMeshes.push(cg);
  }

  // Pooled Physical Corridor Barricades (unit box half-extents scaled dynamically)
  const barricadeBodyGeo = track(new THREE.BoxGeometry(2.0, 1.35, 2.0));
  const barricadeTrimGeo = track(new THREE.BoxGeometry(2.04, 0.14, 2.04));
  const barricadeVisuals: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const grp = new THREE.Group();
    grp.visible = false;
    const body = new THREE.Mesh(barricadeBodyGeo, materials.charcoalArmor);
    body.position.y = 0.675;
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);
    const trim = new THREE.Mesh(barricadeTrimGeo, arenaNeonSecondaryMat);
    trim.position.y = 1.4;
    grp.add(trim);
    group.add(grp);
    barricadeVisuals.push(grp);
  }

  // Boss Chamber C Perimeter Walls (z = -78.5 .. -125.0, centerZ = -101.8, width 52.0)
  const chamberSideLen = 46.5;
  const chamberSideCurbGeo = track(new THREE.BoxGeometry(0.8, 0.6, chamberSideLen));
  const chamberSideRailGeo = track(new THREE.BoxGeometry(0.24, 0.14, chamberSideLen));
  const chamberSideBarrierGeo = track(new THREE.PlaneGeometry(chamberSideLen, 0.55));
  for (const sx of [-26.0, 26.0]) {
    const curb = new THREE.Mesh(chamberSideCurbGeo, materials.charcoalArmor);
    curb.position.set(sx, 0.3, -101.75);
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
    const rail = new THREE.Mesh(chamberSideRailGeo, arenaNeonPrimaryMat);
    rail.position.set(sx, 0.65, -101.75);
    group.add(rail);
    const barrier = new THREE.Mesh(chamberSideBarrierGeo, materials.hologramBarrierMat);
    barrier.position.set(sx, 0.98, -101.75);
    barrier.rotation.y = Math.PI / 2;
    group.add(barrier);
  }

  const chamberSplitLen = 20.6;
  const chamberSplitCurbGeo = track(new THREE.BoxGeometry(chamberSplitLen, 0.6, 0.8));
  const chamberSplitRailGeo = track(new THREE.BoxGeometry(chamberSplitLen - 0.2, 0.14, 0.24));
  const chamberSplitBarrierGeo = track(new THREE.PlaneGeometry(chamberSplitLen - 0.2, 0.55));
  for (const sz of [GAUNTLET_LAYOUT.gate2Z, GAUNTLET_LAYOUT.exitGateZ]) {
    for (const sx of [-15.8, 15.8]) {
      const curb = new THREE.Mesh(chamberSplitCurbGeo, materials.charcoalArmor);
      curb.position.set(sx, 0.3, sz);
      curb.castShadow = true;
      curb.receiveShadow = true;
      group.add(curb);
      const rail = new THREE.Mesh(chamberSplitRailGeo, arenaNeonPrimaryMat);
      rail.position.set(sx, 0.65, sz);
      group.add(rail);
      const barrier = new THREE.Mesh(chamberSplitBarrierGeo, materials.hologramBarrierMat);
      barrier.position.set(sx, 0.98, sz);
      group.add(barrier);
    }
  }

  // Boss Chamber C Center Reactor Landmark & 4 Physical Cover Pillars
  const chamberReactorRing = new THREE.Mesh(outerRingGeo, arenaNeonSecondaryMat);
  chamberReactorRing.rotation.x = -Math.PI / 2;
  chamberReactorRing.position.set(0, 0.03, GAUNTLET_LAYOUT.zoneCCenterZ);
  chamberReactorRing.scale.set(1.9, 1.9, 1);
  group.add(chamberReactorRing);
  const chamberReactorGlow = new THREE.Mesh(reactorGlowGeo, arenaGlowMat);
  chamberReactorGlow.rotation.x = -Math.PI / 2;
  chamberReactorGlow.position.set(0, 0.04, GAUNTLET_LAYOUT.zoneCCenterZ);
  chamberReactorGlow.scale.set(1.5, 1.5, 1);
  group.add(chamberReactorGlow);

  const chamberPillarGeo = track(new THREE.BoxGeometry(3.2, 2.4, 3.2));
  const chamberPillarCapGeo = track(new THREE.BoxGeometry(3.3, 0.16, 3.3));
  for (const col of BOSS_CHAMBER_PILLARS) {
    const colGrp = new THREE.Group();
    colGrp.position.set(col.x, 0, col.z);
    const body = new THREE.Mesh(chamberPillarGeo, materials.charcoalArmor);
    body.position.y = 1.2;
    body.castShadow = true;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(chamberPillarCapGeo, arenaNeonSecondaryMat);
    cap.position.y = 2.45;
    colGrp.add(body, cap);
    group.add(colGrp);
  }

  // Blast Gate 1 (z = -30.0), Blast Gate 2 (z = -78.5), Exit Gate 3 (z = -125.0) + Extraction Portal
  const buildBlastGate = (zPos: number, isExit = false): THREE.Group => {
    const frameGrp = new THREE.Group();
    frameGrp.position.set(0, 0, zPos);
    const postGeo = track(new THREE.BoxGeometry(1.3, 4.0, 1.3));
    const lintelGeo = track(new THREE.BoxGeometry(13.2, 0.65, 1.3));
    for (const px of [-5.95, 5.95]) {
      const post = new THREE.Mesh(postGeo, materials.darkArmor);
      post.position.set(px, 2.0, 0);
      frameGrp.add(post);
    }
    const lintel = new THREE.Mesh(lintelGeo, materials.darkArmor);
    lintel.position.y = 3.8;
    frameGrp.add(lintel);

    const doorGrp = new THREE.Group();
    const slab = new THREE.Mesh(
      track(new THREE.BoxGeometry(10.6, 2.1, 0.55)),
      materials.charcoalArmor
    );
    slab.position.y = 1.05;
    doorGrp.add(slab);
    const field = new THREE.Mesh(
      track(new THREE.PlaneGeometry(10.4, 2.5)),
      isExit ? exitPortalMat : gateLaserMat
    );
    field.position.y = 1.45;
    doorGrp.add(field);
    frameGrp.add(doorGrp);
    group.add(frameGrp);
    return doorGrp;
  };

  const gate1Door = buildBlastGate(GAUNTLET_LAYOUT.gate1Z, false);
  const gate2Door = buildBlastGate(GAUNTLET_LAYOUT.gate2Z, false);
  const exitGateDoor = buildBlastGate(GAUNTLET_LAYOUT.exitGateZ, true);

  // Extraction Portal beyond Exit Gate 3 (z = -127.2)
  const exitPortalGrp = new THREE.Group();
  exitPortalGrp.position.set(0, 0, GAUNTLET_LAYOUT.exitPortalTriggerZ - 0.7);
  exitPortalGrp.visible = false;
  const portalArch = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.8, 0.22, 6, 20)),
    arenaNeonPrimaryMat
  );
  portalArch.position.y = 2.5;
  exitPortalGrp.add(portalArch);
  const portalField = new THREE.Mesh(track(new THREE.CircleGeometry(2.65, 20)), exitPortalMat);
  portalField.position.y = 2.5;
  exitPortalGrp.add(portalField);
  const portalPad = new THREE.Mesh(track(new THREE.CircleGeometry(3.4, 16)), exitPortalMat);
  portalPad.rotation.x = -Math.PI / 2;
  portalPad.position.y = 0.05;
  exitPortalGrp.add(portalPad);
  group.add(exitPortalGrp);

  // Corner industrial pylons around the 60x60 Zone A & Boss Chamber C
  const pylonBodyGeo = track(new THREE.BoxGeometry(2.4, 4.8, 2.4));
  const pylonCapGeo = track(new THREE.CylinderGeometry(1.2, 1.6, 0.75, 4));
  const pylonStripGeo = track(new THREE.BoxGeometry(0.26, 3.4, 2.54));
  const pylonCrownGeo = track(new THREE.TorusGeometry(1.45, 0.09, 4, 8));
  const pylonGlowGeo = track(new THREE.PlaneGeometry(7.2, 7.2));
  const cornerDist = ARENA_CONFIG.halfExtent + 0.4;

  const corners: Array<[number, number]> = [
    [-cornerDist, -cornerDist],
    [cornerDist, -cornerDist],
    [-cornerDist, cornerDist],
    [cornerDist, cornerDist],
    [-26.2, GAUNTLET_LAYOUT.gate2Z],
    [26.2, GAUNTLET_LAYOUT.gate2Z],
    [-26.2, GAUNTLET_LAYOUT.zoneCCenterZ],
    [26.2, GAUNTLET_LAYOUT.zoneCCenterZ]
  ];

  corners.forEach(([cx, cz], idx) => {
    const isCyan = idx % 2 === 0;
    const pylon = new THREE.Group();
    pylon.position.set(cx, 0, cz);

    const body = new THREE.Mesh(pylonBodyGeo, materials.darkArmor);
    body.position.y = 2.2;
    body.castShadow = true;
    pylon.add(body);

    const cap = new THREE.Mesh(pylonCapGeo, materials.charcoalArmor);
    cap.position.y = 4.75;
    cap.rotation.y = Math.PI / 4;
    pylon.add(cap);

    const strip = new THREE.Mesh(
      pylonStripGeo,
      isCyan ? arenaNeonPrimaryMat : arenaNeonSecondaryMat
    );
    strip.position.y = 2.2;
    pylon.add(strip);

    const crown = new THREE.Mesh(
      pylonCrownGeo,
      isCyan ? arenaNeonPrimaryMat : arenaNeonSecondaryMat
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 4.42;
    pylon.add(crown);

    const pGlow = new THREE.Mesh(
      pylonGlowGeo,
      isCyan ? arenaGlowMat : materials.glowVioletMat
    );
    pGlow.rotation.x = -Math.PI / 2;
    pGlow.position.y = 0.08;
    pylon.add(pGlow);

    group.add(pylon);
  });

  // 3 Static Edge Machinery Gates (South, West, East; North opens into Corridor B)
  const gateHousingGeo = track(new THREE.BoxGeometry(6.8, 1.9, 1.8));
  const gateBeaconGeo = track(new THREE.BoxGeometry(4.2, 0.28, 0.34));
  const chevronGeo = track(new THREE.BoxGeometry(2.6, 0.03, 0.42));

  const gates: Array<{ x: number; z: number; rotY: number; isBossGate: boolean }> = [
    { x: 0, z: ARENA_CONFIG.halfExtent + 1.05, rotY: Math.PI, isBossGate: false },
    { x: -(ARENA_CONFIG.halfExtent + 1.05), z: 0, rotY: Math.PI / 2, isBossGate: false },
    { x: ARENA_CONFIG.halfExtent + 1.05, z: 0, rotY: -Math.PI / 2, isBossGate: false }
  ];

  const gateObjects: THREE.Group[] = [];
  for (const g of gates) {
    const gate = new THREE.Group();
    gate.position.set(g.x, 0, g.z);
    gate.rotation.y = g.rotY;

    const housing = new THREE.Mesh(gateHousingGeo, materials.darkArmor);
    housing.position.y = 0.95;
    gate.add(housing);

    const beacon = new THREE.Mesh(
      gateBeaconGeo,
      g.isBossGate ? materials.orangeEmissive : arenaNeonSecondaryMat
    );
    beacon.position.set(0, 1.55, 0.85);
    gate.add(beacon);

    const floorStrip = new THREE.Mesh(
      chevronGeo,
      g.isBossGate ? materials.orangeEmissive : arenaNeonPrimaryMat
    );
    floorStrip.position.set(0, 0.02, 2.2);
    gate.add(floorStrip);

    group.add(gate);
    gateObjects.push(gate);
  }

  // Dynamic Arena Phase Props (Conduit Lanes, Sweeper Laser, 4 Pylons, 6 Cover Bunkers, Launch Pad, Interactables)
  const conduitHazardGeo = track(new THREE.PlaneGeometry(1.75, 49.0));
  const conduitWarnMat = new THREE.MeshBasicMaterial({
    color: PALETTE.dangerOrange,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const conduitActiveMat = new THREE.MeshBasicMaterial({
    color: PALETTE.criticalRed,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  extraMaterials.push(conduitWarnMat, conduitActiveMat);
  const conduitHazardMeshes: THREE.Mesh[] = [0, 1].map(() => {
    const m = new THREE.Mesh(conduitHazardGeo, conduitWarnMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.04;
    m.visible = false;
    group.add(m);
    return m;
  });

  const sweeperLaserGeo = track(new THREE.BoxGeometry(1, 0.14, 0.24));
  sweeperLaserGeo.translate(0.5, 0, 0);
  const sweeperWarnMat = new THREE.MeshBasicMaterial({
    color: PALETTE.dangerOrange,
    transparent: true,
    opacity: 0.34
  });
  const sweeperActiveMat = new THREE.MeshBasicMaterial({
    color: PALETTE.criticalRed,
    transparent: true,
    opacity: 0.94
  });
  extraMaterials.push(sweeperWarnMat, sweeperActiveMat);
  const sweeperMeshes: THREE.Mesh[] = [0, 1].map(() => {
    const m = new THREE.Mesh(sweeperLaserGeo, sweeperWarnMat);
    m.position.y = 0.56;
    m.visible = false;
    group.add(m);
    return m;
  });

  // 4 Overchargeable Pylons
  const overloadPylonGeo = track(new THREE.CylinderGeometry(0.45, 0.65, 1.85, 6));
  const overloadRingGeo = track(new THREE.RingGeometry(2.5, 2.75, 18));
  const pylonVisuals: Array<{ grp: THREE.Group; ring: THREE.Mesh; core: THREE.Mesh }> = [];
  for (let i = 0; i < 4; i++) {
    const grp = new THREE.Group();
    grp.visible = false;
    const core = new THREE.Mesh(overloadPylonGeo, materials.cyanEmissive);
    core.position.y = 0.92;
    grp.add(core);
    const ring = new THREE.Mesh(overloadRingGeo, materials.glowCyanMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);
    group.add(grp);
    pylonVisuals.push({ grp, ring, core });
  }

  // 6 Permanent Tactical Cover Bunkers (unit half-extents scaled dynamically 1:1 with collision)
  const coverBodyGeo = track(new THREE.BoxGeometry(2.0, 1.38, 2.0));
  const coverTrimGeo = track(new THREE.BoxGeometry(2.06, 0.14, 2.06));
  const coverMeshes: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const grp = new THREE.Group();
    grp.visible = false;
    const body = new THREE.Mesh(coverBodyGeo, materials.charcoalArmor);
    body.position.y = 0.69;
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);
    const trim = new THREE.Mesh(coverTrimGeo, arenaNeonPrimaryMat);
    trim.position.y = 1.42;
    grp.add(trim);
    group.add(grp);
    coverMeshes.push(grp);
  }

  // 1 Vertical Launch Pad
  const launchPadGrp = new THREE.Group();
  launchPadGrp.position.set(0, 0, 18.5);
  launchPadGrp.visible = false;
  const launchFrame = new THREE.Mesh(boostFrameGeo, materials.darkArmor);
  launchFrame.position.y = 0.04;
  const launchCore = new THREE.Mesh(boostCoreGeo, materials.cyanEmissive);
  launchCore.position.y = 0.08;
  const launchGlow = new THREE.Mesh(boostGlowGeo, materials.glowCyanMat);
  launchGlow.rotation.x = -Math.PI / 2;
  launchGlow.position.y = 0.1;
  launchPadGrp.add(launchFrame, launchCore, launchGlow);
  group.add(launchPadGrp);

  // Pooled Interactables (10 Explosive Plasma Barrels + 4 Supply Overcharge Stations)
  const barrelDrumGeo = track(new THREE.CylinderGeometry(0.55, 0.62, 1.28, 8));
  const barrelBandGeo = track(new THREE.CylinderGeometry(0.64, 0.64, 0.22, 8));
  const barrelRingGeo = track(new THREE.RingGeometry(0.82, 0.96, 16));
  const barrelVisuals: Array<{ grp: THREE.Group; ring: THREE.Mesh }> = [];
  for (let i = 0; i < 10; i++) {
    const grp = new THREE.Group();
    grp.visible = false;
    const drum = new THREE.Mesh(barrelDrumGeo, materials.charcoalArmor);
    drum.position.y = 0.64;
    drum.castShadow = true;
    drum.receiveShadow = true;
    const band = new THREE.Mesh(barrelBandGeo, materials.orangeEmissive);
    band.position.y = 0.72;
    const cap = new THREE.Mesh(barrelBandGeo, materials.redEmissive);
    cap.position.y = 1.24;
    cap.scale.set(0.8, 0.5, 0.8);
    const ring = new THREE.Mesh(barrelRingGeo, materials.glowOrangeMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    grp.add(drum, band, cap, ring);
    group.add(grp);
    barrelVisuals.push({ grp, ring });
  }

  const supplyBaseGeo = track(new THREE.CylinderGeometry(0.95, 1.15, 0.22, 6));
  const supplyCrystalGeo = track(new THREE.OctahedronGeometry(0.5, 0));
  const supplyHaloGeo = track(new THREE.RingGeometry(1.2, 1.44, 18));
  const supplyMat = new THREE.MeshStandardMaterial({
    color: 0x34f59a,
    emissive: 0x10b981,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    flatShading: true
  });
  extraMaterials.push(supplyMat);
  const supplyVisuals: Array<{ grp: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh }> = [];
  for (let i = 0; i < 4; i++) {
    const grp = new THREE.Group();
    grp.visible = false;
    const base = new THREE.Mesh(supplyBaseGeo, materials.darkArmor);
    base.position.y = 0.11;
    const crystal = new THREE.Mesh(supplyCrystalGeo, supplyMat);
    crystal.position.y = 1.05;
    const ring = new THREE.Mesh(supplyHaloGeo, materials.glowTealMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(base, crystal, ring);
    group.add(grp);
    supplyVisuals.push({ grp, crystal, ring });
  }

  // Temporary Danger Zone (Phase 3)
  const dangerZoneGeo = track(new THREE.CircleGeometry(1, 24));
  const dangerZoneWarnMat = new THREE.MeshBasicMaterial({
    color: PALETTE.dangerOrange,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const dangerZoneActiveMat = new THREE.MeshBasicMaterial({
    color: PALETTE.criticalRed,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  extraMaterials.push(dangerZoneWarnMat, dangerZoneActiveMat);
  const dangerZoneMesh = new THREE.Mesh(dangerZoneGeo, dangerZoneWarnMat);
  dangerZoneMesh.rotation.x = -Math.PI / 2;
  dangerZoneMesh.position.y = 0.05;
  dangerZoneMesh.visible = false;
  group.add(dangerZoneMesh);

  // Decorative perimeter industrial vents outside walkable boundary (instanced)
  const ventGeo = track(new THREE.BoxGeometry(2.4, 1.0, 1.4));
  const ventPositions: Array<[number, number]> = [
    [-11, -(ARENA_CONFIG.halfExtent + 1.2)],
    [11, -(ARENA_CONFIG.halfExtent + 1.2)],
    [-11, ARENA_CONFIG.halfExtent + 1.2],
    [11, ARENA_CONFIG.halfExtent + 1.2],
    [-(ARENA_CONFIG.halfExtent + 1.2), -11],
    [-(ARENA_CONFIG.halfExtent + 1.2), 11],
    [ARENA_CONFIG.halfExtent + 1.2, -11],
    [ARENA_CONFIG.halfExtent + 1.2, 11]
  ];
  const ventMatrices: THREE.Matrix4[] = [];
  for (const [vx, vz] of ventPositions) {
    dummy.position.set(vx, 0.5, vz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ventMatrices.push(dummy.matrix.clone());
  }
  group.add(buildInstancedBatch(ventGeo, materials.charcoalArmor, ventMatrices));

  // Distant low-poly cyberpunk skyline ring with glowing windows & antenna spires (instanced)
  const rng = new SeededRng(42069);
  const towerGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const trimGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const crownGeo = track(new THREE.BoxGeometry(0.68, 0.14, 0.68));
  const spireGeo = track(new THREE.CylinderGeometry(0.05, 0.12, 3.2, 4));
  const buildingCount = 34;

  const towerMatrices: THREE.Matrix4[] = [];
  const trimCyanMatrices: THREE.Matrix4[] = [];
  const trimMagentaMatrices: THREE.Matrix4[] = [];
  const trimOrangeMatrices: THREE.Matrix4[] = [];
  const crownMatrices: THREE.Matrix4[] = [];
  const spireCyanMatrices: THREE.Matrix4[] = [];
  const spireMagentaMatrices: THREE.Matrix4[] = [];
  const spireOrangeMatrices: THREE.Matrix4[] = [];

  for (let i = 0; i < buildingCount; i++) {
    const angle = (i / buildingCount) * Math.PI * 2 + rng.range(-0.04, 0.04);
    const radius = rng.range(44, 64);
    const width = rng.range(3.2, 6.2);
    const depth = rng.range(3.2, 6.2);
    const height = rng.range(10, 26);

    const tx = Math.cos(angle) * radius;
    const ty = height * 0.5 - 12;
    const tz = Math.sin(angle) * radius;

    dummy.position.set(tx, ty, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    towerMatrices.push(dummy.matrix.clone());

    const trimTarget =
      i % 6 === 0 ? trimMagentaMatrices : i % 4 === 0 ? trimOrangeMatrices : trimCyanMatrices;
    const spireTarget =
      i % 6 === 0 ? spireMagentaMatrices : i % 4 === 0 ? spireOrangeMatrices : spireCyanMatrices;

    if (i % 2 === 0) {
      dummy.position.set(tx, ty + height * 0.1, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(width * 0.14, height * 0.65, depth + 0.14);
      dummy.updateMatrix();
      trimTarget.push(dummy.matrix.clone());
    }

    if (i % 3 === 0) {
      const topY = ty + height * 0.5;
      dummy.position.set(tx, topY + 0.35, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(width, 1, depth);
      dummy.updateMatrix();
      crownMatrices.push(dummy.matrix.clone());

      dummy.position.set(tx, topY + 2.0, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spireTarget.push(dummy.matrix.clone());
    }
  }

  // Add flanking skyline towers along Corridor B and Boss Chamber C (z = -34..-138)
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * rng.range(34, 50);
    const tz = -34 - Math.floor(i / 2) * 13.5;
    const width = rng.range(3.5, 6.0);
    const depth = rng.range(3.5, 6.0);
    const height = rng.range(12, 28);
    const ty = height * 0.5 - 12;

    dummy.position.set(tx, ty, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    towerMatrices.push(dummy.matrix.clone());

    dummy.position.set(tx, ty + height * 0.1, tz);
    dummy.scale.set(width * 0.14, height * 0.65, depth + 0.14);
    dummy.updateMatrix();
    if (i % 3 === 0) {
      trimMagentaMatrices.push(dummy.matrix.clone());
    } else {
      trimCyanMatrices.push(dummy.matrix.clone());
    }

    const topY = ty + height * 0.5;
    dummy.position.set(tx, topY + 0.35, tz);
    dummy.scale.set(width, 1, depth);
    dummy.updateMatrix();
    crownMatrices.push(dummy.matrix.clone());

    dummy.position.set(tx, topY + 2.0, tz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    if (i % 3 === 0) {
      spireMagentaMatrices.push(dummy.matrix.clone());
    } else {
      spireCyanMatrices.push(dummy.matrix.clone());
    }
  }

  if (towerMatrices.length > 0) {
    group.add(buildInstancedBatch(towerGeo, materials.skylineWindowMat, towerMatrices));
  }
  if (trimCyanMatrices.length > 0) {
    group.add(buildInstancedBatch(trimGeo, arenaNeonPrimaryMat, trimCyanMatrices));
  }
  if (trimMagentaMatrices.length > 0) {
    group.add(buildInstancedBatch(trimGeo, arenaNeonSecondaryMat, trimMagentaMatrices));
  }
  if (trimOrangeMatrices.length > 0) {
    group.add(buildInstancedBatch(trimGeo, arenaNeonPrimaryMat, trimOrangeMatrices));
  }
  if (crownMatrices.length > 0) {
    group.add(buildInstancedBatch(crownGeo, materials.skylineHull, crownMatrices));
  }
  if (spireCyanMatrices.length > 0) {
    group.add(buildInstancedBatch(spireGeo, arenaNeonPrimaryMat, spireCyanMatrices));
  }
  if (spireMagentaMatrices.length > 0) {
    group.add(buildInstancedBatch(spireGeo, arenaNeonSecondaryMat, spireMagentaMatrices));
  }
  if (spireOrangeMatrices.length > 0) {
    group.add(buildInstancedBatch(spireGeo, arenaNeonPrimaryMat, spireOrangeMatrices));
  }

  // 4 City Skyline Searchlight Beams rising from Lower Sector 9 as power recovers
  const searchlightGeo = track(new THREE.CylinderGeometry(0.45, 2.2, 42, 6, 1, true));
  const searchlightMat = new THREE.MeshBasicMaterial({
    color: PALETTE.primaryCyan,
    transparent: true,
    opacity: 0.04,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  extraMaterials.push(searchlightMat);
  const searchlights: THREE.Mesh[] = [];
  const slCoords: Array<[number, number, number]> = [
    [-38, -32, 0.08],
    [38, -30, -0.09],
    [-40, 26, 0.07],
    [40, 28, -0.07]
  ];
  for (const [sx, sz, tilt] of slCoords) {
    const beam = new THREE.Mesh(searchlightGeo, searchlightMat);
    beam.position.set(sx, 6, sz);
    beam.rotation.z = tilt;
    group.add(beam);
    searchlights.push(beam);
  }

  // 32 Subtle drifting neon dust motes (high quality mode, batched into 2 InstancedMesh draws)
  const moteGeo = track(new THREE.OctahedronGeometry(0.08, 0));
  const moteMatCyan = new THREE.MeshBasicMaterial({
    color: PALETTE.primaryCyan,
    transparent: true,
    opacity: 0.24
  });
  const moteMatMagenta = new THREE.MeshBasicMaterial({
    color: PALETTE.secondaryMagenta,
    transparent: true,
    opacity: 0.2
  });
  extraMaterials.push(moteMatCyan, moteMatMagenta);
  const cyanMotes: DustMote[] = [];
  const magentaMotes: DustMote[] = [];
  const dustGroup = new THREE.Group();
  for (let i = 0; i < 32; i++) {
    const bx = rng.range(-27, 27);
    const by = rng.range(0.8, 5.2);
    const bz = rng.range(-27, 27);
    const speed = rng.range(0.5, 1.3);
    const phase = rng.range(0, Math.PI * 2);
    if (i % 3 === 0) {
      magentaMotes.push({ idx: magentaMotes.length, baseX: bx, baseY: by, baseZ: bz, speed, phase });
    } else {
      cyanMotes.push({ idx: cyanMotes.length, baseX: bx, baseY: by, baseZ: bz, speed, phase });
    }
  }
  const cyanMotesInst = new THREE.InstancedMesh(moteGeo, moteMatCyan, cyanMotes.length);
  cyanMotesInst.frustumCulled = false;
  instancedMeshes.push(cyanMotesInst);
  for (const m of cyanMotes) {
    dummy.position.set(m.baseX, m.baseY, m.baseZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cyanMotesInst.setMatrixAt(m.idx, dummy.matrix);
  }
  cyanMotesInst.instanceMatrix.needsUpdate = true;
  dustGroup.add(cyanMotesInst);

  const magentaMotesInst = new THREE.InstancedMesh(moteGeo, moteMatMagenta, magentaMotes.length);
  magentaMotesInst.frustumCulled = false;
  instancedMeshes.push(magentaMotesInst);
  for (const m of magentaMotes) {
    dummy.position.set(m.baseX, m.baseY, m.baseZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    magentaMotesInst.setMatrixAt(m.idx, dummy.matrix);
  }
  magentaMotesInst.instanceMatrix.needsUpdate = true;
  dustGroup.add(magentaMotesInst);
  group.add(dustGroup);

  const updateMoteBatch = (inst: THREE.InstancedMesh, list: readonly DustMote[], elapsed: number): void => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    for (const d of list) {
      dummy.position.set(
        d.baseX + Math.cos(elapsed * 0.4 + d.phase) * 0.35,
        d.baseY + Math.sin(elapsed * d.speed + d.phase) * 0.45,
        d.baseZ
      );
      dummy.updateMatrix();
      inst.setMatrixAt(d.idx, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    setTheme: (theme: ArenaThemeConfig) => {
      materials.floorBase.color.setHex(theme.floorBaseHex);
      materials.floorAlt.color.setHex(theme.floorAltHex);
      materials.floorSeam.color.setHex(theme.floorSeamHex);
      materials.charcoalArmor.color.setHex(theme.structureHex);
      materials.skylineHull.color.setHex(theme.skylineHex);
      materials.skylineWindowMat.color.setHex(theme.skylineHex);
      materials.skylineWindowMat.emissive.setHex(theme.neonPrimaryHex);
      materials.hologramBarrierMat.color.setHex(theme.neonPrimaryHex);

      arenaNeonPrimaryMat.color.setHex(theme.neonPrimaryHex);
      arenaNeonPrimaryMat.emissive.setHex(theme.neonPrimaryHex);
      arenaNeonSecondaryMat.color.setHex(theme.neonSecondaryHex);
      arenaNeonSecondaryMat.emissive.setHex(theme.neonSecondaryHex);
      arenaGlowMat.color.setHex(theme.neonPrimaryHex);
      boostReadyMat.color.setHex(theme.neonPrimaryHex);
      chevronMat.color.setHex(theme.neonPrimaryHex);
      exitPortalMat.color.setHex(theme.neonPrimaryHex);

      searchlightMat.color.setHex(theme.accentHex);
      moteMatCyan.color.setHex(theme.neonPrimaryHex);
      moteMatMagenta.color.setHex(theme.neonSecondaryHex);
      magentaMotesInst.visible = theme.dustCount > 24;
      cyanMotesInst.visible = theme.dustCount > 12;
    },
    update: (
      elapsedSeconds: number,
      quality: GraphicsQuality,
      evolutionStage = 0,
      cityRestoration = 0
    ) => {
      const pulse = 1 + Math.sin(elapsedSeconds * 2.6) * 0.08;
      coreDisc.scale.set(pulse, 1, pulse);
      reactorGlow.scale.set(pulse * 1.06, pulse * 1.06, 1);
      innerRing.rotation.z = elapsedSeconds * 0.4;
      outerRing.rotation.z = -elapsedSeconds * 0.25;

      // 4-Stage City Recovery + Persistent City Restoration across cleared runs/stories
      const stageClamped = Math.max(0, Math.min(3, evolutionStage));
      const baseWindow =
        stageClamped === 0 ? 0.24 : stageClamped === 1 ? 0.62 : stageClamped === 2 ? 1.02 : 1.42;
      const baseSearchlight =
        stageClamped === 0 ? 0.02 : stageClamped === 1 ? 0.055 : stageClamped === 2 ? 0.12 : 0.18;
      const persistLift = Math.max(0, Math.min(1, cityRestoration)) * 0.35;
      materials.skylineWindowMat.emissiveIntensity = baseWindow + persistLift;
      searchlightMat.opacity = baseSearchlight + persistLift * 0.12;
      for (let i = 0; i < searchlights.length; i++) {
        const b = searchlights[i];
        if (b) {
          b.rotation.x = Math.sin(elapsedSeconds * 0.45 + i * 1.6) * 0.12;
        }
      }

      for (const cp of conduitPulses) {
        const t = (elapsedSeconds * 0.45 + cp.phase) % 1;
        const coord = (25.5 - t * 20.5) * cp.sign;
        if (cp.axis === 'z') {
          cp.mesh.position.set(0, 0.045, coord);
        } else {
          cp.mesh.position.set(coord, 0.045, 0);
        }
      }

      dustGroup.visible = quality === 'high';
      if (dustGroup.visible) {
        updateMoteBatch(cyanMotesInst, cyanMotes, elapsedSeconds);
        updateMoteBatch(magentaMotesInst, magentaMotes, elapsedSeconds);
      }
    },
    syncBoostPads: (pads: readonly BoostPad[], elapsedSeconds: number) => {
      for (let i = 0; i < boostPadVisuals.length; i++) {
        const vis = boostPadVisuals[i];
        const pad = pads[i];
        if (!vis) continue;
        if (!pad) {
          vis.group.visible = false;
          continue;
        }
        vis.group.visible = true;
        vis.group.position.set(pad.x, 0, pad.z);
        const ready = pad.cooldownTimer <= 0;
        vis.coreMesh.material = ready ? boostReadyMat : boostCooldownMat;
        vis.haloRing.visible = ready;
        vis.glowMesh.visible = ready;
        if (ready) {
          const s = 1 + Math.sin(elapsedSeconds * 5 + i) * 0.1;
          vis.coreMesh.rotation.y = elapsedSeconds * 1.8;
          vis.haloRing.rotation.z = -elapsedSeconds * 1.2;
          vis.glowMesh.scale.set(s, s, 1);
        }
      }
    },
    syncInteractables: (items: readonly ArenaInteractable[], elapsedSeconds: number) => {
      let bIdx = 0;
      let sIdx = 0;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (!item || !item.active) continue;
        if (item.kind === 'plasma_barrel') {
          const vis = barrelVisuals[bIdx++];
          if (!vis) continue;
          vis.grp.visible = true;
          vis.grp.position.set(item.x, 0, item.z);
          const pulse = 1 + Math.sin(elapsedSeconds * 6.5 + i) * 0.1;
          vis.ring.scale.set(pulse, pulse, 1);
        } else {
          const vis = supplyVisuals[sIdx++];
          if (!vis) continue;
          vis.grp.visible = true;
          vis.grp.position.set(item.x, 0, item.z);
          vis.crystal.rotation.y = elapsedSeconds * 2.4 + i;
          vis.crystal.position.y = 1.05 + Math.sin(elapsedSeconds * 3.5 + i) * 0.14;
          const s = 1 + Math.sin(elapsedSeconds * 5 + i) * 0.12;
          vis.ring.scale.set(s, s, 1);
        }
      }
      for (let i = bIdx; i < barrelVisuals.length; i++) {
        const vis = barrelVisuals[i];
        if (vis) vis.grp.visible = false;
      }
      for (let i = sIdx; i < supplyVisuals.length; i++) {
        const vis = supplyVisuals[i];
        if (vis) vis.grp.visible = false;
      }
    },
    syncArenaHazards: (arena: ArenaHazardState, elapsedSeconds: number) => {
      // Conduit hazard lanes
      for (let i = 0; i < conduitHazardMeshes.length; i++) {
        const mesh = conduitHazardMeshes[i];
        const lane = arena.conduitLanes[i];
        if (!mesh || !lane || lane.state === 'inactive' || lane.state === 'cooldown') {
          if (mesh) mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        mesh.material = lane.state === 'active' ? conduitActiveMat : conduitWarnMat;
        if (lane.axis === 'z') {
          mesh.position.set(0, 0.04, lane.offset);
          mesh.rotation.z = Math.PI / 2;
        } else {
          mesh.position.set(lane.offset, 0.04, 0);
          mesh.rotation.z = 0;
        }
      }

      // Sweeper laser(s)
      const sw = arena.sweeperLaser;
      for (let i = 0; i < sweeperMeshes.length; i++) {
        const mesh = sweeperMeshes[i];
        if (!mesh) continue;
        if (!sw.active || (i === 1 && !sw.dual)) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        mesh.material = sw.state === 'active' ? sweeperActiveMat : sweeperWarnMat;
        mesh.scale.set(sw.length, 1, sw.state === 'active' ? 1.0 : 0.45);
        mesh.rotation.y = -(sw.angle + (i === 1 ? Math.PI : 0));
      }

      // Overchargeable Pylons
      for (let i = 0; i < pylonVisuals.length; i++) {
        const pv = pylonVisuals[i];
        const p = arena.pylons[i];
        if (!pv || !p || !p.active) {
          if (pv) pv.grp.visible = false;
          continue;
        }
        pv.grp.visible = true;
        pv.grp.position.set(p.x, 0, p.z);
        const onCd = p.cooldownTimer > 0;
        pv.core.material = onCd ? materials.charcoalArmor : materials.cyanEmissive;
        pv.ring.visible = !onCd;
        const s = 1 + p.charge * 0.25 + Math.sin(elapsedSeconds * 4) * 0.04;
        pv.ring.scale.set(s, s, 1);
      }

      // 6 Permanent Tactical Cover Bunkers (1:1 scaled with physics AABBs)
      for (let i = 0; i < coverMeshes.length; i++) {
        const cm = coverMeshes[i];
        const cp = arena.coverPanels[i];
        if (!cm || !cp) continue;
        cm.visible = cp.raised;
        cm.position.set(cp.x, cp.raised ? 0 : -0.8, cp.z);
        cm.scale.set(cp.halfW, 1, cp.halfD);
      }

      // Vertical Launch Pad
      const lp = arena.launchPad;
      launchPadGrp.visible = lp.active;
      launchPadGrp.position.set(lp.x, 0, lp.z);
      if (lp.active) {
        const ready = lp.cooldownTimer <= 0;
        launchCore.material = ready ? materials.cyanEmissive : materials.charcoalArmor;
        launchGlow.visible = ready;
        if (ready) {
          launchCore.rotation.y = elapsedSeconds * 2.4;
          const s = 1 + Math.sin(elapsedSeconds * 6) * 0.14;
          launchGlow.scale.set(s, s, 1);
        }
      }

      // Phase 3 Danger Zone
      const dz = arena.dangerZone;
      if (dz.state === 'warning' || dz.state === 'active') {
        dangerZoneMesh.visible = true;
        dangerZoneMesh.position.set(dz.x, 0.05, dz.z);
        dangerZoneMesh.scale.set(dz.radius, dz.radius, 1);
        dangerZoneMesh.material = dz.state === 'active' ? dangerZoneActiveMat : dangerZoneWarnMat;
      } else {
        dangerZoneMesh.visible = false;
      }
    },
    syncGauntlet: (
      sectorPhase: SectorStagePhase,
      barricades: readonly CorridorBarricade[],
      elapsedSeconds: number
    ) => {
      const corridorOpen = sectorPhase === 'corridor_run';
      gate1Door.visible = !corridorOpen;
      gate1Door.position.y = corridorOpen ? -2.4 : 0;

      gate2Door.visible = !corridorOpen;
      gate2Door.position.y = corridorOpen ? -2.4 : 0;

      const exitOpen = sectorPhase === 'sector_exit';
      exitGateDoor.visible = !exitOpen;
      exitGateDoor.position.y = exitOpen ? -2.4 : 0;
      exitPortalGrp.visible = exitOpen;
      if (exitOpen) {
        portalArch.rotation.z = elapsedSeconds * 1.4;
        const pScale = 1 + Math.sin(elapsedSeconds * 5) * 0.08;
        portalPad.scale.set(pScale, pScale, 1);
      }

      const showChevrons = sectorPhase === 'corridor_run' || sectorPhase === 'sector_exit';
      if (showChevrons) {
        chevronMat.opacity = 0.55 + Math.sin(elapsedSeconds * 8) * 0.3;
      }
      for (let i = 0; i < chevronMeshes.length; i++) {
        const cm = chevronMeshes[i];
        if (!cm) continue;
        cm.visible = showChevrons;
        if (showChevrons) {
          const wave = 1 + Math.sin(elapsedSeconds * 6 - i * 0.9) * 0.14;
          cm.scale.set(wave, 1, wave);
        }
      }

      for (let i = 0; i < barricadeVisuals.length; i++) {
        const bv = barricadeVisuals[i];
        const b = barricades[i];
        if (!bv) continue;
        if (!b) {
          bv.visible = false;
          continue;
        }
        bv.visible = true;
        bv.position.set(b.x, 0, b.z);
        bv.scale.set(b.halfW, 1, b.halfD);
      }
    },
    dispose: () => {
      for (const inst of instancedMeshes) {
        inst.dispose();
      }
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of extraMaterials) {
        mat.dispose();
      }
    }
  };
}
