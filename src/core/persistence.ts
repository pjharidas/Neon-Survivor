import { ARENA_ORDER } from '../data/arenas';
import type { ArenaId, ChallengeModeId, CosmeticId, GameSettings, PersistentData } from './types';

export const SAVE_STORAGE_KEY = 'neon_survivor_save_v1';
export const SAVE_SCHEMA_VERSION = 2;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createDefaultSettings(): GameSettings {
  return {
    masterVolume: 0.8,
    musicVolume: 0.6,
    sfxVolume: 0.85,
    hapticsEnabled: true,
    quality: 'high',
    upgradePauseMode: 'pause',
    controlLayout: 'standard',
    controlScale: 'normal',
    batterySaver: false,
    skipCutscenes: false
  };
}

export function createDefaultPersistentData(): PersistentData {
  return {
    version: SAVE_SCHEMA_VERSION,
    bestScore: 0,
    bestTimeSeconds: 0,
    totalRuns: 0,
    totalKills: 0,
    victories: 0,
    gridFragments: 0,
    discoveredStories: [],
    selectedCosmetic: 'default',
    unlockedCosmetics: ['default'],
    perks: {
      startingShield: 0,
      fragmentBonus: 0,
      boostDuration: 0
    },
    activeChallenge: 'none',
    selectedArena: 'sector_9',
    unlockedArenas: ['sector_9'],
    settings: createDefaultSettings()
  };
}

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function nonNegativeInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return fallback;
  return Math.floor(value);
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

const VALID_COSMETICS: readonly CosmeticId[] = ['default', 'cyber_gold', 'violet_pulse'];
const VALID_CHALLENGES: readonly ChallengeModeId[] = ['none', 'overload', 'no_backup', 'glass_core'];

export function sanitizePersistentData(raw: unknown): PersistentData {
  const defaults = createDefaultPersistentData();
  if (!raw || typeof raw !== 'object') return defaults;

  const obj = raw as Record<string, unknown>;
  const rawSettings =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Record<string, unknown>)
      : {};
  const rawPerks =
    obj.perks && typeof obj.perks === 'object' ? (obj.perks as Record<string, unknown>) : {};

  const unlockedSet = new Set<CosmeticId>(['default']);
  if (Array.isArray(obj.unlockedCosmetics)) {
    for (const entry of obj.unlockedCosmetics) {
      if (typeof entry === 'string' && VALID_COSMETICS.includes(entry as CosmeticId)) {
        unlockedSet.add(entry as CosmeticId);
      }
    }
  }
  const unlockedCosmetics = Array.from(unlockedSet);
  const selectedCosmetic: CosmeticId =
    typeof obj.selectedCosmetic === 'string' &&
    unlockedSet.has(obj.selectedCosmetic as CosmeticId)
      ? (obj.selectedCosmetic as CosmeticId)
      : 'default';

  const activeChallenge: ChallengeModeId =
    typeof obj.activeChallenge === 'string' &&
    VALID_CHALLENGES.includes(obj.activeChallenge as ChallengeModeId)
      ? (obj.activeChallenge as ChallengeModeId)
      : 'none';

  const victoriesCount = nonNegativeInt(obj.victories, defaults.victories);
  const unlockedArenasSet = new Set<ArenaId>(['sector_9']);
  if (Array.isArray(obj.unlockedArenas)) {
    for (const a of obj.unlockedArenas) {
      if (typeof a === 'string' && ARENA_ORDER.includes(a as ArenaId)) {
        unlockedArenasSet.add(a as ArenaId);
      }
    }
  } else if (victoriesCount > 0) {
    // Veteran saves from before 4-arena progression unlock all arenas
    for (const a of ARENA_ORDER) unlockedArenasSet.add(a);
  }
  const unlockedArenas = ARENA_ORDER.filter((id) => unlockedArenasSet.has(id));
  const selectedArena: ArenaId =
    typeof obj.selectedArena === 'string' && unlockedArenasSet.has(obj.selectedArena as ArenaId)
      ? (obj.selectedArena as ArenaId)
      : 'sector_9';

  const discoveredSet = new Set<string>();
  if (Array.isArray(obj.discoveredStories)) {
    for (const s of obj.discoveredStories) {
      if (typeof s === 'string' && s.length > 0 && s.length <= 64) {
        discoveredSet.add(s);
      }
    }
  }

  return {
    version: SAVE_SCHEMA_VERSION,
    bestScore: nonNegativeInt(obj.bestScore, defaults.bestScore),
    bestTimeSeconds:
      typeof obj.bestTimeSeconds === 'number' &&
      Number.isFinite(obj.bestTimeSeconds) &&
      obj.bestTimeSeconds >= 0
        ? obj.bestTimeSeconds
        : defaults.bestTimeSeconds,
    totalRuns: nonNegativeInt(obj.totalRuns, defaults.totalRuns),
    totalKills: nonNegativeInt(obj.totalKills, defaults.totalKills),
    victories: victoriesCount,
    gridFragments: nonNegativeInt(obj.gridFragments, defaults.gridFragments),
    discoveredStories: Array.from(discoveredSet),
    selectedCosmetic,
    unlockedCosmetics,
    perks: {
      startingShield: clampInt(rawPerks.startingShield, 0, 3, 0),
      fragmentBonus: clampInt(rawPerks.fragmentBonus, 0, 3, 0),
      boostDuration: clampInt(rawPerks.boostDuration, 0, 3, 0)
    },
    activeChallenge,
    selectedArena,
    unlockedArenas,
    settings: {
      masterVolume: clampUnit(rawSettings.masterVolume, defaults.settings.masterVolume),
      musicVolume: clampUnit(rawSettings.musicVolume, defaults.settings.musicVolume),
      sfxVolume: clampUnit(rawSettings.sfxVolume, defaults.settings.sfxVolume),
      hapticsEnabled:
        typeof rawSettings.hapticsEnabled === 'boolean'
          ? rawSettings.hapticsEnabled
          : defaults.settings.hapticsEnabled,
      quality: rawSettings.quality === 'low' ? 'low' : 'high',
      upgradePauseMode: rawSettings.upgradePauseMode === 'live' ? 'live' : 'pause',
      controlLayout: rawSettings.controlLayout === 'left_handed' ? 'left_handed' : 'standard',
      controlScale: rawSettings.controlScale === 'large' ? 'large' : 'normal',
      batterySaver:
        typeof rawSettings.batterySaver === 'boolean' ? rawSettings.batterySaver : false,
      skipCutscenes:
        typeof rawSettings.skipCutscenes === 'boolean' ? rawSettings.skipCutscenes : false
    }
  };
}

function resolveStorage(customStorage?: StorageLike): StorageLike | null {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export class PersistenceService {
  private readonly storage: StorageLike | null;

  public constructor(storage?: StorageLike) {
    this.storage = resolveStorage(storage);
  }

  public load(): PersistentData {
    if (!this.storage) return createDefaultPersistentData();
    try {
      const raw = this.storage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return createDefaultPersistentData();
      const parsed: unknown = JSON.parse(raw);
      return sanitizePersistentData(parsed);
    } catch {
      return createDefaultPersistentData();
    }
  }

  public save(data: PersistentData): void {
    if (!this.storage) return;
    try {
      const safe = sanitizePersistentData(data);
      this.storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(safe));
    } catch {
      // Ignore storage quota or security errors; game remains playable offline.
    }
  }

  public resetAll(): PersistentData {
    const fresh = createDefaultPersistentData();
    if (this.storage) {
      try {
        this.storage.removeItem(SAVE_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    this.save(fresh);
    return fresh;
  }
}
