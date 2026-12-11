import { UPGRADE_MAP, UPGRADE_POOL } from '../data/upgrades';
import { PLAYER_CONFIG } from '../data/config';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type { RngSource } from '../core/rng';
import type {
  PlayerState,
  UpgradeCategory,
  UpgradeChoiceView,
  UpgradeDefinition,
  UpgradeId,
  WeaponLoadoutState
} from '../core/types';

export interface UpgradeFilterOptions {
  enableJump?: boolean;
  enableSkyLance?: boolean;
}

export function isUpgradeEligible(
  upgrade: UpgradeDefinition,
  stacks: Partial<Record<UpgradeId, number>>,
  weapons: WeaponLoadoutState,
  playerLevel = 99,
  options?: UpgradeFilterOptions
): boolean {
  const current = stacks[upgrade.id] ?? 0;
  if (current >= upgrade.maxStacks) return false;
  if (upgrade.id === 'jump_thrusters' && options?.enableJump === false) {
    return false;
  }
  if (upgrade.id === 'sky_lance_overclock' && options?.enableSkyLance === false) {
    return false;
  }
  if (upgrade.requiresWeapon && !weapons[upgrade.requiresWeapon].unlocked) {
    return false;
  }
  if (upgrade.minLevel && playerLevel < upgrade.minLevel) {
    return false;
  }
  return true;
}

export function buildUpgradeChoiceView(
  upgrade: UpgradeDefinition,
  player: PlayerState,
  weapons: WeaponLoadoutState
): UpgradeChoiceView {
  let statPreview = upgrade.buffText;
  let isNewWeapon = false;

  if (upgrade.id === 'orbit_shard' && !weapons.arcOrbit.unlocked) {
    isNewWeapon = true;
    statPreview = 'NEW WEAPON';
  } else if (upgrade.id === 'nova_amplifier' && !weapons.novaBurst.unlocked) {
    isNewWeapon = true;
    statPreview = 'NEW WEAPON';
  } else if (upgrade.id === 'gun_unlock_smg' || upgrade.id === 'gun_unlock_rail') {
    isNewWeapon = true;
    statPreview = 'NEW GUN';
  } else if (upgrade.id === 'jump_thrusters') {
    statPreview = player.jumpMaxHeight < 2.4 ? '2.6u Jump' : '3.3u Jump';
  } else if (upgrade.id === 'recon_optics') {
    statPreview =
      player.cameraViewLevel === 0 ? '3s SKY VIEW +12% RNG' : '11s SKY CD +12% RNG';
  }

  return {
    ...upgrade,
    statPreview,
    isNewWeapon
  };
}

function pickFromCategory(
  rng: RngSource,
  pool: UpgradeDefinition[],
  categories: readonly UpgradeCategory[]
): UpgradeDefinition | null {
  const candidates = pool.filter((u) => categories.includes(u.category));
  if (candidates.length === 0) return null;
  const chosen = candidates[rng.int(0, candidates.length)]!;
  const rmIdx = pool.findIndex((u) => u.id === chosen.id);
  if (rmIdx !== -1) pool.splice(rmIdx, 1);
  return chosen;
}

export function rollUpgradeChoices(
  rng: RngSource,
  stacks: Partial<Record<UpgradeId, number>>,
  weapons: WeaponLoadoutState,
  player: PlayerState,
  count = 3,
  options?: UpgradeFilterOptions
): UpgradeChoiceView[] {
  const copy = UPGRADE_POOL.filter((u) =>
    isUpgradeEligible(u, stacks, weapons, player.level, options)
  );
  const picks: UpgradeDefinition[] = [];

  // Early excitement on levels 2-3: ensure an iconic weapon unlock or Split Volley appears
  if (player.level <= 3) {
    const priorityIds: UpgradeId[] = [];
    if (!weapons.arcOrbit.unlocked) priorityIds.push('orbit_shard');
    if (!weapons.novaBurst.unlocked) priorityIds.push('nova_amplifier');
    if (!weapons.pulseBolt.unlockedGuns.includes('neon_smg')) priorityIds.push('gun_unlock_smg');
    if (!weapons.pulseBolt.unlockedGuns.includes('rail_cannon')) priorityIds.push('gun_unlock_rail');
    priorityIds.push('twin_discharge');

    const priorityCandidates = copy.filter((u) => priorityIds.includes(u.id));
    if (priorityCandidates.length > 0) {
      const chosen = priorityCandidates[rng.int(0, priorityCandidates.length)]!;
      picks.push(chosen);
      const rmIdx = copy.findIndex((u) => u.id === chosen.id);
      if (rmIdx !== -1) copy.splice(rmIdx, 1);
    }
  }

  // Ensure meaningful category variety: 1 Weapon/Overclock + 1 Defense/Tactical + 1 Wildcard
  if (picks.length < count && !picks.some((p) => p.category === 'weapon' || p.category === 'overclock')) {
    const picked = pickFromCategory(rng, copy, ['weapon', 'overclock']);
    if (picked) picks.push(picked);
  }
  if (picks.length < count && !picks.some((p) => p.category === 'defense' || p.category === 'tactical')) {
    const picked = pickFromCategory(rng, copy, ['defense', 'tactical']);
    if (picked) picks.push(picked);
  }

  while (picks.length < count && copy.length > 0) {
    const idx = rng.int(0, copy.length);
    const chosen = copy.splice(idx, 1)[0];
    if (chosen) picks.push(chosen);
  }

  return picks.map((u) => buildUpgradeChoiceView(u, player, weapons));
}

export function applyUpgrade(
  id: UpgradeId,
  player: PlayerState,
  weapons: WeaponLoadoutState,
  stacks: Partial<Record<UpgradeId, number>>,
  options?: UpgradeFilterOptions
): boolean {
  const def = UPGRADE_MAP[id];
  if (!def || !isUpgradeEligible(def, stacks, weapons, player.level, options)) {
    return false;
  }

  stacks[id] = (stacks[id] ?? 0) + 1;

  switch (id) {
    case 'overcharge':
      weapons.pulseBolt.damage = Math.round(weapons.pulseBolt.damage * 1.4 * 100) / 100;
      weapons.pulseBolt.interval = Math.min(0.85, weapons.pulseBolt.interval * 1.12);
      break;
    case 'rapid_cycling':
      weapons.pulseBolt.interval = Math.max(
        WEAPON_DEFAULTS.pulseBolt.minInterval,
        weapons.pulseBolt.interval * 0.68
      );
      weapons.pulseBolt.damage = Math.max(8, Math.round(weapons.pulseBolt.damage * 0.9 * 100) / 100);
      break;
    case 'piercing_core':
      weapons.pulseBolt.pierce += 2;
      weapons.pulseBolt.projectileSpeed *= 1.15;
      break;
    case 'twin_discharge':
      weapons.pulseBolt.projectileCount += 1;
      weapons.pulseBolt.damage = Math.max(8, Math.round(weapons.pulseBolt.damage * 0.88 * 100) / 100);
      break;
    case 'orbit_shard':
      if (!weapons.arcOrbit.unlocked) {
        weapons.arcOrbit.unlocked = true;
        weapons.arcOrbit.bladeCount = WEAPON_DEFAULTS.arcOrbit.unlockBlades;
      } else {
        weapons.arcOrbit.bladeCount = Math.min(
          WEAPON_DEFAULTS.arcOrbit.maxBlades,
          weapons.arcOrbit.bladeCount + 1
        );
        weapons.arcOrbit.angularSpeed *= 1.15;
      }
      break;
    case 'wide_orbit':
      weapons.arcOrbit.radius *= 1.25;
      weapons.arcOrbit.angularSpeed *= 1.2;
      break;
    case 'volatile_orbit':
      weapons.arcOrbit.damage = Math.round(weapons.arcOrbit.damage * 1.4 * 100) / 100;
      break;
    case 'nova_amplifier':
      if (!weapons.novaBurst.unlocked) {
        weapons.novaBurst.unlocked = true;
        weapons.novaBurst.cooldownTimer = 0.2;
      } else {
        weapons.novaBurst.damage = Math.round(weapons.novaBurst.damage * 1.4 * 100) / 100;
      }
      break;
    case 'expanded_wave':
      weapons.novaBurst.radius *= 1.3;
      break;
    case 'quick_recharge':
      weapons.novaBurst.cooldown = Math.max(
        WEAPON_DEFAULTS.novaBurst.minCooldown,
        weapons.novaBurst.cooldown * 0.75
      );
      break;
    case 'reinforced_plating':
      player.maxHp += 35;
      player.hp = Math.min(player.maxHp, player.hp + 35);
      player.damageReduction = Math.min(0.45, player.damageReduction + 0.1);
      player.speed = Math.max(3.8, player.speed * 0.94);
      break;
    case 'kinetic_servos':
      player.speed *= 1.16;
      player.dashCooldownMultiplier *= 0.82;
      break;
    case 'energy_magnet':
      player.pickupRadius *= 1.75;
      break;
    case 'emergency_shield':
      player.emergencyShieldAvailable = true;
      break;
    case 'scavenger_protocol':
      player.xpMultiplier += 0.3;
      player.damageMultiplier += 0.12;
      break;
    case 'aegis_capacitor':
      player.maxShield += 25;
      player.shield = Math.min(player.maxShield, player.shield + 25);
      player.shieldRechargeRate *= 1.35;
      break;
    case 'nano_regenerator':
      player.hpRegenPerSec += 1.8;
      break;
    case 'flux_capacitor':
      player.globalRechargeMultiplier *= 1.25;
      player.shieldRechargeDelay = Math.max(1.2, player.shieldRechargeDelay * 0.85);
      player.maxHp = Math.max(55, player.maxHp - 10);
      player.hp = Math.min(player.hp, player.maxHp);
      break;
    case 'jump_thrusters':
      player.jumpUnlocked = true;
      if (player.jumpMaxHeight < 2.4) {
        player.jumpMaxHeight = 2.6;
      } else {
        player.jumpMaxHeight = Math.min(PLAYER_CONFIG.maxJumpHeightCap, 3.25);
        player.jumpCooldownMultiplier *= 0.8;
      }
      break;
    case 'sky_lance_overclock':
      weapons.skyLance.damage = Math.round(weapons.skyLance.damage * 1.35 * 100) / 100;
      weapons.skyLance.interval = Math.max(
        WEAPON_DEFAULTS.skyLance.minInterval,
        weapons.skyLance.interval * 0.85
      );
      weapons.skyLance.aimConeRadians = Math.min(0.85, weapons.skyLance.aimConeRadians * 1.12);
      break;
    case 'recon_optics':
      player.cameraViewLevel = Math.min(2, player.cameraViewLevel + 1);
      player.birdEyeDuration = PLAYER_CONFIG.birdEyeDurationSeconds;
      player.birdEyeMaxCooldown =
        player.cameraViewLevel >= 2
          ? PLAYER_CONFIG.birdEyeUpgradedCooldownSeconds
          : PLAYER_CONFIG.birdEyeBaseCooldownSeconds;
      player.birdEyeTimer = player.birdEyeDuration;
      player.birdEyeCooldownTimer = 0;
      weapons.pulseBolt.range = Math.round(weapons.pulseBolt.range * 1.12 * 10) / 10;
      weapons.skyLance.range = Math.round(weapons.skyLance.range * 1.12 * 10) / 10;
      player.critChance = Math.min(0.65, player.critChance + 0.06);
      break;
    case 'gun_unlock_smg':
      if (!weapons.pulseBolt.unlockedGuns.includes('neon_smg')) {
        weapons.pulseBolt.unlockedGuns.push('neon_smg');
      }
      weapons.pulseBolt.activeGun = 'neon_smg';
      weapons.pulseBolt.cooldownTimer = Math.min(weapons.pulseBolt.cooldownTimer, 0.1);
      break;
    case 'gun_unlock_rail':
      if (!weapons.pulseBolt.unlockedGuns.includes('rail_cannon')) {
        weapons.pulseBolt.unlockedGuns.push('rail_cannon');
      }
      weapons.pulseBolt.activeGun = 'rail_cannon';
      weapons.pulseBolt.cooldownTimer = Math.min(weapons.pulseBolt.cooldownTimer, 0.1);
      break;
  }

  return true;
}

export function syncWeaponEvolutions(
  weapons: WeaponLoadoutState,
  stacks: Partial<Record<UpgradeId, number>>
): Array<{ weapon: 'pulseBolt' | 'arcOrbit' | 'novaBurst'; title: string }> {
  const evolvedNow: Array<{ weapon: 'pulseBolt' | 'arcOrbit' | 'novaBurst'; title: string }> = [];

  const pulseStacks =
    (stacks.overcharge ?? 0) +
    (stacks.rapid_cycling ?? 0) +
    (stacks.piercing_core ?? 0) +
    (stacks.twin_discharge ?? 0);
  if (weapons.pulseBolt.unlocked && !weapons.pulseBolt.evolved && pulseStacks >= 4) {
    weapons.pulseBolt.evolved = true;
    evolvedNow.push({ weapon: 'pulseBolt', title: 'CHAIN REACTOR' });
  }

  const orbitStacks =
    (stacks.orbit_shard ?? 0) + (stacks.wide_orbit ?? 0) + (stacks.volatile_orbit ?? 0);
  if (weapons.arcOrbit.unlocked && !weapons.arcOrbit.evolved && orbitStacks >= 4) {
    weapons.arcOrbit.evolved = true;
    evolvedNow.push({ weapon: 'arcOrbit', title: 'SINGULARITY RING' });
  }

  const novaStacks =
    (stacks.nova_amplifier ?? 0) + (stacks.expanded_wave ?? 0) + (stacks.quick_recharge ?? 0);
  if (weapons.novaBurst.unlocked && !weapons.novaBurst.evolved && novaStacks >= 3) {
    weapons.novaBurst.evolved = true;
    evolvedNow.push({ weapon: 'novaBurst', title: 'REACTOR COLLAPSE' });
  }

  return evolvedNow;
}
