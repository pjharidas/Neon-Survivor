import * as THREE from 'three';
import { getArenaDefinition } from '../data/arenas';
import { PALETTE } from '../data/palette';
import type {
  ActiveCutsceneView,
  ArenaHazardState,
  ArenaId,
  ArenaInteractable,
  ArenaPickup,
  BoostPad,
  BossEntity,
  BossKind,
  CorridorBarricade,
  CosmeticId,
  EnemyArchetype,
  EnemyEntity,
  GraphicsQuality,
  MineEntity,
  PlayerState,
  ProjectileEntity,
  SectorStagePhase,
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
  cosmetic: CosmeticId;
  cityRestoration: number;
  batterySaver: boolean;
  arena: ArenaHazardState;
  sectorPhase?: SectorStagePhase;
  corridorBarricades?: readonly CorridorBarricade[];
  player: PlayerState;
  weapons: WeaponLoadoutState;
  enemies: readonly EnemyEntity[];
  projectiles: readonly ProjectileEntity[];
  xpFragments: readonly XpFragment[];
  arenaPickups: readonly ArenaPickup[];
  volatileExplosions: readonly VolatileExplosion[];
  boostPads: readonly BoostPad[];
  interactables?: readonly ArenaInteractable[];
  mines: readonly MineEntity[];
  boss: BossEntity | null;
  activeCutscene: ActiveCutsceneView | null;
  events: readonly SimEvent[];
}

export class SceneManager {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly playerLight: THREE.PointLight;
  private readonly envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private readonly materials: MaterialBank;
  private readonly arena: ArenaVisualHandle;
  private readonly meshFactory: CharacterMeshFactory;
  private readonly vfx: VfxPool;

  private readonly playerVisual: AnimatedEntityMesh;
  private readonly enemyVisuals = new Map<number, { archetype: EnemyArchetype; vis: AnimatedEntityMesh }>();
  private readonly enemyPool: Record<EnemyArchetype, AnimatedEntityMesh[]> = {
    scrapper: [],
    needle: [],
    sentry: [],
    bulwark: [],
    aegis_node: [],
    mine_weaver: []
  };
  private readonly aliveEnemyIds = new Set<number>();
  private readonly xpVisuals = new Map<number, THREE.Object3D>();
  private readonly xpPool: THREE.Object3D[] = [];
  private readonly aliveXpIds = new Set<number>();
  private bossVisual: { kind: BossKind; vis: AnimatedEntityMesh } | null = null;
  private lastCosmetic: CosmeticId = 'default';

  private readonly camTarget = new THREE.Vector3(0, 0.5, 0);
  private readonly camOffset = new THREE.Vector3(0, 11.2, 11.4);
  private readonly targetCamOffset = new THREE.Vector3(0, 11.2, 11.4);
  private camLookY = 0.9;
  private cutsceneZoomFactor = 1.0;
  private cinematicBlend = 0;
  private cinemaClock = 0;
  private readonly lastCinemaOffset = new THREE.Vector3(4.2, 5.4, 7.2);
  private readonly lastCinemaLook = new THREE.Vector3(0, 1.2, 0);
  private readonly normalCamPos = new THREE.Vector3();
  private readonly cinemaCamPos = new THREE.Vector3();
  private readonly finalLookTarget = new THREE.Vector3();
  private readonly projVec = new THREE.Vector3();
  private shakeTimer = 0;
  private shakeStrength = 0;
  private quality: GraphicsQuality = 'high';
  private batterySaver = false;
  private adaptiveTier: 0 | 1 | 2 = 0;
  private perfAccumDt = 0;
  private perfFrameCount = 0;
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

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 220);

    // Mobile-friendly lighting rig: ambient + hemisphere + key directional + magenta rim + player cyan glow
    const ambient = new THREE.AmbientLight(0x28385c, 0.58);
    this.scene.add(ambient);

    this.hemiLight = new THREE.HemisphereLight(PALETTE.skyHemi, PALETTE.groundHemi, 1.35);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(PALETTE.dirLight, 1.32);
    this.dirLight.position.set(14, 28, 12);
    this.dirLight.castShadow = quality === 'high';
    this.dirLight.shadow.mapSize.set(512, 512);
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 75;
    const d = 24;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.rimLight = new THREE.DirectionalLight(0xb967ff, 0.95);
    this.rimLight.position.set(-18, 16, -16);
    this.scene.add(this.rimLight);

    this.playerLight = new THREE.PointLight(PALETTE.primaryCyan, 3.4, 10.5, 2.0);
    this.playerLight.position.set(0, 2.1, 3.2);
    this.playerLight.visible = quality === 'high';
    this.scene.add(this.playerLight);

    this.envRenderTarget = this.buildProceduralEnvironment();
    if (this.envRenderTarget && quality === 'high') {
      this.scene.environment = this.envRenderTarget.texture;
    }

    this.materials = createMaterialBank();
    this.arena = buildNeonFoundryArena(this.materials);
    this.scene.add(this.arena.group);

    this.meshFactory = new CharacterMeshFactory(this.materials);
    this.playerVisual = this.meshFactory.createPlayer();
    this.scene.add(this.playerVisual.group);

    this.vfx = new VfxPool(this.materials);
    this.vfx.setQuality(quality);
    this.scene.add(this.vfx.group);

    this.arena.setTheme(getArenaDefinition('sector_9').theme);
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  public setArenaTheme(arenaId: ArenaId): void {
    const { theme } = getArenaDefinition(arenaId);
    this.renderer.setClearColor(theme.voidHex, 1);
    this.scene.background = new THREE.Color(theme.voidHex);
    this.scene.fog = new THREE.FogExp2(theme.voidHex, theme.fogDensity);
    this.hemiLight.color.setHex(theme.hemiSkyHex);
    this.hemiLight.groundColor.setHex(theme.hemiGroundHex);
    this.dirLight.color.setHex(theme.keyLightHex);
    this.rimLight.color.setHex(theme.rimLightHex);
    this.arena.setTheme(theme);
  }

  private buildProceduralEnvironment(): THREE.WebGLRenderTarget | null {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(PALETTE.abyssVoid);

      const panelGeo = new THREE.PlaneGeometry(14, 6);
      const cyanPanelMat = new THREE.MeshBasicMaterial({ color: 0x00b8d4, side: THREE.DoubleSide });
      const magentaPanelMat = new THREE.MeshBasicMaterial({ color: 0xb81d98, side: THREE.DoubleSide });
      const violetPanelMat = new THREE.MeshBasicMaterial({ color: 0x6741d9, side: THREE.DoubleSide });

      const topCyan = new THREE.Mesh(panelGeo, cyanPanelMat);
      topCyan.position.set(0, 12, -10);
      topCyan.lookAt(0, 0, 0);
      envScene.add(topCyan);

      const leftMagenta = new THREE.Mesh(panelGeo, magentaPanelMat);
      leftMagenta.position.set(-12, 8, 2);
      leftMagenta.lookAt(0, 0, 0);
      envScene.add(leftMagenta);

      const rightViolet = new THREE.Mesh(panelGeo, violetPanelMat);
      rightViolet.position.set(12, 8, 6);
      rightViolet.lookAt(0, 0, 0);
      envScene.add(rightViolet);

      const rt = pmrem.fromScene(envScene, 0.04);
      panelGeo.dispose();
      cyanPanelMat.dispose();
      magentaPanelMat.dispose();
      violetPanelMat.dispose();
      pmrem.dispose();
      return rt;
    } catch {
      return null;
    }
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

  public setQuality(quality: GraphicsQuality, batterySaver = this.batterySaver): void {
    this.quality = quality;
    this.batterySaver = batterySaver;
    this.adaptiveTier = 0;
    this.perfAccumDt = 0;
    this.perfFrameCount = 0;
    this.applyAdaptiveTier();
    const effectiveHigh = quality === 'high' && !batterySaver;
    this.playerLight.visible = effectiveHigh;
    this.scene.environment =
      effectiveHigh && this.envRenderTarget ? this.envRenderTarget.texture : null;
    this.vfx.setQuality(effectiveHigh ? 'high' : 'low');
    this.resize();
  }

  private applyAdaptiveTier(): void {
    const shadowsOn = this.quality === 'high' && !this.batterySaver && this.adaptiveTier < 2;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.dirLight.castShadow = shadowsOn;
  }

  public readonly resize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const maxDpr =
      this.quality === 'low' || this.batterySaver
        ? 1.0
        : this.adaptiveTier === 2
          ? 1.0
          : this.adaptiveTier === 1
            ? 1.15
            : 1.5;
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
    for (const [, entry] of this.enemyVisuals) {
      entry.vis.group.visible = false;
      this.applyHitFlash(entry.vis, false);
      const bucket = this.enemyPool[entry.archetype];
      if (bucket.length < 32) {
        bucket.push(entry.vis);
      } else {
        this.scene.remove(entry.vis.group);
      }
    }
    this.enemyVisuals.clear();

    for (const [, mesh] of this.xpVisuals) {
      mesh.visible = false;
      if (this.xpPool.length < 120) {
        this.xpPool.push(mesh);
      } else {
        this.scene.remove(mesh);
      }
    }
    this.xpVisuals.clear();

    if (this.bossVisual) {
      this.scene.remove(this.bossVisual.vis.group);
      this.bossVisual = null;
    }
    this.vfx.clearAll();
  }

  public renderFrame(state: SceneRenderState, dt: number): void {
    if (this.disposed) return;

    if (this.quality === 'high' && !state.isMenuPreview && dt > 0.001 && dt < 0.049) {
      this.perfAccumDt += dt;
      this.perfFrameCount++;
      if (this.perfAccumDt >= 2.0) {
        const avgDt = this.perfAccumDt / this.perfFrameCount;
        this.perfAccumDt = 0;
        this.perfFrameCount = 0;
        if (avgDt > 0.028 && this.adaptiveTier < 2) {
          this.adaptiveTier = (this.adaptiveTier + 1) as 0 | 1 | 2;
          this.applyAdaptiveTier();
          this.resize();
        } else if (avgDt < 0.019 && this.adaptiveTier > 0) {
          this.adaptiveTier = (this.adaptiveTier - 1) as 0 | 1 | 2;
          this.applyAdaptiveTier();
          this.resize();
        }
      }
    }

    if (state.cosmetic !== this.lastCosmetic) {
      this.lastCosmetic = state.cosmetic;
      const jacketHex =
        state.cosmetic === 'cyber_gold'
          ? 0xfef08a
          : state.cosmetic === 'violet_pulse'
            ? 0xddd6fe
            : 0xdbeafe;
      this.materials.heroJacket.color.setHex(jacketHex);
    }

    this.arena.update(
      state.elapsedSeconds,
      this.quality,
      state.player.evolutionStage,
      state.cityRestoration
    );
    this.arena.syncBoostPads(state.boostPads, state.elapsedSeconds);
    this.arena.syncInteractables(state.interactables ?? [], state.elapsedSeconds);
    this.arena.syncArenaHazards(state.arena, state.elapsedSeconds);
    this.arena.syncGauntlet(
      state.sectorPhase ?? 'arena_hold',
      state.corridorBarricades ?? [],
      state.elapsedSeconds
    );
    const lightFocusX = state.isMenuPreview ? 0 : state.player.x;
    const lightFocusZ = state.isMenuPreview ? 0 : state.player.z;
    this.dirLight.position.set(lightFocusX + 14, 28, lightFocusZ + 12);
    this.dirLight.target.position.set(lightFocusX, 0, lightFocusZ);
    this.dirLight.target.updateMatrixWorld();
    this.syncPlayer(state.player, state.weapons, state.elapsedSeconds, dt);
    this.syncEnemies(state.enemies, state.elapsedSeconds);
    this.syncBoss(state.boss, state.elapsedSeconds);
    this.syncXpFragments(state.xpFragments, state.elapsedSeconds);

    this.vfx.syncProjectiles(state.projectiles);
    this.vfx.syncArcOrbit(state.player.x, state.player.z, state.weapons);
    this.vfx.syncPlayerAuras(state.player, state.elapsedSeconds, dt);
    this.vfx.syncSkyLanceSight(state.player, state.weapons, state.enemies, state.boss);
    this.vfx.syncArenaPickups(state.arenaPickups, state.elapsedSeconds);
    this.vfx.syncMines(state.mines, state.elapsedSeconds);
    this.vfx.syncVolatileExplosions(state.volatileExplosions, state.elapsedSeconds);
    this.vfx.syncBossTelegraphs(state.boss);
    this.vfx.consumeEvents(state.events);
    this.vfx.update(dt);

    for (const ev of state.events) {
      if (ev.type === 'earthquake_trigger') {
        this.shakeTimer = 0.95;
        this.shakeStrength = 0.24;
      } else if (
        ev.type === 'player_hit' ||
        ev.type === 'nova_burst' ||
        ev.type === 'boss_ground_pulse_hit' ||
        ev.type === 'volatile_explode' ||
        ev.type === 'barrel_explode'
      ) {
        this.shakeTimer = Math.max(this.shakeTimer, 0.14);
        this.shakeStrength = Math.max(
          this.shakeStrength,
          ev.type === 'boss_ground_pulse_hit' ||
            ev.type === 'volatile_explode' ||
            ev.type === 'barrel_explode'
            ? 0.095
            : 0.05
        );
      }
    }

    this.updateCamera(state, dt);
    this.renderer.render(this.scene, this.camera);
  }

  private updateCamera(state: SceneRenderState, dt: number): void {
    const aspectZoom =
      this.camera.aspect > 1.5
        ? 0.92
        : this.camera.aspect < 0.7
          ? 1.18 + (0.7 - this.camera.aspect) * 0.65
          : 1.0;

    if (state.isMenuPreview) {
      if (this.camera.fov !== 42) {
        this.camera.fov = 42;
        this.camera.updateProjectionMatrix();
      }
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

    const alpha = 1 - Math.exp(-9.5 * Math.max(0.001, dt));
    const yaw = (state.player.cameraYaw ?? 0) + (state.player.recoilYawOffset ?? 0);
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    // 3-Second Bird's-Eye Sky Flyover vs Low-Angle Over-the-Shoulder Action Camera (+ ADS Zoom)
    const aimB = state.player.aimBlend ?? 0;
    const birdTimer = state.player.birdEyeTimer ?? 0;
    const birdDur = Math.max(0.1, state.player.birdEyeDuration || 3.0);
    const isBirdActive = birdTimer > 0;
    let birdLift = 0;
    let swoopX = 0;
    let swoopZ = 0;
    if (isBirdActive) {
      const p = 1 - Math.max(0, Math.min(1, birdTimer / birdDur));
      birdLift = Math.pow(Math.sin(p * Math.PI), 0.45);
      swoopX = Math.sin(p * Math.PI * 1.35) * 7.5 * birdLift;
      swoopZ = (Math.cos(p * Math.PI * 1.15) - 1) * 4.5 * birdLift;
    }

    const lookAhead = (4.0 + aimB * 2.2) * (1 - birdLift * 0.85);
    const focusX = state.player.x + fwdX * lookAhead;
    const focusZ = state.player.z + fwdZ * lookAhead;
    this.camTarget.x += (focusX - this.camTarget.x) * alpha;
    this.camTarget.z += (focusZ - this.camTarget.z) * alpha;

    const pitch = (state.player.cameraPitch ?? 0.24) - (state.player.recoilPitchOffset ?? 0);
    const pitchRel = pitch - 0.24;
    const baseDist = 8.4 - 3.3 * aimB;
    const baseHeight = 5.2 - 1.95 * aimB;
    const shoulderDist = baseDist * Math.cos(pitchRel * 0.55) + 14.0 * birdLift;
    const shoulderHeight = Math.max(1.55, baseHeight + Math.sin(pitchRel) * 6.2) + 32.5 * birdLift;
    const shoulderRight = (1.15 + 0.23 * aimB) * (1 - birdLift) + swoopX;
    this.targetCamOffset.set(
      (-fwdX * shoulderDist + rightX * shoulderRight) * aspectZoom,
      shoulderHeight * aspectZoom,
      (-fwdZ * shoulderDist + rightZ * shoulderRight + swoopZ) * aspectZoom
    );
    const targetLookY =
      Math.max(0.35, 1.45 - Math.sin(pitchRel) * 4.8) * (1 - birdLift) + 0.3 * birdLift;

    const camAlpha = 1 - Math.exp(-(isBirdActive ? 5.5 : 10.5) * Math.max(0.001, dt));
    this.camOffset.lerp(this.targetCamOffset, camAlpha);
    this.camLookY += (targetLookY - this.camLookY) * camAlpha;

    const desiredFov = 42 - 9 * aimB + 12 * birdLift;
    if (Math.abs(this.camera.fov - desiredFov) > 0.15) {
      this.camera.fov += (desiredFov - this.camera.fov) * Math.min(1, dt * 8);
      this.camera.updateProjectionMatrix();
    }

    const inCinema = state.activeCutscene?.mode === 'cinematic';
    const targetZoom = state.activeCutscene && !inCinema ? state.activeCutscene.cameraZoom : 1.0;
    const zoomAlpha = 1 - Math.exp(-5.5 * Math.max(0.001, dt));
    this.cutsceneZoomFactor += (targetZoom - this.cutsceneZoomFactor) * zoomAlpha;
    const totalZoom = this.cutsceneZoomFactor;

    let sx = 0;
    let sz = 0;
    if (this.shakeTimer > 0 && !inCinema) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      sx = Math.sin(state.elapsedSeconds * 65) * this.shakeStrength * (this.shakeTimer / 0.25);
      sz = Math.cos(state.elapsedSeconds * 55) * this.shakeStrength * (this.shakeTimer / 0.25);
    }

    this.normalCamPos.set(
      state.player.x + this.camOffset.x * totalZoom + sx,
      Math.max(1.35, this.camOffset.y * totalZoom),
      state.player.z + this.camOffset.z * totalZoom + sz
    );

    const blendAlpha = 1 - Math.exp(-5.0 * Math.max(0.001, dt));
    this.cinematicBlend += ((inCinema ? 1 : 0) - this.cinematicBlend) * blendAlpha;
    const smoothBlend =
      this.cinematicBlend * this.cinematicBlend * (3 - 2 * this.cinematicBlend);

    let dutchRoll = 0;
    if (inCinema && state.activeCutscene) {
      this.cinemaClock += dt;
      const t = this.cinemaClock;
      const shot = state.activeCutscene.beatIndex % 3;
      const focus = state.activeCutscene.cameraFocus;
      if (focus === 'boss' && state.boss && state.boss.active) {
        this.lastCinemaLook.set(state.boss.x, 2.2, state.boss.z);
        if (shot === 0) {
          this.lastCinemaOffset.set(Math.sin(t * 0.65) * 6.5, 4.8, Math.cos(t * 0.65) * 9.5);
          dutchRoll = 0.045;
        } else if (shot === 1) {
          this.lastCinemaOffset.set(-5.2, 2.4 + Math.sin(t * 0.8) * 1.8, 8.8);
          dutchRoll = -0.04;
        } else {
          this.lastCinemaOffset.set(Math.sin(t * 0.5) * 9.5, 8.4, 11.2);
        }
      } else if (focus === 'arena') {
        this.lastCinemaLook.set(state.player.x * 0.35, 2.2, state.player.z - 8.0);
        this.lastCinemaOffset.set(Math.sin(t * 0.35) * 12.5, 11.5 - Math.sin(t * 0.4) * 3.0, 17.5);
        dutchRoll = Math.sin(t * 0.4) * 0.03;
      } else {
        this.lastCinemaLook.set(state.player.x, 1.3, state.player.z);
        if (shot === 0) {
          // Dramatic low 140-degree orbit around Kai with subtle Dutch tilt
          const orb = t * 0.75 - 0.9;
          this.lastCinemaOffset.set(Math.sin(orb) * 6.2, 3.6, Math.cos(orb) * 6.2);
          dutchRoll = 0.04;
        } else if (shot === 1) {
          // Rising crane reveal from ground height
          this.lastCinemaOffset.set(-4.4, 2.1 + (t % 4) * 1.1, 6.2);
          dutchRoll = -0.035;
        } else {
          // High skyline swoop closing in on Kai
          this.lastCinemaOffset.set(7.2 - Math.sin(t * 0.6) * 2.5, 7.6, 8.4);
        }
      }
    }

    if (smoothBlend > 0.004) {
      this.cinemaCamPos.set(
        this.lastCinemaLook.x + this.lastCinemaOffset.x * (aspectZoom * 0.92),
        this.lastCinemaOffset.y * (aspectZoom * 0.92),
        this.lastCinemaLook.z + this.lastCinemaOffset.z * (aspectZoom * 0.92)
      );
      this.camera.position.lerpVectors(this.normalCamPos, this.cinemaCamPos, smoothBlend);
      this.finalLookTarget.set(this.camTarget.x, this.camLookY, this.camTarget.z).lerp(
        this.lastCinemaLook,
        smoothBlend
      );
      this.camera.lookAt(this.finalLookTarget);
      if (Math.abs(dutchRoll) > 0.001) {
        this.camera.rotateZ(dutchRoll * smoothBlend);
      }
      return;
    }

    this.camera.position.copy(this.normalCamPos);
    this.camera.lookAt(this.camTarget.x, this.camLookY, this.camTarget.z);
  }

  private syncPlayer(
    player: PlayerState,
    weapons: WeaponLoadoutState,
    elapsed: number,
    _dt: number
  ): void {
    const angle = Math.atan2(player.facingX, player.facingZ);
    this.playerVisual.group.rotation.y = angle;

    // Visible Gun Arsenal Models, Pitch Aim Tilt, Recoil Kickback & Muzzle Flash
    const activeGun = weapons.pulseBolt.activeGun ?? 'pulse_rifle';
    const hasLeftGun = weapons.pulseBolt.projectileCount > 1 || activeGun === 'neon_smg';
    const hasRailBarrel =
      weapons.pulseBolt.pierce > 0 ||
      weapons.pulseBolt.evolved ||
      weapons.pulseBolt.damage > 20;
    const maxRecoil = activeGun === 'rail_cannon' ? 0.22 : activeGun === 'scatter_shotgun' ? 0.18 : 0.12;
    const recoilNorm = Math.max(0, Math.min(1, (player.gunRecoilTimer ?? 0) / maxRecoil));
    const gunPitch = Math.max(-0.55, Math.min(0.25, (player.cameraPitch ?? 0.24) - 0.24));

    if (this.playerVisual.gunRifleGroup) this.playerVisual.gunRifleGroup.visible = activeGun === 'pulse_rifle';
    if (this.playerVisual.gunShotgunGroup) this.playerVisual.gunShotgunGroup.visible = activeGun === 'scatter_shotgun';
    if (this.playerVisual.gunSmgGroup) this.playerVisual.gunSmgGroup.visible = activeGun === 'neon_smg';
    if (this.playerVisual.gunRailGroup) this.playerVisual.gunRailGroup.visible = activeGun === 'rail_cannon';

    const recPitch = player.recoilPitchOffset ?? 0;
    if (this.playerVisual.rightGunGroup) {
      this.playerVisual.rightGunGroup.position.z = 0.46 - recoilNorm * 0.14;
      this.playerVisual.rightGunGroup.rotation.x = gunPitch * 0.55 - recoilNorm * 0.38 - recPitch * 0.8;
    }
    if (this.playerVisual.railUpgradeGroup) {
      this.playerVisual.railUpgradeGroup.visible = hasRailBarrel && activeGun !== 'rail_cannon';
    }
    if (this.playerVisual.muzzleFlashMesh) {
      this.playerVisual.muzzleFlashMesh.position.z = activeGun === 'rail_cannon' ? 0.98 : 0.72;
      this.playerVisual.muzzleFlashMesh.visible = recoilNorm > 0.45;
      const fs = (activeGun === 'scatter_shotgun' ? 1.25 : 0.95) + recoilNorm * 0.8;
      this.playerVisual.muzzleFlashMesh.scale.set(fs, fs, fs * 1.35);
      this.playerVisual.muzzleFlashMesh.rotation.z = elapsed * 24;
    }
    if (this.playerVisual.leftGunGroup) {
      this.playerVisual.leftGunGroup.visible = hasLeftGun;
      this.playerVisual.leftGunGroup.position.z = 0.42 - recoilNorm * 0.12;
      this.playerVisual.leftGunGroup.rotation.x = gunPitch * 0.55 - recoilNorm * 0.32 - recPitch * 0.7;
    }
    if (this.playerVisual.leftMuzzleFlashMesh) {
      this.playerVisual.leftMuzzleFlashMesh.visible = hasLeftGun && recoilNorm > 0.45;
      const lfs = 0.85 + recoilNorm * 0.65;
      this.playerVisual.leftMuzzleFlashMesh.scale.set(lfs, lfs, lfs * 1.25);
    }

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
    const stage = player.evolutionStage;
    const heroScale = stage >= 3 ? 1.12 : stage === 2 ? 1.06 : stage === 1 ? 1.0 : 0.94;
    this.playerVisual.group.scale.set(heroScale, heroScale, heroScale);
    if (this.playerVisual.headGroup) {
      const headScale = stage === 0 ? 1.26 : stage === 1 ? 1.08 : 1.0;
      this.playerVisual.headGroup.scale.set(headScale, headScale, headScale);
      if (stage === 0) {
        this.playerVisual.headGroup.rotation.z = Math.sin(elapsed * 5.2) * 0.08;
      } else {
        this.playerVisual.headGroup.rotation.z = 0;
      }
    }
    if (this.playerVisual.stage0Group) this.playerVisual.stage0Group.visible = stage === 0;
    if (this.playerVisual.stage1Group) this.playerVisual.stage1Group.visible = stage >= 1;
    if (this.playerVisual.stage2Group) this.playerVisual.stage2Group.visible = stage >= 2;
    if (this.playerVisual.stage3Group) this.playerVisual.stage3Group.visible = stage >= 3;
    if (stage >= 3 && this.playerVisual.leftWing && this.playerVisual.rightWing) {
      const flap = Math.sin(elapsed * 8) * 0.14;
      this.playerVisual.leftWing.rotation.y = 0.15 + flap;
      this.playerVisual.rightWing.rotation.y = -0.15 - flap;
    }

    this.playerVisual.group.rotation.x =
      player.dashTimer > 0
        ? 0.24
        : player.y > 0.1
          ? -Math.min(0.18, Math.max(-0.14, player.vy * 0.02))
          : Math.min(0.14, speed * 0.022);
    if (this.playerVisual.thrusterMesh) {
      const surge =
        player.dashTimer > 0 || player.boostTimer > 0 || player.y > 0.1
          ? 1.65
          : speed > 0.3
            ? 1.15 + Math.sin(elapsed * 18) * 0.12
            : 0.78;
      this.playerVisual.thrusterMesh.scale.set(1, surge, 1);
    }
    if (this.playerVisual.groundGlow) {
      this.playerVisual.groundGlow.position.y = (0.03 - totalY) / heroScale;
      const gScale = Math.max(1.05, 2.0 - player.y * 0.22);
      this.playerVisual.groundGlow.scale.set(gScale, gScale, 1);
    }

    this.playerLight.position.set(player.x, totalY + 2.0, player.z);
    this.playerLight.intensity =
      player.dashTimer > 0 || player.overdriveTimer > 0 || player.boostTimer > 0 ? 4.8 : 3.4;

    const flash = player.hitFlashTimer > 0;
    this.applyHitFlash(this.playerVisual, flash);
  }

  private syncEnemies(enemies: readonly EnemyEntity[], elapsed: number): void {
    this.aliveEnemyIds.clear();

    for (const enemy of enemies) {
      this.aliveEnemyIds.add(enemy.id);
      let entry = this.enemyVisuals.get(enemy.id);
      if (!entry) {
        const pooled = this.enemyPool[enemy.archetype].pop();
        if (pooled) {
          pooled.group.visible = true;
          this.applyHitFlash(pooled, false);
          entry = { archetype: enemy.archetype, vis: pooled };
        } else {
          const vis = this.meshFactory.createEnemy(enemy.archetype);
          this.scene.add(vis.group);
          entry = { archetype: enemy.archetype, vis };
        }
        this.enemyVisuals.set(enemy.id, entry);
      }
      const vis = entry.vis;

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

      if (enemy.archetype === 'sentry') {
        if (vis.coreMesh) {
          const targetMat =
            enemy.windupTimer > 0 ? this.materials.orangeEmissive : this.materials.magentaEmissive;
          if (vis.coreMesh.material !== targetMat) vis.coreMesh.material = targetMat;
        }
        if (vis.spinMesh) {
          vis.spinMesh.rotation.z = elapsed * 2.2 + enemy.phaseOffset;
        }
      }

      if (enemy.archetype === 'scrapper' && vis.leftLimb && vis.rightLimb) {
        const swing = Math.sin(elapsed * 11 + enemy.phaseOffset) * 0.22;
        vis.leftLimb.rotation.x = Math.PI / 2.2 + swing;
        vis.rightLimb.rotation.x = Math.PI / 2.2 - swing;
      }

      if (enemy.archetype === 'aegis_node' && vis.spinMesh) {
        vis.spinMesh.rotation.z = elapsed * 1.4 + enemy.phaseOffset;
      }

      this.applyHitFlash(vis, enemy.hitFlashTimer > 0);
    }

    for (const [id, entry] of this.enemyVisuals) {
      if (!this.aliveEnemyIds.has(id)) {
        entry.vis.group.visible = false;
        this.applyHitFlash(entry.vis, false);
        const bucket = this.enemyPool[entry.archetype];
        if (bucket.length < 32) {
          bucket.push(entry.vis);
        } else {
          this.scene.remove(entry.vis.group);
        }
        this.enemyVisuals.delete(id);
      }
    }
  }

  private syncBoss(boss: BossEntity | null, elapsed: number): void {
    if (!boss || !boss.active) {
      if (this.bossVisual) {
        this.scene.remove(this.bossVisual.vis.group);
        this.bossVisual = null;
      }
      return;
    }

    if (!this.bossVisual || this.bossVisual.kind !== boss.kind) {
      if (this.bossVisual) {
        this.scene.remove(this.bossVisual.vis.group);
      }
      const vis = this.meshFactory.createBoss(boss.kind);
      this.scene.add(vis.group);
      this.bossVisual = { kind: boss.kind, vis };
    }

    const vis = this.bossVisual.vis;
    const hoverBob = boss.isFlying
      ? Math.sin(elapsed * 3.8) * 0.16
      : Math.abs(Math.sin(elapsed * 4.5)) * 0.08;
    const totalY = boss.altitude + hoverBob;
    vis.group.position.set(boss.x, totalY, boss.z);
    vis.group.rotation.y = boss.facingAngle;

    if (vis.groundGlow) {
      vis.groundGlow.position.y = 0.04 - totalY;
    }

    if (vis.stage2Group) {
      vis.stage2Group.visible = boss.phase >= 2;
    }

    if (vis.coreMesh) {
      vis.coreMesh.rotation.y = elapsed * 3.5;
      vis.coreMesh.material =
        boss.phaseState === 'WINDUP' ? this.materials.redEmissive : this.materials.orangeEmissive;
    }
    if (vis.spinMesh) {
      vis.spinMesh.rotation.z = -elapsed * 1.8;
    }
    if (boss.kind === 'foundry_breaker' && vis.leftLimb && vis.rightLimb) {
      const hammerSwing =
        boss.currentAttack === 'hammer_sweep' && boss.phaseState === 'WINDUP'
          ? -0.85
          : Math.sin(elapsed * 5.2) * 0.18;
      vis.leftLimb.rotation.x = hammerSwing;
      vis.rightLimb.rotation.x = hammerSwing;
    }

    this.applyHitFlash(vis, boss.hitFlashTimer > 0);
  }

  private syncXpFragments(fragments: readonly XpFragment[], elapsed: number): void {
    this.aliveXpIds.clear();
    for (const frag of fragments) {
      this.aliveXpIds.add(frag.id);
      let mesh = this.xpVisuals.get(frag.id);
      if (!mesh) {
        const pooled = this.xpPool.pop();
        if (pooled) {
          pooled.visible = true;
          mesh = pooled;
        } else {
          mesh = this.meshFactory.createXpCrystal();
          this.scene.add(mesh);
        }
        this.xpVisuals.set(frag.id, mesh);
      }
      mesh.position.set(
        frag.x,
        0.42 + Math.sin(elapsed * 4.2 + frag.bobOffset) * 0.1,
        frag.z
      );
      mesh.rotation.y = elapsed * 2.4 + frag.bobOffset;
    }

    for (const [id, mesh] of this.xpVisuals) {
      if (!this.aliveXpIds.has(id)) {
        mesh.visible = false;
        if (this.xpPool.length < 120) {
          this.xpPool.push(mesh);
        } else {
          this.scene.remove(mesh);
        }
        this.xpVisuals.delete(id);
      }
    }
  }

  private applyHitFlash(vis: AnimatedEntityMesh, flash: boolean): void {
    for (let i = 0; i < vis.bodyMeshes.length; i++) {
      const m = vis.bodyMeshes[i];
      const orig = vis.originalMaterials[i];
      if (!m || !orig) continue;
      const target = flash ? this.materials.hitFlash : orig;
      if (m.material !== target) {
        m.material = target;
      }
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
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
