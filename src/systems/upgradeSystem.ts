import { UPGRADE_MAP, UPGRADE_POOL } from '../data/upgrades';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type { RngSource } from '../core/rng';
import type { PlayerState, UpgradeDefinition, UpgradeId, WeaponLoadoutState } from '../core/types';

export function isUpgradeEligible(
  upgrade: UpgradeDefinition,
  stacks: Partial<Record<UpgradeId, number>>,
  weapons: WeaponLoadoutState
): boolean {
  const current = stacks[upgrade.id] ?? 0;
  if (current >= upgrade.maxStacks) return false;
  if (upgrade.requiresWeapon && !weapons[upgrade.requiresWeapon].unlocked) {
    return false;
  }
  return true;
}

export function rollUpgradeChoices(
  rng: RngSource,
  stacks: Partial<Record<UpgradeId, number>>,
  weapons: WeaponLoadoutState,
  count = 3
): UpgradeDefinition[] {
  const pool = UPGRADE_POOL.filter((u) => isUpgradeEligible(u, stacks, weapons));
  const copy = [...pool];
  const picks: UpgradeDefinition[] = [];

  while (picks.length < count && copy.length > 0) {
    const idx = rng.int(0, copy.length);
    const chosen = copy.splice(idx, 1)[0];
    if (chosen) picks.push(chosen);
  }
  return picks;
}

export function applyUpgrade(
  id: UpgradeId,
  player: PlayerState,
  weapons: WeaponLoadoutState,
  stacks: Partial<Record<UpgradeId, number>>
): boolean {
  const def = UPGRADE_MAP[id];
  if (!def || !isUpgradeEligible(def, stacks, weapons)) {
    return false;
  }

  stacks[id] = (stacks[id] ?? 0) + 1;

  switch (id) {
    case 'overcharge':
      weapons.pulseBolt.damage = Math.round(weapons.pulseBolt.damage * 1.2 * 100) / 100;
      break;
    case 'rapid_cycling':
      weapons.pulseBolt.interval = Math.max(
        WEAPON_DEFAULTS.pulseBolt.minInterval,
        weapons.pulseBolt.interval * 0.88
      );
      break;
    case 'piercing_core':
      weapons.pulseBolt.pierce += 1;
      break;
    case 'twin_discharge':
      weapons.pulseBolt.projectileCount += 1;
      break;
    case 'orbit_shard':
      if (!weapons.arcOrbit.unlocked) {
        weapons.arcOrbit.unlocked = true;
        weapons.arcOrbit.bladeCount = 1;
      } else {
        weapons.arcOrbit.bladeCount = Math.min(
          WEAPON_DEFAULTS.arcOrbit.maxBlades,
          weapons.arcOrbit.bladeCount + 1
        );
      }
      break;
    case 'wide_orbit':
      weapons.arcOrbit.radius *= 1.2;
      break;
    case 'volatile_orbit':
      weapons.arcOrbit.damage = Math.round(weapons.arcOrbit.damage * 1.2 * 100) / 100;
      break;
    case 'nova_amplifier':
      if (!weapons.novaBurst.unlocked) {
        weapons.novaBurst.unlocked = true;
        weapons.novaBurst.cooldownTimer = 0.25;
      } else {
        weapons.novaBurst.damage = Math.round(weapons.novaBurst.damage * 1.25 * 100) / 100;
      }
      break;
    case 'expanded_wave':
      weapons.novaBurst.radius *= 1.2;
      break;
    case 'quick_recharge':
      weapons.novaBurst.cooldown = Math.max(
        WEAPON_DEFAULTS.novaBurst.minCooldown,
        weapons.novaBurst.cooldown * 0.85
      );
      break;
    case 'reinforced_plating':
      player.maxHp += 20;
      player.hp = Math.min(player.maxHp, player.hp + 20);
      break;
    case 'kinetic_servos':
      player.speed *= 1.1;
      break;
    case 'energy_magnet':
      player.pickupRadius *= 1.5;
      break;
    case 'emergency_shield':
      player.emergencyShieldAvailable = true;
      break;
    case 'scavenger_protocol':
      player.xpMultiplier += 0.15;
      break;
  }

  return true;
}
