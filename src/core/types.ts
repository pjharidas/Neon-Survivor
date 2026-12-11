export type GameState =
  | 'BOOT'
  | 'MAIN_MENU'
  | 'STARTING_RUN'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_UP'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'RESULTS';

export type EnemyArchetype =
  | 'scrapper'
  | 'needle'
  | 'sentry'
  | 'bulwark'
  | 'aegis_node'
  | 'mine_weaver';

export type StorySpeaker =
  | 'kai_rookie'
  | 'kai_awakened'
  | 'mina'
  | 'vex'
  | 'grid_ghost'
  | 'warden';

export type ArenaPhaseId =
  | 'security_lockdown'
  | 'reactor_overload'
  | 'wardens_domain'
  | 'boss_encounter';

export type HazardLifecycle = 'inactive' | 'warning' | 'active' | 'cooldown';

export interface ArenaConduitLane {
  id: number;
  axis: 'x' | 'z';
  offset: number;
  state: HazardLifecycle;
  timer: number;
  maxTimer: number;
}

export interface ArenaSweeperLaser {
  active: boolean;
  state: HazardLifecycle;
  angle: number;
  angularSpeed: number;
  length: number;
  dual: boolean;
  timer: number;
}

export interface ArenaPylon {
  id: number;
  x: number;
  z: number;
  active: boolean;
  charge: number;
  cooldownTimer: number;
}

export interface ArenaCoverPanel {
  id: number;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  raised: boolean;
}

export type ArenaInteractableKind = 'plasma_barrel' | 'supply_node';

export interface ArenaInteractable {
  id: number;
  kind: ArenaInteractableKind;
  x: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  active: boolean;
  cooldownTimer: number;
  maxCooldown: number;
}

export interface ArenaHazardState {
  phase: ArenaPhaseId;
  phaseLabel: string;
  conduitLanes: ArenaConduitLane[];
  sweeperLaser: ArenaSweeperLaser;
  pylons: ArenaPylon[];
  coverPanels: ArenaCoverPanel[];
  launchPad: {
    x: number;
    z: number;
    radius: number;
    active: boolean;
    cooldownTimer: number;
  };
  dangerZone: {
    state: HazardLifecycle;
    x: number;
    z: number;
    radius: number;
    timer: number;
    maxTimer: number;
  };
  northGateOpen: boolean;
  reactorRingEnergy: number;
}

export interface MineEntity {
  id: number;
  x: number;
  z: number;
  radius: number;
  damage: number;
  state: 'armed' | 'warning';
  timer: number;
  maxTimer: number;
}

export interface ActiveCutsceneView {
  id: string;
  mode: 'cinematic' | 'comms';
  cameraFocus: 'player' | 'boss' | 'arena';
  beatIndex: number;
  beatCount: number;
  title?: string;
  speaker: StorySpeaker;
  speakerName: string;
  speakerRole: string;
  line: string;
  portraitPath: string;
  accent: 'cyan' | 'magenta' | 'orange';
  progress: number;
  cameraZoom: number;
  slowMoScale: number;
}

export type WeaponId = 'pulseBolt' | 'arcOrbit' | 'novaBurst' | 'skyLance';

export type GunType = 'pulse_rifle' | 'scatter_shotgun' | 'neon_smg' | 'rail_cannon';

export type AimPlatformMode = 'web' | 'touch';

export type UpgradeRarity = 'common' | 'rare' | 'epic';

export type ArenaId = 'sector_9' | 'foundry_conduits' | 'reactor_core' | 'apex_blackout';

export type SectorStagePhase = 'arena_hold' | 'corridor_run' | 'boss_fight' | 'sector_exit';

export interface CorridorBarricade {
  id: number;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export interface CorridorAmbush {
  id: string;
  triggerZ: number;
  triggered: boolean;
  spawns: ReadonlyArray<{ archetype: EnemyArchetype; count: number; isElite?: boolean }>;
}

export interface LevelBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerZ: number;
}

export type UpgradeCategory = 'weapon' | 'overclock' | 'defense' | 'tactical';

export type UpgradeId =
  | 'overcharge'
  | 'rapid_cycling'
  | 'piercing_core'
  | 'twin_discharge'
  | 'orbit_shard'
  | 'wide_orbit'
  | 'volatile_orbit'
  | 'nova_amplifier'
  | 'expanded_wave'
  | 'quick_recharge'
  | 'reinforced_plating'
  | 'kinetic_servos'
  | 'energy_magnet'
  | 'emergency_shield'
  | 'scavenger_protocol'
  | 'aegis_capacitor'
  | 'nano_regenerator'
  | 'flux_capacitor'
  | 'jump_thrusters'
  | 'sky_lance_overclock'
  | 'recon_optics'
  | 'gun_unlock_smg'
  | 'gun_unlock_rail';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  description: string;
  category: UpgradeCategory;
  buffText: string;
  tradeoffText?: string;
  tip: string;
  rarity: UpgradeRarity;
  iconKey: string;
  maxStacks: number;
  requiresWeapon?: WeaponId;
  minLevel?: number;
}

export interface UpgradeChoiceView extends UpgradeDefinition {
  statPreview: string;
  isNewWeapon?: boolean;
}

export type ArenaPickupKind = 'magnet' | 'overdrive' | 'repair';

export interface ArenaPickup {
  id: number;
  kind: ArenaPickupKind;
  x: number;
  z: number;
  remainingLife: number;
  bobOffset: number;
}

export interface VolatileExplosion {
  id: number;
  x: number;
  z: number;
  radius: number;
  damage: number;
  fuseTimer: number;
  maxFuseTimer: number;
  isElite: boolean;
}

export interface BoostPad {
  id: number;
  x: number;
  z: number;
  radius: number;
  cooldownTimer: number;
  maxCooldown: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facingX: number;
  facingZ: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRechargeRate: number;
  shieldRechargeDelay: number;
  shieldDelayTimer: number;
  hpRegenPerSec: number;
  globalRechargeMultiplier: number;
  speed: number;
  damageMultiplier: number;
  critChance: number;
  critMultiplier: number;
  damageReduction: number;
  pickupRadius: number;
  xpMultiplier: number;
  level: number;
  xp: number;
  xpToNext: number;
  dashTimer: number;
  dashCooldownTimer: number;
  dashCooldownMultiplier: number;
  dashDirX: number;
  dashDirZ: number;
  jumpUnlocked: boolean;
  jumpMaxHeight: number;
  jumpCooldownTimer: number;
  jumpCooldownMultiplier: number;
  momentum: number;
  boostTimer: number;
  phaseDodgeUsedThisDash: boolean;
  invulnerableTimer: number;
  hitFlashTimer: number;
  overdriveTimer: number;
  upgradesTaken: number;
  evolutionStage: number;
  cameraViewLevel: number;
  cameraYaw: number;
  cameraPitch: number;
  gunRecoilTimer: number;
  gunAimLockTimer?: number;
  isAiming: boolean;
  aimBlend: number;
  recoilPitchOffset: number;
  recoilYawOffset: number;
  aimBloom: number;
  hitMarkerTimer: number;
  hitMarkerCrit: boolean;
  targetInSight: boolean;
  birdEyeTimer: number;
  birdEyeDuration: number;
  birdEyeCooldownTimer: number;
  birdEyeMaxCooldown: number;
  earthquakeCharge: number;
  emergencyShieldAvailable: boolean;
  emergencyShieldUsed: boolean;
}

export interface WeaponLoadoutState {
  pulseBolt: {
    unlocked: boolean;
    activeGun: GunType;
    unlockedGuns: GunType[];
    damage: number;
    interval: number;
    cooldownTimer: number;
    range: number;
    projectileSpeed: number;
    projectileCount: number;
    pierce: number;
    evolved: boolean;
    phaseBatteryCharged: boolean;
  };
  arcOrbit: {
    unlocked: boolean;
    bladeCount: number;
    radius: number;
    damage: number;
    angularSpeed: number;
    angle: number;
    evolved: boolean;
    expandTimer: number;
    expandCooldownTimer: number;
    turboArcTimer: number;
  };
  novaBurst: {
    unlocked: boolean;
    damage: number;
    radius: number;
    cooldown: number;
    cooldownTimer: number;
    evolved: boolean;
    aftershockPending: boolean;
    aftershockTimer: number;
    aftershockX: number;
    aftershockZ: number;
    aftershockRadius: number;
  };
  skyLance: {
    unlocked: boolean;
    damage: number;
    interval: number;
    cooldownTimer: number;
    range: number;
    aimConeRadians: number;
    lockedTargetId: number | null;
  };
}

export interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  isElite: boolean;
  isFlying: boolean;
  altitude: number;
  clearanceHeight: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  knockbackX: number;
  knockbackZ: number;
  facingAngle: number;
  hp: number;
  maxHp: number;
  speed: number;
  contactDamage: number;
  hitRadius: number;
  xpReward: number;
  scoreReward: number;
  damageScale: number;
  hitFlashTimer: number;
  spawnFlashTimer: number;
  phaseOffset: number;
  attackCooldownTimer: number;
  windupTimer: number;
  aimDirX: number;
  aimDirZ: number;
  orbitHitCooldownTimer: number;
  shieldedByAegis?: boolean;
  mineCooldownTimer?: number;
}

export interface ProjectileEntity {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  remainingLife: number;
  remainingPierce: number;
  hitEnemyIds: number[];
  hitsFlying?: boolean;
  gunType?: GunType;
}

export interface XpFragment {
  id: number;
  x: number;
  z: number;
  value: number;
  bobOffset: number;
  magnetized: boolean;
}

export type BossKind = 'foundry_breaker' | 'aerial_harvester' | 'reactor_warden';

export type BossAttackType =
  | 'volley'
  | 'ground_pulse'
  | 'charge'
  | 'rotating_sweeper'
  | 'energy_wall'
  | 'tracking_orb'
  | 'reactor_collapse'
  | 'hammer_sweep'
  | 'core_discharge'
  | 'foundry_charge'
  | 'scrap_burst'
  | 'tracking_volley'
  | 'dive_strike'
  | 'drone_deploy'
  | 'sweep_beam';

export type BossPhaseState = 'CHASE' | 'WINDUP' | 'EXECUTE' | 'RECOVERY';

export interface BossScrapZone {
  x: number;
  z: number;
  radius: number;
}

export interface BossAnchor {
  id: number;
  x: number;
  z: number;
  active: boolean;
}

export interface BossEntity {
  kind: BossKind;
  name: string;
  isMiniBoss: boolean;
  phase: 1 | 2 | 3;
  active: boolean;
  defeated: boolean;
  x: number;
  z: number;
  altitude: number;
  isFlying: boolean;
  vx: number;
  vz: number;
  facingAngle: number;
  hp: number;
  maxHp: number;
  hitRadius: number;
  phaseState: BossPhaseState;
  stateTimer: number;
  nextAttackIndex: number;
  currentAttack: BossAttackType;
  targetX: number;
  targetZ: number;
  chargeDirX: number;
  chargeDirZ: number;
  sweepAngle: number;
  scrapZones: BossScrapZone[];
  anchors: BossAnchor[];
  wallAngle: number;
  wallActive: boolean;
  staggerTimer: number;
  hitFlashTimer: number;
  orbitHitCooldownTimer: number;
  pulseDidDamage: boolean;
  volleyFired: boolean;
}

export type SimEvent =
  | {
      type: 'pulse_fire';
      x: number;
      z: number;
      toX?: number;
      toZ?: number;
      tier?: number;
      gunType?: GunType;
    }
  | { type: 'gun_switch'; gunType: GunType }
  | { type: 'orbit_slice'; x: number; z: number }
  | { type: 'enemy_hit'; x: number; z: number; isBoss: boolean }
  | { type: 'damage_number'; x: number; z: number; amount: number; isCrit: boolean; isPlayer: boolean }
  | { type: 'enemy_spawn'; x: number; z: number; archetype: EnemyArchetype }
  | { type: 'elite_spawn'; x: number; z: number }
  | { type: 'enemy_death'; x: number; z: number; archetype: EnemyArchetype; isElite: boolean }
  | { type: 'nova_burst'; x: number; z: number; radius: number }
  | { type: 'dash_burst'; x: number; z: number; radius: number }
  | { type: 'xp_pickup'; x: number; z: number }
  | { type: 'xp_gain_popup'; x: number; z: number; amount: number }
  | { type: 'pickup_collect'; kind: ArenaPickupKind; x: number; z: number }
  | { type: 'pickup_destroyed'; kind: ArenaPickupKind; x: number; z: number }
  | { type: 'shield_hit'; x: number; z: number }
  | { type: 'shield_break'; x: number; z: number }
  | { type: 'shield_recharged'; x: number; z: number }
  | { type: 'jump_unlocked' }
  | { type: 'player_jump'; x: number; z: number; maxHeight: number }
  | { type: 'player_land'; x: number; z: number }
  | { type: 'sky_lance_fire'; fromX: number; fromZ: number; toX: number; toY: number; toZ: number }
  | { type: 'volatile_armed'; x: number; z: number; radius: number; isElite: boolean }
  | { type: 'volatile_explode'; x: number; z: number; radius: number; isElite: boolean }
  | { type: 'phase_dodge'; x: number; z: number }
  | { type: 'boost_pad_trigger'; x: number; z: number }
  | { type: 'player_hit'; x: number; z: number }
  | { type: 'player_dash'; x: number; z: number }
  | { type: 'emergency_shield'; x: number; z: number }
  | { type: 'level_up'; level: number }
  | { type: 'story_cutscene'; speaker: StorySpeaker }
  | { type: 'upgrade_box_appear'; level: number }
  | { type: 'upgrade_selected'; upgradeId: UpgradeId }
  | { type: 'hero_evolved'; stage: number; x: number; z: number }
  | { type: 'upgrade_expired' }
  | { type: 'boss_warning' }
  | { type: 'boss_spawn'; x: number; z: number }
  | { type: 'boss_attack'; attack: BossAttackType; x: number; z: number }
  | { type: 'boss_ground_pulse_hit'; x: number; z: number; radius: number }
  | { type: 'boss_defeat'; x: number; z: number }
  | { type: 'miniboss_defeat'; kind: BossKind; x: number; z: number }
  | { type: 'boss_phase_change'; kind: BossKind; phase: number; x: number; z: number }
  | { type: 'chain_arc'; points: Array<{ x: number; z: number }> }
  | { type: 'mine_explode'; x: number; z: number; radius: number }
  | { type: 'pylon_overcharge'; x: number; z: number; radius: number }
  | { type: 'launch_pad_trigger'; x: number; z: number }
  | { type: 'weapon_evolved'; weapon: WeaponId; title: string; x: number; z: number }
  | { type: 'arena_phase_change'; phase: ArenaPhaseId; label: string }
  | { type: 'sector_unlocked'; arenaId: ArenaId }
  | { type: 'sector_changed'; arenaId: ArenaId }
  | { type: 'barrel_explode'; x: number; z: number; radius: number }
  | { type: 'supply_node_trigger'; x: number; z: number }
  | { type: 'bird_eye_start' }
  | {
      type: 'earthquake_trigger';
      x: number;
      z: number;
      killedCount: number;
      pushedDrones: number;
      bossDamage: number;
    }
  | { type: 'synergy_trigger'; name: string; x: number; z: number }
  | { type: 'victory' }
  | { type: 'game_over' };

export type GraphicsQuality = 'high' | 'low';

export type UpgradePauseMode = 'live' | 'pause';
export type ControlLayout = 'standard' | 'left_handed';
export type ControlScale = 'normal' | 'large';

export type ChallengeModeId = 'none' | 'overload' | 'no_backup' | 'glass_core';

export type CosmeticId = 'default' | 'cyber_gold' | 'violet_pulse';

export interface PermanentPerks {
  startingShield: number;
  fragmentBonus: number;
  boostDuration: number;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  quality: GraphicsQuality;
  upgradePauseMode: UpgradePauseMode;
  controlLayout: ControlLayout;
  controlScale: ControlScale;
  batterySaver: boolean;
  skipCutscenes: boolean;
}

export interface PersistentData {
  version: number;
  bestScore: number;
  bestTimeSeconds: number;
  totalRuns: number;
  totalKills: number;
  victories: number;
  gridFragments: number;
  discoveredStories: string[];
  selectedCosmetic: CosmeticId;
  unlockedCosmetics: CosmeticId[];
  perks: PermanentPerks;
  activeChallenge: ChallengeModeId;
  selectedArena: ArenaId;
  unlockedArenas: ArenaId[];
  settings: GameSettings;
}

export interface RunSummary {
  victory: boolean;
  arenaId: ArenaId;
  arenaName: string;
  bossName: string;
  nextArenaId: ArenaId | null;
  newlyUnlockedArenaId: ArenaId | null;
  sectorsCleared: number;
  durationSeconds: number;
  kills: number;
  bossDefeated: boolean;
  miniBossesDefeated: number;
  finalLevel: number;
  score: number;
  fragmentsEarned: number;
  fragmentBreakdown: Array<{ label: string; amount: number }>;
  challengeMode: ChallengeModeId;
  isNewBestScore: boolean;
  isNewBestTime: boolean;
  selectedUpgrades: { id: UpgradeId; name: string; count: number }[];
}

export interface HudSnapshot {
  state: GameState;
  elapsedSeconds: number;
  phaseLabel: string;
  arenaId: ArenaId;
  arenaName: string;
  arenaDifficultyLabel: string;
  arenaObjectiveText: string;
  sectorPhase: SectorStagePhase;
  distanceToGoalMeters: number | null;
  selectedArena: ArenaId;
  unlockedArenas: ArenaId[];
  arenaPhase: ArenaPhaseId;
  arenaPhaseLabel: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRecharging: boolean;
  hpRegenPerSec: number;
  level: number;
  xp: number;
  xpToNext: number;
  kills: number;
  score: number;
  overdriveActive: boolean;
  overdriveRatio: number;
  alertBanner: string | null;
  showXpHint: boolean;
  dashCooldownRatio: number;
  dashReady: boolean;
  jumpUnlocked: boolean;
  jumpReady: boolean;
  jumpCooldownRatio: number;
  jumpMaxHeight: number;
  skyLanceUnlocked: boolean;
  skyLanceLocked: boolean;
  birdEyeUnlocked: boolean;
  birdEyeActive: boolean;
  birdEyeRemaining: number;
  birdEyeReady: boolean;
  birdEyeCooldownRatio: number;
  earthquakeCharge: number;
  earthquakeMaxCharge: number;
  earthquakeReady: boolean;
  momentumRatio: number;
  boostActive: boolean;
  emergencyShieldReady: boolean;
  activeWeapons: WeaponId[];
  activeGun: GunType;
  unlockedGuns: GunType[];
  isAiming: boolean;
  aimBloom: number;
  targetInSight: boolean;
  hitMarkerActive: boolean;
  hitMarkerCrit: boolean;
  weaponEvolutions: WeaponId[];
  pendingChoices: UpgradeChoiceView[];
  pendingLevelUps: number;
  upgradeTimeRemaining: number;
  upgradeDuration: number;
  upgradeHoldSlot: number | null;
  upgradeHoldRatio: number;
  activeCutscene: ActiveCutsceneView | null;
  bossWarningActive: boolean;
  boss: {
    active: boolean;
    kind: BossKind;
    name: string;
    isMiniBoss: boolean;
    phase: 1 | 2 | 3;
    hp: number;
    maxHp: number;
    phaseState: BossPhaseState;
    currentAttack: BossAttackType;
  } | null;
  runSummary: RunSummary | null;
  settings: GameSettings;
  activeChallenge: ChallengeModeId;
  gridFragments: number;
  selectedCosmetic: CosmeticId;
  unlockedCosmetics: CosmeticId[];
  perks: PermanentPerks;
  discoveredStoryCount: number;
  records: {
    bestScore: number;
    bestTimeSeconds: number;
    totalRuns: number;
    totalKills: number;
    victories: number;
  };
}
