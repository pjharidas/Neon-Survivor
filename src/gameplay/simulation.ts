import {
  ARENA_CONFIG,
  PLAYER_CONFIG,
  SCORE_CONFIG,
  SIMULATION_CONFIG
} from '../data/config';
import { UPGRADE_MAP } from '../data/upgrades';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type { WavePhase } from '../data/waves';
import { SeededRng, type RngSource } from '../core/rng';
import { GameStateMachine } from '../core/stateMachine';
import type {
  BossEntity,
  EnemyArchetype,
  EnemyEntity,
  GameSettings,
  GameState,
  HudSnapshot,
  PersistentData,
  PlayerState,
  ProjectileEntity,
  RunSummary,
  SimEvent,
  UpgradeDefinition,
  UpgradeId,
  WeaponId,
  WeaponLoadoutState,
  XpFragment
} from '../core/types';
import { updateCombat } from '../systems/combatSystem';
import { spawnEnemy, updateEnemies } from '../systems/enemySystem';
import { applyUpgrade, rollUpgradeChoices } from '../systems/upgradeSystem';
import { spawnXpFragment, updateXpPickups, xpRequiredForLevel } from '../systems/xpSystem';
import { WaveDirector } from '../systems/waveDirector';
import { createReactorWarden, updateBoss } from '../systems/bossSystem';

export interface SimulationOptions {
  rng?: RngSource;
  waveSchedule?: readonly WavePhase[];
  bossSpawnSeconds?: number;
  bossWarningLeadSeconds?: number;
}

export class GameSimulation {
  private readonly fsm = new GameStateMachine();
  private rng: RngSource;
  private waveDirector: WaveDirector;
  private readonly options: SimulationOptions;

  private nextEntityId = 1;
  public elapsedSeconds = 0;
  public kills = 0;
  public enemyScore = 0;
  public phaseLabel = 'WARM-UP';

  public player: PlayerState;
  public weapons: WeaponLoadoutState;
  public enemies: EnemyEntity[] = [];
  public projectiles: ProjectileEntity[] = [];
  public xpFragments: XpFragment[] = [];
  public boss: BossEntity | null = null;
  public upgradeStacks: Partial<Record<UpgradeId, number>> = {};
  public pendingLevelUps = 0;
  public pendingChoices: UpgradeDefinition[] = [];
  public runSummary: RunSummary | null = null;

  private lastPulseTargetId: number | null = null;
  private bossDefeated = false;
  private persistentData: PersistentData;
  private readonly events: SimEvent[] = [];

  public constructor(persistentData: PersistentData, options: SimulationOptions = {}) {
    this.persistentData = persistentData;
    this.options = options;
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

  public startNewRun(seed?: number): void {
    if (this.fsm.state === 'MAIN_MENU' || this.fsm.state === 'PAUSED' || this.fsm.state === 'RESULTS') {
      this.fsm.transition('STARTING_RUN');
    } else if (this.fsm.state === 'PLAYING') {
      this.fsm.transition('PAUSED');
      this.fsm.transition('STARTING_RUN');
    }

    this.rng = this.options.rng ?? new SeededRng(seed ?? Date.now() & 0xffffffff);
    this.waveDirector = new WaveDirector(
      this.options.waveSchedule,
      this.options.bossSpawnSeconds,
      this.options.bossWarningLeadSeconds
    );

    this.nextEntityId = 1;
    this.elapsedSeconds = 0;
    this.kills = 0;
    this.enemyScore = 0;
    this.phaseLabel = 'WARM-UP';
    this.player = this.createInitialPlayer();
    this.weapons = this.createInitialWeapons();
    this.enemies = [];
    this.projectiles = [];
    this.xpFragments = [];
    this.boss = null;
    this.bossDefeated = false;
    this.upgradeStacks = {};
    this.pendingLevelUps = 0;
    this.pendingChoices = [];
    this.runSummary = null;
    this.lastPulseTargetId = null;
    this.events.length = 0;

    this.fsm.transition('PLAYING');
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
      this.boss = null;
      this.pendingChoices = [];
      this.pendingLevelUps = 0;
      this.fsm.transition('MAIN_MENU');
    }
  }

  public chooseUpgrade(index: number): boolean {
    if (this.fsm.state !== 'LEVEL_UP') return false;
    const chosen = this.pendingChoices[index];
    if (!chosen) return false;

    applyUpgrade(chosen.id, this.player, this.weapons, this.upgradeStacks);
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);

    if (this.pendingLevelUps > 0) {
      this.pendingChoices = rollUpgradeChoices(this.rng, this.upgradeStacks, this.weapons, 3);
      if (this.pendingChoices.length === 0) {
        this.pendingLevelUps = 0;
        this.fsm.transition('PLAYING');
      }
    } else {
      this.pendingChoices = [];
      this.fsm.transition('PLAYING');
    }
    return true;
  }

  public step(
    rawDt: number,
    input: { moveX: number; moveZ: number; dashPressed: boolean },
    onRunFinished?: (summary: RunSummary) => void
  ): SimEvent[] {
    if (this.fsm.state !== 'PLAYING') {
      return [];
    }

    const dt = Math.min(SIMULATION_CONFIG.maxDeltaSeconds, Math.max(0, rawDt));
    if (dt === 0) return [];

    this.elapsedSeconds += dt;
    this.updatePlayerMovement(dt, input);

    const phase = this.waveDirector.update(
      dt,
      this.elapsedSeconds,
      this.rng,
      () => this.nextEntityId++,
      this.player,
      this.enemies,
      this.events,
      () => this.triggerBossSpawn()
    );
    this.phaseLabel = phase.label;

    updateEnemies(
      dt,
      this.elapsedSeconds,
      this.player,
      this.enemies,
      this.projectiles,
      this.events,
      () => this.nextEntityId++
    );

    if (this.boss && this.boss.active) {
      updateBoss(
        dt,
        this.boss,
        this.player,
        this.projectiles,
        this.events,
        () => this.nextEntityId++
      );
    }

    this.lastPulseTargetId = updateCombat(dt, {
      player: this.player,
      weapons: this.weapons,
      enemies: this.enemies,
      boss: this.boss,
      projectiles: this.projectiles,
      events: this.events,
      nextId: () => this.nextEntityId++,
      lastPulseTargetId: this.lastPulseTargetId,
      onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
      onBossDefeated: () => this.handleBossDefeated(onRunFinished)
    });

    if (this.fsm.state !== 'PLAYING') {
      return this.flushEvents();
    }

    const xpResult = updateXpPickups(dt, this.player, this.xpFragments, this.events);
    if (xpResult.leveledUpCount > 0) {
      this.pendingLevelUps += xpResult.leveledUpCount;
      const choices = rollUpgradeChoices(this.rng, this.upgradeStacks, this.weapons, 3);
      if (choices.length > 0) {
        this.pendingChoices = choices;
        this.fsm.transition('LEVEL_UP');
        return this.flushEvents();
      } else {
        this.pendingLevelUps = 0;
      }
    }

    if (this.player.hp <= 0) {
      this.finishRun(false, onRunFinished);
    }

    return this.flushEvents();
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

    return {
      state: this.fsm.state,
      elapsedSeconds: this.elapsedSeconds,
      phaseLabel: this.phaseLabel,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      level: this.player.level,
      xp: this.player.xp,
      xpToNext: this.player.xpToNext,
      kills: this.kills,
      score: this.computeScore(),
      dashCooldownRatio:
        1 - Math.min(1, this.player.dashCooldownTimer / PLAYER_CONFIG.dashCooldown),
      dashReady: this.player.dashCooldownTimer <= 0,
      emergencyShieldReady: this.player.emergencyShieldAvailable,
      activeWeapons,
      pendingChoices: [...this.pendingChoices],
      bossWarningActive: this.waveDirector.isWarningActive(this.elapsedSeconds),
      boss:
        this.boss && this.boss.active
          ? {
              active: true,
              name: 'REACTOR WARDEN',
              hp: Math.ceil(this.boss.hp),
              maxHp: this.boss.maxHp,
              phaseState: this.boss.phaseState,
              currentAttack: this.boss.currentAttack
            }
          : null,
      runSummary: this.runSummary,
      settings: this.persistentData.settings,
      records: {
        bestScore: this.persistentData.bestScore,
        bestTimeSeconds: this.persistentData.bestTimeSeconds,
        totalRuns: this.persistentData.totalRuns,
        totalKills: this.persistentData.totalKills,
        victories: this.persistentData.victories
      }
    };
  }

  // Test & fixture helpers (never alter rules silently during normal runs)
  public spawnEnemyForTest(archetype: EnemyArchetype): EnemyEntity | null {
    return spawnEnemy(
      this.enemies,
      this.rng,
      () => this.nextEntityId++,
      this.player,
      archetype,
      1,
      1,
      this.events
    );
  }

  public triggerBossSpawn(): void {
    if (this.boss) return;
    this.boss = createReactorWarden();
    this.events.push({ type: 'boss_spawn', x: this.boss.x, z: this.boss.z });
  }

  public flushEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const copy = [...this.events];
    this.events.length = 0;
    return copy;
  }

  private updatePlayerMovement(
    dt: number,
    input: { moveX: number; moveZ: number; dashPressed: boolean }
  ): void {
    const p = this.player;
    p.dashCooldownTimer = Math.max(0, p.dashCooldownTimer - dt);
    p.invulnerableTimer = Math.max(0, p.invulnerableTimer - dt);
    p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);

    const len = Math.hypot(input.moveX, input.moveZ);
    const nx = len > 0.01 ? input.moveX / len : 0;
    const nz = len > 0.01 ? input.moveZ / len : 0;

    if (len > 0.05) {
      p.facingX = nx;
      p.facingZ = nz;
    }

    if (input.dashPressed && p.dashCooldownTimer <= 0 && p.dashTimer <= 0) {
      p.dashTimer = PLAYER_CONFIG.dashDuration;
      p.dashCooldownTimer = PLAYER_CONFIG.dashCooldown;
      p.dashDirX = len > 0.05 ? nx : p.facingX;
      p.dashDirZ = len > 0.05 ? nz : p.facingZ;
      this.events.push({ type: 'player_dash', x: p.x, z: p.z });
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashDirX * PLAYER_CONFIG.dashSpeed;
      p.vz = p.dashDirZ * PLAYER_CONFIG.dashSpeed;
    } else {
      p.vx = nx * p.speed;
      p.vz = nz * p.speed;
    }

    const limit = ARENA_CONFIG.playableHalfExtent;
    p.x = Math.max(-limit, Math.min(limit, p.x + p.vx * dt));
    p.z = Math.max(-limit, Math.min(limit, p.z + p.vz * dt));
  }

  private handleEnemyKilled(enemy: EnemyEntity): void {
    const idx = this.enemies.findIndex((e) => e.id === enemy.id);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }
    this.kills += 1;
    this.enemyScore += enemy.scoreReward;
    this.events.push({
      type: 'enemy_death',
      x: enemy.x,
      z: enemy.z,
      archetype: enemy.archetype
    });
    spawnXpFragment(
      this.xpFragments,
      () => this.nextEntityId++,
      enemy.x,
      enemy.z,
      enemy.xpReward
    );
  }

  private handleBossDefeated(onRunFinished?: (summary: RunSummary) => void): void {
    this.bossDefeated = true;
    const bx = this.boss?.x ?? 0;
    const bz = this.boss?.z ?? 0;
    this.projectiles = [];
    this.enemies = [];
    this.events.push({ type: 'boss_defeat', x: bx, z: bz });
    this.finishRun(true, onRunFinished);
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

    const selectedUpgrades = (Object.entries(this.upgradeStacks) as Array<[UpgradeId, number]>)
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({
        id,
        name: UPGRADE_MAP[id].name,
        count
      }));

    const summary: RunSummary = {
      victory,
      durationSeconds: this.elapsedSeconds,
      kills: this.kills,
      bossDefeated: this.bossDefeated,
      finalLevel: this.player.level,
      score,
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
      z: 3.2,
      vx: 0,
      vz: 0,
      facingX: 0,
      facingZ: -1,
      hp: PLAYER_CONFIG.maxHp,
      maxHp: PLAYER_CONFIG.maxHp,
      speed: PLAYER_CONFIG.moveSpeed,
      damageMultiplier: PLAYER_CONFIG.baseDamageMultiplier,
      pickupRadius: PLAYER_CONFIG.pickupRadius,
      xpMultiplier: 1.0,
      level: 1,
      xp: 0,
      xpToNext: xpRequiredForLevel(1),
      dashTimer: 0,
      dashCooldownTimer: 0,
      dashDirX: 0,
      dashDirZ: -1,
      invulnerableTimer: 0,
      hitFlashTimer: 0,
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
        cooldownTimer: 0.2,
        range: WEAPON_DEFAULTS.pulseBolt.range,
        projectileSpeed: WEAPON_DEFAULTS.pulseBolt.projectileSpeed,
        projectileCount: WEAPON_DEFAULTS.pulseBolt.projectileCount,
        pierce: WEAPON_DEFAULTS.pulseBolt.pierce
      },
      arcOrbit: {
        unlocked: false,
        bladeCount: 0,
        radius: WEAPON_DEFAULTS.arcOrbit.radius,
        damage: WEAPON_DEFAULTS.arcOrbit.damage,
        angularSpeed: WEAPON_DEFAULTS.arcOrbit.angularSpeed,
        angle: 0
      },
      novaBurst: {
        unlocked: false,
        damage: WEAPON_DEFAULTS.novaBurst.damage,
        radius: WEAPON_DEFAULTS.novaBurst.radius,
        cooldown: WEAPON_DEFAULTS.novaBurst.cooldown,
        cooldownTimer: 0
      }
    };
  }
}
