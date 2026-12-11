import * as THREE from 'three';
import { ARENA_CONFIG, SIMULATION_CONFIG } from '../../data/config';
import { PALETTE } from '../../data/palette';
import { SeededRng } from '../../core/rng';
import type { BoostPad, GraphicsQuality } from '../../core/types';
import type { MaterialBank } from '../materials';

export interface ArenaVisualHandle {
  group: THREE.Group;
  update: (elapsedSeconds: number, quality: GraphicsQuality, evolutionStage?: number) => void;
  syncBoostPads: (pads: readonly BoostPad[], elapsedSeconds: number) => void;
  dispose: () => void;
}

interface DustMote {
  mesh: THREE.Mesh;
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
  const track = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };

  // Sub-deck base slab
  const baseGeo = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 4, 2.0, ARENA_CONFIG.size + 4));
  const baseSlab = new THREE.Mesh(baseGeo, materials.floorSeam);
  baseSlab.position.set(0, -1.05, 0);
  baseSlab.receiveShadow = true;
  group.add(baseSlab);

  // Modular 10x10 grid of 4x4 textured graphite floor panels
  const tileGeo = track(new THREE.BoxGeometry(3.84, 0.14, 3.84));
  const tileCountPerAxis = 10;
  const tileSpacing = 4.0;
  const startCoord = -((tileCountPerAxis - 1) * tileSpacing) / 2;

  for (let gx = 0; gx < tileCountPerAxis; gx++) {
    for (let gz = 0; gz < tileCountPerAxis; gz++) {
      const isChecker = (gx + gz) % 2 === 0;
      const tile = new THREE.Mesh(tileGeo, isChecker ? materials.floorBase : materials.floorAlt);
      tile.position.set(startCoord + gx * tileSpacing, -0.07, startCoord + gz * tileSpacing);
      tile.receiveShadow = true;
      group.add(tile);
    }
  }

  // Cardinal glowing conduit guide strips radiating from center reactor
  const laneGeo = track(new THREE.BoxGeometry(0.18, 0.02, 11.2));
  const laneOffsets: Array<{ x: number; z: number; rotY: number; isBoss: boolean }> = [
    { x: 0, z: -10.5, rotY: 0, isBoss: true },
    { x: 0, z: 10.5, rotY: 0, isBoss: false },
    { x: -10.5, z: 0, rotY: Math.PI / 2, isBoss: false },
    { x: 10.5, z: 0, rotY: Math.PI / 2, isBoss: false }
  ];
  for (const lane of laneOffsets) {
    const strip = new THREE.Mesh(
      laneGeo,
      lane.isBoss ? materials.orangeEmissive : materials.cyanSoftEmissive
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
      pc.boss ? materials.orangeEmissive : materials.cyanEmissive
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
  const outerRing = new THREE.Mesh(outerRingGeo, materials.cyanEmissive);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.092;
  reactorGroup.add(outerRing);

  const innerRingGeo = track(new THREE.RingGeometry(1.75, 2.15, 8));
  const innerRing = new THREE.Mesh(innerRingGeo, materials.cyanSoftEmissive);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.096;
  reactorGroup.add(innerRing);

  // 8 radial cooling vent spokes on the octagonal reactor pad
  const spokeGeo = track(new THREE.BoxGeometry(0.14, 0.03, 1.3));
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, materials.cyanSoftEmissive);
    spoke.position.set(Math.sin(angle) * 2.55, 0.085, Math.cos(angle) * 2.55);
    spoke.rotation.y = angle;
    reactorGroup.add(spoke);
  }

  const coreDiscGeo = track(new THREE.CylinderGeometry(0.95, 1.1, 0.11, 8));
  const coreDisc = new THREE.Mesh(coreDiscGeo, materials.cyanEmissive);
  coreDisc.position.y = 0.06;
  reactorGroup.add(coreDisc);

  const reactorGlowGeo = track(new THREE.PlaneGeometry(8.2, 8.2));
  const reactorGlow = new THREE.Mesh(reactorGlowGeo, materials.glowCyanMat);
  reactorGlow.rotation.x = -Math.PI / 2;
  reactorGlow.position.y = 0.11;
  reactorGroup.add(reactorGlow);
  group.add(reactorGroup);

  // 4 Interactive Diagonal Boost Pads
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

  for (const [bx, bz] of SIMULATION_CONFIG.boostPadPositions) {
    const padGrp = new THREE.Group();
    padGrp.position.set(bx, 0, bz);

    const frame = new THREE.Mesh(boostFrameGeo, materials.darkArmor);
    frame.position.y = 0.035;
    padGrp.add(frame);

    const core = new THREE.Mesh(boostCoreGeo, boostReadyMat);
    core.position.y = 0.05;
    padGrp.add(core);

    const haloRing = new THREE.Mesh(boostHaloGeo, materials.cyanEmissive);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.08;
    padGrp.add(haloRing);

    const glow = new THREE.Mesh(boostGlowGeo, materials.glowTealMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.09;
    padGrp.add(glow);

    group.add(padGrp);
    boostPadVisuals.push({ group: padGrp, coreMesh: core, haloRing, glowMesh: glow });
  }

  // Continuous cyan safety perimeter curb + neon rail + holographic energy barrier
  const curbGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 1.2, 0.55, 0.8));
  const railGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 0.6, 0.14, 0.24));
  const barrierGeoH = track(new THREE.PlaneGeometry(ARENA_CONFIG.size + 0.4, 0.52));
  const curbGeoV = track(new THREE.BoxGeometry(0.8, 0.55, ARENA_CONFIG.size + 1.2));
  const railGeoV = track(new THREE.BoxGeometry(0.24, 0.14, ARENA_CONFIG.size + 0.6));
  const barrierGeoV = track(new THREE.PlaneGeometry(ARENA_CONFIG.size + 0.4, 0.52));

  const half = ARENA_CONFIG.halfExtent + 0.15;
  const wallPositions: Array<{
    geo: THREE.BufferGeometry;
    railGeo: THREE.BufferGeometry;
    barrierGeo: THREE.BufferGeometry;
    barrierRotY: number;
    x: number;
    z: number;
  }> = [
    { geo: curbGeoH, railGeo: railGeoH, barrierGeo: barrierGeoH, barrierRotY: 0, x: 0, z: -half },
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

    const rail = new THREE.Mesh(w.railGeo, materials.cyanEmissive);
    rail.position.set(w.x, 0.58, w.z);
    group.add(rail);

    const barrier = new THREE.Mesh(w.barrierGeo, materials.hologramBarrierMat);
    barrier.position.set(w.x, 0.9, w.z);
    barrier.rotation.y = w.barrierRotY;
    group.add(barrier);
  }

  // 4 Corner industrial pylons with restrained cyan/violet vertical strips, crowns & ground glows
  const pylonBodyGeo = track(new THREE.BoxGeometry(2.2, 4.4, 2.2));
  const pylonCapGeo = track(new THREE.CylinderGeometry(1.1, 1.5, 0.7, 4));
  const pylonStripGeo = track(new THREE.BoxGeometry(0.24, 3.2, 2.34));
  const pylonCrownGeo = track(new THREE.TorusGeometry(1.35, 0.08, 4, 8));
  const pylonGlowGeo = track(new THREE.PlaneGeometry(6.5, 6.5));
  const cornerDist = ARENA_CONFIG.halfExtent + 0.4;

  const corners: Array<[number, number]> = [
    [-cornerDist, -cornerDist],
    [cornerDist, -cornerDist],
    [-cornerDist, cornerDist],
    [cornerDist, cornerDist]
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
      isCyan ? materials.cyanEmissive : materials.violetEmissive
    );
    strip.position.y = 2.2;
    pylon.add(strip);

    const crown = new THREE.Mesh(
      pylonCrownGeo,
      isCyan ? materials.cyanEmissive : materials.violetEmissive
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 4.42;
    pylon.add(crown);

    const pGlow = new THREE.Mesh(
      pylonGlowGeo,
      isCyan ? materials.glowCyanMat : materials.glowVioletMat
    );
    pGlow.rotation.x = -Math.PI / 2;
    pGlow.position.y = 0.08;
    pylon.add(pGlow);

    group.add(pylon);
  });

  // 4 Cardinal edge machinery gates (North reserved for Reactor Warden boss)
  const gateHousingGeo = track(new THREE.BoxGeometry(6.8, 1.9, 1.8));
  const gateBeaconGeo = track(new THREE.BoxGeometry(4.2, 0.28, 0.34));
  const chevronGeo = track(new THREE.BoxGeometry(2.6, 0.03, 0.42));

  const gates: Array<{ x: number; z: number; rotY: number; isBossGate: boolean }> = [
    { x: 0, z: -(ARENA_CONFIG.halfExtent + 1.05), rotY: 0, isBossGate: true },
    { x: 0, z: ARENA_CONFIG.halfExtent + 1.05, rotY: Math.PI, isBossGate: false },
    { x: -(ARENA_CONFIG.halfExtent + 1.05), z: 0, rotY: Math.PI / 2, isBossGate: false },
    { x: ARENA_CONFIG.halfExtent + 1.05, z: 0, rotY: -Math.PI / 2, isBossGate: false }
  ];

  for (const g of gates) {
    const gate = new THREE.Group();
    gate.position.set(g.x, 0, g.z);
    gate.rotation.y = g.rotY;

    const housing = new THREE.Mesh(gateHousingGeo, materials.darkArmor);
    housing.position.y = 0.95;
    gate.add(housing);

    const beacon = new THREE.Mesh(
      gateBeaconGeo,
      g.isBossGate ? materials.orangeEmissive : materials.magentaEmissive
    );
    beacon.position.set(0, 1.55, 0.85);
    gate.add(beacon);

    const floorStrip = new THREE.Mesh(
      chevronGeo,
      g.isBossGate ? materials.orangeEmissive : materials.cyanSoftEmissive
    );
    floorStrip.position.set(0, 0.02, 2.2);
    gate.add(floorStrip);

    group.add(gate);
  }

  // Decorative perimeter industrial vents outside walkable boundary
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
  for (const [vx, vz] of ventPositions) {
    const vent = new THREE.Mesh(ventGeo, materials.charcoalArmor);
    vent.position.set(vx, 0.5, vz);
    group.add(vent);
  }

  // Distant low-poly cyberpunk skyline ring with glowing windows & antenna spires
  const rng = new SeededRng(42069);
  const towerGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const trimGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const crownGeo = track(new THREE.BoxGeometry(0.68, 0.14, 0.68));
  const spireGeo = track(new THREE.CylinderGeometry(0.05, 0.12, 3.2, 4));
  const buildingCount = 34;

  for (let i = 0; i < buildingCount; i++) {
    const angle = (i / buildingCount) * Math.PI * 2 + rng.range(-0.04, 0.04);
    const radius = rng.range(30, 44);
    const width = rng.range(3.2, 6.2);
    const depth = rng.range(3.2, 6.2);
    const height = rng.range(10, 26);

    const tower = new THREE.Mesh(towerGeo, materials.skylineWindowMat);
    tower.scale.set(width, height, depth);
    tower.position.set(
      Math.cos(angle) * radius,
      height * 0.5 - 12,
      Math.sin(angle) * radius
    );
    group.add(tower);

    const matCycle =
      i % 6 === 0
        ? materials.magentaEmissive
        : i % 4 === 0
          ? materials.orangeEmissive
          : materials.cyanSoftEmissive;

    if (i % 2 === 0) {
      const trim = new THREE.Mesh(trimGeo, matCycle);
      trim.scale.set(width * 0.14, height * 0.65, depth + 0.14);
      trim.position.set(
        tower.position.x,
        tower.position.y + height * 0.1,
        tower.position.z
      );
      group.add(trim);
    }

    if (i % 3 === 0) {
      const topY = tower.position.y + height * 0.5;
      const crown = new THREE.Mesh(crownGeo, materials.skylineHull);
      crown.scale.set(width, 1, depth);
      crown.position.set(tower.position.x, topY + 0.35, tower.position.z);
      group.add(crown);

      const spire = new THREE.Mesh(spireGeo, matCycle);
      spire.position.set(tower.position.x, topY + 2.0, tower.position.z);
      group.add(spire);
    }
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
    [-34, -28, 0.08],
    [34, -26, -0.09],
    [-36, 22, 0.07],
    [36, 24, -0.07]
  ];
  for (const [sx, sz, tilt] of slCoords) {
    const beam = new THREE.Mesh(searchlightGeo, searchlightMat);
    beam.position.set(sx, 6, sz);
    beam.rotation.z = tilt;
    group.add(beam);
    searchlights.push(beam);
  }

  // 32 Subtle drifting neon dust motes (high quality mode)
  const moteGeo = track(new THREE.OctahedronGeometry(0.08, 0));
  const moteMatCyan = new THREE.MeshBasicMaterial({
    color: PALETTE.primaryCyan,
    transparent: true,
    opacity: 0.42
  });
  const moteMatMagenta = new THREE.MeshBasicMaterial({
    color: PALETTE.secondaryMagenta,
    transparent: true,
    opacity: 0.36
  });
  extraMaterials.push(moteMatCyan, moteMatMagenta);
  const motes: DustMote[] = [];
  const dustGroup = new THREE.Group();
  for (let i = 0; i < 32; i++) {
    const m = new THREE.Mesh(moteGeo, i % 3 === 0 ? moteMatMagenta : moteMatCyan);
    const bx = rng.range(-18, 18);
    const by = rng.range(0.8, 5.2);
    const bz = rng.range(-18, 18);
    m.position.set(bx, by, bz);
    dustGroup.add(m);
    motes.push({
      mesh: m,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      speed: rng.range(0.5, 1.3),
      phase: rng.range(0, Math.PI * 2)
    });
  }
  group.add(dustGroup);

  return {
    group,
    update: (elapsedSeconds: number, quality: GraphicsQuality, evolutionStage = 0) => {
      const pulse = 1 + Math.sin(elapsedSeconds * 2.6) * 0.08;
      coreDisc.scale.set(pulse, 1, pulse);
      reactorGlow.scale.set(pulse * 1.06, pulse * 1.06, 1);
      innerRing.rotation.z = elapsedSeconds * 0.4;
      outerRing.rotation.z = -elapsedSeconds * 0.25;

      // Environmental storytelling: Sector 9 skyline power recovers as Kai evolves
      const recovery = Math.max(0, Math.min(3, evolutionStage)) / 3;
      materials.skylineWindowMat.emissiveIntensity = 0.62 + recovery * 0.78;
      searchlightMat.opacity = 0.03 + recovery * 0.14;
      for (let i = 0; i < searchlights.length; i++) {
        const b = searchlights[i];
        if (b) {
          b.rotation.x = Math.sin(elapsedSeconds * 0.45 + i * 1.6) * 0.12;
        }
      }

      for (const cp of conduitPulses) {
        const t = (elapsedSeconds * 0.45 + cp.phase) % 1;
        const coord = (16.0 - t * 11.2) * cp.sign;
        if (cp.axis === 'z') {
          cp.mesh.position.set(0, 0.045, coord);
        } else {
          cp.mesh.position.set(coord, 0.045, 0);
        }
      }

      dustGroup.visible = quality === 'high';
      if (dustGroup.visible) {
        for (const d of motes) {
          d.mesh.position.y = d.baseY + Math.sin(elapsedSeconds * d.speed + d.phase) * 0.45;
          d.mesh.position.x = d.baseX + Math.cos(elapsedSeconds * 0.4 + d.phase) * 0.35;
        }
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
    dispose: () => {
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of extraMaterials) {
        mat.dispose();
      }
    }
  };
}
