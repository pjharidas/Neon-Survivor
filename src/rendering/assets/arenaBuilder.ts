import * as THREE from 'three';
import { ARENA_CONFIG, SIMULATION_CONFIG } from '../../data/config';
import { PALETTE } from '../../data/palette';
import { SeededRng } from '../../core/rng';
import type { BoostPad, GraphicsQuality } from '../../core/types';
import type { MaterialBank } from '../materials';

export interface ArenaVisualHandle {
  group: THREE.Group;
  update: (elapsedSeconds: number, quality: GraphicsQuality) => void;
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
  glowMesh: THREE.Mesh;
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

  // Center reactor landmark (flush/low-relief octagonal pad, non-blocking)
  const reactorGroup = new THREE.Group();
  const padGeo = track(new THREE.CylinderGeometry(3.4, 3.7, 0.08, 8));
  const padMesh = new THREE.Mesh(padGeo, materials.charcoalArmor);
  padMesh.position.y = 0.04;
  padMesh.receiveShadow = true;
  reactorGroup.add(padMesh);

  const innerRingGeo = track(new THREE.RingGeometry(1.75, 2.15, 8));
  const innerRing = new THREE.Mesh(innerRingGeo, materials.cyanSoftEmissive);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.095;
  reactorGroup.add(innerRing);

  const coreDiscGeo = track(new THREE.CylinderGeometry(0.95, 1.1, 0.11, 8));
  const coreDisc = new THREE.Mesh(coreDiscGeo, materials.cyanEmissive);
  coreDisc.position.y = 0.06;
  reactorGroup.add(coreDisc);

  const reactorGlowGeo = track(new THREE.PlaneGeometry(7.2, 7.2));
  const reactorGlow = new THREE.Mesh(reactorGlowGeo, materials.glowCyanMat);
  reactorGlow.rotation.x = -Math.PI / 2;
  reactorGlow.position.y = 0.11;
  reactorGroup.add(reactorGlow);
  group.add(reactorGroup);

  // 4 Interactive Diagonal Boost Pads
  const boostPadVisuals: BoostPadVisual[] = [];
  const boostFrameGeo = track(new THREE.CylinderGeometry(1.35, 1.48, 0.07, 8));
  const boostCoreGeo = track(new THREE.CylinderGeometry(0.86, 0.94, 0.09, 6));
  const boostGlowGeo = track(new THREE.PlaneGeometry(3.6, 3.6));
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

    const glow = new THREE.Mesh(boostGlowGeo, materials.glowTealMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.09;
    padGrp.add(glow);

    group.add(padGrp);
    boostPadVisuals.push({ group: padGrp, coreMesh: core, glowMesh: glow });
  }

  // Continuous cyan safety perimeter curb + neon rail
  const curbGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 1.2, 0.55, 0.8));
  const railGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 0.6, 0.14, 0.24));
  const curbGeoV = track(new THREE.BoxGeometry(0.8, 0.55, ARENA_CONFIG.size + 1.2));
  const railGeoV = track(new THREE.BoxGeometry(0.24, 0.14, ARENA_CONFIG.size + 0.6));

  const half = ARENA_CONFIG.halfExtent + 0.15;
  const wallPositions: Array<{ geo: THREE.BufferGeometry; railGeo: THREE.BufferGeometry; x: number; z: number }> = [
    { geo: curbGeoH, railGeo: railGeoH, x: 0, z: -half },
    { geo: curbGeoH, railGeo: railGeoH, x: 0, z: half },
    { geo: curbGeoV, railGeo: railGeoV, x: -half, z: 0 },
    { geo: curbGeoV, railGeo: railGeoV, x: half, z: 0 }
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
  }

  // 4 Corner industrial pylons with restrained cyan/violet vertical strips + ground glow
  const pylonBodyGeo = track(new THREE.BoxGeometry(2.2, 4.4, 2.2));
  const pylonCapGeo = track(new THREE.CylinderGeometry(1.1, 1.5, 0.7, 4));
  const pylonStripGeo = track(new THREE.BoxGeometry(0.24, 3.2, 2.34));
  const cornerDist = ARENA_CONFIG.halfExtent + 0.4;

  const corners: Array<[number, number]> = [
    [-cornerDist, -cornerDist],
    [cornerDist, -cornerDist],
    [-cornerDist, cornerDist],
    [cornerDist, cornerDist]
  ];

  corners.forEach(([cx, cz], idx) => {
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
      idx % 2 === 0 ? materials.cyanEmissive : materials.violetEmissive
    );
    strip.position.y = 2.2;
    pylon.add(strip);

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

  // Distant low-poly cyberpunk skyline ring
  const rng = new SeededRng(42069);
  const towerGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const trimGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const buildingCount = 34;

  for (let i = 0; i < buildingCount; i++) {
    const angle = (i / buildingCount) * Math.PI * 2 + rng.range(-0.04, 0.04);
    const radius = rng.range(30, 44);
    const width = rng.range(3.2, 6.2);
    const depth = rng.range(3.2, 6.2);
    const height = rng.range(10, 26);

    const tower = new THREE.Mesh(towerGeo, materials.skylineHull);
    tower.scale.set(width, height, depth);
    tower.position.set(
      Math.cos(angle) * radius,
      height * 0.5 - 12,
      Math.sin(angle) * radius
    );
    group.add(tower);

    if (i % 2 === 0) {
      const matCycle =
        i % 6 === 0
          ? materials.magentaEmissive
          : i % 4 === 0
            ? materials.orangeEmissive
            : materials.cyanSoftEmissive;
      const trim = new THREE.Mesh(trimGeo, matCycle);
      trim.scale.set(width * 0.14, height * 0.65, depth + 0.12);
      trim.position.set(
        tower.position.x,
        tower.position.y + height * 0.1,
        tower.position.z
      );
      group.add(trim);
    }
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
    update: (elapsedSeconds: number, quality: GraphicsQuality) => {
      const pulse = 1 + Math.sin(elapsedSeconds * 2.6) * 0.08;
      coreDisc.scale.set(pulse, 1, pulse);
      reactorGlow.scale.set(pulse * 1.04, pulse * 1.04, 1);
      innerRing.rotation.z = elapsedSeconds * 0.35;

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
        vis.glowMesh.visible = ready;
        if (ready) {
          const s = 1 + Math.sin(elapsedSeconds * 5 + i) * 0.1;
          vis.coreMesh.rotation.y = elapsedSeconds * 1.8;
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
