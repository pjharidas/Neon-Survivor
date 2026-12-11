import { UPGRADE_MAP, UPGRADE_POOL } from '../data/upgrades';
import { PLAYER_CONFIG } from '../data/config';
import { WEAPON_DEFAULTS } from '../data/weapons';
import type { RngSource } from '../core/rng';
import type {
  PlayerState,
  UpgradeChoiceView,
  UpgradeDefinition,
  UpgradeId,
  WeaponLoadoutState
} from '../core/types';

export function isUpgradeEligible(
  upgrade: UpgradeDefinition,
  stacks: Partial<Record<UpgradeId, number>>,
  weapons: WeaponLoadoutState,
  playerLevel = 99
): boolean {
  const current = stacks[upgrade.id] ?? 0;
  if (current >= upgrade.maxStacks) return false;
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
  let statPreview = '';
  let isNewWeapon = false;

  switch (upgrade.id) {
    case 'overcharge': {
      const cur = Math.round(weapons.pulseBolt.damage);
      const next = Math.round(weapons.pulseBolt.damage * 1.35);
      statPreview = `BOLT DMG ${cur} → ${next}`;
      break;
    }
    case 'rapid_cycling': {
      const cur = weapons.pulseBolt.interval.toFixed(2);
      const next = Math.max(
        WEAPON_DEFAULTS.pulseBolt.minInterval,
        weapons.pulseBolt.interval * 0.78
      ).toFixed(2);
      statPreview = `CD ${cur}s → ${next}s`;
      break;
    }
    case 'piercing_core':
      statPreview = `PIERCE ${weapons.pulseBolt.pierce} → ${weapons.pulseBolt.pierce + 2}`;
      break;
    case 'twin_discharge':
      statPreview = `BOLTS ${weapons.pulseBolt.projectileCount} → ${weapons.pulseBolt.projectileCount + 1}`;
      break;
    case 'orbit_shard':
      if (!weapons.arcOrbit.unlocked) {
        isNewWeapon = true;
        statPreview = `UNLOCK • ${WEAPON_DEFAULTS.arcOrbit.unlockBlades} BLADES`;
      } else {
        const nextCount = Math.min(
          WEAPON_DEFAULTS.arcOrbit.maxBlades,
          weapons.arcOrbit.bladeCount + 1
        );
        statPreview = `BLADES ${weapons.arcOrbit.bladeCount} → ${nextCount}`;
      }
      break;
    case 'wide_orbit': {
      const cur = weapons.arcOrbit.radius.toFixed(1);
      const next = (weapons.arcOrbit.radius * 1.25).toFixed(1);
      statPreview = `RADIUS ${cur}u → ${next}u`;
      break;
    }
    case 'volatile_orbit': {
      const cur = Math.round(weapons.arcOrbit.damage);
      const next = Math.round(weapons.arcOrbit.damage * 1.35);
      statPreview = `ORBIT DMG ${cur} → ${next}`;
      break;
    }
    case 'nova_amplifier':
      if (!weapons.novaBurst.unlocked) {
        isNewWeapon = true;
        statPreview = `UNLOCK • ${Math.round(weapons.novaBurst.damage)} AOE DMG`;
      } else {
        const cur = Math.round(weapons.novaBurst.damage);
        const next = Math.round(weapons.novaBurst.damage * 1.4);
        statPreview = `NOVA DMG ${cur} → ${next}`;
      }
      break;
    case 'expanded_wave': {
      const cur = weapons.novaBurst.radius.toFixed(1);
      const next = (weapons.novaBurst.radius * 1.3).toFixed(1);
      statPreview = `RADIUS ${cur}u → ${next}u`;
      break;
    }
    case 'quick_recharge': {
      const cur = weapons.novaBurst.cooldown.toFixed(2);
      const next = Math.max(
        WEAPON_DEFAULTS.novaBurst.minCooldown,
        weapons.novaBurst.cooldown * 0.75
      ).toFixed(2);
      statPreview = `COOLDOWN ${cur}s → ${next}s`;
      break;
    }
    case 'reinforced_plating':
      statPreview = `MAX HP ${player.maxHp} → ${player.maxHp + 30}`;
      break;
    case 'kinetic_servos':
      statPreview = `SPEED ${player.speed.toFixed(1)} → ${(player.speed * 1.16).toFixed(1)}`;
      break;
    case 'energy_magnet':
      statPreview = `MAGNET ${player.pickupRadius.toFixed(1)}u → ${(player.pickupRadius * 1.75).toFixed(1)}u`;
      break;
    case 'emergency_shield':
      statPreview = `40 HP + BLAST`;
      break;
    case 'scavenger_protocol':
      statPreview = `XP ×${player.xpMultiplier.toFixed(1)} → ×${(player.xpMultiplier + 0.3).toFixed(1)}`;
      break;
    case 'aegis_capacitor':
      statPreview = `SHIELD ${player.maxShield} → ${player.maxShield + 25}`;
      break;
    case 'nano_regenerator':
      statPreview = `REGEN +${player.hpRegenPerSec.toFixed(1)} → +${(player.hpRegenPerSec + 1.8).toFixed(1)}/s`;
      break;
    case 'flux_capacitor':
      statPreview = `HASTE ×${player.globalRechargeMultiplier.toFixed(2)} → ×${(player.globalRechargeMultiplier * 1.2).toFixed(2)}`;
      break;
    case 'jump_thrusters':
      if (player.jumpMaxHeight < 2.4) {
        statPreview = `JUMP ${player.jumpMaxHeight.toFixed(1)}u → 2.6u`;
      } else {
        statPreview = `JUMP ${player.jumpMaxHeight.toFixed(1)}u → 3.3u`;
      }
      break;
    case 'sky_lance_overclock': {
      const cur = Math.round(weapons.skyLance.damage);
      const next = Math.round(weapons.skyLance.damage * 1.35);
      statPreview = `AA DMG ${cur} → ${next}`;
      break;
    }
  }

  return {
    ...upgrade,
    statPreview,
    isNewWeapon
  };
}

export function rollUpgradeChoices(
  rng: RngSource,
  stacks: Partial<Record<UpgradeId, number>>,
  weapons: WeaponLoadoutState,
  player: PlayerState,
  count = 3
): UpgradeChoiceView[] {
  const pool = UPGRADE_POOL.filter((u) =>
    isUpgradeEligible(u, stacks, weapons, player.level)
  );
  const copy = [...pool];
  const picks: UpgradeDefinition[] = [];

  // Early excitement: on levels 2–3, guarantee at least one weapon unlock or Twin Discharge if available
  if (player.level <= 3) {
    const priorityIds: UpgradeId[] = [];
    if (!weapons.arcOrbit.unlocked) priorityIds.push('orbit_shard');
    if (!weapons.novaBurst.unlocked) priorityIds.push('nova_amplifier');
    priorityIds.push('twin_discharge');

    const priorityCandidates = copy.filter((u) => priorityIds.includes(u.id));
    if (priorityCandidates.length > 0) {
      const pIdx = rng.int(0, priorityCandidates.length);
      const chosen = priorityCandidates[pIdx];
      if (chosen) {
        picks.push(chosen);
        const rmIdx = copy.findIndex((u) => u.id === chosen.id);
        if (rmIdx !== -1) copy.splice(rmIdx, 1);
      }
    }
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
  stacks: Partial<Record<UpgradeId, number>>
): boolean {
  const def = UPGRADE_MAP[id];
  if (!def || !isUpgradeEligible(def, stacks, weapons, player.level)) {
    return false;
  }

  stacks[id] = (stacks[id] ?? 0) + 1;

  switch (id) {
    case 'overcharge':
      weapons.pulseBolt.damage = Math.round(weapons.pulseBolt.damage * 1.35 * 100) / 100;
      break;
    case 'rapid_cycling':
      weapons.pulseBolt.interval = Math.max(
        WEAPON_DEFAULTS.pulseBolt.minInterval,
        weapons.pulseBolt.interval * 0.78
      );
      break;
    case 'piercing_core':
      weapons.pulseBolt.pierce += 2;
      weapons.pulseBolt.projectileSpeed *= 1.15;
      break;
    case 'twin_discharge':
      weapons.pulseBolt.projectileCount += 1;
      weapons.pulseBolt.damage = Math.round(weapons.pulseBolt.damage * 1.1 * 100) / 100;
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
      weapons.arcOrbit.damage = Math.round(weapons.arcOrbit.damage * 1.35 * 100) / 100;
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
      player.maxHp += 30;
      player.hp = Math.min(player.maxHp, player.hp + 35);
      player.damageReduction = Math.min(0.4, player.damageReduction + 0.08);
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
      player.damageMultiplier += 0.1;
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
      player.globalRechargeMultiplier *= 1.2;
      player.shieldRechargeDelay = Math.max(1.2, player.shieldRechargeDelay * 0.85);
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
  }

  return true;
}
