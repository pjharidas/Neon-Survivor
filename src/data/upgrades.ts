import type { UpgradeDefinition, UpgradeId } from '../core/types';

export const UPGRADE_POOL: readonly UpgradeDefinition[] = [
  {
    id: 'overcharge',
    name: 'Overcharge',
    description: 'Pulse Bolt damage +20%.',
    rarity: 'common',
    iconKey: 'pulse_dmg',
    maxStacks: 6
  },
  {
    id: 'rapid_cycling',
    name: 'Rapid Cycling',
    description: 'Pulse Bolt fire interval reduced by 12%.',
    rarity: 'common',
    iconKey: 'pulse_rate',
    maxStacks: 6
  },
  {
    id: 'piercing_core',
    name: 'Piercing Core',
    description: 'Pulse Bolt pierces +1 additional enemy.',
    rarity: 'rare',
    iconKey: 'pulse_pierce',
    maxStacks: 3
  },
  {
    id: 'twin_discharge',
    name: 'Twin Discharge',
    description: 'Pulse Bolt fires +1 extra bolt with spread.',
    rarity: 'epic',
    iconKey: 'pulse_multi',
    maxStacks: 3
  },
  {
    id: 'orbit_shard',
    name: 'Orbit Shard',
    description: 'Unlocks Arc Orbit or adds +1 orbiting blade.',
    rarity: 'rare',
    iconKey: 'orbit_add',
    maxStacks: 5
  },
  {
    id: 'wide_orbit',
    name: 'Wide Orbit',
    description: 'Arc Orbit radius +20%.',
    rarity: 'common',
    iconKey: 'orbit_radius',
    maxStacks: 4,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'volatile_orbit',
    name: 'Volatile Orbit',
    description: 'Arc Orbit damage +20%.',
    rarity: 'common',
    iconKey: 'orbit_dmg',
    maxStacks: 5,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'nova_amplifier',
    name: 'Nova Amplifier',
    description: 'Unlocks Nova Burst or boosts Nova damage +25%.',
    rarity: 'rare',
    iconKey: 'nova_dmg',
    maxStacks: 5
  },
  {
    id: 'expanded_wave',
    name: 'Expanded Wave',
    description: 'Nova Burst radius +20%.',
    rarity: 'common',
    iconKey: 'nova_radius',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'quick_recharge',
    name: 'Quick Recharge',
    description: 'Nova Burst cooldown reduced by 15%.',
    rarity: 'rare',
    iconKey: 'nova_cd',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'reinforced_plating',
    name: 'Reinforced Plating',
    description: 'Max HP +20 and heal 20 HP immediately.',
    rarity: 'common',
    iconKey: 'plating',
    maxStacks: 6
  },
  {
    id: 'kinetic_servos',
    name: 'Kinetic Servos',
    description: 'Movement speed +10%.',
    rarity: 'common',
    iconKey: 'servos',
    maxStacks: 4
  },
  {
    id: 'energy_magnet',
    name: 'Energy Magnet',
    description: 'XP pickup attraction radius +50%.',
    rarity: 'common',
    iconKey: 'magnet',
    maxStacks: 4
  },
  {
    id: 'emergency_shield',
    name: 'Emergency Shield',
    description: 'Once per run, prevent a lethal hit and restore 20 HP.',
    rarity: 'epic',
    iconKey: 'shield',
    maxStacks: 1
  },
  {
    id: 'scavenger_protocol',
    name: 'Scavenger Protocol',
    description: 'XP gained +15%.',
    rarity: 'rare',
    iconKey: 'scavenger',
    maxStacks: 4
  }
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = UPGRADE_POOL.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<UpgradeId, UpgradeDefinition>
);
