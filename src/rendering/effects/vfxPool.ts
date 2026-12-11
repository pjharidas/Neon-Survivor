import * as THREE from 'three';
import { PALETTE } from '../../data/palette';
import type {
  ArenaPickup,
  BossEntity,
  EnemyEntity,
  GraphicsQuality,
  MineEntity,
  PlayerState,
  ProjectileEntity,
  SimEvent,
  VolatileExplosion,
  WeaponLoadoutState
} from '../../core/types';
import type { MaterialBank } from '../materials';
import { BOSS_CONFIG } from '../../data/enemies';

interface ParticleSlot {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface RingSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface BeamSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
}

interface FlashSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface GhostSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
}

interface ChainArcSlot {
  line: THREE.Line;
  geo: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
}

export class VfxPool {
  public readonly group = new THREE.Group();

  private readonly pulseBoltGeo: THREE.BufferGeometry;
  private readonly enemyBoltGeo: THREE.BufferGeometry;
  private readonly orbitBladeGeo: THREE.BufferGeometry;
  private readonly orbitDiscHubGeo: THREE.BufferGeometry;
  private readonly orbitDiscSawGeo: THREE.BufferGeometry;
  private readonly shardGeo: THREE.BufferGeometry;
  private readonly ringGeo: THREE.BufferGeometry;
  private readonly telegraphCircleGeo: THREE.BufferGeometry;
  private readonly telegraphLaneGeo: THREE.BufferGeometry;
  private readonly pickupCoreGeo: THREE.BufferGeometry;
  private readonly pickupRingGeo: THREE.BufferGeometry;
  private readonly haloPlaneGeo: THREE.BufferGeometry;
  private readonly ghostGeo: THREE.BufferGeometry;

  private readonly pulseBoltMat: THREE.MeshBasicMaterial;
  private readonly shotgunBoltMat: THREE.MeshBasicMaterial;
  private readonly smgBoltMat: THREE.MeshBasicMaterial;
  private readonly railBoltMat: THREE.MeshBasicMaterial;
  private readonly enemyBoltMat: THREE.MeshBasicMaterial;
  private readonly orbitBladeMat: THREE.MeshBasicMaterial;
  private readonly orbitGuideMat: THREE.MeshBasicMaterial;
  private readonly cyanShardMat: THREE.MeshBasicMaterial;
  private readonly magentaShardMat: THREE.MeshBasicMaterial;
  private readonly orangeShardMat: THREE.MeshBasicMaterial;
  private readonly repairPickupMat: THREE.MeshBasicMaterial;
  private readonly magnetPickupMat: THREE.MeshBasicMaterial;
  private readonly overdrivePickupMat: THREE.MeshBasicMaterial;
  private readonly groundPulseMat: THREE.MeshBasicMaterial;
  private readonly chargeLaneMat: THREE.MeshBasicMaterial;
  private readonly volleyLineMat: THREE.LineBasicMaterial;
  private readonly shieldAuraMat: THREE.MeshBasicMaterial;
  private readonly overdriveAuraMat: THREE.MeshBasicMaterial;

  private readonly playerBolts: THREE.Mesh[] = [];
  private readonly enemyBolts: THREE.Mesh[] = [];
  private readonly orbitBlades: THREE.Group[] = [];
  private readonly orbitGuideRing: THREE.Mesh;
  private readonly playerShieldRing: THREE.Mesh;
  private readonly playerOverdriveRing: THREE.Mesh;
  private readonly pickupVisuals = new Map<number, THREE.Group>();
  private readonly particles: ParticleSlot[] = [];
  private readonly rings: RingSlot[] = [];

  private readonly bossGroundWarning: THREE.Mesh;
  private readonly bossChargeLane: THREE.Mesh;
  private readonly bossVolleyLines: THREE.Line[] = [];
  private readonly bossSweeperMesh: THREE.Mesh;
  private readonly bossEnergyWallMesh: THREE.Mesh;
  private readonly bossHammerConeGeo: THREE.BufferGeometry;
  private readonly bossHammerConeMesh: THREE.Mesh;
  private readonly bossSafeRingMesh: THREE.Mesh;
  private readonly bossScrapMarkers: THREE.Mesh[] = [];
  private readonly bossAnchorGeo: THREE.BufferGeometry;
  private readonly bossAnchorMeshes: THREE.Mesh[] = [];
  private readonly chainArcs: ChainArcSlot[] = [];
  private readonly mineGeo: THREE.BufferGeometry;
  private readonly mineMeshes: Array<{ grp: THREE.Group; ring: THREE.Mesh }> = [];
  private readonly skyLanceSightGeo: THREE.BufferGeometry;
  private readonly skyLanceSightMat: THREE.LineBasicMaterial;
  private readonly skyLanceSightLine: THREE.Line;
  private readonly skyLanceBeamGeo: THREE.BufferGeometry;
  private readonly beams: BeamSlot[] = [];
  private readonly flashes: FlashSlot[] = [];
  private readonly ghosts: GhostSlot[] = [];
  private readonly ghostTimer = { acc: 0 };
  private readonly materials: MaterialBank;
  private readonly volatileVisuals = new Map<
    number,
    { group: THREE.Group; outerRing: THREE.Mesh; fillDisc: THREE.Mesh; fillMat: THREE.MeshBasicMaterial }
  >();
  private readonly aliveVolatileIds = new Set<number>();
  private readonly alivePickupIds = new Set<number>();
  private readonly sprintTrailTimer = { acc: 0 };

  private quality: GraphicsQuality = 'high';

  public constructor(materials: MaterialBank) {
    this.materials = materials;
    this.pulseBoltGeo = new THREE.CylinderGeometry(0.036, 0.058, 1.85, 6);
    this.pulseBoltGeo.rotateX(Math.PI / 2);
    this.enemyBoltGeo = new THREE.OctahedronGeometry(0.26, 0);
    this.orbitBladeGeo = new THREE.RingGeometry(0.3, 0.56, 8);
    this.orbitDiscHubGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.08, 8);
    this.orbitDiscSawGeo = new THREE.TorusGeometry(0.42, 0.055, 4, 8);
    this.shardGeo = new THREE.TetrahedronGeometry(0.18, 0);
    this.ringGeo = new THREE.RingGeometry(0.82, 1.0, 24);
    this.telegraphCircleGeo = new THREE.CircleGeometry(1, 28);
    this.telegraphLaneGeo = new THREE.PlaneGeometry(1, 1);
    this.pickupCoreGeo = new THREE.OctahedronGeometry(0.38, 0);
    this.pickupRingGeo = new THREE.RingGeometry(0.58, 0.72, 16);
    this.haloPlaneGeo = new THREE.PlaneGeometry(1, 1);
    this.ghostGeo = new THREE.ConeGeometry(0.34, 1.35, 6);

    this.pulseBoltMat = new THREE.MeshBasicMaterial({ color: PALETTE.primaryCyan });
    this.shotgunBoltMat = new THREE.MeshBasicMaterial({ color: PALETTE.dangerOrange });
    this.smgBoltMat = new THREE.MeshBasicMaterial({ color: PALETTE.secondaryMagenta });
    this.railBoltMat = new THREE.MeshBasicMaterial({ color: 0xc4b5fd });
    this.enemyBoltMat = new THREE.MeshBasicMaterial({ color: PALETTE.dangerOrange });
    this.orbitBladeMat = new THREE.MeshBasicMaterial({ color: PALETTE.primaryCyan });
    this.orbitGuideMat = new THREE.MeshBasicMaterial({
      color: PALETTE.primaryCyan,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.cyanShardMat = new THREE.MeshBasicMaterial({ color: PALETTE.primaryCyan });
    this.magentaShardMat = new THREE.MeshBasicMaterial({ color: PALETTE.secondaryMagenta });
    this.orangeShardMat = new THREE.MeshBasicMaterial({ color: PALETTE.dangerOrange });

    this.repairPickupMat = new THREE.MeshBasicMaterial({ color: 0x34f59a });
    this.magnetPickupMat = new THREE.MeshBasicMaterial({ color: PALETTE.xpTeal });
    this.overdrivePickupMat = new THREE.MeshBasicMaterial({ color: PALETTE.secondaryMagenta });

    this.groundPulseMat = new THREE.MeshBasicMaterial({
      color: PALETTE.criticalRed,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.chargeLaneMat = new THREE.MeshBasicMaterial({
      color: PALETTE.dangerOrange,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.volleyLineMat = new THREE.LineBasicMaterial({
      color: PALETTE.dangerOrange,
      transparent: true,
      opacity: 0.8
    });
    this.shieldAuraMat = new THREE.MeshBasicMaterial({
      color: PALETTE.primaryCyan,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.overdriveAuraMat = new THREE.MeshBasicMaterial({
      color: PALETTE.secondaryMagenta,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    for (let i = 0; i < 72; i++) {
      const m = new THREE.Mesh(this.pulseBoltGeo, this.pulseBoltMat);
      const halo = new THREE.Mesh(this.haloPlaneGeo, this.materials.glowCyanMat);
      halo.rotation.x = -Math.PI / 2;
      halo.scale.set(1.5, 2.4, 1);
      m.add(halo);
      m.visible = false;
      this.group.add(m);
      this.playerBolts.push(m);
    }

    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(this.enemyBoltGeo, this.enemyBoltMat);
      const halo = new THREE.Mesh(this.haloPlaneGeo, this.materials.glowOrangeMat);
      halo.rotation.x = -Math.PI / 2;
      halo.scale.set(1.65, 1.65, 1);
      m.add(halo);
      m.visible = false;
      this.group.add(m);
      this.enemyBolts.push(m);
    }

    for (let i = 0; i < 6; i++) {
      const discGrp = new THREE.Group();
      const hub = new THREE.Mesh(this.orbitDiscHubGeo, this.materials.charcoalArmor);
      const blade = new THREE.Mesh(this.orbitBladeGeo, this.orbitBladeMat);
      blade.rotation.x = -Math.PI / 2;
      const sawTooth = new THREE.Mesh(this.orbitDiscSawGeo, this.orbitBladeMat);
      sawTooth.rotation.x = Math.PI / 2;
      const halo = new THREE.Mesh(this.haloPlaneGeo, this.materials.glowCyanMat);
      halo.rotation.x = -Math.PI / 2;
      halo.scale.set(1.9, 1.9, 1);
      discGrp.add(hub, blade, sawTooth, halo);
      discGrp.visible = false;
      this.group.add(discGrp);
      this.orbitBlades.push(discGrp);
    }

    this.orbitGuideRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 32),
      this.orbitGuideMat
    );
    this.orbitGuideRing.rotation.x = -Math.PI / 2;
    this.orbitGuideRing.position.y = 0.08;
    this.orbitGuideRing.visible = false;
    this.group.add(this.orbitGuideRing);

    this.playerShieldRing = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.9, 24),
      this.shieldAuraMat
    );
    this.playerShieldRing.rotation.x = -Math.PI / 2;
    this.playerShieldRing.position.y = 0.14;
    this.playerShieldRing.visible = false;
    this.group.add(this.playerShieldRing);

    this.playerOverdriveRing = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.22, 24),
      this.overdriveAuraMat
    );
    this.playerOverdriveRing.rotation.x = -Math.PI / 2;
    this.playerOverdriveRing.position.y = 0.11;
    this.playerOverdriveRing.visible = false;
    this.group.add(this.playerOverdriveRing);

    for (let i = 0; i < 140; i++) {
      const mat =
        i % 3 === 0
          ? this.cyanShardMat
          : i % 3 === 1
            ? this.magentaShardMat
            : this.orangeShardMat;
      const m = new THREE.Mesh(this.shardGeo, mat);
      m.visible = false;
      this.group.add(m);
      this.particles.push({
        mesh: m,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.3,
        baseScale: 1
      });
    }

    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: PALETTE.primaryCyan,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const m = new THREE.Mesh(this.ringGeo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.12;
      m.visible = false;
      this.group.add(m);
      this.rings.push({
        mesh: m,
        material: mat,
        active: false,
        life: 0,
        maxLife: 0.3,
        startScale: 0.5,
        endScale: 3.0
      });
    }

    this.bossGroundWarning = new THREE.Mesh(this.telegraphCircleGeo, this.groundPulseMat);
    this.bossGroundWarning.rotation.x = -Math.PI / 2;
    this.bossGroundWarning.position.y = 0.08;
    this.bossGroundWarning.visible = false;
    this.group.add(this.bossGroundWarning);

    this.bossChargeLane = new THREE.Mesh(this.telegraphLaneGeo, this.chargeLaneMat);
    this.bossChargeLane.rotation.x = -Math.PI / 2;
    this.bossChargeLane.position.y = 0.08;
    this.bossChargeLane.visible = false;
    this.group.add(this.bossChargeLane);

    for (let i = 0; i < BOSS_CONFIG.volley.projectileCount; i++) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.7, 0),
        new THREE.Vector3(0, 0.7, 9)
      ]);
      const line = new THREE.Line(lineGeo, this.volleyLineMat);
      line.visible = false;
      this.group.add(line);
      this.bossVolleyLines.push(line);
    }

    this.skyLanceSightGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.0, 0),
      new THREE.Vector3(0, 3.8, -10)
    ]);
    this.skyLanceSightMat = new THREE.LineBasicMaterial({
      color: PALETTE.primaryCyan,
      transparent: true,
      opacity: 0.55
    });
    this.skyLanceSightLine = new THREE.Line(this.skyLanceSightGeo, this.skyLanceSightMat);
    this.skyLanceSightLine.visible = false;
    this.group.add(this.skyLanceSightLine);

    this.skyLanceBeamGeo = new THREE.CylinderGeometry(0.18, 0.28, 1, 6);
    this.skyLanceBeamGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: PALETTE.primaryCyan,
        transparent: true,
        opacity: 0.95
      });
      const beamMesh = new THREE.Mesh(this.skyLanceBeamGeo, beamMat);
      beamMesh.visible = false;
      this.group.add(beamMesh);
      this.beams.push({
        mesh: beamMesh,
        material: beamMat,
        active: false,
        life: 0,
        maxLife: 0.22
      });
    }

    const glowMap = this.materials.glowCyanMat.map;
    for (let i = 0; i < 16; i++) {
      const flashMat = new THREE.MeshBasicMaterial({
        color: PALETTE.primaryCyan,
        map: glowMap,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const flashMesh = new THREE.Mesh(this.haloPlaneGeo, flashMat);
      flashMesh.rotation.x = -Math.PI / 2;
      flashMesh.visible = false;
      this.group.add(flashMesh);
      this.flashes.push({
        mesh: flashMesh,
        material: flashMat,
        active: false,
        life: 0,
        maxLife: 0.2,
        startScale: 1,
        endScale: 3
      });
    }

    for (let i = 0; i < 8; i++) {
      const ghostMat = new THREE.MeshBasicMaterial({
        color: PALETTE.primaryCyan,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ghostMesh = new THREE.Mesh(this.ghostGeo, ghostMat);
      ghostMesh.visible = false;
      this.group.add(ghostMesh);
      this.ghosts.push({
        mesh: ghostMesh,
        material: ghostMat,
        active: false,
        life: 0,
        maxLife: 0.24
      });
    }

    // Expanded Boss & Mini-boss Telegraph Props (sweeper, energy wall, hammer cone, scrap zones, safe ring, 4 anchors)
    const sweepGeo = new THREE.BoxGeometry(1, 0.14, 0.28);
    sweepGeo.translate(0.5, 0, 0);
    this.bossSweeperMesh = new THREE.Mesh(sweepGeo, this.chargeLaneMat);
    this.bossSweeperMesh.position.y = 0.56;
    this.bossSweeperMesh.visible = false;
    this.group.add(this.bossSweeperMesh);

    this.bossEnergyWallMesh = new THREE.Mesh(
      new THREE.BoxGeometry(17, 1.4, 0.35),
      this.groundPulseMat
    );
    this.bossEnergyWallMesh.position.y = 0.72;
    this.bossEnergyWallMesh.visible = false;
    this.group.add(this.bossEnergyWallMesh);

    this.bossHammerConeGeo = new THREE.CircleGeometry(1, 16, Math.PI / 2 - 1.22, 2.44);
    this.bossHammerConeMesh = new THREE.Mesh(this.bossHammerConeGeo, this.groundPulseMat);
    this.bossHammerConeMesh.rotation.x = -Math.PI / 2;
    this.bossHammerConeMesh.position.y = 0.08;
    this.bossHammerConeMesh.visible = false;
    this.group.add(this.bossHammerConeMesh);

    this.bossSafeRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(5.1, 5.45, 28),
      this.orbitGuideMat
    );
    this.bossSafeRingMesh.rotation.x = -Math.PI / 2;
    this.bossSafeRingMesh.position.y = 0.1;
    this.bossSafeRingMesh.visible = false;
    this.group.add(this.bossSafeRingMesh);

    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(this.telegraphCircleGeo, this.groundPulseMat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.08;
      m.visible = false;
      this.group.add(m);
      this.bossScrapMarkers.push(m);
    }

    this.bossAnchorGeo = new THREE.CylinderGeometry(0.42, 0.55, 1.5, 6);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(this.bossAnchorGeo, this.materials.cyanEmissive);
      m.position.y = 0.75;
      m.visible = false;
      this.group.add(m);
      this.bossAnchorMeshes.push(m);
    }

    // Chain Reactor Lightning Arc Pool
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
      const material = new THREE.LineBasicMaterial({
        color: PALETTE.primaryCyan,
        transparent: true,
        opacity: 0.95
      });
      const line = new THREE.Line(geo, material);
      line.visible = false;
      this.group.add(line);
      this.chainArcs.push({ line, geo, material, active: false, life: 0, maxLife: 0.18 });
    }

    // Pooled Mine Visuals (max 8 active)
    this.mineGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.24, 6);
    for (let i = 0; i < 8; i++) {
      const grp = new THREE.Group();
      grp.visible = false;
      const body = new THREE.Mesh(this.mineGeo, this.materials.orangeEmissive);
      body.position.y = 0.14;
      const ring = new THREE.Mesh(this.ringGeo, this.groundPulseMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      grp.add(body, ring);
      this.group.add(grp);
      this.mineMeshes.push({ grp, ring });
    }
  }

  public setQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    const showHalos = quality === 'high';
    for (const m of this.playerBolts) {
      const halo = m.children[0];
      if (halo) halo.visible = showHalos;
    }
    for (const m of this.enemyBolts) {
      const halo = m.children[0];
      if (halo) halo.visible = showHalos;
    }
    for (const m of this.orbitBlades) {
      const halo = m.children[0];
      if (halo) halo.visible = showHalos;
    }
  }

  public clearAll(): void {
    for (const m of this.playerBolts) m.visible = false;
    for (const m of this.enemyBolts) m.visible = false;
    for (const m of this.orbitBlades) m.visible = false;
    this.orbitGuideRing.visible = false;
    this.playerShieldRing.visible = false;
    this.playerOverdriveRing.visible = false;
    for (const [, grp] of this.pickupVisuals) {
      this.group.remove(grp);
    }
    this.pickupVisuals.clear();
    for (const [, vis] of this.volatileVisuals) {
      this.group.remove(vis.group);
      vis.fillMat.dispose();
    }
    this.volatileVisuals.clear();
    for (const p of this.particles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const r of this.rings) {
      r.active = false;
      r.mesh.visible = false;
    }
    this.bossGroundWarning.visible = false;
    this.bossChargeLane.visible = false;
    for (const l of this.bossVolleyLines) l.visible = false;
    this.skyLanceSightLine.visible = false;
    for (const b of this.beams) {
      b.active = false;
      b.mesh.visible = false;
    }
    for (const f of this.flashes) {
      f.active = false;
      f.mesh.visible = false;
    }
    for (const g of this.ghosts) {
      g.active = false;
      g.mesh.visible = false;
    }
    this.bossSweeperMesh.visible = false;
    this.bossEnergyWallMesh.visible = false;
    this.bossHammerConeMesh.visible = false;
    this.bossSafeRingMesh.visible = false;
    for (const s of this.bossScrapMarkers) s.visible = false;
    for (const a of this.bossAnchorMeshes) a.visible = false;
    for (const c of this.chainArcs) {
      c.active = false;
      c.line.visible = false;
    }
    for (const m of this.mineMeshes) m.grp.visible = false;
  }

  public syncMines(mines: readonly MineEntity[], elapsed: number): void {
    for (let i = 0; i < this.mineMeshes.length; i++) {
      const slot = this.mineMeshes[i];
      const mine = mines[i];
      if (!slot) continue;
      if (!mine) {
        slot.grp.visible = false;
        continue;
      }
      slot.grp.visible = true;
      slot.grp.position.set(mine.x, 0, mine.z);
      const pulse = mine.state === 'warning' ? 1 + Math.sin(elapsed * 28) * 0.14 : 1;
      slot.ring.scale.set(mine.radius * pulse, mine.radius * pulse, 1);
    }
  }

  public syncSkyLanceSight(
    player: PlayerState,
    weapons: WeaponLoadoutState,
    enemies: readonly EnemyEntity[],
    boss?: BossEntity | null
  ): void {
    if (!weapons.skyLance.unlocked) {
      this.skyLanceSightLine.visible = false;
      return;
    }

    const fLen = Math.hypot(player.facingX, player.facingZ) || 1;
    const fx = player.facingX / fLen;
    const fz = player.facingZ / fLen;
    const cosThreshold = Math.cos(weapons.skyLance.aimConeRadians);

    let hasFlier = Boolean(boss && boss.active && boss.isFlying);
    let lockedTarget: { x: number; y: number; z: number } | null = null;
    let bestScore = -Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || !e.isFlying) continue;
      hasFlier = true;
      const dx = e.x - player.x;
      const dz = e.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05 && dist <= weapons.skyLance.range) {
        const dot = (dx * fx + dz * fz) / dist;
        if (dot >= cosThreshold && dot > bestScore) {
          bestScore = dot;
          lockedTarget = { x: e.x, y: e.altitude + 0.9, z: e.z };
        }
      }
    }

    if (boss && boss.active && boss.isFlying) {
      const dx = boss.x - player.x;
      const dz = boss.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05 && dist <= weapons.skyLance.range + boss.hitRadius) {
        const dot = (dx * fx + dz * fz) / dist;
        if (dot >= cosThreshold && dot >= bestScore) {
          lockedTarget = { x: boss.x, y: boss.altitude + 0.6, z: boss.z };
        }
      }
    }

    if (!hasFlier) {
      this.skyLanceSightLine.visible = false;
      return;
    }

    const posAttr = this.skyLanceSightGeo.getAttribute('position') as THREE.BufferAttribute;
    posAttr.setXYZ(0, player.x, player.y + 1.1, player.z);
    if (lockedTarget) {
      posAttr.setXYZ(1, lockedTarget.x, lockedTarget.y, lockedTarget.z);
      this.skyLanceSightMat.color.setHex(PALETTE.secondaryMagenta);
      this.skyLanceSightMat.opacity = 0.92;
    } else {
      const reach = Math.min(weapons.skyLance.range, 11);
      posAttr.setXYZ(1, player.x + fx * reach, player.y + 4.4, player.z + fz * reach);
      this.skyLanceSightMat.color.setHex(PALETTE.primaryCyan);
      this.skyLanceSightMat.opacity = 0.45;
    }
    posAttr.needsUpdate = true;
    this.skyLanceSightLine.visible = true;
  }

  public syncPlayerAuras(player: PlayerState, elapsed: number, dt = 0.016): void {
    if (player.shield > 0 && player.maxShield > 0) {
      this.playerShieldRing.visible = true;
      this.playerShieldRing.position.set(player.x, 0.14, player.z);
      const pulse = 1 + Math.sin(elapsed * 5) * 0.05;
      this.playerShieldRing.scale.set(pulse, pulse, 1);
      this.shieldAuraMat.opacity = 0.2 + (player.shield / player.maxShield) * 0.35;
    } else {
      this.playerShieldRing.visible = false;
    }

    if (player.overdriveTimer > 0 || player.boostTimer > 0) {
      this.playerOverdriveRing.visible = true;
      this.playerOverdriveRing.position.set(player.x, 0.11, player.z);
      const pulse = 1 + Math.sin(elapsed * 12) * 0.12;
      this.playerOverdriveRing.scale.set(pulse, pulse, 1);
      this.overdriveAuraMat.color.setHex(
        player.boostTimer > 0 ? PALETTE.xpTeal : PALETTE.secondaryMagenta
      );
    } else {
      this.playerOverdriveRing.visible = false;
    }

    // Emit crisp cyan trail shards & holographic afterimage ghosts during Dash / Boost / Sprint
    const speed = Math.hypot(player.vx, player.vz);
    if (player.dashTimer > 0 || player.boostTimer > 0) {
      this.ghostTimer.acc += dt;
      if (this.ghostTimer.acc >= (player.dashTimer > 0 ? 0.032 : 0.065)) {
        this.ghostTimer.acc = 0;
        this.spawnGhost(player.x, player.y + 0.85, player.z, Math.atan2(player.facingX, player.facingZ));
      }
    }
    if (speed > 0.5 && (player.boostTimer > 0 || player.momentum > 0.75)) {
      this.sprintTrailTimer.acc += dt;
      if (this.sprintTrailTimer.acc >= (player.boostTimer > 0 ? 0.04 : 0.09)) {
        this.sprintTrailTimer.acc = 0;
        this.spawnBurst(player.x, 0.35 + player.y, player.z, 2, 1.8, 0.2, 'cyan');
      }
    }
  }

  public syncVolatileExplosions(
    explosions: readonly VolatileExplosion[],
    elapsed: number
  ): void {
    this.aliveVolatileIds.clear();
    for (const exp of explosions) {
      this.aliveVolatileIds.add(exp.id);
      let vis = this.volatileVisuals.get(exp.id);
      if (!vis) {
        const grp = new THREE.Group();
        const outerRing = new THREE.Mesh(this.ringGeo, this.groundPulseMat);
        outerRing.rotation.x = -Math.PI / 2;
        outerRing.position.y = 0.08;
        outerRing.scale.set(exp.radius, exp.radius, 1);
        grp.add(outerRing);

        const fillMat = new THREE.MeshBasicMaterial({
          color: PALETTE.dangerOrange,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const fillDisc = new THREE.Mesh(this.telegraphCircleGeo, fillMat);
        fillDisc.rotation.x = -Math.PI / 2;
        fillDisc.position.y = 0.07;
        grp.add(fillDisc);

        const core = new THREE.Mesh(this.pickupCoreGeo, this.orangeShardMat);
        core.position.y = 0.55;
        grp.add(core);

        this.group.add(grp);
        vis = { group: grp, outerRing, fillDisc, fillMat };
        this.volatileVisuals.set(exp.id, vis);
      }

      vis.group.position.set(exp.x, 0, exp.z);
      const progress = 1 - Math.max(0, exp.fuseTimer / Math.max(0.01, exp.maxFuseTimer));
      const fillRadius = Math.max(0.2, exp.radius * progress);
      vis.fillDisc.scale.set(fillRadius, fillRadius, 1);
      vis.fillMat.opacity = 0.2 + progress * 0.42;
      const core = vis.group.children[2];
      if (core) {
        const s = 0.8 + Math.sin(elapsed * 26) * 0.32;
        core.scale.set(s, s, s);
        core.rotation.y = elapsed * 8;
      }
    }

    for (const [id, vis] of this.volatileVisuals) {
      if (!this.aliveVolatileIds.has(id)) {
        this.group.remove(vis.group);
        vis.fillMat.dispose();
        this.volatileVisuals.delete(id);
      }
    }
  }

  public syncArenaPickups(pickups: readonly ArenaPickup[], elapsed: number): void {
    this.alivePickupIds.clear();
    for (const p of pickups) {
      this.alivePickupIds.add(p.id);
      let grp = this.pickupVisuals.get(p.id);
      if (!grp) {
        grp = new THREE.Group();
        const mat =
          p.kind === 'repair'
            ? this.repairPickupMat
            : p.kind === 'magnet'
              ? this.magnetPickupMat
              : this.overdrivePickupMat;
        const core = new THREE.Mesh(this.pickupCoreGeo, mat);
        core.position.y = 0.62;
        if (p.kind === 'repair') {
          core.scale.set(1.15, 0.85, 1.15);
        }
        grp.add(core);

        const ring = new THREE.Mesh(this.pickupRingGeo, mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.12;
        grp.add(ring);

        this.group.add(grp);
        this.pickupVisuals.set(p.id, grp);
      }

      grp.position.set(p.x, Math.sin(elapsed * 4 + p.bobOffset) * 0.12, p.z);
      const core = grp.children[0];
      if (core) {
        core.rotation.y = elapsed * 2.5 + p.bobOffset;
      }
      const ring = grp.children[1];
      if (ring) {
        const s = 1 + Math.sin(elapsed * 5 + p.bobOffset) * 0.12;
        ring.scale.set(s, s, 1);
      }
    }

    for (const [id, grp] of this.pickupVisuals) {
      if (!this.alivePickupIds.has(id)) {
        this.group.remove(grp);
        this.pickupVisuals.delete(id);
      }
    }
  }

  public syncProjectiles(projectiles: readonly ProjectileEntity[]): void {
    let pIdx = 0;
    let eIdx = 0;

    for (const proj of projectiles) {
      const yPos = proj.y > 0.05 ? proj.y : 0.85;
      if (proj.fromPlayer) {
        const mesh = this.playerBolts[pIdx++];
        if (!mesh) continue;
        mesh.visible = true;
        mesh.position.set(proj.x, yPos, proj.z);
        mesh.lookAt(proj.x + proj.vx, yPos + proj.vy, proj.z + proj.vz);
        const gt = proj.gunType ?? 'pulse_rifle';
        if (gt === 'scatter_shotgun') {
          mesh.material = this.shotgunBoltMat;
          mesh.scale.set(1.05, 1.05, 0.65);
        } else if (gt === 'neon_smg') {
          mesh.material = this.smgBoltMat;
          mesh.scale.set(0.72, 0.72, 0.8);
        } else if (gt === 'rail_cannon') {
          mesh.material = this.railBoltMat;
          mesh.scale.set(1.3, 1.3, 2.0);
        } else {
          mesh.material = this.pulseBoltMat;
          mesh.scale.set(0.9, 0.9, 1.05);
        }
      } else {
        const mesh = this.enemyBolts[eIdx++];
        if (!mesh) continue;
        mesh.visible = true;
        mesh.position.set(proj.x, yPos, proj.z);
        mesh.rotation.y += 0.12;
      }
    }

    for (let i = pIdx; i < this.playerBolts.length; i++) {
      const m = this.playerBolts[i];
      if (m) m.visible = false;
    }
    for (let i = eIdx; i < this.enemyBolts.length; i++) {
      const m = this.enemyBolts[i];
      if (m) m.visible = false;
    }
  }

  public syncArcOrbit(playerX: number, playerZ: number, weapons: WeaponLoadoutState): void {
    const orbit = weapons.arcOrbit;
    if (!orbit.unlocked || orbit.bladeCount <= 0) {
      this.orbitGuideRing.visible = false;
      for (const b of this.orbitBlades) b.visible = false;
      return;
    }

    const effectiveRadius =
      orbit.radius *
      (orbit.turboArcTimer > 0 ? 1.4 : 1.0) *
      (orbit.expandTimer > 0 ? 1.6 : 1.0);
    this.orbitGuideRing.visible = true;
    this.orbitGuideRing.position.set(playerX, 0.08, playerZ);
    this.orbitGuideRing.scale.set(effectiveRadius, effectiveRadius, 1);

    const discColor = orbit.evolved || orbit.damage >= 24 ? PALETTE.secondaryMagenta : PALETTE.primaryCyan;
    this.orbitBladeMat.color.setHex(discColor);
    const discScale = Math.max(1, Math.min(1.45, orbit.radius / 2.25));

    for (let i = 0; i < this.orbitBlades.length; i++) {
      const blade = this.orbitBlades[i];
      if (!blade) continue;
      if (i < orbit.bladeCount) {
        const a = orbit.angle + (i / orbit.bladeCount) * Math.PI * 2;
        blade.visible = true;
        blade.position.set(
          playerX + Math.cos(a) * effectiveRadius,
          0.85,
          playerZ + Math.sin(a) * effectiveRadius
        );
        blade.rotation.y = orbit.angle * 9.0 + i;
        blade.scale.set(discScale, 1, discScale);
      } else {
        blade.visible = false;
      }
    }
  }

  public syncBossTelegraphs(boss: BossEntity | null): void {
    if (!boss || !boss.active) {
      this.bossGroundWarning.visible = false;
      this.bossChargeLane.visible = false;
      this.bossSweeperMesh.visible = false;
      this.bossEnergyWallMesh.visible = false;
      this.bossHammerConeMesh.visible = false;
      this.bossSafeRingMesh.visible = false;
      for (const l of this.bossVolleyLines) l.visible = false;
      for (const s of this.bossScrapMarkers) s.visible = false;
      for (const a of this.bossAnchorMeshes) a.visible = false;
      return;
    }

    // Sync Warden Phase 3 Energy Anchors
    for (let i = 0; i < this.bossAnchorMeshes.length; i++) {
      const mesh = this.bossAnchorMeshes[i];
      const anchor = boss.anchors[i];
      if (!mesh) continue;
      if (boss.kind === 'reactor_warden' && boss.phase === 3 && anchor && anchor.active) {
        mesh.visible = true;
        mesh.position.set(anchor.x, 0.75, anchor.z);
        mesh.rotation.y += 0.04;
      } else {
        mesh.visible = false;
      }
    }

    // Energy Wall (Active during EXECUTE or warning during WINDUP)
    if (
      boss.currentAttack === 'energy_wall' &&
      (boss.phaseState === 'WINDUP' || boss.phaseState === 'EXECUTE')
    ) {
      this.bossEnergyWallMesh.visible = true;
      this.bossEnergyWallMesh.position.set(boss.x, 0.72, boss.z);
      this.bossEnergyWallMesh.rotation.y = boss.wallAngle;
    } else {
      this.bossEnergyWallMesh.visible = false;
    }

    // Boss Rotating Sweeper / Harvester Sweep Beam (active in WINDUP + EXECUTE)
    if (
      (boss.currentAttack === 'rotating_sweeper' || boss.currentAttack === 'sweep_beam') &&
      (boss.phaseState === 'WINDUP' || boss.phaseState === 'EXECUTE')
    ) {
      this.bossSweeperMesh.visible = true;
      this.bossSweeperMesh.position.set(boss.x, 0.56, boss.z);
      const len = boss.currentAttack === 'sweep_beam' ? 11.5 : 13.0;
      this.bossSweeperMesh.scale.set(len, 1, boss.phaseState === 'EXECUTE' ? 1.15 : 0.5);
      this.bossSweeperMesh.rotation.y = -boss.sweepAngle;
    } else {
      this.bossSweeperMesh.visible = false;
    }

    if (boss.phaseState !== 'WINDUP') {
      this.bossGroundWarning.visible = false;
      this.bossChargeLane.visible = false;
      this.bossHammerConeMesh.visible = false;
      this.bossSafeRingMesh.visible = false;
      for (const l of this.bossVolleyLines) l.visible = false;
      for (const s of this.bossScrapMarkers) s.visible = false;
      return;
    }

    // Clear sub-telegraphs before showing active WINDUP shape
    this.bossGroundWarning.visible = false;
    this.bossChargeLane.visible = false;
    this.bossHammerConeMesh.visible = false;
    this.bossSafeRingMesh.visible = false;
    for (const l of this.bossVolleyLines) l.visible = false;
    for (const s of this.bossScrapMarkers) s.visible = false;

    if (
      boss.currentAttack === 'ground_pulse' ||
      boss.currentAttack === 'core_discharge' ||
      boss.currentAttack === 'dive_strike'
    ) {
      this.bossGroundWarning.visible = true;
      const gx = boss.currentAttack === 'core_discharge' ? boss.x : boss.targetX;
      const gz = boss.currentAttack === 'core_discharge' ? boss.z : boss.targetZ;
      const gr =
        boss.currentAttack === 'core_discharge'
          ? 4.8
          : boss.currentAttack === 'dive_strike'
            ? 3.6
            : BOSS_CONFIG.groundPulse.radius;
      this.bossGroundWarning.position.set(gx, 0.09, gz);
      this.bossGroundWarning.scale.set(gr, gr, 1);
      this.groundPulseMat.opacity = 0.34;
    } else if (boss.currentAttack === 'reactor_collapse') {
      this.bossSafeRingMesh.visible = true;
      this.bossGroundWarning.visible = true;
      this.bossGroundWarning.position.set(0, 0.09, 0);
      this.bossGroundWarning.scale.set(16.0, 16.0, 1);
      this.groundPulseMat.opacity = 0.25;
    } else if (boss.currentAttack === 'scrap_burst') {
      for (let i = 0; i < this.bossScrapMarkers.length; i++) {
        const marker = this.bossScrapMarkers[i];
        const sz = boss.scrapZones[i];
        if (!marker || !sz) continue;
        marker.visible = true;
        marker.position.set(sz.x, 0.09, sz.z);
        marker.scale.set(sz.radius, sz.radius, 1);
      }
    } else if (boss.currentAttack === 'hammer_sweep') {
      this.bossHammerConeMesh.visible = true;
      this.bossHammerConeMesh.position.set(boss.x, 0.09, boss.z);
      this.bossHammerConeMesh.scale.set(5.4, 5.4, 1);
      this.bossHammerConeMesh.rotation.set(-Math.PI / 2, 0, Math.atan2(boss.chargeDirX, boss.chargeDirZ));
    } else if (boss.currentAttack === 'charge' || boss.currentAttack === 'foundry_charge') {
      this.bossChargeLane.visible = true;
      const laneLen =
        boss.currentAttack === 'foundry_charge'
          ? 12.5 * 0.78
          : BOSS_CONFIG.charge.speed * BOSS_CONFIG.charge.duration;
      const cx = boss.x + boss.chargeDirX * (laneLen * 0.5);
      const cz = boss.z + boss.chargeDirZ * (laneLen * 0.5);
      this.bossChargeLane.position.set(cx, 0.09, cz);
      this.bossChargeLane.scale.set(BOSS_CONFIG.charge.laneHalfWidth * 2, laneLen, 1);
      this.bossChargeLane.rotation.set(-Math.PI / 2, 0, -Math.atan2(boss.chargeDirX, boss.chargeDirZ));
    } else {
      const baseAngle = Math.atan2(boss.targetX - boss.x, boss.targetZ - boss.z);
      const count = boss.currentAttack === 'volley' ? BOSS_CONFIG.volley.projectileCount : 3;
      const spread = boss.currentAttack === 'volley' ? BOSS_CONFIG.volley.spreadRadians : 0.38;
      for (let i = 0; i < count; i++) {
        const line = this.bossVolleyLines[i];
        if (!line) continue;
        const offset = count > 1 ? (i / (count - 1) - 0.5) * spread : 0;
        line.visible = true;
        line.position.set(boss.x, boss.isFlying ? boss.altitude - 0.5 : 0, boss.z);
        line.rotation.y = baseAngle + offset;
      }
    }
  }

  public consumeEvents(events: readonly SimEvent[]): void {
    const burstScale = this.quality === 'low' ? 0.5 : 1;
    for (const ev of events) {
      switch (ev.type) {
        case 'pulse_fire': {
          const gt = ev.gunType ?? 'pulse_rifle';
          const color =
            gt === 'scatter_shotgun'
              ? PALETTE.dangerOrange
              : gt === 'neon_smg'
                ? PALETTE.secondaryMagenta
                : gt === 'rail_cannon'
                  ? 0xa78bfa
                  : PALETTE.primaryCyan;
          const tint =
            gt === 'scatter_shotgun' ? 'orange' : gt === 'neon_smg' ? 'magenta' : 'cyan';
          this.spawnFlash(
            ev.x,
            0.22,
            ev.z,
            color,
            gt === 'scatter_shotgun' ? 0.9 : 0.65,
            gt === 'rail_cannon' ? 2.8 : 1.9,
            0.14
          );
          this.spawnBurst(
            ev.x,
            1.05,
            ev.z,
            Math.max(1, Math.round((gt === 'scatter_shotgun' ? 5 : 2) * burstScale)),
            gt === 'scatter_shotgun' ? 5.6 : 4.2,
            0.18,
            tint
          );
          // Ejected hot shell casing spark popping off the right breech
          if (gt !== 'rail_cannon') {
            this.spawnBurst(ev.x, 1.08, ev.z, 1, 3.6, 0.22, 'orange');
          }
          if (gt === 'rail_cannon' && ev.toX !== undefined && ev.toZ !== undefined) {
            this.spawnBeam(ev.x, 1.05, ev.z, ev.toX, 1.05, ev.toZ, 0xa78bfa);
          }
          break;
        }
        case 'enemy_hit':
          this.spawnBurst(ev.x, 0.75, ev.z, Math.round(4 * burstScale), 4.0, 0.22, 'cyan');
          this.spawnFlash(ev.x, 0.14, ev.z, PALETTE.primaryCyan, 0.8, 2.1, 0.14);
          break;
        case 'enemy_spawn':
          this.spawnRing(ev.x, ev.z, PALETTE.secondaryMagenta, 0.35, 1.4, 0.32);
          break;
        case 'elite_spawn':
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 0.5, 2.8, 0.45);
          this.spawnFlash(ev.x, 0.16, ev.z, PALETTE.dangerOrange, 1.2, 4.2, 0.26);
          break;
        case 'enemy_death':
          this.spawnBurst(
            ev.x,
            0.65,
            ev.z,
            Math.round((ev.isElite ? 14 : 7) * burstScale),
            ev.isElite ? 6.5 : 4.8,
            0.36,
            ev.isElite ? 'orange' : 'magenta'
          );
          this.spawnFlash(
            ev.x,
            0.16,
            ev.z,
            ev.isElite ? PALETTE.dangerOrange : PALETTE.secondaryMagenta,
            0.9,
            ev.isElite ? 3.8 : 2.4,
            0.22
          );
          break;
        case 'nova_burst':
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.6, ev.radius, 0.28);
          this.spawnRing(ev.x, ev.z, PALETTE.secondaryMagenta, 0.3, ev.radius * 0.85, 0.34);
          this.spawnFlash(ev.x, 0.16, ev.z, PALETTE.secondaryMagenta, 1.4, ev.radius * 1.9, 0.24);
          break;
        case 'dash_burst':
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.4, ev.radius, 0.24);
          this.spawnFlash(ev.x, 0.16, ev.z, PALETTE.primaryCyan, 1.0, ev.radius * 1.7, 0.2);
          break;
        case 'phase_dodge':
          this.spawnRing(ev.x, ev.z, PALETTE.xpTeal, 0.5, 2.8, 0.3);
          this.spawnBurst(ev.x, 0.8, ev.z, Math.round(10 * burstScale), 6.0, 0.3, 'cyan');
          this.spawnFlash(ev.x, 0.18, ev.z, PALETTE.xpTeal, 1.2, 4.4, 0.24);
          break;
        case 'boost_pad_trigger':
          this.spawnRing(ev.x, ev.z, PALETTE.xpTeal, 0.6, 3.0, 0.32);
          break;
        case 'volatile_armed':
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 0.5, ev.radius, 0.3);
          break;
        case 'volatile_explode':
          this.spawnBurst(ev.x, 0.9, ev.z, Math.round(20 * burstScale), 7.8, 0.48, 'orange');
          this.spawnRing(ev.x, ev.z, PALETTE.criticalRed, 0.6, ev.radius * 1.05, 0.35);
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 0.3, ev.radius * 0.85, 0.42);
          this.spawnFlash(ev.x, 0.2, ev.z, PALETTE.dangerOrange, 1.8, ev.radius * 2.2, 0.3);
          break;
        case 'barrel_explode':
          this.spawnBurst(ev.x, 1.0, ev.z, Math.round(24 * burstScale), 9.2, 0.52, 'orange');
          this.spawnRing(ev.x, ev.z, PALETTE.criticalRed, 0.6, ev.radius * 1.08, 0.36);
          this.spawnRing(ev.x, ev.z, 0xffd166, 0.4, ev.radius * 0.9, 0.45);
          this.spawnFlash(ev.x, 0.24, ev.z, PALETTE.dangerOrange, 1.6, ev.radius * 2.3, 0.34);
          break;
        case 'supply_node_trigger':
          this.spawnRing(ev.x, ev.z, 0x34f59a, 0.6, 4.2, 0.38);
          this.spawnBurst(ev.x, 1.0, ev.z, Math.round(12 * burstScale), 5.6, 0.36, 'cyan');
          this.spawnFlash(ev.x, 0.2, ev.z, 0x34f59a, 1.0, 4.4, 0.28);
          break;
        case 'pickup_collect':
          this.spawnRing(ev.x, ev.z, 0x34f59a, 0.4, 2.1, 0.28);
          break;
        case 'pickup_destroyed':
          this.spawnBurst(ev.x, 0.6, ev.z, Math.round(10 * burstScale), 5.2, 0.32, 'orange');
          this.spawnRing(ev.x, ev.z, PALETTE.criticalRed, 0.4, 1.8, 0.26);
          break;
        case 'shield_break':
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.8, 2.6, 0.28);
          break;
        case 'shield_recharged':
          this.spawnRing(ev.x, ev.z, PALETTE.xpTeal, 0.5, 1.8, 0.28);
          break;
        case 'boss_ground_pulse_hit':
          this.spawnRing(ev.x, ev.z, PALETTE.criticalRed, 0.7, ev.radius, 0.32);
          break;
        case 'player_dash':
          this.spawnBurst(ev.x, 0.7, ev.z, Math.round(7 * burstScale), 4.4, 0.25, 'cyan');
          break;
        case 'player_jump':
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.4, 2.2, 0.28);
          this.spawnBurst(ev.x, 0.45, ev.z, Math.round(8 * burstScale), 4.8, 0.26, 'cyan');
          break;
        case 'player_land':
          this.spawnRing(ev.x, ev.z, PALETTE.xpTeal, 0.4, 1.8, 0.22);
          break;
        case 'upgrade_selected':
          break;
        case 'orbit_slice':
          this.spawnBurst(ev.x, 0.78, ev.z, Math.round(5 * burstScale), 4.6, 0.22, 'cyan');
          break;
        case 'bird_eye_start':
          this.spawnRing(0, 0, PALETTE.xpTeal, 0.6, 4.5, 0.4);
          break;
        case 'earthquake_trigger':
          this.spawnBurst(ev.x, 1.0, ev.z, Math.round(36 * burstScale), 11.5, 0.72, 'orange');
          this.spawnRing(ev.x, ev.z, 0xffd166, 0.8, 18.0, 0.65);
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 0.6, 13.0, 0.55);
          this.spawnRing(ev.x, ev.z, PALETTE.criticalRed, 0.5, 8.0, 0.45);
          this.spawnFlash(ev.x, 0.22, ev.z, PALETTE.dangerOrange, 2.0, 18.0, 0.55);
          break;
        case 'hero_evolved':
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.6, 4.8, 0.45);
          this.spawnRing(ev.x, ev.z, PALETTE.secondaryMagenta, 0.4, 3.8, 0.52);
          this.spawnFlash(ev.x, 0.2, ev.z, PALETTE.primaryCyan, 1.2, 5.2, 0.36);
          this.spawnBurst(ev.x, 1.0, ev.z, Math.round(16 * burstScale), 6.2, 0.42, 'cyan');
          break;
        case 'sky_lance_fire':
          this.spawnBeam(ev.fromX, 1.15, ev.fromZ, ev.toX, ev.toY + 0.9, ev.toZ, PALETTE.primaryCyan);
          this.spawnBurst(ev.toX, ev.toY + 0.9, ev.toZ, Math.round(10 * burstScale), 5.6, 0.28, 'cyan');
          this.spawnRing(ev.toX, ev.toZ, PALETTE.secondaryMagenta, 0.4, 1.8, 0.26);
          this.spawnFlash(ev.toX, ev.toY + 0.8, ev.toZ, PALETTE.primaryCyan, 1.0, 3.2, 0.2);
          break;
        case 'boss_defeat':
          this.spawnBurst(ev.x, 1.4, ev.z, Math.round(24 * burstScale), 8.5, 0.65, 'orange');
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 1.0, 8.5, 0.55);
          break;
        case 'miniboss_defeat':
          this.spawnBurst(ev.x, 1.2, ev.z, Math.round(18 * burstScale), 7.5, 0.55, 'cyan');
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.8, 6.5, 0.48);
          break;
        case 'boss_phase_change':
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 0.8, 7.5, 0.45);
          this.spawnFlash(ev.x, 0.25, ev.z, PALETTE.dangerOrange, 1.4, 6.5, 0.32);
          break;
        case 'pylon_overcharge':
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.6, ev.radius, 0.36);
          this.spawnBurst(ev.x, 1.1, ev.z, Math.round(14 * burstScale), 6.5, 0.35, 'cyan');
          break;
        case 'launch_pad_trigger':
          this.spawnRing(ev.x, ev.z, PALETTE.xpTeal, 0.5, 3.2, 0.3);
          this.spawnBurst(ev.x, 0.6, ev.z, Math.round(10 * burstScale), 5.8, 0.3, 'cyan');
          break;
        case 'mine_explode':
          this.spawnBurst(ev.x, 0.6, ev.z, Math.round(12 * burstScale), 6.2, 0.38, 'orange');
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 0.4, ev.radius, 0.32);
          break;
        case 'weapon_evolved':
          this.spawnRing(ev.x, ev.z, PALETTE.secondaryMagenta, 0.6, 5.2, 0.45);
          this.spawnFlash(ev.x, 0.2, ev.z, PALETTE.secondaryMagenta, 1.2, 5.2, 0.32);
          break;
        case 'chain_arc':
          this.spawnChainArc(ev.points);
          break;
        default:
          break;
      }
    }
  }

  public update(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 9.5 * dt;
      if (p.mesh.position.y < 0.08) p.mesh.position.y = 0.08;
      p.mesh.rotation.x += 8 * dt;
      p.mesh.rotation.y += 10 * dt;
      const ratio = p.life / p.maxLife;
      const s = p.baseScale * ratio;
      p.mesh.scale.set(s, s, s);
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const scale = r.startScale + (r.endScale - r.startScale) * t;
      r.mesh.scale.set(scale, scale, 1);
      r.material.opacity = (1 - t) * 0.85;
    }

    for (const b of this.beams) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      const ratio = b.life / b.maxLife;
      b.material.opacity = ratio * 0.95;
      b.mesh.scale.x = 0.6 + ratio * 0.6;
      b.mesh.scale.y = 0.6 + ratio * 0.6;
    }

    for (const f of this.flashes) {
      if (!f.active) continue;
      f.life -= dt;
      if (f.life <= 0) {
        f.active = false;
        f.mesh.visible = false;
        continue;
      }
      const t = 1 - f.life / f.maxLife;
      const s = f.startScale + (f.endScale - f.startScale) * t;
      f.mesh.scale.set(s, s, 1);
      f.material.opacity = (1 - t) * 0.78;
    }

    for (const g of this.ghosts) {
      if (!g.active) continue;
      g.life -= dt;
      if (g.life <= 0) {
        g.active = false;
        g.mesh.visible = false;
        continue;
      }
      const ratio = g.life / g.maxLife;
      g.material.opacity = ratio * 0.45;
      g.mesh.scale.set(ratio, 1, ratio);
    }

    for (const c of this.chainArcs) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        c.line.visible = false;
        continue;
      }
      c.material.opacity = c.life / c.maxLife;
    }
  }

  private spawnChainArc(points: ReadonlyArray<{ x: number; z: number }>): void {
    if (points.length < 2) return;
    for (const slot of this.chainArcs) {
      if (slot.active) continue;
      const pos = slot.geo.getAttribute('position') as THREE.BufferAttribute;
      const count = Math.min(4, points.length);
      for (let i = 0; i < count; i++) {
        const pt = points[i]!;
        pos.setXYZ(i, pt.x, 0.9, pt.z);
      }
      pos.needsUpdate = true;
      slot.geo.setDrawRange(0, count);
      slot.active = true;
      slot.life = 0.18;
      slot.maxLife = 0.18;
      slot.material.opacity = 0.95;
      slot.line.visible = true;
      break;
    }
  }

  private spawnFlash(
    x: number,
    y: number,
    z: number,
    color: number,
    startScale: number,
    endScale: number,
    duration: number
  ): void {
    for (const f of this.flashes) {
      if (f.active) continue;
      f.active = true;
      f.life = duration;
      f.maxLife = duration;
      f.startScale = startScale;
      f.endScale = endScale;
      f.material.color.setHex(color);
      f.material.opacity = 0.78;
      f.mesh.position.set(x, y, z);
      f.mesh.scale.set(startScale, startScale, 1);
      f.mesh.visible = true;
      break;
    }
  }

  private spawnGhost(x: number, y: number, z: number, facingAngle: number): void {
    for (const g of this.ghosts) {
      if (g.active) continue;
      g.active = true;
      g.life = 0.24;
      g.maxLife = 0.24;
      g.material.opacity = 0.45;
      g.mesh.position.set(x, y, z);
      g.mesh.rotation.y = facingAngle;
      g.mesh.scale.set(1, 1, 1);
      g.mesh.visible = true;
      break;
    }
  }

  private spawnBeam(
    fromX: number,
    fromY: number,
    fromZ: number,
    toX: number,
    toY: number,
    toZ: number,
    color: number
  ): void {
    for (const b of this.beams) {
      if (b.active) continue;
      const dx = toX - fromX;
      const dy = toY - fromY;
      const dz = toZ - fromZ;
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= 0.05) return;
      b.active = true;
      b.life = 0.22;
      b.maxLife = 0.22;
      b.material.color.setHex(color);
      b.material.opacity = 0.95;
      b.mesh.position.set((fromX + toX) * 0.5, (fromY + toY) * 0.5, (fromZ + toZ) * 0.5);
      b.mesh.scale.set(1, 1, dist);
      b.mesh.lookAt(toX, toY, toZ);
      b.mesh.visible = true;
      break;
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    speed: number,
    duration: number,
    tint: 'cyan' | 'magenta' | 'orange'
  ): void {
    let spawned = 0;
    const mat =
      tint === 'cyan'
        ? this.cyanShardMat
        : tint === 'magenta'
          ? this.magentaShardMat
          : this.orangeShardMat;

    for (const p of this.particles) {
      if (p.active) continue;
      const angle = (spawned / Math.max(1, count)) * Math.PI * 2 + spawned * 0.4;
      const spd = speed * (0.65 + ((spawned * 37) % 10) * 0.06);
      p.active = true;
      p.life = duration;
      p.maxLife = duration;
      p.baseScale = 1.0;
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.6 + ((spawned * 19) % 5) * 0.4;
      p.vz = Math.sin(angle) * spd;
      p.mesh.material = mat;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.set(1, 1, 1);
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnRing(
    x: number,
    z: number,
    color: number,
    startScale: number,
    endScale: number,
    duration: number
  ): void {
    for (const r of this.rings) {
      if (r.active) continue;
      r.active = true;
      r.life = duration;
      r.maxLife = duration;
      r.startScale = startScale;
      r.endScale = endScale;
      r.material.color.setHex(color);
      r.material.opacity = 0.85;
      r.mesh.position.set(x, 0.12, z);
      r.mesh.scale.set(startScale, startScale, 1);
      r.mesh.visible = true;
      break;
    }
  }

  public dispose(): void {
    this.pulseBoltGeo.dispose();
    this.enemyBoltGeo.dispose();
    this.orbitBladeGeo.dispose();
    this.orbitDiscHubGeo.dispose();
    this.orbitDiscSawGeo.dispose();
    this.shardGeo.dispose();
    this.ringGeo.dispose();
    this.telegraphCircleGeo.dispose();
    this.telegraphLaneGeo.dispose();
    this.pickupCoreGeo.dispose();
    this.pickupRingGeo.dispose();
    this.haloPlaneGeo.dispose();
    this.ghostGeo.dispose();
    this.orbitGuideRing.geometry.dispose();
    this.playerShieldRing.geometry.dispose();
    this.playerOverdriveRing.geometry.dispose();

    this.pulseBoltMat.dispose();
    this.shotgunBoltMat.dispose();
    this.smgBoltMat.dispose();
    this.railBoltMat.dispose();
    this.enemyBoltMat.dispose();
    this.orbitBladeMat.dispose();
    this.orbitGuideMat.dispose();
    this.cyanShardMat.dispose();
    this.magentaShardMat.dispose();
    this.orangeShardMat.dispose();
    this.repairPickupMat.dispose();
    this.magnetPickupMat.dispose();
    this.overdrivePickupMat.dispose();
    this.groundPulseMat.dispose();
    this.chargeLaneMat.dispose();
    this.volleyLineMat.dispose();
    this.shieldAuraMat.dispose();
    this.overdriveAuraMat.dispose();

    for (const r of this.rings) {
      r.material.dispose();
    }
    for (const [, vis] of this.volatileVisuals) {
      vis.fillMat.dispose();
    }
    for (const l of this.bossVolleyLines) {
      l.geometry.dispose();
    }
    this.skyLanceSightGeo.dispose();
    this.skyLanceSightMat.dispose();
    this.skyLanceBeamGeo.dispose();
    for (const b of this.beams) {
      b.material.dispose();
    }
    for (const f of this.flashes) {
      f.material.dispose();
    }
    for (const g of this.ghosts) {
      g.material.dispose();
    }
    this.bossSweeperMesh.geometry.dispose();
    this.bossEnergyWallMesh.geometry.dispose();
    this.bossHammerConeGeo.dispose();
    this.bossSafeRingMesh.geometry.dispose();
    this.bossAnchorGeo.dispose();
    this.mineGeo.dispose();
    for (const c of this.chainArcs) {
      c.geo.dispose();
      c.material.dispose();
    }
  }
}
