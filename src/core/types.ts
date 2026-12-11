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

export type EnemyArchetype = 'scrapper' | 'needle' | 'sentry' | 'bulwark';

export type StorySpeaker = 'kai_rookie' | 'kai_awakened' | 'warden';

export interface ActiveCutsceneView {
  id: string;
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

export type UpgradeRarity = 'common' | 'rare' | 'epic';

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
  | 'sky_lance_overclock';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  description: string;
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
  emergencyShieldAvailable: boolean;
  emergencyShieldUsed: boolean;
}

export interface WeaponLoadoutState {
  pulseBolt: {
    unlocked: boolean;
    damage: number;
    interval: number;
    cooldownTimer: number;
    range: number;
    projectileSpeed: number;
    projectileCount: number;
    pierce: number;
  };
  arcOrbit: {
    unlocked: boolean;
    bladeCount: number;
    radius: number;
    damage: number;
    angularSpeed: number;
    angle: number;
  };
  novaBurst: {
    unlocked: boolean;
    damage: number;
    radius: number;
    cooldown: number;
    cooldownTimer: number;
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
}

export interface XpFragment {
  id: number;
  x: number;
  z: number;
  value: number;
  bobOffset: number;
  magnetized: boolean;
}

export type BossAttackType = 'volley' | 'ground_pulse' | 'charge';
export type BossPhaseState = 'CHASE' | 'WINDUP' | 'EXECUTE' | 'RECOVERY';

export interface BossEntity {
  active: boolean;
  defeated: boolean;
  x: number;
  z: number;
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
  hitFlashTimer: number;
  orbitHitCooldownTimer: number;
  pulseDidDamage: boolean;
  volleyFired: boolean;
}

export type SimEvent =
  | { type: 'pulse_fire'; x: number; z: number }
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
  | { type: 'victory' }
  | { type: 'game_over' };

export type GraphicsQuality = 'high' | 'low';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  quality: GraphicsQuality;
}

export interface PersistentData {
  version: number;
  bestScore: number;
  bestTimeSeconds: number;
  totalRuns: number;
  totalKills: number;
  victories: number;
  settings: GameSettings;
}

export interface RunSummary {
  victory: boolean;
  durationSeconds: number;
  kills: number;
  bossDefeated: boolean;
  finalLevel: number;
  score: number;
  isNewBestScore: boolean;
  isNewBestTime: boolean;
  selectedUpgrades: { id: UpgradeId; name: string; count: number }[];
}

export interface HudSnapshot {
  state: GameState;
  elapsedSeconds: number;
  phaseLabel: string;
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
  momentumRatio: number;
  boostActive: boolean;
  emergencyShieldReady: boolean;
  activeWeapons: WeaponId[];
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
    name: string;
    hp: number;
    maxHp: number;
    phaseState: BossPhaseState;
    currentAttack: BossAttackType;
  } | null;
  runSummary: RunSummary | null;
  settings: GameSettings;
  records: {
    bestScore: number;
    bestTimeSeconds: number;
    totalRuns: number;
    totalKills: number;
    victories: number;
  };
}
