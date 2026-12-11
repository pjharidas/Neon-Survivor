import {
  PLAYER_CONFIG,
  SCORE_CONFIG,
  SIMULATION_CONFIG
} from '../data/config';
import {
  getArenaDefinition,
  getNextArenaId,
  type ArenaDefinition
} from '../data/arenas';
import { UPGRADE_MAP } from '../data/upgrades';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type { WavePhase } from '../data/waves';
import {
  AERIAL_HARVESTER_DEFEAT_BEAT,
  AERIAL_HARVESTER_SPAWN_SEQUENCE,
  BOSS_PHASE2_SEQUENCE,
  BOSS_PHASE3_SEQUENCE,
  BOSS_SPAWN_SEQUENCE,
  CRITICAL_HP_SEQUENCE,
  FOUNDRY_BREAKER_DEFEAT_BEAT,
  FOUNDRY_BREAKER_SPAWN_SEQUENCE,
  getArenaIntroSequence,
  getEvolutionCutscene,
  getLevelStoryBeat,
  VICTORY_FINALE_SEQUENCE,
  type StoryCutsceneBeat,
  type StoryCutsceneSequence
} from '../data/story';
import { SeededRng, type RngSource } from '../core/rng';
import { GameStateMachine } from '../core/stateMachine';
import type {
  ActiveCutsceneView,
  ArenaId,
  ArenaPickup,
  ArenaPickupKind,
  BoostPad,
  BossEntity,
  BossKind,
  CorridorAmbush,
  CorridorBarricade,
  EnemyArchetype,
  EnemyEntity,
  GameSettings,
  GameState,
  HudSnapshot,
  MineEntity,
  PersistentData,
  PlayerState,
  ProjectileEntity,
  RunSummary,
  SectorStagePhase,
  SimEvent,
  UpgradeChoiceView,
  UpgradeId,
  VolatileExplosion,
  WeaponId,
  WeaponLoadoutState,
  XpFragment
} from '../core/types';
import { ArenaDirector } from '../systems/arenaDirector';
import { triggerRadialBlast, updateCombat } from '../systems/combatSystem';
import { spawnCorridorAmbushEnemy, spawnEnemy, updateEnemies } from '../systems/enemySystem';
import {
  clampToWalkableSpace,
  GAUNTLET_LAYOUT,
  getActiveZoneBounds,
  getGoalDistanceMeters,
  getProjectileBounds,
  resolveBarricadeCollision
} from '../systems/levelLayout';
import { applyUpgrade, rollUpgradeChoices, syncWeaponEvolutions } from '../systems/upgradeSystem';
import {
  magnetizeAllXp,
  spawnXpFragment,
  updateXpPickups,
  xpRequiredForLevel
} from '../systems/xpSystem';
import { WaveDirector } from '../systems/waveDirector';
import {
  createAerialHarvester,
  createFoundryBreaker,
  createReactorWarden,
  updateBoss
} from '../systems/bossSystem';

export interface SimulationOptions {
  rng?: RngSource;
  arenaId?: ArenaId;
  waveSchedule?: readonly WavePhase[];
  bossSpawnSeconds?: number;
  bossWarningLeadSeconds?: number;
}

export class GameSimulation {
  private readonly fsm = new GameStateMachine();
  private rng: RngSource;
  private waveDirector: WaveDirector;
  private readonly options: SimulationOptions;
  public currentArena: ArenaDefinition = getArenaDefinition('sector_9');
  private activeBossSpawnSeconds: number = SIMULATION_CONFIG.bossSpawnTimeSeconds;

  private nextEntityId = 1;
  public elapsedSeconds = 0;
  public kills = 0;
  public enemyScore = 0;
  public phaseLabel = 'WARM-UP';
  public sectorPhase: SectorStagePhase = 'arena_hold';
  public corridorBarricades: CorridorBarricade[] = [];
  private corridorAmbushes: CorridorAmbush[] = [];
  private sectorsClearedInRun = 0;
  private sectorElapsedSeconds = 0;
  private readonly useLegacyTimedBoss: boolean;
  private legacyBossShortcut = false;

  public player: PlayerState;
  public weapons: WeaponLoadoutState;
  public readonly arenaDirector = new ArenaDirector();
  public enemies: EnemyEntity[] = [];
  public projectiles: ProjectileEntity[] = [];
  public xpFragments: XpFragment[] = [];
  public arenaPickups: ArenaPickup[] = [];
  public volatileExplosions: VolatileExplosion[] = [];
  public boostPads: BoostPad[] = [];
  public mines: MineEntity[] = [];
  public boss: BossEntity | null = null;
  public upgradeStacks: Partial<Record<UpgradeId, number>> = {};
  public pendingLevelUps = 0;
  public pendingChoices: UpgradeChoiceView[] = [];
  public upgradeChoiceTimer = 0;
  public runSummary: RunSummary | null = null;
  private activeCutsceneState: {
    sequence: StoryCutsceneSequence;
    beatIndex: number;
    remainingSeconds: number;
    onComplete?: () => void;
  } | null = null;
  private pendingRunFinishedCallback: ((summary: RunSummary) => void) | undefined;

  private lastPulseTargetId: number | null = null;
  private bossDefeated = false;
  private foundryBreakerDefeated = false;
  private aerialHarvesterDefeated = false;
  private foundryBreakerSpawned = false;
  private survived2mRewarded = false;
  private criticalHpCutsceneTriggered = false;
  public newlyDiscoveredStories: string[] = [];
  private persistentData: PersistentData;
  private readonly events: SimEvent[] = [];

  private nextEliteAtKills: number = SIMULATION_CONFIG.eliteKillInterval;
  private nextPeriodicPickupTime: number = SIMULATION_CONFIG.periodicPickupIntervalSeconds;
  private healthDropCooldownTimer = 0;
  private alertBanner: string | null = null;
  private alertBannerTimer = 0;

  public constructor(persistentData: PersistentData, options: SimulationOptions = {}) {
    this.persistentData = persistentData;
    this.options = options;
    this.useLegacyTimedBoss = options.bossSpawnSeconds !== undefined;
    this.rng = options.rng ?? new SeededRng(Date.now() & 0xffffffff);
    this.waveDirector = new WaveDirector(
      options.waveSchedule,
      options.bossSpawnSeconds,
      options.bossWarningLeadSeconds
    );
    this.player = this.createInitialPlayer();
    this.weapons = this.createInitialWeapons();
    this.fsm.transition('MAIN_MENU');
  }

  public get state(): GameState {
    return this.fsm.state;
  }

  public updatePersistentData(data: PersistentData): void {
    this.persistentData = data;
  }

  public getSettings(): GameSettings {
    return this.persistentData.settings;
  }

  public startNewRun(seed?: number, arenaIdOverride?: ArenaId): void {
    if (this.fsm.state === 'MAIN_MENU' || this.fsm.state === 'PAUSED' || this.fsm.state === 'RESULTS') {
      this.fsm.transition('STARTING_RUN');
    } else if (this.fsm.state === 'PLAYING') {
      this.fsm.transition('PAUSED');
      this.fsm.transition('STARTING_RUN');
    }

    const arena = getArenaDefinition(
      arenaIdOverride ?? this.options.arenaId ?? this.persistentData.selectedArena
    );
    this.rng = this.options.rng ?? new SeededRng(seed ?? Date.now() & 0xffffffff);
    this.nextEntityId = 1;
    this.elapsedSeconds = 0;
    this.kills = 0;
    this.enemyScore = 0;
    this.sectorsClearedInRun = 0;
    this.player = this.createInitialPlayer();
    this.weapons = this.createInitialWeapons();
    this.foundryBreakerDefeated = false;
    this.aerialHarvesterDefeated = false;
    this.survived2mRewarded = false;
    this.criticalHpCutsceneTriggered = false;
    this.newlyDiscoveredStories = [];
    this.upgradeStacks = {};
    this.pendingLevelUps = 0;
    this.pendingChoices = [];
    this.upgradeChoiceTimer = 0;
    this.runSummary = null;
    this.lastPulseTargetId = null;
    this.events.length = 0;

    // Apply Permanent Perks & Challenge Mode Modifiers
    const shieldBonus = Math.min(3, Math.max(0, this.persistentData.perks.startingShield)) * 5;
    if (shieldBonus > 0) {
      this.player.maxShield += shieldBonus;
      this.player.shield += shieldBonus;
    }
    if (this.persistentData.activeChallenge === 'glass_core') {
      this.player.maxHp = 65;
      this.player.hp = 65;
      this.player.damageMultiplier *= 1.35;
    }

    this.nextEliteAtKills = SIMULATION_CONFIG.eliteKillInterval;
    this.activeCutsceneState = null;
    this.pendingRunFinishedCallback = undefined;

    this.setupSector(arena, true);
    this.fsm.transition('PLAYING');
  }

  private setupSector(arena: ArenaDefinition, isFreshRun: boolean): void {
    this.currentArena = arena;
    this.sectorPhase = 'arena_hold';
    this.sectorElapsedSeconds = 0;
    this.legacyBossShortcut = this.useLegacyTimedBoss;
    this.activeBossSpawnSeconds =
      isFreshRun && this.useLegacyTimedBoss
        ? (this.options.bossSpawnSeconds ?? arena.bossSpawnSeconds)
        : arena.arenaHoldSeconds;

    const waveSchedule = isFreshRun
      ? (this.options.waveSchedule ?? arena.waveSchedule)
      : arena.waveSchedule;
    const bossTimeForWave = this.useLegacyTimedBoss ? this.activeBossSpawnSeconds : 99999;
    const warningForWave = this.useLegacyTimedBoss
      ? this.options.bossWarningLeadSeconds
      : SIMULATION_CONFIG.bossWarningSecondsBeforeSpawn;

    this.waveDirector = new WaveDirector(waveSchedule, bossTimeForWave, warningForWave);
    this.phaseLabel = waveSchedule[0]?.label ?? 'WAVE 1';

    if (arena.enableJump) {
      this.player.jumpUnlocked = true;
    }
    if (arena.enableSkyLance) {
      this.weapons.skyLance.unlocked = true;
    }

    this.player.x = 0;
    this.player.y = 0;
    this.player.z = 3.2;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.facingX = 0;
    this.player.facingZ = -1;

    this.arenaDirector.reset();
    this.arenaDirector.configure(arena.hazards);
    this.enemies = [];
    this.projectiles = [];
    this.xpFragments = [];
    this.arenaPickups = [];
    this.volatileExplosions = [];
    this.mines = [];
    const allPads = [
      ...arena.boostPadPositions,
      ...arena.corridorBoostPads,
      ...arena.bossChamberBoostPads
    ];
    this.boostPads = allPads.map(([x, z]) => ({
      id: this.nextEntityId++,
      x,
      z,
      radius: PLAYER_CONFIG.boostPadRadius,
      cooldownTimer: 0,
      maxCooldown: PLAYER_CONFIG.boostPadCooldown
    }));
    this.corridorBarricades = arena.corridorBarricades.map((b) => ({
      id: this.nextEntityId++,
      x: b.x,
      z: b.z,
      halfW: b.halfW,
      halfD: b.halfD
    }));
    this.corridorAmbushes = arena.corridorAmbushes.map((a) => ({
      ...a,
      triggered: false
    }));

    this.boss = null;
    this.bossDefeated = false;
    this.foundryBreakerSpawned = false;
    this.nextPeriodicPickupTime =
      this.elapsedSeconds + SIMULATION_CONFIG.periodicPickupIntervalSeconds;
    this.healthDropCooldownTimer = 0;
    this.alertBanner = null;
    this.alertBannerTimer = 0;

    this.triggerCutsceneSequence(getArenaIntroSequence(arena.id));

    // Immediate opening squad so combat engages within seconds
    for (let i = 0; i < 4; i++) {
      spawnEnemy(
        this.enemies,
        this.rng,
        () => this.nextEntityId++,
        this.player,
        'scrapper',
        1,
        1,
        this.events
      );
    }
  }

  private transitionToNextSector(nextArenaId: ArenaId): void {
    const nextArena = getArenaDefinition(nextArenaId);
    const healAmount = Math.round(this.player.maxHp * 0.4);
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmount);
    this.player.shield = this.player.maxShield;
    this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer, 1.8);
    this.player.dashCooldownTimer = 0;
    this.player.dashTimer = 0;
    this.player.hitFlashTimer = 0;

    this.setupSector(nextArena, false);
    this.events.push({ type: 'sector_changed', arenaId: nextArena.id });
    this.setAlertBanner(`SECTOR ${nextArena.number} // ${nextArena.name.toUpperCase()}`);
  }

  public openCorridorGate(): void {
    if (this.sectorPhase !== 'arena_hold') return;
    this.sectorPhase = 'corridor_run';
    this.arenaDirector.state.northGateOpen = true;
    this.events.push({ type: 'boss_warning' });
    this.setAlertBanner(`GATE 1 OPEN // SPRINT NORTH: ${this.currentArena.corridorName.toUpperCase()}`);
    this.spawnRandomArenaPickup(0, -28);
  }

  public enterBossChamber(): void {
    if (this.sectorPhase !== 'corridor_run') return;
    this.sectorPhase = 'boss_fight';
    this.arenaDirector.state.northGateOpen = false;
    this.player.z = Math.min(this.player.z, GAUNTLET_LAYOUT.zoneCMaxZ - 1.0);
    // Keep Chamber C clean from distant Zone A stragglers
    this.enemies = this.enemies.filter((e) => e.z <= GAUNTLET_LAYOUT.gate2Z + 10);
    this.triggerArenaBossSpawn(GAUNTLET_LAYOUT.zoneCCenterZ);
  }

  public pause(): boolean {
    if (this.fsm.state !== 'PLAYING') return false;
    this.fsm.transition('PAUSED');
    return true;
  }

  public resume(): boolean {
    if (this.fsm.state !== 'PAUSED') return false;
    this.fsm.transition('PLAYING');
    return true;
  }

  public returnToMainMenu(): void {
    if (this.fsm.state === 'PAUSED' || this.fsm.state === 'RESULTS') {
      this.enemies = [];
      this.projectiles = [];
      this.xpFragments = [];
      this.arenaPickups = [];
      this.volatileExplosions = [];
      this.boostPads = [];
      this.boss = null;
      this.pendingChoices = [];
      this.pendingLevelUps = 0;
      this.upgradeChoiceTimer = 0;
      this.activeCutsceneState = null;
      this.alertBanner = null;
      this.fsm.transition('MAIN_MENU');
    }
  }

  public chooseUpgrade(index: number): boolean {
    if (this.fsm.state !== 'PLAYING' && this.fsm.state !== 'LEVEL_UP') return false;
    const chosen = this.pendingChoices[index];
    if (!chosen) return false;

    applyUpgrade(chosen.id, this.player, this.weapons, this.upgradeStacks, {
      enableJump: this.currentArena.enableJump,
      enableSkyLance: this.currentArena.enableSkyLance
    });
    this.player.upgradesTaken += 1;
    this.events.push({ type: 'upgrade_selected', upgradeId: chosen.id });
    for (const evo of syncWeaponEvolutions(this.weapons, this.upgradeStacks)) {
      this.events.push({
        type: 'weapon_evolved',
        weapon: evo.weapon,
        title: evo.title,
        x: this.player.x,
        z: this.player.z
      });
      this.setAlertBanner(`WEAPON EVOLVED // ${evo.title}`);
    }
    this.checkHeroEvolution();
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);

    if (this.pendingLevelUps > 0) {
      this.pendingChoices = rollUpgradeChoices(
        this.rng,
        this.upgradeStacks,
        this.weapons,
        this.player,
        3,
        {
          enableJump: this.currentArena.enableJump,
          enableSkyLance: this.currentArena.enableSkyLance
        }
      );
      if (this.pendingChoices.length === 0) {
        this.pendingLevelUps = 0;
        this.upgradeChoiceTimer = 0;
      } else {
        if (this.persistentData.settings.upgradePauseMode === 'pause') {
          this.upgradeChoiceTimer = 0;
          if (this.fsm.state === 'PLAYING') {
            this.fsm.transition('LEVEL_UP');
          }
        } else {
          this.upgradeChoiceTimer = SIMULATION_CONFIG.upgradeChoiceDurationSeconds;
        }
        this.events.push({ type: 'upgrade_box_appear', level: this.player.level });
      }
    } else {
      this.pendingChoices = [];
      this.upgradeChoiceTimer = 0;
    }

    if (this.pendingLevelUps === 0 && this.fsm.state === 'LEVEL_UP') {
      this.fsm.transition('PLAYING');
    }
    return true;
  }

  public get activeCutscene(): ActiveCutsceneView | null {
    if (!this.activeCutsceneState) return null;
    const { sequence, beatIndex, remainingSeconds } = this.activeCutsceneState;
    const beat = sequence.beats[beatIndex];
    if (!beat) return null;
    return {
      id: beat.id,
      mode: sequence.mode,
      cameraFocus: beat.cameraFocus ?? sequence.cameraFocus,
      beatIndex,
      beatCount: sequence.beats.length,
      title: sequence.title || undefined,
      speaker: beat.speaker,
      speakerName: beat.speakerName,
      speakerRole: beat.speakerRole,
      line: beat.line,
      portraitPath: beat.portraitPath,
      accent: beat.accent,
      progress: 1 - Math.max(0, Math.min(1, remainingSeconds / Math.max(0.1, beat.durationSeconds))),
      cameraZoom: beat.cameraZoom,
      slowMoScale: beat.slowMoScale ?? sequence.slowMoScale
    };
  }

  public advanceCutscene(): void {
    if (!this.activeCutsceneState) return;
    const state = this.activeCutsceneState;
    const nextIndex = state.beatIndex + 1;
    if (nextIndex < state.sequence.beats.length) {
      const nextBeat = state.sequence.beats[nextIndex]!;
      state.beatIndex = nextIndex;
      state.remainingSeconds = nextBeat.durationSeconds;
      this.recordDiscoveredStory(nextBeat.id);
      this.events.push({ type: 'story_cutscene', speaker: nextBeat.speaker });
      return;
    }
    this.completeActiveCutscene();
  }

  public dismissCutscene(): void {
    if (!this.activeCutsceneState) return;
    this.completeActiveCutscene();
  }

  private completeActiveCutscene(): void {
    const state = this.activeCutsceneState;
    this.activeCutsceneState = null;
    if (
      state?.sequence.mode === 'cinematic' &&
      this.fsm.state === 'PLAYING' &&
      this.player.hp > 0 &&
      this.elapsedSeconds > 0.1
    ) {
      this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer, 1.0);
    }
    state?.onComplete?.();
  }

  public step(
    rawDt: number,
    input: { moveX: number; moveZ: number; dashPressed: boolean; jumpPressed?: boolean },
    onRunFinished?: (summary: RunSummary) => void
  ): SimEvent[] {
    if (this.fsm.state !== 'PLAYING') {
      return [];
    }
    if (onRunFinished) {
      this.pendingRunFinishedCallback = onRunFinished;
    }

    const realDt = Math.min(SIMULATION_CONFIG.maxDeltaSeconds, Math.max(0, rawDt));
    if (realDt === 0) return [];

    let dt = realDt;
    let freezeUpgradeTimer = false;
    if (this.activeCutsceneState) {
      const wasCinematic = this.activeCutsceneState.sequence.mode === 'cinematic';
      const currentBeat =
        this.activeCutsceneState.sequence.beats[this.activeCutsceneState.beatIndex];
      const slowMo = currentBeat?.slowMoScale ?? this.activeCutsceneState.sequence.slowMoScale;
      dt = realDt * slowMo;
      freezeUpgradeTimer = slowMo < 0.8;
      this.activeCutsceneState.remainingSeconds -= realDt;
      if (this.activeCutsceneState.remainingSeconds <= 0) {
        this.advanceCutscene();
      }
      if (wasCinematic || this.activeCutsceneState?.sequence.mode === 'cinematic') {
        return this.flushEvents();
      }
    }

    this.elapsedSeconds += dt;
    this.sectorElapsedSeconds += dt;
    this.updateTimers(dt, freezeUpgradeTimer);

    if (
      this.currentArena.enableJump &&
      !this.player.jumpUnlocked &&
      (this.player.level >= PLAYER_CONFIG.jumpUnlockLevel ||
        this.elapsedSeconds >= PLAYER_CONFIG.jumpUnlockTimeSeconds)
    ) {
      this.player.jumpUnlocked = true;
      this.events.push({ type: 'jump_unlocked' });
      this.setAlertBanner('JUMP ONLINE // VAULT SMALL BOTS');
    }

    if (
      !this.weapons.skyLance.unlocked &&
      (this.enemies.some((e) => e.isFlying) || Boolean(this.boss?.active && this.boss.isFlying))
    ) {
      this.weapons.skyLance.unlocked = true;
      this.setAlertBanner('AIR THREAT // SKY LANCE ARMED');
    }

    this.updatePlayerMovement(dt, input);

    if (!this.survived2mRewarded && this.elapsedSeconds >= 120) {
      this.survived2mRewarded = true;
    }

    // Campaign Runner Progression:
    // 1) Hold Zone A -> Open North Blast Gate 1
    if (
      !this.useLegacyTimedBoss &&
      this.sectorPhase === 'arena_hold' &&
      !this.boss &&
      this.sectorElapsedSeconds >= this.currentArena.arenaHoldSeconds
    ) {
      this.openCorridorGate();
    }

    const overloadSpeedScale =
      this.currentArena.enemySpeedScale *
      (this.persistentData.activeChallenge === 'overload' ? 1.25 : 1.0);

    // 2) Corridor Run -> Scripted ambush waves & entry into Boss Chamber C
    if (this.sectorPhase === 'corridor_run') {
      const wavePhase = this.waveDirector.getPhaseAt(this.sectorElapsedSeconds);
      for (const ambush of this.corridorAmbushes) {
        if (!ambush.triggered && this.player.z <= ambush.triggerZ) {
          ambush.triggered = true;
          this.setAlertBanner('CORRIDOR AMBUSH // PUSH NORTH');
          for (const group of ambush.spawns) {
            for (let i = 0; i < group.count; i++) {
              spawnCorridorAmbushEnemy(
                this.enemies,
                this.rng,
                () => this.nextEntityId++,
                this.player,
                group.archetype,
                wavePhase.hpScale,
                wavePhase.damageScale,
                this.events,
                Boolean(group.isElite),
                overloadSpeedScale
              );
            }
          }
        }
      }
      if (this.player.z <= GAUNTLET_LAYOUT.bossTriggerZ) {
        this.enterBossChamber();
      }
    }

    // 3) Extraction Exit -> Seamless carry-over into Next Biome Sector
    if (this.sectorPhase === 'sector_exit' && this.player.z <= GAUNTLET_LAYOUT.exitPortalTriggerZ) {
      const nextArenaId = getNextArenaId(this.currentArena.id);
      if (nextArenaId) {
        this.transitionToNextSector(nextArenaId);
        return this.flushEvents();
      }
    }

    // Optional mini-boss ambush in Arena 4 Zone A hold
    if (
      this.currentArena.id === 'apex_blackout' &&
      this.sectorPhase === 'arena_hold' &&
      !this.foundryBreakerSpawned &&
      this.sectorElapsedSeconds >= 40 &&
      !this.boss
    ) {
      this.triggerMiniBossSpawn('foundry_breaker');
    }

    const activeBounds = getActiveZoneBounds(this.sectorPhase);
    if (this.sectorPhase === 'arena_hold' || this.sectorPhase === 'boss_fight') {
      const phase = this.waveDirector.update(
        dt,
        this.useLegacyTimedBoss ? this.elapsedSeconds : this.sectorElapsedSeconds,
        this.rng,
        () => this.nextEntityId++,
        this.player,
        this.enemies,
        this.events,
        () => this.triggerArenaBossSpawn(activeBounds.centerZ),
        overloadSpeedScale,
        activeBounds
      );
      this.phaseLabel = phase.label;
    } else if (this.sectorPhase === 'corridor_run') {
      this.phaseLabel = this.currentArena.corridorName.toUpperCase();
    } else {
      this.phaseLabel = 'EXTRACTION GATE';
    }

    const finalBossActive = Boolean(this.boss && this.boss.active && !this.boss.isMiniBoss);
    this.arenaDirector.update(
      dt,
      this.elapsedSeconds,
      finalBossActive,
      this.player,
      this.events,
      (x, z, r, dmg, kb) =>
        triggerRadialBlast(x, z, r, dmg, kb, {
          player: this.player,
          enemies: this.enemies,
          boss: this.boss && !this.boss.isFlying ? this.boss : null,
          events: this.events,
          rng: this.rng,
          onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
          onBossDefeated: () => this.handleBossDefeated(onRunFinished)
        }),
      () => this.fireEmergencyShieldBlast(),
      this.sectorPhase
    );

    if (this.elapsedSeconds >= this.nextPeriodicPickupTime) {
      this.nextPeriodicPickupTime += SIMULATION_CONFIG.periodicPickupIntervalSeconds;
      if (this.sectorPhase === 'corridor_run') {
        this.spawnRandomArenaPickup(this.rng.range(-3.6, 3.6), this.player.z - 8);
      } else {
        this.spawnRandomArenaPickup(
          this.rng.range(-12, 12),
          activeBounds.centerZ + this.rng.range(-12, 12)
        );
      }
    }

    // Spawn scattered Health Pods only when player health starts to deplete (<= 75% HP) and not in No Backup mode
    this.healthDropCooldownTimer = Math.max(0, this.healthDropCooldownTimer - dt);
    const hpRatio = this.player.hp / Math.max(1, this.player.maxHp);
    if (
      this.persistentData.activeChallenge !== 'no_backup' &&
      hpRatio <= SIMULATION_CONFIG.healthDropHpThresholdRatio &&
      this.healthDropCooldownTimer <= 0
    ) {
      const healthDropCount = this.arenaPickups.filter((p) => p.kind === 'repair').length;
      if (healthDropCount < SIMULATION_CONFIG.maxHealthDropsOnMap) {
        this.spawnScatteredHealthDrop();
        this.healthDropCooldownTimer = SIMULATION_CONFIG.healthDropRespawnSeconds;
        this.setAlertBanner('HEALTH POD DEPLOYED');
      }
    }

    updateEnemies(
      dt,
      this.elapsedSeconds,
      this.player,
      this.enemies,
      this.projectiles,
      this.events,
      () => this.nextEntityId++,
      () => this.fireEmergencyShieldBlast(),
      this.mines,
      this.sectorPhase,
      this.corridorBarricades
    );

    if (this.boss && this.boss.active) {
      const prevPhase = this.boss.phase;
      updateBoss(dt, this.boss, this.player, this.projectiles, this.events, () => this.nextEntityId++, {
        rng: this.rng,
        enemies: this.enemies,
        bounds: activeBounds,
        onEmergencyShieldBlast: () => this.fireEmergencyShieldBlast()
      });
      if (this.boss.kind === 'reactor_warden' && this.boss.phase > prevPhase) {
        if (this.boss.phase === 2) {
          this.setAlertBanner('WARDEN-09 // PHASE II LIMITERS OFF');
          this.triggerCutsceneSequence(BOSS_PHASE2_SEQUENCE);
        } else if (this.boss.phase === 3) {
          this.weapons.skyLance.unlocked = true;
          this.setAlertBanner('WARDEN-09 // OVERLOAD ANCHORS');
          this.triggerCutsceneSequence(BOSS_PHASE3_SEQUENCE);
        }
      }
    }

    this.lastPulseTargetId = updateCombat(dt, {
      player: this.player,
      weapons: this.weapons,
      enemies: this.enemies,
      boss: this.boss,
      projectiles: this.projectiles,
      arenaPickups: this.arenaPickups,
      coverPanels: this.arenaDirector.state.coverPanels,
      barricades: this.corridorBarricades,
      projectileBounds: getProjectileBounds(this.sectorPhase),
      events: this.events,
      rng: this.rng,
      nextId: () => this.nextEntityId++,
      lastPulseTargetId: this.lastPulseTargetId,
      onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
      onBossDefeated: () => this.handleBossDefeated(onRunFinished)
    });

    if (this.fsm.state !== 'PLAYING') {
      return this.flushEvents();
    }

    this.updateBoostPads(dt);
    this.updateMines(dt);
    this.updateVolatileExplosions(dt, onRunFinished);
    this.updateArenaPickups(dt);

    const xpResult = updateXpPickups(dt, this.player, this.xpFragments, this.events);
    if (xpResult.leveledUpCount > 0) {
      this.checkHeroEvolution();
      this.triggerCutscene(getLevelStoryBeat(this.player.level, this.player.evolutionStage));
      this.pendingLevelUps += xpResult.leveledUpCount;
      if (this.pendingChoices.length === 0) {
        const choices = rollUpgradeChoices(
          this.rng,
          this.upgradeStacks,
          this.weapons,
          this.player,
          3,
          {
            enableJump: this.currentArena.enableJump,
            enableSkyLance: this.currentArena.enableSkyLance
          }
        );
        if (choices.length > 0) {
          this.pendingChoices = choices;
          this.events.push({ type: 'upgrade_box_appear', level: this.player.level });
          if (this.persistentData.settings.upgradePauseMode === 'pause') {
            this.upgradeChoiceTimer = 0;
            this.fsm.transition('LEVEL_UP');
          } else {
            this.upgradeChoiceTimer = SIMULATION_CONFIG.upgradeChoiceDurationSeconds;
          }
        } else {
          this.pendingLevelUps = 0;
          this.upgradeChoiceTimer = 0;
        }
      }
    }

    if (
      !this.criticalHpCutsceneTriggered &&
      this.player.hp > 0 &&
      this.player.hp <= this.player.maxHp * 0.3 &&
      this.fsm.state === 'PLAYING'
    ) {
      this.criticalHpCutsceneTriggered = true;
      if (!this.arenaPickups.some((p) => p.kind === 'repair')) {
        this.spawnHealthDropNearPlayer();
      }
      this.triggerCutsceneSequence(CRITICAL_HP_SEQUENCE);
    }

    if (this.player.hp <= 0) {
      this.finishRun(false, onRunFinished);
    }

    return this.flushEvents();
  }

  private spawnHealthDropNearPlayer(): void {
    const angle = this.rng.range(0, Math.PI * 2);
    const dist = 5.5;
    const pos = clampToWalkableSpace(
      this.player.x + Math.cos(angle) * dist,
      this.player.z + Math.sin(angle) * dist,
      this.sectorPhase,
      1.2
    );
    this.arenaPickups.push({
      id: this.nextEntityId++,
      kind: 'repair',
      x: pos.x,
      z: pos.z,
      remainingLife: SIMULATION_CONFIG.pickupLifetimeSeconds,
      bobOffset: this.rng.range(0, Math.PI * 2)
    });
  }

  public computeScore(): number {
    return (
      this.enemyScore +
      (this.bossDefeated ? SCORE_CONFIG.bossKillBonus : 0) +
      Math.floor(this.elapsedSeconds) * SCORE_CONFIG.pointsPerSecond +
      Math.max(0, this.player.level - 1) * SCORE_CONFIG.pointsPerLevelAboveOne
    );
  }

  public getHudSnapshot(): HudSnapshot {
    const activeWeapons: WeaponId[] = [];
    if (this.weapons.pulseBolt.unlocked) activeWeapons.push('pulseBolt');
    if (this.weapons.arcOrbit.unlocked) activeWeapons.push('arcOrbit');
    if (this.weapons.novaBurst.unlocked) activeWeapons.push('novaBurst');
    if (this.weapons.skyLance.unlocked) activeWeapons.push('skyLance');

    const effectiveDashCd = PLAYER_CONFIG.dashCooldown * this.player.dashCooldownMultiplier;
    const effectiveJumpCd = PLAYER_CONFIG.jumpCooldown * this.player.jumpCooldownMultiplier;

    const skyLanceLocked = this.weapons.skyLance.unlocked && this.weapons.skyLance.lockedTargetId !== null;

    const activeEvolutions: WeaponId[] = [];
    if (this.weapons.pulseBolt.evolved) activeEvolutions.push('pulseBolt');
    if (this.weapons.arcOrbit.evolved) activeEvolutions.push('arcOrbit');
    if (this.weapons.novaBurst.evolved) activeEvolutions.push('novaBurst');

    const bossWarningActive = this.waveDirector.isWarningActive(
      this.useLegacyTimedBoss ? this.elapsedSeconds : this.sectorElapsedSeconds
    );
    const remainingToTarget = this.useLegacyTimedBoss
      ? Math.max(0, Math.ceil(this.activeBossSpawnSeconds - this.elapsedSeconds))
      : Math.max(0, Math.ceil(this.currentArena.arenaHoldSeconds - this.sectorElapsedSeconds));
    const countdownLabel = `${Math.floor(remainingToTarget / 60)}:${String(remainingToTarget % 60).padStart(2, '0')}`;
    const distanceToGoalMeters = getGoalDistanceMeters(this.player.z, this.sectorPhase);

    let arenaObjectiveText: string;
    if (this.sectorPhase === 'corridor_run') {
      arenaObjectiveText = `RUN NORTH · ${this.currentArena.corridorName.toUpperCase()} · ${distanceToGoalMeters}m`;
    } else if (this.sectorPhase === 'sector_exit') {
      arenaObjectiveText = `EXTRACTION GATE OPEN · ENTER PORTAL (${distanceToGoalMeters}m)`;
    } else if (this.boss && this.boss.active) {
      arenaObjectiveText = `DEFEAT ${this.boss.name}`;
    } else if (this.useLegacyTimedBoss) {
      arenaObjectiveText = bossWarningActive
        ? `WARNING · ${this.currentArena.bossName} INBOUND`
        : `SURVIVE ${countdownLabel} → ${this.currentArena.bossName}`;
    } else {
      arenaObjectiveText = `HOLD ARENA ${countdownLabel} → GATE 1`;
    }

    return {
      state: this.fsm.state,
      elapsedSeconds: this.elapsedSeconds,
      phaseLabel: this.phaseLabel,
      arenaId: this.currentArena.id,
      arenaName: this.currentArena.name,
      arenaDifficultyLabel: this.currentArena.difficultyLabel,
      arenaObjectiveText,
      sectorPhase: this.sectorPhase,
      distanceToGoalMeters,
      selectedArena: this.persistentData.selectedArena,
      unlockedArenas: [...this.persistentData.unlockedArenas],
      arenaPhase: this.arenaDirector.state.phase,
      arenaPhaseLabel: this.arenaDirector.state.phaseLabel,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.floor(this.player.shield),
      maxShield: this.player.maxShield,
      shieldRecharging:
        this.player.shield < this.player.maxShield && this.player.shieldDelayTimer <= 0,
      hpRegenPerSec: this.player.hpRegenPerSec,
      level: this.player.level,
      xp: this.player.xp,
      xpToNext: this.player.xpToNext,
      kills: this.kills,
      score: this.computeScore(),
      overdriveActive: this.player.overdriveTimer > 0,
      overdriveRatio: Math.min(
        1,
        this.player.overdriveTimer / SIMULATION_CONFIG.overdriveDurationSeconds
      ),
      alertBanner: this.alertBannerTimer > 0 ? this.alertBanner : null,
      showXpHint: this.player.level === 1 && this.elapsedSeconds < 24,
      dashCooldownRatio: 1 - Math.min(1, this.player.dashCooldownTimer / effectiveDashCd),
      dashReady: this.player.dashCooldownTimer <= 0,
      jumpUnlocked: this.player.jumpUnlocked,
      jumpReady: this.player.jumpUnlocked && this.player.jumpCooldownTimer <= 0 && this.player.y <= 0.01,
      jumpCooldownRatio: 1 - Math.min(1, this.player.jumpCooldownTimer / effectiveJumpCd),
      jumpMaxHeight: this.player.jumpMaxHeight,
      skyLanceUnlocked: this.weapons.skyLance.unlocked,
      skyLanceLocked,
      momentumRatio: this.player.momentum,
      boostActive: this.player.boostTimer > 0,
      emergencyShieldReady: this.player.emergencyShieldAvailable,
      activeWeapons,
      weaponEvolutions: activeEvolutions,
      pendingChoices: [...this.pendingChoices],
      pendingLevelUps: this.pendingLevelUps,
      upgradeTimeRemaining: this.upgradeChoiceTimer,
      upgradeDuration: SIMULATION_CONFIG.upgradeChoiceDurationSeconds,
      upgradeHoldSlot: null,
      upgradeHoldRatio: 0,
      activeCutscene: this.activeCutscene,
      bossWarningActive: this.waveDirector.isWarningActive(this.elapsedSeconds),
      boss:
        this.boss && this.boss.active
          ? {
              active: true,
              kind: this.boss.kind,
              name: this.boss.name,
              isMiniBoss: this.boss.isMiniBoss,
              phase: this.boss.phase,
              hp: Math.ceil(this.boss.hp),
              maxHp: this.boss.maxHp,
              phaseState: this.boss.phaseState,
              currentAttack: this.boss.currentAttack
            }
          : null,
      runSummary: this.runSummary,
      settings: this.persistentData.settings,
      activeChallenge: this.persistentData.activeChallenge,
      gridFragments: this.persistentData.gridFragments,
      selectedCosmetic: this.persistentData.selectedCosmetic,
      unlockedCosmetics: [...this.persistentData.unlockedCosmetics],
      perks: { ...this.persistentData.perks },
      discoveredStoryCount: this.persistentData.discoveredStories.length,
      records: {
        bestScore: this.persistentData.bestScore,
        bestTimeSeconds: this.persistentData.bestTimeSeconds,
        totalRuns: this.persistentData.totalRuns,
        totalKills: this.persistentData.totalKills,
        victories: this.persistentData.victories
      }
    };
  }

  public spawnEnemyForTest(archetype: EnemyArchetype, isElite = false): EnemyEntity | null {
    return spawnEnemy(
      this.enemies,
      this.rng,
      () => this.nextEntityId++,
      this.player,
      archetype,
      1,
      1,
      this.events,
      isElite,
      1,
      getActiveZoneBounds(this.sectorPhase)
    );
  }

  public openCorridorForTest(): void {
    if (this.fsm.state !== 'PLAYING') return;
    this.dismissCutscene();
    this.openCorridorGate();
    this.player.x = 0;
    this.player.z = GAUNTLET_LAYOUT.gate1Z - 2.0;
    this.sectorElapsedSeconds = Math.max(
      this.sectorElapsedSeconds,
      this.currentArena.arenaHoldSeconds
    );
  }

  public enterBossChamberForTest(): void {
    if (this.fsm.state !== 'PLAYING') return;
    this.dismissCutscene();
    if (this.sectorPhase === 'arena_hold') {
      this.openCorridorGate();
    }
    this.player.x = 0;
    this.player.z = GAUNTLET_LAYOUT.bossTriggerZ - 1.0;
    this.enterBossChamber();
  }

  public spawnArenaPickupForTest(kind: ArenaPickupKind, x: number, z: number): ArenaPickup {
    const pickup: ArenaPickup = {
      id: this.nextEntityId++,
      kind,
      x,
      z,
      remainingLife: SIMULATION_CONFIG.pickupLifetimeSeconds,
      bobOffset: 0
    };
    this.arenaPickups.push(pickup);
    return pickup;
  }

  public triggerMiniBossSpawn(kind: Exclude<BossKind, 'reactor_warden'>): void {
    if (kind === 'foundry_breaker') {
      this.foundryBreakerSpawned = true;
      this.boss = createFoundryBreaker();
      this.events.push({ type: 'boss_spawn', x: this.boss.x, z: this.boss.z });
      this.setAlertBanner('MINI-BOSS // FOUNDRY BREAKER');
      this.triggerCutsceneSequence(FOUNDRY_BREAKER_SPAWN_SEQUENCE);
    } else {
      this.boss = createAerialHarvester();
      if (!this.weapons.skyLance.unlocked) {
        this.weapons.skyLance.unlocked = true;
      }
      this.events.push({ type: 'boss_spawn', x: this.boss.x, z: this.boss.z });
      this.setAlertBanner('MINI-BOSS // AERIAL HARVESTER');
      this.triggerCutsceneSequence(AERIAL_HARVESTER_SPAWN_SEQUENCE);
    }
  }

  public triggerArenaBossSpawn(centerZ = 0): void {
    if (this.boss && !this.boss.isMiniBoss) return;
    if (this.currentArena.bossKind === 'foundry_breaker') {
      const boss = createFoundryBreaker(centerZ);
      boss.isMiniBoss = false;
      boss.maxHp = Math.round(boss.maxHp * this.currentArena.bossHpScale);
      boss.hp = boss.maxHp;
      this.boss = boss;
      this.events.push({ type: 'boss_spawn', x: boss.x, z: boss.z });
      this.setAlertBanner('ARENA BOSS // FOUNDRY BREAKER');
      this.triggerCutsceneSequence(FOUNDRY_BREAKER_SPAWN_SEQUENCE);
    } else if (this.currentArena.bossKind === 'aerial_harvester') {
      const boss = createAerialHarvester(centerZ);
      boss.isMiniBoss = false;
      boss.maxHp = Math.round(boss.maxHp * this.currentArena.bossHpScale);
      boss.hp = boss.maxHp;
      if (!this.weapons.skyLance.unlocked) {
        this.weapons.skyLance.unlocked = true;
      }
      this.boss = boss;
      this.events.push({ type: 'boss_spawn', x: boss.x, z: boss.z });
      this.setAlertBanner('ARENA BOSS // AERIAL HARVESTER');
      this.triggerCutsceneSequence(AERIAL_HARVESTER_SPAWN_SEQUENCE);
    } else {
      const boss = createReactorWarden(centerZ);
      boss.name = this.currentArena.bossName;
      boss.maxHp = Math.round(boss.maxHp * this.currentArena.bossHpScale);
      boss.hp = boss.maxHp;
      this.boss = boss;
      this.events.push({ type: 'boss_spawn', x: boss.x, z: boss.z });
      this.triggerCutsceneSequence(BOSS_SPAWN_SEQUENCE);
    }
  }

  public triggerBossSpawn(): void {
    if (this.boss && !this.boss.isMiniBoss) return;
    this.legacyBossShortcut = true;
    if (this.sectorPhase === 'corridor_run' || this.sectorPhase === 'sector_exit') {
      this.sectorPhase = 'arena_hold';
      this.player.x = 0;
      this.player.z = 3.2;
    }
    const centerZ = this.sectorPhase === 'boss_fight' ? GAUNTLET_LAYOUT.zoneCCenterZ : 0;
    this.boss = createReactorWarden(centerZ);
    this.events.push({ type: 'boss_spawn', x: this.boss.x, z: this.boss.z });
    this.triggerCutsceneSequence(BOSS_SPAWN_SEQUENCE);
  }

  private triggerCutsceneSequence(
    sequence: StoryCutsceneSequence,
    onComplete?: () => void
  ): void {
    const firstBeat = sequence.beats[0];
    if (!firstBeat) {
      onComplete?.();
      return;
    }
    if (
      this.activeCutsceneState &&
      this.activeCutsceneState.sequence.mode === 'cinematic' &&
      sequence.mode === 'comms'
    ) {
      return;
    }
    for (const beat of sequence.beats) {
      this.recordDiscoveredStory(beat.id);
    }
    if (this.persistentData.settings.skipCutscenes && sequence.mode === 'cinematic') {
      onComplete?.();
      return;
    }
    this.activeCutsceneState = {
      sequence,
      beatIndex: 0,
      remainingSeconds: firstBeat.durationSeconds,
      onComplete
    };
    this.events.push({ type: 'story_cutscene', speaker: firstBeat.speaker });
  }

  private triggerCutscene(beat: StoryCutsceneBeat): void {
    this.triggerCutsceneSequence({
      id: beat.id,
      title: '',
      mode: 'comms',
      slowMoScale: beat.slowMoScale,
      cameraFocus: beat.cameraFocus ?? 'player',
      beats: [beat]
    });
  }

  private recordDiscoveredStory(id: string): void {
    if (
      !this.persistentData.discoveredStories.includes(id) &&
      !this.newlyDiscoveredStories.includes(id)
    ) {
      this.newlyDiscoveredStories.push(id);
    }
  }

  public flushEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const copy = [...this.events];
    this.events.length = 0;
    return copy;
  }

  private updateTimers(dt: number, freezeUpgradeTimer = false): void {
    // Passive Nano-Regenerator HP recovery over time
    if (this.player.hpRegenPerSec > 0 && this.player.hp > 0 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(
        this.player.maxHp,
        this.player.hp + this.player.hpRegenPerSec * dt
      );
    }

    // Rechargeable Aegis Shield over time
    if (this.player.shieldDelayTimer > 0) {
      this.player.shieldDelayTimer = Math.max(
        0,
        this.player.shieldDelayTimer - dt * this.player.globalRechargeMultiplier
      );
    } else if (this.player.shield < this.player.maxShield && this.player.hp > 0) {
      const prev = this.player.shield;
      this.player.shield = Math.min(
        this.player.maxShield,
        this.player.shield +
          this.player.shieldRechargeRate * this.player.globalRechargeMultiplier * dt
      );
      if (prev < this.player.maxShield && this.player.shield >= this.player.maxShield) {
        this.events.push({ type: 'shield_recharged', x: this.player.x, z: this.player.z });
      }
    }

    if (this.player.overdriveTimer > 0) {
      this.player.overdriveTimer = Math.max(0, this.player.overdriveTimer - dt);
    }
    if (this.player.boostTimer > 0) {
      this.player.boostTimer = Math.max(0, this.player.boostTimer - dt);
    }
    if (this.pendingChoices.length > 0 && !freezeUpgradeTimer && this.persistentData.settings.upgradePauseMode !== 'pause') {
      this.upgradeChoiceTimer = Math.max(0, this.upgradeChoiceTimer - dt);
      if (this.upgradeChoiceTimer <= 0) {
        this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);
        this.events.push({ type: 'upgrade_expired' });
        if (this.pendingLevelUps > 0) {
          const nextChoices = rollUpgradeChoices(
            this.rng,
            this.upgradeStacks,
            this.weapons,
            this.player,
            3
          );
          if (nextChoices.length > 0) {
            this.pendingChoices = nextChoices;
            this.upgradeChoiceTimer = SIMULATION_CONFIG.upgradeChoiceDurationSeconds;
            this.events.push({ type: 'upgrade_box_appear', level: this.player.level });
          } else {
            this.pendingChoices = [];
            this.pendingLevelUps = 0;
            this.upgradeChoiceTimer = 0;
          }
        } else {
          this.pendingChoices = [];
          this.upgradeChoiceTimer = 0;
          this.setAlertBanner('UPGRADE EXPIRED');
        }
      }
    }
    if (this.alertBannerTimer > 0) {
      this.alertBannerTimer = Math.max(0, this.alertBannerTimer - dt);
      if (this.alertBannerTimer <= 0) {
        this.alertBanner = null;
      }
    }
  }

  private updatePlayerMovement(
    dt: number,
    input: { moveX: number; moveZ: number; dashPressed: boolean; jumpPressed?: boolean }
  ): void {
    const p = this.player;
    p.dashCooldownTimer = Math.max(
      0,
      p.dashCooldownTimer - dt * p.globalRechargeMultiplier
    );
    p.jumpCooldownTimer = Math.max(
      0,
      p.jumpCooldownTimer - dt * p.globalRechargeMultiplier
    );
    p.invulnerableTimer = Math.max(0, p.invulnerableTimer - dt);
    p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);

    if (p.jumpUnlocked && input.jumpPressed && p.jumpCooldownTimer <= 0 && p.y <= 0.01) {
      p.vy = Math.sqrt(2 * PLAYER_CONFIG.jumpGravity * p.jumpMaxHeight);
      p.y = 0.02;
      p.jumpCooldownTimer = PLAYER_CONFIG.jumpCooldown * p.jumpCooldownMultiplier;
      this.events.push({
        type: 'player_jump',
        x: p.x,
        z: p.z,
        maxHeight: p.jumpMaxHeight
      });
    }

    if (p.y > 0 || p.vy !== 0) {
      p.vy -= PLAYER_CONFIG.jumpGravity * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
        this.events.push({ type: 'player_land', x: p.x, z: p.z });
      }
    }

    const len = Math.hypot(input.moveX, input.moveZ);
    const nx = len > 0.01 ? input.moveX / len : 0;
    const nz = len > 0.01 ? input.moveZ / len : 0;

    if (len > 0.05) {
      p.facingX = nx;
      p.facingZ = nz;
    }

    if (input.dashPressed && p.dashCooldownTimer <= 0 && p.dashTimer <= 0) {
      p.dashTimer = PLAYER_CONFIG.dashDuration;
      p.dashCooldownTimer = PLAYER_CONFIG.dashCooldown * p.dashCooldownMultiplier;
      p.dashDirX = len > 0.05 ? nx : p.facingX;
      p.dashDirZ = len > 0.05 ? nz : p.facingZ;
      p.phaseDodgeUsedThisDash = false;
      // Synergy 2: Turbo Arc briefly expands Arc Orbit radius
      if (this.weapons.arcOrbit.unlocked) {
        this.weapons.arcOrbit.turboArcTimer = 1.4;
      }
      this.events.push({ type: 'player_dash', x: p.x, z: p.z });
      this.events.push({
        type: 'dash_burst',
        x: p.x,
        z: p.z,
        radius: PLAYER_CONFIG.dashBurstRadius
      });
      triggerRadialBlast(
        p.x,
        p.z,
        PLAYER_CONFIG.dashBurstRadius,
        PLAYER_CONFIG.dashBurstDamage,
        PLAYER_CONFIG.dashBurstKnockback,
        {
          player: this.player,
          enemies: this.enemies,
          boss: this.boss,
          events: this.events,
          rng: this.rng,
          onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
          onBossDefeated: () => this.handleBossDefeated()
        }
      );
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashDirX * PLAYER_CONFIG.dashSpeed;
      p.vz = p.dashDirZ * PLAYER_CONFIG.dashSpeed;
      this.checkPhaseDodge();
    } else {
      if (len > 0.1) {
        p.momentum = Math.min(1, p.momentum + PLAYER_CONFIG.momentumBuildRate * dt);
      } else {
        p.momentum = Math.max(0, p.momentum - PLAYER_CONFIG.momentumDecayRate * dt);
      }
      if (p.hitFlashTimer > 0) {
        p.momentum = 0;
      }
      const momentumMult = 1 + p.momentum * PLAYER_CONFIG.momentumMaxSpeedBonus;
      const boostMult = p.boostTimer > 0 ? PLAYER_CONFIG.boostPadSpeedMultiplier : 1;
      const effectiveSpeed = p.speed * momentumMult * boostMult;
      p.vx = nx * effectiveSpeed;
      p.vz = nz * effectiveSpeed;
    }

    const clamped = clampToWalkableSpace(
      p.x + p.vx * dt,
      p.z + p.vz * dt,
      this.sectorPhase
    );
    const resolved = resolveBarricadeCollision(
      clamped.x,
      clamped.z,
      0.55,
      this.corridorBarricades
    );
    const finalPos = clampToWalkableSpace(resolved.x, resolved.z, this.sectorPhase);
    p.x = finalPos.x;
    p.z = finalPos.z;
  }

  private updateBoostPads(dt: number): void {
    for (const pad of this.boostPads) {
      if (pad.cooldownTimer > 0) {
        pad.cooldownTimer = Math.max(0, pad.cooldownTimer - dt);
        continue;
      }
      const dist = Math.hypot(this.player.x - pad.x, this.player.z - pad.z);
      if (dist <= pad.radius) {
        pad.cooldownTimer = pad.maxCooldown;
        const boostMult = 1 + Math.min(3, Math.max(0, this.persistentData.perks.boostDuration)) * 0.1;
        this.player.boostTimer = PLAYER_CONFIG.boostPadDuration * boostMult;
        this.player.momentum = 1;
        this.events.push({ type: 'boost_pad_trigger', x: pad.x, z: pad.z });
        this.setAlertBanner('TURBO PAD // +65% SPEED SURGE');
        triggerRadialBlast(pad.x, pad.z, 2.4, 8, 3.6, {
          player: this.player,
          enemies: this.enemies,
          boss: this.boss,
          events: this.events,
          rng: this.rng,
          onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
          onBossDefeated: () => this.handleBossDefeated()
        });
      }
    }
  }

  private checkPhaseDodge(): void {
    const p = this.player;
    if (p.phaseDodgeUsedThisDash) return;

    let dodged = false;
    for (const proj of this.projectiles) {
      if (proj.fromPlayer) continue;
      if (Math.hypot(proj.x - p.x, proj.z - p.z) <= PLAYER_CONFIG.phaseDodgeTriggerRadius) {
        dodged = true;
        break;
      }
    }

    if (!dodged) {
      for (const exp of this.volatileExplosions) {
        if (
          exp.fuseTimer <= 0.45 &&
          Math.hypot(exp.x - p.x, exp.z - p.z) <= exp.radius + 0.6
        ) {
          dodged = true;
          break;
        }
      }
    }

    if (dodged) {
      p.phaseDodgeUsedThisDash = true;
      p.dashCooldownTimer *= 0.5;
      p.shield = Math.min(p.maxShield, p.shield + PLAYER_CONFIG.phaseDodgeShieldRefund);
      p.overdriveTimer = Math.max(p.overdriveTimer, PLAYER_CONFIG.phaseDodgeOverdriveBonus);
      // Synergy 1: Phase Battery empowers the next Pulse Bolt shot
      this.weapons.pulseBolt.phaseBatteryCharged = true;
      this.events.push({ type: 'phase_dodge', x: p.x, z: p.z });
      this.setAlertBanner('PHASE DODGE! // PHASE BATTERY READY');
    }
  }

  private updateMines(dt: number): void {
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const mine = this.mines[i];
      if (!mine) continue;
      mine.timer -= dt;
      const dist = Math.hypot(this.player.x - mine.x, this.player.z - mine.z);
      if (mine.state === 'armed' && dist <= mine.radius * 0.85) {
        mine.state = 'warning';
        mine.timer = 0.5;
        mine.maxTimer = 0.5;
        continue;
      }
      if (mine.timer <= 0) {
        this.mines.splice(i, 1);
        this.events.push({ type: 'mine_explode', x: mine.x, z: mine.z, radius: mine.radius });
        if (
          dist <= mine.radius + PLAYER_CONFIG.hitRadius * 0.4 &&
          this.player.y <= 1.1 &&
          this.player.dashTimer <= 0 &&
          this.player.invulnerableTimer <= 0
        ) {
          this.player.hp = Math.max(0, this.player.hp - mine.damage);
          this.player.hitFlashTimer = 0.16;
          this.events.push({ type: 'player_hit', x: this.player.x, z: this.player.z });
        }
        // Mines also damage nearby enemies
        triggerRadialBlast(mine.x, mine.z, mine.radius, mine.damage + 6, 3.8, {
          player: this.player,
          enemies: this.enemies,
          boss: this.boss && !this.boss.isFlying ? this.boss : null,
          events: this.events,
          rng: this.rng,
          onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
          onBossDefeated: () => this.handleBossDefeated()
        });
      }
    }
  }

  private updateVolatileExplosions(
    dt: number,
    onRunFinished?: (summary: RunSummary) => void
  ): void {
    for (let i = this.volatileExplosions.length - 1; i >= 0; i--) {
      const exp = this.volatileExplosions[i];
      if (!exp) continue;
      exp.fuseTimer -= dt;
      if (exp.fuseTimer > 0) continue;

      this.volatileExplosions.splice(i, 1);
      this.events.push({
        type: 'volatile_explode',
        x: exp.x,
        z: exp.z,
        radius: exp.radius,
        isElite: exp.isElite
      });

      const distToPlayer = Math.hypot(this.player.x - exp.x, this.player.z - exp.z);
      if (distToPlayer <= exp.radius + PLAYER_CONFIG.hitRadius * 0.5) {
        const prevHp = this.player.hp;
        const prevShield = this.player.shield;
        if (this.player.dashTimer <= 0 && this.player.invulnerableTimer <= 0) {
          const reduced = Math.max(1, Math.round(exp.damage * (1 - this.player.damageReduction)));
          this.player.shieldDelayTimer = this.player.shieldRechargeDelay;
          let rem = reduced;
          if (this.player.shield > 0) {
            const absorbed = Math.min(this.player.shield, rem);
            this.player.shield -= absorbed;
            rem -= absorbed;
            if (this.player.shield === 0) {
              this.events.push({ type: 'shield_break', x: this.player.x, z: this.player.z });
            }
          }
          if (rem > 0) {
            const nextHp = this.player.hp - rem;
            if (nextHp <= 0 && this.player.emergencyShieldAvailable && !this.player.emergencyShieldUsed) {
              this.player.emergencyShieldAvailable = false;
              this.player.emergencyShieldUsed = true;
              this.player.hp = Math.min(this.player.maxHp, 40);
              this.player.invulnerableTimer = 1.5;
              this.events.push({ type: 'emergency_shield', x: this.player.x, z: this.player.z });
              this.fireEmergencyShieldBlast();
            } else {
              this.player.hp = Math.max(0, nextHp);
              this.player.invulnerableTimer = PLAYER_CONFIG.hitInvulnerabilityDuration;
              this.player.hitFlashTimer = 0.2;
              this.events.push({ type: 'player_hit', x: this.player.x, z: this.player.z });
            }
          }
          if (this.player.hp < prevHp || this.player.shield < prevShield) {
            this.events.push({
              type: 'damage_number',
              x: this.player.x,
              z: this.player.z,
              amount: reduced,
              isCrit: false,
              isPlayer: true
            });
          }
        }
      }

      // Chain-reaction blast damages & knocks back nearby enemies (2.5x vs Foundry Breaker!)
      triggerRadialBlast(exp.x, exp.z, exp.radius, 30, 4.5, {
        player: this.player,
        enemies: this.enemies,
        boss: this.boss && !this.boss.isFlying ? this.boss : null,
        events: this.events,
        rng: this.rng,
        onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
        onBossDefeated: () => this.handleBossDefeated(onRunFinished)
      });
      if (
        this.boss &&
        this.boss.active &&
        this.boss.kind === 'foundry_breaker' &&
        Math.hypot(this.boss.x - exp.x, this.boss.z - exp.z) <= exp.radius + this.boss.hitRadius
      ) {
        this.boss.hp = Math.max(0, this.boss.hp - 45);
        this.boss.hitFlashTimer = 0.14;
        this.events.push({ type: 'synergy_trigger', name: 'VOLATILE BREACH', x: this.boss.x, z: this.boss.z });
        if (this.boss.hp <= 0) {
          this.boss.defeated = true;
          this.boss.active = false;
          this.handleBossDefeated(onRunFinished);
        }
      }
    }
  }

  private updateArenaPickups(dt: number): void {
    for (let i = this.arenaPickups.length - 1; i >= 0; i--) {
      const pickup = this.arenaPickups[i];
      if (!pickup) continue;
      pickup.remainingLife -= dt;
      if (pickup.remainingLife <= 0) {
        this.arenaPickups.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(this.player.x - pickup.x, this.player.z - pickup.z);
      if (dist <= 1.45) {
        this.applyArenaPickup(pickup);
        this.arenaPickups.splice(i, 1);
      }
    }
  }

  private applyArenaPickup(pickup: ArenaPickup): void {
    this.events.push({
      type: 'pickup_collect',
      kind: pickup.kind,
      x: pickup.x,
      z: pickup.z
    });
    if (pickup.kind === 'magnet') {
      magnetizeAllXp(this.xpFragments);
      this.setAlertBanner('MAGNET VACUUM ACTIVATED');
    } else if (pickup.kind === 'overdrive') {
      this.player.overdriveTimer = Math.max(this.player.overdriveTimer, 6.0);
      this.setAlertBanner('OVERDRIVE CORE // +35% FIRE RATE');
    } else {
      this.player.maxHp += 5;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
      this.setAlertBanner('HEALTH POD // +25 HP & +5 MAX HP');
    }
  }

  private spawnScatteredHealthDrop(): void {
    const activeBounds = getActiveZoneBounds(this.sectorPhase);
    let x = 0;
    let z = activeBounds.centerZ;
    for (let i = 0; i < 12; i++) {
      x = this.rng.range(activeBounds.minX + 1.5, activeBounds.maxX - 1.5);
      z = this.rng.range(activeBounds.minZ + 1.5, activeBounds.maxZ - 1.5);
      if (Math.hypot(x - this.player.x, z - this.player.z) >= 5.0) break;
    }
    this.arenaPickups.push({
      id: this.nextEntityId++,
      kind: 'repair',
      x,
      z,
      remainingLife: SIMULATION_CONFIG.pickupLifetimeSeconds * 2,
      bobOffset: this.rng.range(0, Math.PI * 2)
    });
  }

  private spawnRandomArenaPickup(x: number, z: number): void {
    const lowHp =
      this.persistentData.activeChallenge !== 'no_backup' &&
      this.player.hp / Math.max(1, this.player.maxHp) <=
        SIMULATION_CONFIG.healthDropHpThresholdRatio;
    const kinds: readonly ArenaPickupKind[] = lowHp
      ? ['magnet', 'overdrive', 'repair']
      : ['magnet', 'overdrive'];
    const kind = kinds[this.rng.int(0, kinds.length)] ?? 'magnet';
    const clamped = clampToWalkableSpace(x, z, this.sectorPhase, 1.2);
    this.arenaPickups.push({
      id: this.nextEntityId++,
      kind,
      x: clamped.x,
      z: clamped.z,
      remainingLife: SIMULATION_CONFIG.pickupLifetimeSeconds,
      bobOffset: this.rng.range(0, Math.PI * 2)
    });
  }

  private setAlertBanner(text: string): void {
    this.alertBanner = text;
    this.alertBannerTimer = 2.4;
  }

  private checkHeroEvolution(): void {
    const power = Math.max(0, this.player.level - 1) + this.player.upgradesTaken;
    const nextStage = power >= 9 ? 3 : power >= 5 ? 2 : power >= 2 ? 1 : 0;
    if (nextStage > this.player.evolutionStage) {
      this.player.evolutionStage = nextStage;
      this.events.push({
        type: 'hero_evolved',
        stage: nextStage,
        x: this.player.x,
        z: this.player.z
      });
      const label =
        nextStage === 3
          ? 'HERO EVOLVED // APEX OVERLORD'
          : nextStage === 2
            ? 'HERO EVOLVED // CYBER KNIGHT'
            : 'HERO EVOLVED // STRIKER';
      this.setAlertBanner(label);
      const evoSeq = getEvolutionCutscene(nextStage);
      if (evoSeq) {
        this.triggerCutsceneSequence(evoSeq);
      }
    }
  }

  private fireEmergencyShieldBlast(): void {
    triggerRadialBlast(this.player.x, this.player.z, 6.0, 60, 6.5, {
      player: this.player,
      enemies: this.enemies,
      boss: this.boss,
      events: this.events,
      rng: this.rng,
      onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
      onBossDefeated: () => this.handleBossDefeated()
    });
  }

  private handleEnemyKilled(enemy: EnemyEntity): void {
    const idx = this.enemies.findIndex((e) => e.id === enemy.id);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }
    this.kills += 1;
    this.enemyScore += enemy.scoreReward;

    if (this.kills >= this.nextEliteAtKills && !this.boss) {
      this.nextEliteAtKills += SIMULATION_CONFIG.eliteKillInterval;
      const phase = this.waveDirector.getPhaseAt(this.elapsedSeconds);
      const elitePool: EnemyArchetype[] =
        this.elapsedSeconds >= 145
          ? ['scrapper', 'needle', 'bulwark']
          : this.elapsedSeconds >= 35
            ? ['scrapper', 'needle']
            : ['scrapper'];
      const arch = elitePool[this.rng.int(0, elitePool.length)] ?? 'scrapper';
      spawnEnemy(
        this.enemies,
        this.rng,
        () => this.nextEntityId++,
        this.player,
        arch,
        phase.hpScale,
        phase.damageScale,
        this.events,
        true,
        1,
        getActiveZoneBounds(this.sectorPhase)
      );
      this.setAlertBanner('ELITE HOSTILE INBOUND');
    }

    this.events.push({
      type: 'enemy_death',
      x: enemy.x,
      z: enemy.z,
      archetype: enemy.archetype,
      isElite: enemy.isElite
    });

    if (enemy.archetype === 'bulwark' || enemy.isElite) {
      const isBulwark = enemy.archetype === 'bulwark';
      const radius = isBulwark
        ? SIMULATION_CONFIG.bulwarkExplosionRadius
        : SIMULATION_CONFIG.eliteExplosionRadius;
      const damage = isBulwark
        ? SIMULATION_CONFIG.bulwarkExplosionDamage
        : SIMULATION_CONFIG.eliteExplosionDamage;
      const fuse = isBulwark
        ? SIMULATION_CONFIG.bulwarkExplosionFuse
        : SIMULATION_CONFIG.eliteExplosionFuse;
      this.volatileExplosions.push({
        id: this.nextEntityId++,
        x: enemy.x,
        z: enemy.z,
        radius,
        damage,
        fuseTimer: fuse,
        maxFuseTimer: fuse,
        isElite: enemy.isElite
      });
      this.events.push({
        type: 'volatile_armed',
        x: enemy.x,
        z: enemy.z,
        radius,
        isElite: enemy.isElite
      });
    }

    const dropBounds = getActiveZoneBounds(this.sectorPhase);
    if (enemy.isElite) {
      for (let i = 0; i < 3; i++) {
        spawnXpFragment(
          this.xpFragments,
          () => this.nextEntityId++,
          enemy.x + this.rng.range(-0.8, 0.8),
          enemy.z + this.rng.range(-0.8, 0.8),
          Math.max(4, Math.round(enemy.xpReward / 3)),
          dropBounds
        );
      }
      this.spawnRandomArenaPickup(enemy.x, enemy.z);
    } else {
      spawnXpFragment(
        this.xpFragments,
        () => this.nextEntityId++,
        enemy.x,
        enemy.z,
        enemy.xpReward,
        dropBounds
      );
    }
  }

  private handleBossDefeated(onRunFinished?: (summary: RunSummary) => void): void {
    if (this.boss && this.boss.isMiniBoss) {
      const mini = this.boss;
      this.boss = null;
      if (mini.kind === 'foundry_breaker') {
        this.foundryBreakerDefeated = true;
        this.setAlertBanner('FOUNDRY BREAKER SHATTERED!');
        this.triggerCutscene(FOUNDRY_BREAKER_DEFEAT_BEAT);
      } else {
        this.aerialHarvesterDefeated = true;
        this.setAlertBanner('AERIAL HARVESTER DOWN!');
        this.triggerCutscene(AERIAL_HARVESTER_DEFEAT_BEAT);
      }
      this.events.push({ type: 'miniboss_defeat', kind: mini.kind, x: mini.x, z: mini.z });
      this.enemyScore += 450;
      const miniBounds = getActiveZoneBounds(this.sectorPhase);
      for (let i = 0; i < 4; i++) {
        spawnXpFragment(
          this.xpFragments,
          () => this.nextEntityId++,
          mini.x + this.rng.range(-1.2, 1.2),
          mini.z + this.rng.range(-1.2, 1.2),
          12,
          miniBounds
        );
      }
      this.spawnRandomArenaPickup(mini.x, mini.z);
      return;
    }

    if (this.bossDefeated) return;
    this.bossDefeated = true;
    this.sectorsClearedInRun += 1;
    const bx = this.boss?.x ?? 0;
    const bz = this.boss?.z ?? 0;
    this.boss = null;
    this.projectiles = [];
    this.enemies = [];
    this.events.push({ type: 'boss_defeat', x: bx, z: bz });

    const nextCampaignSector =
      !this.legacyBossShortcut &&
      this.sectorPhase === 'boss_fight' &&
      (this.currentArena.id === 'sector_9' || this.currentArena.id === 'foundry_conduits')
        ? getNextArenaId(this.currentArena.id)
        : null;

    if (nextCampaignSector) {
      this.sectorPhase = 'sector_exit';
      this.arenaDirector.state.northGateOpen = true;
      this.events.push({ type: 'sector_unlocked', arenaId: nextCampaignSector });
      this.setAlertBanner('SECTOR CLEARED // ENTER NORTH EXTRACTION GATE');
      this.spawnArenaPickupForTest('magnet', 0, GAUNTLET_LAYOUT.zoneCCenterZ - 8);
      this.spawnArenaPickupForTest('repair', 3, GAUNTLET_LAYOUT.zoneCCenterZ - 6);
      return;
    }

    const finishCb = onRunFinished ?? this.pendingRunFinishedCallback;
    if (this.elapsedSeconds >= 10 && !this.persistentData.settings.skipCutscenes) {
      this.triggerCutsceneSequence(VICTORY_FINALE_SEQUENCE, () => {
        this.finishRun(true, finishCb);
      });
      return;
    }
    this.finishRun(true, finishCb);
  }

  private finishRun(
    victory: boolean,
    onRunFinished?: (summary: RunSummary) => void
  ): void {
    if (this.fsm.state !== 'PLAYING') return;
    this.fsm.transition(victory ? 'VICTORY' : 'GAME_OVER');
    this.events.push({ type: victory ? 'victory' : 'game_over' });

    const score = this.computeScore();
    const isNewBestScore = score > this.persistentData.bestScore;
    const isNewBestTime = this.elapsedSeconds > this.persistentData.bestTimeSeconds;

    const fragmentBreakdown: Array<{ label: string; amount: number }> = [];
    if (this.survived2mRewarded) fragmentBreakdown.push({ label: 'Survive 2m', amount: 5 });
    if (this.foundryBreakerDefeated) fragmentBreakdown.push({ label: 'Foundry Breaker', amount: 10 });
    if (this.aerialHarvesterDefeated) fragmentBreakdown.push({ label: 'Aerial Harvester', amount: 15 });
    if (this.bossDefeated) fragmentBreakdown.push({ label: this.currentArena.bossName, amount: 30 });
    if (victory) fragmentBreakdown.push({ label: 'Run Clear', amount: 10 });
    if (this.newlyDiscoveredStories.length > 0) {
      fragmentBreakdown.push({
        label: `Story (${this.newlyDiscoveredStories.length})`,
        amount: this.newlyDiscoveredStories.length * 5
      });
    }
    const baseFragments = fragmentBreakdown.reduce((sum, item) => sum + item.amount, 0);
    const challengeMult = this.persistentData.activeChallenge !== 'none' ? 1.25 : 1.0;
    const perkMult = 1 + Math.min(3, Math.max(0, this.persistentData.perks.fragmentBonus)) * 0.1;
    const fragmentsEarned = Math.round(
      baseFragments * this.currentArena.fragmentMultiplier * challengeMult * perkMult
    );

    const nextArenaId = victory ? getNextArenaId(this.currentArena.id) : null;
    const newlyUnlockedArenaId =
      nextArenaId && !this.persistentData.unlockedArenas.includes(nextArenaId) ? nextArenaId : null;

    const selectedUpgrades = (Object.entries(this.upgradeStacks) as Array<[UpgradeId, number]>)
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({
        id,
        name: UPGRADE_MAP[id].name,
        count
      }));

    const summary: RunSummary = {
      victory,
      arenaId: this.currentArena.id,
      arenaName: this.currentArena.name,
      bossName: this.currentArena.bossName,
      nextArenaId,
      newlyUnlockedArenaId,
      durationSeconds: this.elapsedSeconds,
      kills: this.kills,
      bossDefeated: this.bossDefeated,
      sectorsCleared: this.sectorsClearedInRun,
      miniBossesDefeated:
        (this.foundryBreakerDefeated ? 1 : 0) + (this.aerialHarvesterDefeated ? 1 : 0),
      finalLevel: this.player.level,
      score,
      fragmentsEarned,
      fragmentBreakdown,
      challengeMode: this.persistentData.activeChallenge,
      isNewBestScore,
      isNewBestTime,
      selectedUpgrades
    };

    this.runSummary = summary;
    this.fsm.transition('RESULTS');
    onRunFinished?.(summary);
  }

  private createInitialPlayer(): PlayerState {
    return {
      x: 0,
      y: 0,
      z: 3.2,
      vx: 0,
      vy: 0,
      vz: 0,
      facingX: 0,
      facingZ: -1,
      hp: PLAYER_CONFIG.maxHp,
      maxHp: PLAYER_CONFIG.maxHp,
      shield: PLAYER_CONFIG.baseMaxShield,
      maxShield: PLAYER_CONFIG.baseMaxShield,
      shieldRechargeRate: PLAYER_CONFIG.baseShieldRechargeRate,
      shieldRechargeDelay: PLAYER_CONFIG.baseShieldRechargeDelay,
      shieldDelayTimer: 0,
      hpRegenPerSec: 0,
      globalRechargeMultiplier: 1.0,
      speed: PLAYER_CONFIG.moveSpeed,
      damageMultiplier: PLAYER_CONFIG.baseDamageMultiplier,
      critChance: PLAYER_CONFIG.baseCritChance,
      critMultiplier: PLAYER_CONFIG.baseCritMultiplier,
      damageReduction: 0,
      pickupRadius: PLAYER_CONFIG.pickupRadius,
      xpMultiplier: 1.0,
      level: 1,
      xp: 0,
      xpToNext: xpRequiredForLevel(1),
      dashTimer: 0,
      dashCooldownTimer: 0,
      dashCooldownMultiplier: 1.0,
      dashDirX: 0,
      dashDirZ: -1,
      jumpUnlocked: false,
      jumpMaxHeight: PLAYER_CONFIG.baseJumpHeight,
      jumpCooldownTimer: 0,
      jumpCooldownMultiplier: 1.0,
      momentum: 0,
      boostTimer: 0,
      phaseDodgeUsedThisDash: false,
      invulnerableTimer: 0,
      hitFlashTimer: 0,
      overdriveTimer: 0,
      upgradesTaken: 0,
      evolutionStage: 0,
      cameraViewLevel: 0,
      emergencyShieldAvailable: false,
      emergencyShieldUsed: false
    };
  }

  private createInitialWeapons(): WeaponLoadoutState {
    return {
      pulseBolt: {
        unlocked: true,
        damage: WEAPON_DEFAULTS.pulseBolt.damage,
        interval: WEAPON_DEFAULTS.pulseBolt.interval,
        cooldownTimer: 0.15,
        range: WEAPON_DEFAULTS.pulseBolt.range,
        projectileSpeed: WEAPON_DEFAULTS.pulseBolt.projectileSpeed,
        projectileCount: WEAPON_DEFAULTS.pulseBolt.projectileCount,
        pierce: WEAPON_DEFAULTS.pulseBolt.pierce,
        evolved: false,
        phaseBatteryCharged: false
      },
      arcOrbit: {
        unlocked: false,
        bladeCount: 0,
        radius: WEAPON_DEFAULTS.arcOrbit.radius,
        damage: WEAPON_DEFAULTS.arcOrbit.damage,
        angularSpeed: WEAPON_DEFAULTS.arcOrbit.angularSpeed,
        angle: 0,
        evolved: false,
        expandTimer: 0,
        expandCooldownTimer: 2.0,
        turboArcTimer: 0
      },
      novaBurst: {
        unlocked: false,
        damage: WEAPON_DEFAULTS.novaBurst.damage,
        radius: WEAPON_DEFAULTS.novaBurst.radius,
        cooldown: WEAPON_DEFAULTS.novaBurst.cooldown,
        cooldownTimer: 0,
        evolved: false,
        aftershockPending: false,
        aftershockTimer: 0,
        aftershockX: 0,
        aftershockZ: 0,
        aftershockRadius: 0
      },
      skyLance: {
        unlocked: false,
        damage: WEAPON_DEFAULTS.skyLance.damage,
        interval: WEAPON_DEFAULTS.skyLance.interval,
        cooldownTimer: 0.1,
        range: WEAPON_DEFAULTS.skyLance.range,
        aimConeRadians: WEAPON_DEFAULTS.skyLance.aimConeRadians,
        lockedTargetId: null
      }
    };
  }
}
