import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { getArenaDefinition } from '../data/arenas';
import { SIMULATION_CONFIG } from '../data/config';
import { PersistenceService } from '../core/persistence';
import type {
  ArenaId,
  BossKind,
  ChallengeModeId,
  CosmeticId,
  GameSettings,
  GunType,
  HudSnapshot,
  PermanentPerks,
  PersistentData,
  RunSummary,
  SimEvent
} from '../core/types';
import { GameSimulation } from '../gameplay/simulation';
import { InputManager } from '../input/inputManager';
import { SceneManager } from '../rendering/sceneManager';
import { CombatOverlay2D } from '../rendering/combatOverlay2d';
import { AudioManager } from '../audio/audioManager';

export interface NeonSurvivorTestBridge {
  getSnapshot: () => HudSnapshot;
  advanceSimulation: (seconds: number, stepSize?: number) => void;
  setElapsedSeconds: (seconds: number) => void;
  openCorridor: () => void;
  enterBossChamber: () => void;
  chargeEarthquake: (amount?: number) => void;
  triggerEarthquake: () => boolean;
  triggerBirdEye: () => boolean;
  setCameraYaw: (yaw: number) => void;
  triggerBoss: () => void;
  triggerMiniBoss: (kind: Exclude<BossKind, 'reactor_warden'>) => void;
  damageBoss: (amount: number) => void;
  damagePlayer: (amount: number) => void;
  grantXp: (amount: number) => void;
  selectArena: (id: ArenaId) => void;
}

declare global {
  interface Window {
    __NEON_SURVIVOR_TEST__?: NeonSurvivorTestBridge;
  }
}

export class GameController {
  private readonly persistence = new PersistenceService();
  private persistentData: PersistentData;
  private readonly simulation: GameSimulation;
  private readonly input = new InputManager();
  private readonly audio: AudioManager;
  private scene: SceneManager | null = null;
  private overlay: CombatOverlay2D | null = null;

  private readonly listeners = new Set<(snapshot: HudSnapshot) => void>();
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudTimer = 0;
  private menuClock = 0;
  private capListenersCleanup: (() => void) | null = null;
  private quickPickCleanup: (() => void) | null = null;
  private pointerControlCleanup: (() => void) | null = null;
  private canvasContainer: HTMLElement | null = null;
  private upgradeHoldSlot: number | null = null;
  private upgradeHoldRatio = 0;
  private readonly pendingVisualEvents: SimEvent[] = [];

  public constructor() {
    this.persistentData = this.persistence.load();
    this.simulation = new GameSimulation(this.persistentData);
    this.audio = new AudioManager(this.persistentData.settings);
  }

  public mount(container: HTMLElement, overlayCanvas?: HTMLCanvasElement | null): boolean {
    if (!SceneManager.isWebGLAvailable()) {
      return false;
    }

    this.scene = new SceneManager(container, this.persistentData.settings.quality);
    this.canvasContainer = container;
    this.scene.setQuality(
      this.persistentData.settings.quality,
      this.persistentData.settings.batterySaver
    );
    this.scene.setArenaTheme(this.persistentData.selectedArena);
    this.audio.setMusicIntensity(getArenaDefinition(this.persistentData.selectedArena).number);
    if (overlayCanvas) {
      this.overlay = new CombatOverlay2D(overlayCanvas);
    }
    this.input.attach();
    this.input.setCallbacks(() => this.togglePause());

    if (typeof window !== 'undefined') {
      const onQuickPickKey = (e: KeyboardEvent): void => {
        const idx =
          e.code === 'Digit1' || e.code === 'Numpad1'
            ? 0
            : e.code === 'Digit2' || e.code === 'Numpad2'
              ? 1
              : e.code === 'Digit3' || e.code === 'Numpad3'
                ? 2
                : e.code === 'Digit4' || e.code === 'Numpad4'
                  ? 3
                  : -1;
        if (idx < 0) return;
        if (this.simulation.state === 'LEVEL_UP') {
          if (idx < this.simulation.pendingChoices.length) {
            this.chooseUpgrade(idx);
          }
        } else if (
          this.simulation.state === 'PLAYING' &&
          !this.simulation.activeCutscene &&
          this.simulation.pendingChoices.length === 0
        ) {
          this.input.selectGunIndex(idx);
        }
      };
      window.addEventListener('keydown', onQuickPickKey);
      this.quickPickCleanup = () => window.removeEventListener('keydown', onQuickPickKey);

      let lastMouseX: number | null = null;
      let lastMouseY: number | null = null;
      const isInteractiveTarget = (target: EventTarget | null): boolean =>
        target instanceof Element &&
        Boolean(target.closest('.hud-interactive, .joystick-zone, button, input, a'));

      const onPointerDown = (e: PointerEvent): void => {
        if (e.pointerType !== 'mouse') return;
        if (this.simulation.state !== 'PLAYING' || this.simulation.activeCutscene) return;
        if (isInteractiveTarget(e.target)) return;
        this.input.setAimMode('web');
        if (e.button === 0) {
          this.input.setFireHeld(true);
          try {
            if (document.pointerLockElement !== container) {
              const maybePromise = container.requestPointerLock?.() as unknown;
              if (maybePromise && typeof (maybePromise as Promise<void>).catch === 'function') {
                void (maybePromise as Promise<void>).catch(() => {});
              }
            }
          } catch {
            // Pointer lock optional (e.g. headless or restricted embedded views)
          }
        } else if (e.button === 2) {
          this.input.setAimHeld(true);
        }
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      };
      const onPointerUp = (e: PointerEvent): void => {
        if (e.pointerType !== 'mouse') return;
        if (e.button === 2) {
          this.input.setAimHeld(false);
        } else if (e.button === 0) {
          this.input.setFireHeld(false);
        } else {
          this.input.setFireHeld(false);
          this.input.setAimHeld(false);
        }
        lastMouseX = null;
        lastMouseY = null;
      };
      const onContextMenu = (e: MouseEvent): void => {
        if (this.simulation.state === 'PLAYING' && !this.simulation.activeCutscene) {
          e.preventDefault();
        }
      };
      const onPointerMove = (e: PointerEvent): void => {
        if (e.pointerType !== 'mouse') return;
        if (this.simulation.state !== 'PLAYING' || this.simulation.activeCutscene) {
          lastMouseX = null;
          lastMouseY = null;
          return;
        }
        const locked = document.pointerLockElement === container;
        const onHudLookLayer =
          e.target instanceof Element &&
          Boolean(e.target.closest('.hud-layer')) &&
          !isInteractiveTarget(e.target);
        if (!locked) {
          if (
            isInteractiveTarget(e.target) ||
            (!onHudLookLayer &&
              e.target !== container &&
              e.target !== overlayCanvas &&
              !container.contains(e.target as Node))
          ) {
            lastMouseX = null;
            lastMouseY = null;
            return;
          }
        }
        const dx =
          locked && typeof e.movementX === 'number'
            ? e.movementX
            : lastMouseX !== null
              ? e.clientX - lastMouseX
              : 0;
        const dy =
          locked && typeof e.movementY === 'number'
            ? e.movementY
            : lastMouseY !== null
              ? e.clientY - lastMouseY
              : 0;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        const safeDx = Math.abs(dx) < 120 ? dx : 0;
        const safeDy = Math.abs(dy) < 120 ? dy : 0;
        if (Math.abs(safeDx) > 0 || Math.abs(safeDy) > 0) {
          this.input.setAimMode('web');
          this.input.addLookDelta(safeDx, safeDy);
        }
      };
      const onWheel = (e: WheelEvent): void => {
        if (this.simulation.state !== 'PLAYING' || this.simulation.activeCutscene) return;
        if (Math.abs(e.deltaY) >= 4) {
          this.input.cycleGun(e.deltaY > 0 ? 1 : -1);
        }
      };

      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('wheel', onWheel, { passive: true });
      window.addEventListener('contextmenu', onContextMenu);
      this.pointerControlCleanup = () => {
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('wheel', onWheel);
        window.removeEventListener('contextmenu', onContextMenu);
      };
    }

    this.setupLifecycleListeners();
    this.installTestBridge();

    this.lastTimestamp = performance.now();
    this.publishSnapshot();
    this.rafId = requestAnimationFrame(this.tick);
    return true;
  }

  public unmount(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.detach();
    this.quickPickCleanup?.();
    this.quickPickCleanup = null;
    this.pointerControlCleanup?.();
    this.pointerControlCleanup = null;
    this.capListenersCleanup?.();
    this.capListenersCleanup = null;
    this.canvasContainer = null;
    this.scene?.dispose();
    this.scene = null;
    this.overlay?.clear();
    this.overlay = null;
    this.audio.dispose();
    if (typeof window !== 'undefined') {
      delete window.__NEON_SURVIVOR_TEST__;
    }
  }

  public subscribe(listener: (snapshot: HudSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.simulation.getHudSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): HudSnapshot {
    return {
      ...this.simulation.getHudSnapshot(),
      upgradeHoldSlot: this.upgradeHoldSlot,
      upgradeHoldRatio: this.upgradeHoldRatio
    };
  }

  public startRun(): void {
    this.audio.unlock();
    this.scene?.clearDynamicEntities();
    this.scene?.setArenaTheme(this.persistentData.selectedArena);
    this.overlay?.clear();
    this.upgradeHoldSlot = null;
    this.upgradeHoldRatio = 0;
    this.pendingVisualEvents.length = 0;
    this.simulation.startNewRun();
    this.audio.setMusicIntensity(getArenaDefinition(this.simulation.currentArena.id).number);
    this.audio.setMusicMode('gameplay');
    this.publishSnapshot();
  }

  public selectArena(id: ArenaId): void {
    if (!this.persistentData.unlockedArenas.includes(id)) return;
    this.persistentData = {
      ...this.persistentData,
      selectedArena: id
    };
    this.persistence.save(this.persistentData);
    this.simulation.updatePersistentData(this.persistentData);
    this.scene?.setArenaTheme(id);
    this.audio.setMusicIntensity(getArenaDefinition(id).number);
    this.publishSnapshot();
  }

  public startNextArena(): void {
    const nextId = this.simulation.runSummary?.nextArenaId;
    if (!nextId) return;
    if (this.persistentData.unlockedArenas.includes(nextId)) {
      this.selectArena(nextId);
    }
    this.startRun();
  }

  public pause(): void {
    if (this.simulation.pause()) {
      this.audio.suspend();
      this.publishSnapshot();
    }
  }

  public resume(): void {
    this.audio.unlock();
    if (this.simulation.resume()) {
      this.audio.resume('gameplay');
      this.lastTimestamp = performance.now();
      this.publishSnapshot();
    }
  }

  public togglePause(): void {
    if (this.simulation.state === 'PLAYING') {
      this.pause();
    } else if (this.simulation.state === 'PAUSED') {
      this.resume();
    }
  }

  public returnToMainMenu(): void {
    this.simulation.returnToMainMenu();
    this.scene?.clearDynamicEntities();
    this.overlay?.clear();
    this.upgradeHoldSlot = null;
    this.upgradeHoldRatio = 0;
    this.audio.setMusicMode('menu');
    this.publishSnapshot();
  }

  public chooseUpgrade(index: number): void {
    if (this.simulation.chooseUpgrade(index)) {
      this.audio.unlock();
      const events = this.simulation.flushEvents();
      this.audio.handleEvents(events);
      this.overlay?.consumeEvents(events);
      this.pendingVisualEvents.push(...events);
      this.upgradeHoldSlot = null;
      this.upgradeHoldRatio = 0;
      this.publishSnapshot();
    }
  }

  public setJoystickVector(x: number, z: number): void {
    this.input.setJoystickVector(x, z);
  }

  public triggerDash(): void {
    this.audio.unlock();
    this.input.triggerDash();
  }

  public triggerJump(): void {
    this.audio.unlock();
    this.input.triggerJump();
  }

  public triggerBirdEye(): void {
    this.audio.unlock();
    this.input.triggerBirdEye();
  }

  public triggerEarthquake(): void {
    this.audio.unlock();
    this.input.triggerEarthquake();
  }

  public addLookDelta(dx: number, dy = 0, fromTouch = false): void {
    if (fromTouch) {
      this.input.setAimMode('touch');
    }
    this.input.addLookDelta(dx, dy);
  }

  public toggleAim(): void {
    this.audio.unlock();
    this.input.setAimMode('touch');
    this.input.toggleAim();
  }

  public setAimHeld(active: boolean): void {
    this.input.setAimHeld(active);
  }

  public selectGun(gun: GunType): void {
    this.audio.unlock();
    if (this.simulation.selectGun(gun)) {
      const events = this.simulation.flushEvents();
      this.audio.handleEvents(events);
      this.overlay?.consumeEvents(events);
      this.pendingVisualEvents.push(...events);
      this.publishSnapshot();
    }
  }

  public cycleGun(delta: 1 | -1 = 1): void {
    this.audio.unlock();
    if (this.simulation.cycleGun(delta)) {
      const events = this.simulation.flushEvents();
      this.audio.handleEvents(events);
      this.overlay?.consumeEvents(events);
      this.pendingVisualEvents.push(...events);
      this.publishSnapshot();
    }
  }

  public setFireHeld(active: boolean): void {
    this.input.setAimMode('touch');
    this.input.setFireHeld(active);
  }

  public advanceCutscene(): void {
    this.audio.unlock();
    this.audio.playUiAdvance();
    this.simulation.advanceCutscene();
    const events = this.simulation.flushEvents();
    this.audio.handleEvents(events);
    this.overlay?.consumeEvents(events);
    this.pendingVisualEvents.push(...events);
    this.publishSnapshot();
  }

  public dismissCutscene(): void {
    this.audio.unlock();
    this.audio.playUiAdvance();
    this.simulation.dismissCutscene();
    const events = this.simulation.flushEvents();
    this.audio.handleEvents(events);
    this.overlay?.consumeEvents(events);
    this.pendingVisualEvents.push(...events);
    this.publishSnapshot();
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    const merged: GameSettings = {
      ...this.persistentData.settings,
      ...partial
    };
    this.persistentData = {
      ...this.persistentData,
      settings: merged
    };
    this.persistence.save(this.persistentData);
    this.simulation.updatePersistentData(this.persistentData);
    this.audio.updateSettings(merged);
    this.scene?.setQuality(merged.quality, merged.batterySaver);
    this.publishSnapshot();
  }

  public resetSavedData(): void {
    this.persistentData = this.persistence.resetAll();
    this.simulation.updatePersistentData(this.persistentData);
    this.audio.updateSettings(this.persistentData.settings);
    this.scene?.setQuality(
      this.persistentData.settings.quality,
      this.persistentData.settings.batterySaver
    );
    this.publishSnapshot();
  }

  public purchaseOrSelectCosmetic(id: CosmeticId): void {
    const costs: Record<CosmeticId, number> = {
      default: 0,
      cyber_gold: 25,
      violet_pulse: 40
    };
    const unlocked = this.persistentData.unlockedCosmetics;
    if (unlocked.includes(id)) {
      this.persistentData = { ...this.persistentData, selectedCosmetic: id };
    } else {
      const cost = costs[id];
      if (this.persistentData.gridFragments < cost) return;
      this.persistentData = {
        ...this.persistentData,
        gridFragments: this.persistentData.gridFragments - cost,
        unlockedCosmetics: [...unlocked, id],
        selectedCosmetic: id
      };
    }
    this.persistence.save(this.persistentData);
    this.simulation.updatePersistentData(this.persistentData);
    this.publishSnapshot();
  }

  public upgradePerk(key: keyof PermanentPerks): void {
    const rank = this.persistentData.perks[key];
    if (rank >= 3) return;
    const cost = 15 * (rank + 1);
    if (this.persistentData.gridFragments < cost) return;
    this.persistentData = {
      ...this.persistentData,
      gridFragments: this.persistentData.gridFragments - cost,
      perks: {
        ...this.persistentData.perks,
        [key]: rank + 1
      }
    };
    this.persistence.save(this.persistentData);
    this.simulation.updatePersistentData(this.persistentData);
    this.publishSnapshot();
  }

  public setChallengeMode(mode: ChallengeModeId): void {
    if (mode !== 'none' && this.persistentData.victories <= 0) return;
    this.persistentData = {
      ...this.persistentData,
      activeChallenge: mode
    };
    this.persistence.save(this.persistentData);
    this.simulation.updatePersistentData(this.persistentData);
    this.publishSnapshot();
  }

  public unlockAudioFromGesture(): void {
    this.audio.unlock();
    if (this.simulation.state === 'MAIN_MENU') {
      this.audio.setMusicMode('menu');
    }
  }

  private readonly tick = (timestamp: number): void => {
    const rawDt = Math.max(0, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;
    const dt = Math.min(SIMULATION_CONFIG.maxDeltaSeconds, rawDt);

    const prevState = this.simulation.state;
    const prevHoldSlot = this.upgradeHoldSlot;
    let events: ReturnType<GameSimulation['step']> = [];

    if (prevState === 'PLAYING') {
      const hold = this.input.updateUpgradeHold(
        dt,
        this.simulation.pendingChoices.length > 0,
        SIMULATION_CONFIG.upgradeHoldDurationSeconds
      );
      if (hold.completedIndex !== null) {
        this.chooseUpgrade(hold.completedIndex);
      } else {
        if (hold.slot !== null && prevHoldSlot !== hold.slot) {
          this.audio.unlock();
          this.audio.playHoldTick(hold.slot);
        }
        this.upgradeHoldSlot = hold.slot;
        this.upgradeHoldRatio = hold.ratio;
      }

      const inputState = this.input.consumeInput();
      events = this.simulation.step(dt, inputState, (summary) =>
        this.handleRunFinished(summary)
      );
      this.audio.handleEvents(events);
      this.handleSectorEvents(events);
      if (this.simulation.state === 'PLAYING') {
        this.audio.setMusicMode(this.simulation.boss?.active ? 'boss' : 'gameplay');
      }
    } else if (prevState === 'MAIN_MENU') {
      this.upgradeHoldSlot = null;
      this.upgradeHoldRatio = 0;
      this.menuClock += dt;
    }

    const nextState = this.simulation.state;
    if (
      (nextState !== 'PLAYING' || this.simulation.activeCutscene) &&
      typeof document !== 'undefined' &&
      this.canvasContainer &&
      document.pointerLockElement === this.canvasContainer
    ) {
      document.exitPointerLock?.();
    }
    const isMenu = nextState === 'MAIN_MENU';
    const renderEvents =
      this.pendingVisualEvents.length > 0
        ? [...this.pendingVisualEvents.splice(0), ...events]
        : events;
    const cityRestoration = Math.min(
      1,
      this.persistentData.victories * 0.25 + this.persistentData.discoveredStories.length * 0.06
    );
    this.scene?.renderFrame(
      {
        elapsedSeconds: isMenu ? this.menuClock : this.simulation.elapsedSeconds,
        isMenuPreview: isMenu,
        cosmetic: this.persistentData.selectedCosmetic,
        cityRestoration,
        batterySaver: this.persistentData.settings.batterySaver,
        arena: this.simulation.arenaDirector.state,
        sectorPhase: this.simulation.sectorPhase,
        corridorBarricades: this.simulation.corridorBarricades,
        player: this.simulation.player,
        weapons: this.simulation.weapons,
        enemies: this.simulation.enemies,
        projectiles: this.simulation.projectiles,
        xpFragments: this.simulation.xpFragments,
        arenaPickups: this.simulation.arenaPickups,
        volatileExplosions: this.simulation.volatileExplosions,
        boostPads: this.simulation.boostPads,
        interactables: this.simulation.interactables,
        mines: this.simulation.mines,
        boss: this.simulation.boss,
        activeCutscene: this.simulation.activeCutscene,
        events: renderEvents
      },
      dt
    );

    if (this.scene && this.overlay) {
      this.overlay.consumeEvents(events);
      this.overlay.render(
        dt,
        this.scene,
        this.simulation.player,
        this.simulation.enemies,
        this.simulation.boss,
        nextState === 'PLAYING'
      );
    }

    this.hudTimer += dt;
    const immediateEvent = events.some(
      (e) =>
        e.type === 'level_up' ||
        e.type === 'jump_unlocked' ||
        e.type === 'upgrade_expired' ||
        e.type === 'story_cutscene' ||
        e.type === 'sector_unlocked' ||
        e.type === 'sector_changed' ||
        e.type === 'bird_eye_start' ||
        e.type === 'earthquake_trigger' ||
        e.type === 'gun_switch'
    );
    if (
      prevState !== nextState ||
      prevHoldSlot !== this.upgradeHoldSlot ||
      immediateEvent ||
      this.hudTimer >= SIMULATION_CONFIG.hudSnapshotIntervalSeconds
    ) {
      this.hudTimer = 0;
      this.publishSnapshot();
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private handleSectorEvents(events: readonly SimEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'sector_unlocked') {
        if (!this.persistentData.unlockedArenas.includes(ev.arenaId)) {
          this.persistentData = {
            ...this.persistentData,
            unlockedArenas: [...this.persistentData.unlockedArenas, ev.arenaId]
          };
          this.persistence.save(this.persistentData);
          this.simulation.updatePersistentData(this.persistentData);
        }
      } else if (ev.type === 'sector_changed') {
        this.scene?.setArenaTheme(ev.arenaId);
        this.scene?.clearDynamicEntities();
        this.overlay?.clear();
        this.audio.setMusicIntensity(getArenaDefinition(ev.arenaId).number);
        this.audio.setMusicMode('gameplay');
      }
    }
  }

  private handleRunFinished(summary: RunSummary): void {
    const mergedStories = new Set([
      ...this.persistentData.discoveredStories,
      ...this.simulation.newlyDiscoveredStories
    ]);
    const unlockedArenas = [...this.persistentData.unlockedArenas];
    if (summary.victory && summary.nextArenaId && !unlockedArenas.includes(summary.nextArenaId)) {
      unlockedArenas.push(summary.nextArenaId);
    }
    this.persistentData = {
      ...this.persistentData,
      bestScore: Math.max(this.persistentData.bestScore, summary.score),
      bestTimeSeconds: Math.max(this.persistentData.bestTimeSeconds, summary.durationSeconds),
      totalRuns: this.persistentData.totalRuns + 1,
      totalKills: this.persistentData.totalKills + summary.kills,
      victories: this.persistentData.victories + (summary.victory ? 1 : 0),
      gridFragments: this.persistentData.gridFragments + summary.fragmentsEarned,
      discoveredStories: Array.from(mergedStories),
      unlockedArenas
    };
    this.persistence.save(this.persistentData);
    this.simulation.updatePersistentData(this.persistentData);
    this.audio.setMusicMode('none');
    this.publishSnapshot();
  }

  private publishSnapshot(): void {
    const snap: HudSnapshot = {
      ...this.simulation.getHudSnapshot(),
      upgradeHoldSlot: this.upgradeHoldSlot,
      upgradeHoldRatio: this.upgradeHoldRatio
    };
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  private setupLifecycleListeners(): void {
    const onVisibilityChange = (): void => {
      if (document.hidden && this.simulation.state === 'PLAYING') {
        this.pause();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let removed = false;
    const cleanups: Array<() => void> = [
      () => document.removeEventListener('visibilitychange', onVisibilityChange)
    ];

    if (Capacitor.isNativePlatform()) {
      const stateHandle = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive && this.simulation.state === 'PLAYING') {
          this.pause();
        }
      });
      const backHandle = CapacitorApp.addListener('backButton', () => {
        if (this.simulation.state === 'PLAYING') {
          this.pause();
        } else if (this.simulation.state === 'PAUSED') {
          this.resume();
        }
      });
      cleanups.push(() => {
        void stateHandle.then((h) => h.remove());
        void backHandle.then((h) => h.remove());
      });
    }

    this.capListenersCleanup = () => {
      if (removed) return;
      removed = true;
      for (const fn of cleanups) fn();
    };
  }

  private installTestBridge(): void {
    if (typeof window === 'undefined') return;
    window.__NEON_SURVIVOR_TEST__ = {
      getSnapshot: () => this.simulation.getHudSnapshot(),
      advanceSimulation: (seconds: number, stepSize = 0.04) => {
        let remaining = seconds;
        while (remaining > 0 && this.simulation.state === 'PLAYING') {
          const step = Math.min(stepSize, remaining);
          const events = this.simulation.step(
            step,
            this.input.consumeInput(),
            (summary) => this.handleRunFinished(summary)
          );
          this.audio.handleEvents(events);
          this.handleSectorEvents(events);
          remaining -= step;
        }
        this.publishSnapshot();
      },
      setElapsedSeconds: (seconds: number) => {
        this.simulation.elapsedSeconds = seconds;
        this.publishSnapshot();
      },
      openCorridor: () => {
        this.simulation.openCorridorForTest();
        this.publishSnapshot();
      },
      enterBossChamber: () => {
        this.simulation.enterBossChamberForTest();
        this.publishSnapshot();
      },
      chargeEarthquake: (amount?: number) => {
        this.simulation.chargeEarthquakeForTest(amount);
        this.publishSnapshot();
      },
      triggerEarthquake: () => {
        const triggered = this.simulation.triggerEarthquake((summary) =>
          this.handleRunFinished(summary)
        );
        const events = this.simulation.flushEvents();
        this.audio.handleEvents(events);
        this.pendingVisualEvents.push(...events);
        this.publishSnapshot();
        return triggered;
      },
      triggerBirdEye: () => {
        const triggered = this.simulation.triggerBirdEyeForTest();
        const events = this.simulation.flushEvents();
        this.audio.handleEvents(events);
        this.pendingVisualEvents.push(...events);
        this.publishSnapshot();
        return triggered;
      },
      setCameraYaw: (yaw: number) => {
        this.simulation.setCameraYawForTest(yaw);
        this.publishSnapshot();
      },
      triggerBoss: () => {
        this.simulation.elapsedSeconds = Math.max(
          this.simulation.elapsedSeconds,
          SIMULATION_CONFIG.bossSpawnTimeSeconds
        );
        this.simulation.triggerBossSpawn();
        this.publishSnapshot();
      },
      triggerMiniBoss: (kind) => {
        this.simulation.triggerMiniBossSpawn(kind);
        this.publishSnapshot();
      },
      damageBoss: (amount: number) => {
        if (!this.simulation.boss || !this.simulation.boss.active) return;
        this.simulation.boss.hp = Math.max(0, this.simulation.boss.hp - amount);
        if (this.simulation.boss.hp <= 0) {
          this.simulation.boss.isFlying = false;
          this.simulation.boss.altitude = 0;
          this.simulation.boss.hp = 1;
          this.simulation.projectiles.push({
            id: 999999,
            fromPlayer: true,
            x: this.simulation.boss.x,
            y: 0.85,
            z: this.simulation.boss.z,
            vx: 0,
            vy: 0,
            vz: 0,
            radius: 1,
            damage: 50,
            remainingLife: 0.5,
            remainingPierce: 0,
            hitEnemyIds: []
          });
          this.simulation.step(
            0.02,
            { moveX: 0, moveZ: 0, dashPressed: false },
            (summary) => this.handleRunFinished(summary)
          );
          if (this.simulation.activeCutscene?.id.startsWith('victory')) {
            this.simulation.dismissCutscene();
          }
        }
        this.publishSnapshot();
      },
      damagePlayer: (amount: number) => {
        this.simulation.player.invulnerableTimer = 0;
        this.simulation.player.dashTimer = 0;
        this.simulation.player.hp = Math.max(0, this.simulation.player.hp - amount);
        this.simulation.step(
          0.02,
          { moveX: 0, moveZ: 0, dashPressed: false },
          (summary) => this.handleRunFinished(summary)
        );
        this.publishSnapshot();
      },
      grantXp: (amount: number) => {
        this.simulation.xpFragments.push({
          id: 980000 + Math.floor(Math.random() * 10000),
          x: this.simulation.player.x,
          z: this.simulation.player.z,
          value: amount,
          bobOffset: 0,
          magnetized: true
        });
        this.simulation.step(
          0.02,
          { moveX: 0, moveZ: 0, dashPressed: false },
          (summary) => this.handleRunFinished(summary)
        );
        this.publishSnapshot();
      },
      selectArena: (id: ArenaId) => {
        this.selectArena(id);
      }
    };
  }
}
