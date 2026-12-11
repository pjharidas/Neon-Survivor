import type { UpgradeDefinition, UpgradeId } from '../core/types';

export const UPGRADE_POOL: readonly UpgradeDefinition[] = [
  {
    id: 'overcharge',
    name: 'Overcharge',
    description: '+35% Bolt Dmg',
    rarity: 'common',
    iconKey: 'pulse_dmg',
    maxStacks: 6
  },
  {
    id: 'rapid_cycling',
    name: 'Rapid Cycling',
    description: '+22% Bolt Speed',
    rarity: 'common',
    iconKey: 'pulse_rate',
    maxStacks: 6
  },
  {
    id: 'piercing_core',
    name: 'Piercing Core',
    description: '+2 Bolt Pierce',
    rarity: 'rare',
    iconKey: 'pulse_pierce',
    maxStacks: 3
  },
  {
    id: 'twin_discharge',
    name: 'Twin Discharge',
    description: '+1 Extra Bolt',
    rarity: 'epic',
    iconKey: 'pulse_multi',
    maxStacks: 3
  },
  {
    id: 'orbit_shard',
    name: 'Orbit Shard',
    description: '+Arc Blade',
    rarity: 'rare',
    iconKey: 'orbit_add',
    maxStacks: 5
  },
  {
    id: 'wide_orbit',
    name: 'Wide Orbit',
    description: '+25% Orbit Range',
    rarity: 'common',
    iconKey: 'orbit_radius',
    maxStacks: 4,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'volatile_orbit',
    name: 'Volatile Orbit',
    description: '+35% Orbit Dmg',
    rarity: 'common',
    iconKey: 'orbit_dmg',
    maxStacks: 5,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'nova_amplifier',
    name: 'Nova Amplifier',
    description: 'Nova Shockwave',
    rarity: 'rare',
    iconKey: 'nova_dmg',
    maxStacks: 5
  },
  {
    id: 'expanded_wave',
    name: 'Expanded Wave',
    description: '+30% Nova Range',
    rarity: 'common',
    iconKey: 'nova_radius',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'quick_recharge',
    name: 'Quick Recharge',
    description: '-25% Nova CD',
    rarity: 'rare',
    iconKey: 'nova_cd',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'reinforced_plating',
    name: 'Plating',
    description: '+30 HP & Armor',
    rarity: 'common',
    iconKey: 'plating',
    maxStacks: 5
  },
  {
    id: 'kinetic_servos',
    name: 'Kinetic Servos',
    description: '+16% Speed & Dash',
    rarity: 'common',
    iconKey: 'servos',
    maxStacks: 4
  },
  {
    id: 'energy_magnet',
    name: 'Energy Magnet',
    description: '+75% XP Magnet',
    rarity: 'common',
    iconKey: 'magnet',
    maxStacks: 4
  },
  {
    id: 'emergency_shield',
    name: 'Emergency Shield',
    description: '1× Lethal Save',
    rarity: 'epic',
    iconKey: 'shield',
    maxStacks: 1,
    minLevel: 4
  },
  {
    id: 'scavenger_protocol',
    name: 'Scavenger',
    description: '+30% XP & +10% Dmg',
    rarity: 'rare',
    iconKey: 'scavenger',
    maxStacks: 4
  },
  {
    id: 'aegis_capacitor',
    name: 'Aegis Shield',
    description: '+25 Shield & Regen',
    rarity: 'rare',
    iconKey: 'aegis',
    maxStacks: 5,
    minLevel: 4
  },
  {
    id: 'nano_regenerator',
    name: 'Nano Regen',
    description: '+1.8 HP/sec',
    rarity: 'rare',
    iconKey: 'regen',
    maxStacks: 4,
    minLevel: 5
  },
  {
    id: 'flux_capacitor',
    name: 'Flux Overdrive',
    description: '+20% All Recharges',
    rarity: 'epic',
    iconKey: 'flux',
    maxStacks: 4
  },
  {
    id: 'jump_thrusters',
    name: 'Aero Thrusters',
    description: 'Higher Jump Boost',
    rarity: 'rare',
    iconKey: 'jump',
    maxStacks: 2,
    minLevel: 3
  },
  {
    id: 'sky_lance_overclock',
    name: 'Sky Lance+',
    description: '+35% Anti-Air Dmg',
    rarity: 'rare',
    iconKey: 'skylance',
    maxStacks: 4,
    requiresWeapon: 'skyLance'
  }
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = UPGRADE_POOL.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<UpgradeId, UpgradeDefinition>
);
