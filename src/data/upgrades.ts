import type { UpgradeDefinition, UpgradeId } from '../core/types';

export const UPGRADE_POOL: readonly UpgradeDefinition[] = [
  {
    id: 'overcharge',
    name: 'Overcharge',
    description: 'Pulse Bolt hits 35% harder.',
    rarity: 'common',
    iconKey: 'pulse_dmg',
    maxStacks: 6
  },
  {
    id: 'rapid_cycling',
    name: 'Rapid Cycling',
    description: 'Pulse Bolt fires 22% faster.',
    rarity: 'common',
    iconKey: 'pulse_rate',
    maxStacks: 6
  },
  {
    id: 'piercing_core',
    name: 'Piercing Core',
    description: 'Pulse Bolt pierces +2 enemies & +15% bolt speed.',
    rarity: 'rare',
    iconKey: 'pulse_pierce',
    maxStacks: 3
  },
  {
    id: 'twin_discharge',
    name: 'Twin Discharge',
    description: '+1 extra Pulse Bolt per volley & +10% damage.',
    rarity: 'epic',
    iconKey: 'pulse_multi',
    maxStacks: 3
  },
  {
    id: 'orbit_shard',
    name: 'Orbit Shard',
    description: 'Unlocks 2 orbiting blades or adds +1 blade & +15% spin.',
    rarity: 'rare',
    iconKey: 'orbit_add',
    maxStacks: 5
  },
  {
    id: 'wide_orbit',
    name: 'Wide Orbit',
    description: 'Arc Orbit radius +25% & spin speed +20%.',
    rarity: 'common',
    iconKey: 'orbit_radius',
    maxStacks: 4,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'volatile_orbit',
    name: 'Volatile Orbit',
    description: 'Arc Orbit blade damage +35%.',
    rarity: 'common',
    iconKey: 'orbit_dmg',
    maxStacks: 5,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'nova_amplifier',
    name: 'Nova Amplifier',
    description: 'Unlocks shockwave Nova Burst or boosts Nova damage +40%.',
    rarity: 'rare',
    iconKey: 'nova_dmg',
    maxStacks: 5
  },
  {
    id: 'expanded_wave',
    name: 'Expanded Wave',
    description: 'Nova Burst shockwave radius +30%.',
    rarity: 'common',
    iconKey: 'nova_radius',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'quick_recharge',
    name: 'Quick Recharge',
    description: 'Nova Burst cooldown reduced by 25%.',
    rarity: 'rare',
    iconKey: 'nova_cd',
    maxStacks: 4,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'reinforced_plating',
    name: 'Reinforced Plating',
    description: 'Max HP +30, heal 35 HP, and +8% armor damage reduction.',
    rarity: 'common',
    iconKey: 'plating',
    maxStacks: 5
  },
  {
    id: 'kinetic_servos',
    name: 'Kinetic Servos',
    description: 'Move speed +16% and Dash cooldown -18%.',
    rarity: 'common',
    iconKey: 'servos',
    maxStacks: 4
  },
  {
    id: 'energy_magnet',
    name: 'Energy Magnet',
    description: 'XP crystal magnet radius +75%.',
    rarity: 'common',
    iconKey: 'magnet',
    maxStacks: 4
  },
  {
    id: 'emergency_shield',
    name: 'Emergency Shield',
    description: 'Once per run: survive lethal hit with 40 HP & shockwave blast.',
    rarity: 'epic',
    iconKey: 'shield',
    maxStacks: 1
  },
  {
    id: 'scavenger_protocol',
    name: 'Scavenger Protocol',
    description: 'XP gained +30% and global damage +10%.',
    rarity: 'rare',
    iconKey: 'scavenger',
    maxStacks: 4
  },
  {
    id: 'aegis_capacitor',
    name: 'Aegis Capacitor',
    description: 'Max Shield +25 & Shield recharges 35% faster over time.',
    rarity: 'rare',
    iconKey: 'aegis',
    maxStacks: 5
  },
  {
    id: 'nano_regenerator',
    name: 'Nano Regenerator',
    description: 'Passively regenerate +2.5 HP/sec continuously over time.',
    rarity: 'rare',
    iconKey: 'regen',
    maxStacks: 4
  },
  {
    id: 'flux_capacitor',
    name: 'Flux Capacitor',
    description: 'All weapon, dash & shield recharges run +20% faster.',
    rarity: 'epic',
    iconKey: 'flux',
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
