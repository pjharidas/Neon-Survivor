import * as THREE from 'three';
import { PALETTE } from '../../data/palette';
import type {
  BossEntity,
  GraphicsQuality,
  ProjectileEntity,
  SimEvent,
  WeaponLoadoutState
} from '../../core/types';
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

export class VfxPool {
  public readonly group = new THREE.Group();

  private readonly pulseBoltGeo: THREE.BufferGeometry;
  private readonly enemyBoltGeo: THREE.BufferGeometry;
  private readonly orbitBladeGeo: THREE.BufferGeometry;
  private readonly shardGeo: THREE.BufferGeometry;
  private readonly ringGeo: THREE.BufferGeometry;
  private readonly telegraphCircleGeo: THREE.BufferGeometry;
  private readonly telegraphLaneGeo: THREE.BufferGeometry;

  private readonly pulseBoltMat: THREE.MeshBasicMaterial;
  private readonly enemyBoltMat: THREE.MeshBasicMaterial;
  private readonly orbitBladeMat: THREE.MeshBasicMaterial;
  private readonly orbitGuideMat: THREE.MeshBasicMaterial;
  private readonly cyanShardMat: THREE.MeshBasicMaterial;
  private readonly magentaShardMat: THREE.MeshBasicMaterial;
  private readonly orangeShardMat: THREE.MeshBasicMaterial;
  private readonly groundPulseMat: THREE.MeshBasicMaterial;
  private readonly chargeLaneMat: THREE.MeshBasicMaterial;
  private readonly volleyLineMat: THREE.LineBasicMaterial;

  private readonly playerBolts: THREE.Mesh[] = [];
  private readonly enemyBolts: THREE.Mesh[] = [];
  private readonly orbitBlades: THREE.Mesh[] = [];
  private readonly orbitGuideRing: THREE.Mesh;
  private readonly particles: ParticleSlot[] = [];
  private readonly rings: RingSlot[] = [];

  private readonly bossGroundWarning: THREE.Mesh;
  private readonly bossChargeLane: THREE.Mesh;
  private readonly bossVolleyLines: THREE.Line[] = [];

  private quality: GraphicsQuality = 'high';

  public constructor() {
    this.pulseBoltGeo = new THREE.OctahedronGeometry(0.22, 0);
    this.pulseBoltGeo.scale(0.65, 0.65, 1.85);
    this.enemyBoltGeo = new THREE.OctahedronGeometry(0.25, 0);
    this.orbitBladeGeo = new THREE.OctahedronGeometry(0.28, 0);
    this.orbitBladeGeo.scale(1.5, 0.45, 0.7);
    this.shardGeo = new THREE.TetrahedronGeometry(0.16, 0);
    this.ringGeo = new THREE.RingGeometry(0.82, 1.0, 24);
    this.telegraphCircleGeo = new THREE.CircleGeometry(1, 28);
    this.telegraphLaneGeo = new THREE.PlaneGeometry(1, 1);

    this.pulseBoltMat = new THREE.MeshBasicMaterial({ color: PALETTE.primaryCyan });
    this.enemyBoltMat = new THREE.MeshBasicMaterial({ color: PALETTE.dangerOrange });
    this.orbitBladeMat = new THREE.MeshBasicMaterial({ color: PALETTE.primaryCyan });
    this.orbitGuideMat = new THREE.MeshBasicMaterial({
      color: PALETTE.primaryCyan,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.cyanShardMat = new THREE.MeshBasicMaterial({ color: PALETTE.primaryCyan });
    this.magentaShardMat = new THREE.MeshBasicMaterial({ color: PALETTE.secondaryMagenta });
    this.orangeShardMat = new THREE.MeshBasicMaterial({ color: PALETTE.dangerOrange });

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
      opacity: 0.75
    });

    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(this.pulseBoltGeo, this.pulseBoltMat);
      m.visible = false;
      this.group.add(m);
      this.playerBolts.push(m);
    }

    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(this.enemyBoltGeo, this.enemyBoltMat);
      m.visible = false;
      this.group.add(m);
      this.enemyBolts.push(m);
    }

    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(this.orbitBladeGeo, this.orbitBladeMat);
      m.visible = false;
      this.group.add(m);
      this.orbitBlades.push(m);
    }

    this.orbitGuideRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 32),
      this.orbitGuideMat
    );
    this.orbitGuideRing.rotation.x = -Math.PI / 2;
    this.orbitGuideRing.position.y = 0.08;
    this.orbitGuideRing.visible = false;
    this.group.add(this.orbitGuideRing);

    for (let i = 0; i < 120; i++) {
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

    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: PALETTE.primaryCyan,
        transparent: true,
        opacity: 0.8,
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
  }

  public setQuality(quality: GraphicsQuality): void {
    this.quality = quality;
  }

  public clearAll(): void {
    for (const m of this.playerBolts) m.visible = false;
    for (const m of this.enemyBolts) m.visible = false;
    for (const m of this.orbitBlades) m.visible = false;
    this.orbitGuideRing.visible = false;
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
  }

  public syncProjectiles(projectiles: readonly ProjectileEntity[]): void {
    let pIdx = 0;
    let eIdx = 0;

    for (const proj of projectiles) {
      if (proj.fromPlayer) {
        const mesh = this.playerBolts[pIdx++];
        if (!mesh) continue;
        mesh.visible = true;
        mesh.position.set(proj.x, 0.85, proj.z);
        mesh.rotation.y = Math.atan2(proj.vx, proj.vz);
      } else {
        const mesh = this.enemyBolts[eIdx++];
        if (!mesh) continue;
        mesh.visible = true;
        mesh.position.set(proj.x, 0.85, proj.z);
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

    this.orbitGuideRing.visible = true;
    this.orbitGuideRing.position.set(playerX, 0.08, playerZ);
    this.orbitGuideRing.scale.set(orbit.radius, orbit.radius, 1);

    for (let i = 0; i < this.orbitBlades.length; i++) {
      const blade = this.orbitBlades[i];
      if (!blade) continue;
      if (i < orbit.bladeCount) {
        const a = orbit.angle + (i / orbit.bladeCount) * Math.PI * 2;
        blade.visible = true;
        blade.position.set(
          playerX + Math.cos(a) * orbit.radius,
          0.85,
          playerZ + Math.sin(a) * orbit.radius
        );
        blade.rotation.y = -a;
      } else {
        blade.visible = false;
      }
    }
  }

  public syncBossTelegraphs(boss: BossEntity | null): void {
    if (!boss || !boss.active || boss.phaseState !== 'WINDUP') {
      this.bossGroundWarning.visible = false;
      this.bossChargeLane.visible = false;
      for (const l of this.bossVolleyLines) l.visible = false;
      return;
    }

    if (boss.currentAttack === 'ground_pulse') {
      this.bossGroundWarning.visible = true;
      this.bossGroundWarning.position.set(boss.targetX, 0.09, boss.targetZ);
      this.bossGroundWarning.scale.set(
        BOSS_CONFIG.groundPulse.radius,
        BOSS_CONFIG.groundPulse.radius,
        1
      );
      const t = 1 - Math.max(0, boss.stateTimer / BOSS_CONFIG.groundPulse.windupDuration);
      this.groundPulseMat.opacity = 0.18 + t * 0.36;
      this.bossChargeLane.visible = false;
      for (const l of this.bossVolleyLines) l.visible = false;
    } else if (boss.currentAttack === 'charge') {
      this.bossGroundWarning.visible = false;
      for (const l of this.bossVolleyLines) l.visible = false;
      this.bossChargeLane.visible = true;
      const laneLen = BOSS_CONFIG.charge.speed * BOSS_CONFIG.charge.duration;
      const cx = boss.x + boss.chargeDirX * (laneLen * 0.5);
      const cz = boss.z + boss.chargeDirZ * (laneLen * 0.5);
      this.bossChargeLane.position.set(cx, 0.09, cz);
      this.bossChargeLane.scale.set(BOSS_CONFIG.charge.laneHalfWidth * 2, laneLen, 1);
      this.bossChargeLane.rotation.set(-Math.PI / 2, 0, -Math.atan2(boss.chargeDirX, boss.chargeDirZ));
    } else {
      this.bossGroundWarning.visible = false;
      this.bossChargeLane.visible = false;
      const baseAngle = Math.atan2(boss.targetX - boss.x, boss.targetZ - boss.z);
      const count = BOSS_CONFIG.volley.projectileCount;
      const spread = BOSS_CONFIG.volley.spreadRadians;
      for (let i = 0; i < this.bossVolleyLines.length; i++) {
        const line = this.bossVolleyLines[i];
        if (!line) continue;
        const offset = count > 1 ? ((i / (count - 1)) - 0.5) * spread : 0;
        line.visible = true;
        line.position.set(boss.x, 0, boss.z);
        line.rotation.y = baseAngle + offset;
      }
    }
  }

  public consumeEvents(events: readonly SimEvent[]): void {
    const burstScale = this.quality === 'low' ? 0.5 : 1;
    for (const ev of events) {
      switch (ev.type) {
        case 'enemy_hit':
          this.spawnBurst(ev.x, 0.75, ev.z, Math.round(4 * burstScale), 3.6, 0.22, 'cyan');
          break;
        case 'enemy_spawn':
          this.spawnRing(ev.x, ev.z, PALETTE.secondaryMagenta, 0.35, 1.35, 0.35);
          break;
        case 'enemy_death':
          this.spawnBurst(ev.x, 0.65, ev.z, Math.round(7 * burstScale), 4.8, 0.34, 'magenta');
          break;
        case 'nova_burst':
          this.spawnRing(ev.x, ev.z, PALETTE.primaryCyan, 0.6, ev.radius, 0.28);
          break;
        case 'boss_ground_pulse_hit':
          this.spawnRing(ev.x, ev.z, PALETTE.criticalRed, 0.7, ev.radius, 0.32);
          break;
        case 'player_dash':
          this.spawnBurst(ev.x, 0.7, ev.z, Math.round(6 * burstScale), 4.2, 0.25, 'cyan');
          break;
        case 'boss_defeat':
          this.spawnBurst(ev.x, 1.4, ev.z, Math.round(24 * burstScale), 8.5, 0.65, 'orange');
          this.spawnRing(ev.x, ev.z, PALETTE.dangerOrange, 1.0, 8.5, 0.55);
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
    this.shardGeo.dispose();
    this.ringGeo.dispose();
    this.telegraphCircleGeo.dispose();
    this.telegraphLaneGeo.dispose();
    this.orbitGuideRing.geometry.dispose();

    this.pulseBoltMat.dispose();
    this.enemyBoltMat.dispose();
    this.orbitBladeMat.dispose();
    this.orbitGuideMat.dispose();
    this.cyanShardMat.dispose();
    this.magentaShardMat.dispose();
    this.orangeShardMat.dispose();
    this.groundPulseMat.dispose();
    this.chargeLaneMat.dispose();
    this.volleyLineMat.dispose();

    for (const r of this.rings) {
      r.material.dispose();
    }
    for (const l of this.bossVolleyLines) {
      l.geometry.dispose();
    }
  }
}
