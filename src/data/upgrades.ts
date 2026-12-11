import type { UpgradeDefinition, UpgradeId } from '../core/types';

export const UPGRADE_POOL: readonly UpgradeDefinition[] = [
  {
    id: 'overcharge',
    name: 'Bolt Dmg',
    description: '+35%',
    rarity: 'common',
    iconKey: 'pulse_dmg',
    maxStacks: 6
  },
  {
    id: 'rapid_cycling',
    name: 'Fire Rate',
    description: '+22%',
    rarity: 'common',
    iconKey: 'pulse_rate',
    maxStacks: 6
  },
  {
    id: 'piercing_core',
    name: 'Pierce',
    description: '+2 HIT',
    rarity: 'rare',
    iconKey: 'pulse_pierce',
    maxStacks: 3
  },
  {
    id: 'twin_discharge',
    name: 'Multi Bolt',
    description: '+1 BOLT',
    rarity: 'epic',
    iconKey: 'pulse_multi',
    maxStacks: 3
  },
  {
    id: 'orbit_shard',
    name: 'Arc Orbit',
    description: '+BLADE',
    rarity: 'rare',
    iconKey: 'orbit_add',
    maxStacks: 5
  },
  {
    id: 'wide_orbit',
    name: 'Orbit Size',
    description: '+25%',
    rarity: 'common',
    iconKey: 'orbit_radius',
    maxStacks: 4,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'volatile_orbit',
    name: 'Orbit Dmg',
    description: '+35%',
    rarity: 'common',
    iconKey: 'orbit_dmg',
    maxStacks: 5,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'nova_amplifier',
    name: 'Nova Blast',
    description: 'AOE RING',
    rarity: 'rare',
    iconKey: 'nova_dmg',
    maxStacks: 5
  },
  {
    id: 'expanded_wave',
    name: 'Nova Size',
    description: '+30%',
    rarity: 'common',
    iconKey: 'nova_radius',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'quick_recharge',
    name: 'Nova CD',
    description: '-25%',
    rarity: 'rare',
    iconKey: 'nova_cd',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'reinforced_plating',
    name: 'Max HP',
    description: '+30 HP',
    rarity: 'common',
    iconKey: 'plating',
    maxStacks: 5
  },
  {
    id: 'kinetic_servos',
    name: 'Speed',
    description: '+16%',
    rarity: 'common',
    iconKey: 'servos',
    maxStacks: 4
  },
  {
    id: 'energy_magnet',
    name: 'Magnet',
    description: '+75%',
    rarity: 'common',
    iconKey: 'magnet',
    maxStacks: 4
  },
  {
    id: 'emergency_shield',
    name: 'Revive',
    description: '1× SAVE',
    rarity: 'epic',
    iconKey: 'shield',
    maxStacks: 1,
    minLevel: 4
  },
  {
    id: 'scavenger_protocol',
    name: 'XP Boost',
    description: '+30% XP',
    rarity: 'rare',
    iconKey: 'scavenger',
    maxStacks: 4
  },
  {
    id: 'aegis_capacitor',
    name: 'Shield',
    description: '+25 SHD',
    rarity: 'rare',
    iconKey: 'aegis',
    maxStacks: 5,
    minLevel: 4
  },
  {
    id: 'nano_regenerator',
    name: 'HP Regen',
    description: '+1.8/s',
    rarity: 'rare',
    iconKey: 'regen',
    maxStacks: 4,
    minLevel: 5
  },
  {
    id: 'flux_capacitor',
    name: 'Haste',
    description: '+20% CD',
    rarity: 'epic',
    iconKey: 'flux',
    maxStacks: 4
  },
  {
    id: 'jump_thrusters',
    name: 'High Jump',
    description: 'JUMP+',
    rarity: 'rare',
    iconKey: 'jump',
    maxStacks: 2,
    minLevel: 3
  },
  {
    id: 'sky_lance_overclock',
    name: 'Sky Lance',
    description: '+35% AA',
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
