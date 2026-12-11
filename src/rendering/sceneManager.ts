import * as THREE from 'three';
import { PALETTE } from '../data/palette';
import type {
  ArenaPickup,
  BoostPad,
  BossEntity,
  EnemyEntity,
  GraphicsQuality,
  PlayerState,
  ProjectileEntity,
  SimEvent,
  VolatileExplosion,
  WeaponLoadoutState,
  XpFragment
} from '../core/types';
import { createMaterialBank, type MaterialBank } from './materials';
import { buildNeonFoundryArena, type ArenaVisualHandle } from './assets/arenaBuilder';
import { CharacterMeshFactory, type AnimatedEntityMesh } from './assets/characterMeshes';
import { VfxPool } from './effects/vfxPool';

export interface SceneRenderState {
  elapsedSeconds: number;
  isMenuPreview: boolean;
  player: PlayerState;
  weapons: WeaponLoadoutState;
  enemies: readonly EnemyEntity[];
  projectiles: readonly ProjectileEntity[];
  xpFragments: readonly XpFragment[];
  arenaPickups: readonly ArenaPickup[];
  volatileExplosions: readonly VolatileExplosion[];
  boostPads: readonly BoostPad[];
  boss: BossEntity | null;
  events: readonly SimEvent[];
}

export class SceneManager {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly materials: MaterialBank;
  private readonly arena: ArenaVisualHandle;
  private readonly meshFactory: CharacterMeshFactory;
  private readonly vfx: VfxPool;

  private readonly playerVisual: AnimatedEntityMesh;
  private readonly enemyVisuals = new Map<number, AnimatedEntityMesh>();
  private readonly xpVisuals = new Map<number, THREE.Mesh>();
  private bossVisual: AnimatedEntityMesh | null = null;

  private readonly camTarget = new THREE.Vector3(0, 0.5, 0);
  private readonly camOffset = new THREE.Vector3(0, 24, 15);
  private readonly projVec = new THREE.Vector3();
  private shakeTimer = 0;
  private shakeStrength = 0;
  private quality: GraphicsQuality = 'high';
  private disposed = false;

  public constructor(container: HTMLElement, quality: GraphicsQuality) {
    this.container = container;
    this.quality = quality;

    this.renderer = new THREE.WebGLRenderer({
      antialias: quality === 'high',
      powerPreference: 'high-performance'
    });
    this.renderer.setClearColor(PALETTE.abyssVoid, 1);
    this.renderer.shadowMap.enabled = quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.abyssVoid);
    this.scene.fog = new THREE.FogExp2(PALETTE.abyssVoid, 0.011);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 160);

    // Mobile-friendly lighting rig: ambient + hemisphere + 1 key directional
    const ambient = new THREE.AmbientLight(0x28385c, 0.65);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(PALETTE.skyHemi, PALETTE.groundHemi, 1.45);
    this.scene.add(hemi);

    this.dirLight = new THREE.DirectionalLight(PALETTE.dirLight, 1.35);
    this.dirLight.position.set(14, 28, 12);
    this.dirLight.castShadow = quality === 'high';
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 75;
    const d = 24;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    this.materials = createMaterialBank();
    this.arena = buildNeonFoundryArena(this.materials);
    this.scene.add(this.arena.group);

    this.meshFactory = new CharacterMeshFactory(this.materials);
    this.playerVisual = this.meshFactory.createPlayer();
    this.scene.add(this.playerVisual.group);

    this.vfx = new VfxPool();
    this.vfx.setQuality(quality);
    this.scene.add(this.vfx.group);

    this.resize();
    window.addEventListener('resize', this.resize);
  }

  public static isWebGLAvailable(): boolean {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext('webgl2') || canvas.getContext('webgl'))
      );
    } catch {
      return false;
    }
  }

  public setQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    this.renderer.shadowMap.enabled = quality === 'high';
    this.dirLight.castShadow = quality === 'high';
    this.vfx.setQuality(quality);
    this.resize();
  }

  public readonly resize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const maxDpr = this.quality === 'high' ? 2 : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  };

  public projectWorldToScreen(
    x: number,
    y: number,
    z: number
  ): { x: number; y: number; visible: boolean; inBounds: boolean } {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) {
      return { x: 0, y: 0, visible: false, inBounds: false };
    }
    this.projVec.set(x, y, z).project(this.camera);
    const sx = (this.projVec.x * 0.5 + 0.5) * width;
    const sy = (-this.projVec.y * 0.5 + 0.5) * height;
    const visible = this.projVec.z >= -1 && this.projVec.z <= 1;
    const inBounds = visible && sx >= 24 && sx <= width - 24 && sy >= 72 && sy <= height - 96;
    return { x: sx, y: sy, visible, inBounds };
  }

  public clearDynamicEntities(): void {
    for (const [, vis] of this.enemyVisuals) {
      this.scene.remove(vis.group);
    }
    this.enemyVisuals.clear();

    for (const [, mesh] of this.xpVisuals) {
      this.scene.remove(mesh);
    }
    this.xpVisuals.clear();

    if (this.bossVisual) {
      this.scene.remove(this.bossVisual.group);
      this.bossVisual = null;
    }
    this.vfx.clearAll();
  }

  public renderFrame(state: SceneRenderState, dt: number): void {
    if (this.disposed) return;

    this.arena.update(state.elapsedSeconds, this.quality);
    this.arena.syncBoostPads(state.boostPads, state.elapsedSeconds);
    this.syncPlayer(state.player, state.elapsedSeconds, dt);
    this.syncEnemies(state.enemies, state.elapsedSeconds);
    this.syncBoss(state.boss, state.elapsedSeconds);
    this.syncXpFragments(state.xpFragments, state.elapsedSeconds);

    this.vfx.syncProjectiles(state.projectiles);
    this.vfx.syncArcOrbit(state.player.x, state.player.z, state.weapons);
    this.vfx.syncPlayerAuras(state.player, state.elapsedSeconds);
    this.vfx.syncSkyLanceSight(state.player, state.weapons, state.enemies);
    this.vfx.syncArenaPickups(state.arenaPickups, state.elapsedSeconds);
    this.vfx.syncVolatileExplosions(state.volatileExplosions, state.elapsedSeconds);
    this.vfx.syncBossTelegraphs(state.boss);
    this.vfx.consumeEvents(state.events);
    this.vfx.update(dt);

    for (const ev of state.events) {
      if (
        ev.type === 'player_hit' ||
        ev.type === 'nova_burst' ||
        ev.type === 'boss_ground_pulse_hit' ||
        ev.type === 'volatile_explode'
      ) {
        this.shakeTimer = 0.16;
        this.shakeStrength =
          ev.type === 'boss_ground_pulse_hit' || ev.type === 'volatile_explode' ? 0.17 : 0.1;
      }
    }

    this.updateCamera(state, dt);
    this.renderer.render(this.scene, this.camera);
  }

  private updateCamera(state: SceneRenderState, dt: number): void {
    const aspectZoom = this.camera.aspect < 0.7 ? 1.18 + (0.7 - this.camera.aspect) * 0.65 : 1.0;

    if (state.isMenuPreview) {
      const orbitAngle = state.elapsedSeconds * 0.18;
      const dist = 29 * aspectZoom;
      this.camera.position.set(
        Math.sin(orbitAngle) * dist * 0.6,
        24 * aspectZoom,
        Math.cos(orbitAngle) * dist * 0.78
      );
      this.camera.lookAt(0, 0.8, 0);
      return;
    }

    const alpha = 1 - Math.exp(-8.5 * Math.max(0.001, dt));
    this.camTarget.x += (state.player.x - this.camTarget.x) * alpha;
    this.camTarget.z += (state.player.z - this.camTarget.z) * alpha;

    let sx = 0;
    let sz = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      sx = Math.sin(state.elapsedSeconds * 65) * this.shakeStrength * (this.shakeTimer / 0.14);
      sz = Math.cos(state.elapsedSeconds * 55) * this.shakeStrength * (this.shakeTimer / 0.14);
    }

    this.camera.position.set(
      this.camTarget.x + this.camOffset.x * aspectZoom + sx,
      this.camTarget.y + this.camOffset.y * aspectZoom,
      this.camTarget.z + this.camOffset.z * aspectZoom + sz
    );
    this.camera.lookAt(this.camTarget.x, 0.5, this.camTarget.z);
  }

  private syncPlayer(player: PlayerState, elapsed: number, _dt: number): void {
    const angle = Math.atan2(player.facingX, player.facingZ);
    this.playerVisual.group.rotation.y = angle;

    const speed = Math.hypot(player.vx, player.vz);
    let bob = 0;
    if (player.y > 0.05) {
      if (this.playerVisual.leftLimb) this.playerVisual.leftLimb.rotation.x = -0.35;
      if (this.playerVisual.rightLimb) this.playerVisual.rightLimb.rotation.x = 0.45;
    } else if (speed > 0.25) {
      const stride = Math.sin(elapsed * 14) * 0.55;
      if (this.playerVisual.leftLimb) this.playerVisual.leftLimb.rotation.x = stride;
      if (this.playerVisual.rightLimb) this.playerVisual.rightLimb.rotation.x = -stride;
      bob = Math.abs(Math.sin(elapsed * 14)) * 0.08;
    } else {
      if (this.playerVisual.leftLimb) this.playerVisual.leftLimb.rotation.x = 0;
      if (this.playerVisual.rightLimb) this.playerVisual.rightLimb.rotation.x = 0;
      bob = Math.sin(elapsed * 3.0) * 0.03;
    }

    const totalY = player.y + bob;
    this.playerVisual.group.position.set(player.x, totalY, player.z);
    if (this.playerVisual.groundGlow) {
      this.playerVisual.groundGlow.position.y = 0.03 - totalY;
      const gScale = Math.max(1.05, 2.0 - player.y * 0.22);
      this.playerVisual.groundGlow.scale.set(gScale, gScale, 1);
    }

    const flash = player.hitFlashTimer > 0;
    this.applyHitFlash(this.playerVisual, flash);
  }

  private syncEnemies(enemies: readonly EnemyEntity[], elapsed: number): void {
    const aliveIds = new Set<number>();

    for (const enemy of enemies) {
      aliveIds.add(enemy.id);
      let vis = this.enemyVisuals.get(enemy.id);
      if (!vis) {
        vis = this.meshFactory.createEnemy(enemy.archetype);
        this.enemyVisuals.set(enemy.id, vis);
        this.scene.add(vis.group);
      }

      const bob =
        enemy.archetype === 'sentry'
          ? Math.sin(elapsed * 4.5 + enemy.phaseOffset) * 0.14
          : Math.abs(Math.sin(elapsed * 9 + enemy.phaseOffset)) * 0.06;

      const totalY = enemy.altitude + bob;
      vis.group.position.set(enemy.x, totalY, enemy.z);
      vis.group.rotation.y = enemy.facingAngle;
      const scale = enemy.isElite ? 1.35 : 1.0;
      vis.group.scale.set(scale, scale, scale);
      if (vis.groundGlow && enemy.altitude > 0.1) {
        vis.groundGlow.position.y = (0.04 - totalY) / scale;
      }

      if (enemy.archetype === 'sentry' && vis.coreMesh) {
        vis.coreMesh.material =
          enemy.windupTimer > 0 ? this.materials.orangeEmissive : this.materials.magentaEmissive;
      }

      if (enemy.archetype === 'scrapper' && vis.leftLimb && vis.rightLimb) {
        const swing = Math.sin(elapsed * 11 + enemy.phaseOffset) * 0.22;
        vis.leftLimb.rotation.x = Math.PI / 2.2 + swing;
        vis.rightLimb.rotation.x = Math.PI / 2.2 - swing;
      }

      this.applyHitFlash(vis, enemy.hitFlashTimer > 0);
    }

    for (const [id, vis] of this.enemyVisuals) {
      if (!aliveIds.has(id)) {
        this.scene.remove(vis.group);
        this.enemyVisuals.delete(id);
      }
    }
  }

  private syncBoss(boss: BossEntity | null, elapsed: number): void {
    if (!boss || !boss.active) {
      if (this.bossVisual) {
        this.scene.remove(this.bossVisual.group);
        this.bossVisual = null;
      }
      return;
    }

    if (!this.bossVisual) {
      this.bossVisual = this.meshFactory.createReactorWarden();
      this.scene.add(this.bossVisual.group);
    }

    this.bossVisual.group.position.set(
      boss.x,
      Math.abs(Math.sin(elapsed * 4.5)) * 0.08,
      boss.z
    );
    this.bossVisual.group.rotation.y = boss.facingAngle;

    if (this.bossVisual.coreMesh) {
      this.bossVisual.coreMesh.rotation.y = elapsed * 3.5;
      this.bossVisual.coreMesh.material =
        boss.phaseState === 'WINDUP' ? this.materials.redEmissive : this.materials.orangeEmissive;
    }

    this.applyHitFlash(this.bossVisual, boss.hitFlashTimer > 0);
  }

  private syncXpFragments(fragments: readonly XpFragment[], elapsed: number): void {
    const aliveIds = new Set<number>();
    for (const frag of fragments) {
      aliveIds.add(frag.id);
      let mesh = this.xpVisuals.get(frag.id);
      if (!mesh) {
        mesh = this.meshFactory.createXpCrystal();
        this.xpVisuals.set(frag.id, mesh);
        this.scene.add(mesh);
      }
      mesh.position.set(
        frag.x,
        0.42 + Math.sin(elapsed * 4.2 + frag.bobOffset) * 0.1,
        frag.z
      );
      mesh.rotation.y = elapsed * 2.4 + frag.bobOffset;
    }

    for (const [id, mesh] of this.xpVisuals) {
      if (!aliveIds.has(id)) {
        this.scene.remove(mesh);
        this.xpVisuals.delete(id);
      }
    }
  }

  private applyHitFlash(vis: AnimatedEntityMesh, flash: boolean): void {
    for (let i = 0; i < vis.bodyMeshes.length; i++) {
      const m = vis.bodyMeshes[i];
      const orig = vis.originalMaterials[i];
      if (!m || !orig) continue;
      m.material = flash ? this.materials.hitFlash : orig;
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('resize', this.resize);
    this.clearDynamicEntities();
    this.arena.dispose();
    this.meshFactory.dispose();
    this.vfx.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
