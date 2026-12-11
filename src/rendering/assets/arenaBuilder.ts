import * as THREE from 'three';
import { ARENA_CONFIG } from '../../data/config';
import { SeededRng } from '../../core/rng';
import type { MaterialBank } from '../materials';

export interface ArenaVisualHandle {
  group: THREE.Group;
  update: (elapsedSeconds: number) => void;
  dispose: () => void;
}

export function buildNeonFoundryArena(materials: MaterialBank): ArenaVisualHandle {
  const group = new THREE.Group();
  group.name = 'NeonFoundryArena';
  const geometries: THREE.BufferGeometry[] = [];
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

  // Modular 10x10 grid of 4x4 graphite floor panels (creates crisp seam lines)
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
  group.add(reactorGroup);

  // Continuous cyan safety perimeter curb + neon rail
  const curbGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 1.2, 0.55, 0.8));
  const railGeoH = track(new THREE.BoxGeometry(ARENA_CONFIG.size + 0.6, 0.12, 0.22));
  const curbGeoV = track(new THREE.BoxGeometry(0.8, 0.55, ARENA_CONFIG.size + 1.2));
  const railGeoV = track(new THREE.BoxGeometry(0.22, 0.12, ARENA_CONFIG.size + 0.6));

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

  // 4 Corner industrial pylons with restrained cyan/violet vertical strips
  const pylonBodyGeo = track(new THREE.BoxGeometry(2.2, 4.4, 2.2));
  const pylonCapGeo = track(new THREE.CylinderGeometry(1.1, 1.5, 0.7, 4));
  const pylonStripGeo = track(new THREE.BoxGeometry(0.22, 3.2, 2.34));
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
  const gateBeaconGeo = track(new THREE.BoxGeometry(4.2, 0.26, 0.3));
  const chevronGeo = track(new THREE.BoxGeometry(2.6, 0.03, 0.38));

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

    // Subtle floor approach strip inside boundary
    const floorStrip = new THREE.Mesh(
      chevronGeo,
      g.isBossGate ? materials.orangeEmissive : materials.cyanSoftEmissive
    );
    floorStrip.position.set(0, 0.02, 2.2);
    gate.add(floorStrip);

    group.add(gate);
  }

  // Decorative perimeter industrial crates/vents outside walkable boundary (zero collision interference)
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

  // Distant low-poly cyberpunk skyline ring (non-explorable background depth)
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

    // Sparse vertical neon trim on alternating towers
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

  return {
    group,
    update: (elapsedSeconds: number) => {
      const pulse = 1 + Math.sin(elapsedSeconds * 2.6) * 0.08;
      coreDisc.scale.set(pulse, 1, pulse);
      innerRing.rotation.z = elapsedSeconds * 0.35;
    },
    dispose: () => {
      for (const geo of geometries) {
        geo.dispose();
      }
    }
  };
}
