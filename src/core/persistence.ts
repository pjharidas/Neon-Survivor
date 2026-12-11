import type { GameSettings, PersistentData } from './types';

export const SAVE_STORAGE_KEY = 'neon_survivor_save_v1';
export const SAVE_SCHEMA_VERSION = 1;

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
    quality: 'high'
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

export function sanitizePersistentData(raw: unknown): PersistentData {
  const defaults = createDefaultPersistentData();
  if (!raw || typeof raw !== 'object') return defaults;

  const obj = raw as Record<string, unknown>;
  const rawSettings =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Record<string, unknown>)
      : {};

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
    victories: nonNegativeInt(obj.victories, defaults.victories),
    settings: {
      masterVolume: clampUnit(rawSettings.masterVolume, defaults.settings.masterVolume),
      musicVolume: clampUnit(rawSettings.musicVolume, defaults.settings.musicVolume),
      sfxVolume: clampUnit(rawSettings.sfxVolume, defaults.settings.sfxVolume),
      hapticsEnabled:
        typeof rawSettings.hapticsEnabled === 'boolean'
          ? rawSettings.hapticsEnabled
          : defaults.settings.hapticsEnabled,
      quality: rawSettings.quality === 'low' ? 'low' : 'high'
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
