import type { UpgradeDefinition, UpgradeId } from '../core/types';

export const UPGRADE_POOL: readonly UpgradeDefinition[] = [
  {
    id: 'overcharge',
    name: 'Heavy Caliber',
    description: '+40% Gun DMG / -12% Rate',
    category: 'overclock',
    buffText: '+40% Blaster DMG',
    tradeoffText: '-12% Fire Rate',
    tip: 'Punches heavy rounds through Bulwark armor',
    rarity: 'common',
    iconKey: 'pulse_dmg',
    maxStacks: 4
  },
  {
    id: 'rapid_cycling',
    name: 'SMG Overdrive',
    description: '+32% Fire Rate / -10% DMG',
    category: 'overclock',
    buffText: '+32% Blaster Fire Rate',
    tradeoffText: '-10% DMG per Shot',
    tip: 'Turns your Pulse Blaster into a rapid bullet storm',
    rarity: 'common',
    iconKey: 'pulse_rate',
    maxStacks: 4
  },
  {
    id: 'piercing_core',
    name: 'Railgun Barrel',
    description: '+2 Pierce & +15% Velocity',
    category: 'weapon',
    buffText: '+2 Rail Pierce & +15% Speed',
    tip: 'Upgrades barrel to slice cleanly through mobs',
    rarity: 'rare',
    iconKey: 'pulse_pierce',
    maxStacks: 3
  },
  {
    id: 'twin_discharge',
    name: 'Dual Blasters',
    description: '+1 Gun Barrel / -12% DMG each',
    category: 'overclock',
    buffText: '+1 Blaster Shot per Volley',
    tradeoffText: '-12% DMG per Shot',
    tip: 'Equips off-hand blaster for wide fan fire',
    rarity: 'epic',
    iconKey: 'pulse_multi',
    maxStacks: 3
  },
  {
    id: 'orbit_shard',
    name: 'Spinning Disc',
    description: 'Orbiting plasma saw disc',
    category: 'weapon',
    buffText: '+1 Spinning Energy Disc',
    tip: 'Slices close enemies on high-RPM orbit',
    rarity: 'rare',
    iconKey: 'orbit_add',
    maxStacks: 4
  },
  {
    id: 'wide_orbit',
    name: 'Gyro Disc Ring',
    description: '+25% Disc Reach & RPM',
    category: 'weapon',
    buffText: '+25% Disc Reach & Spin Speed',
    tip: 'Widens your defensive saw-disc ring',
    rarity: 'common',
    iconKey: 'orbit_radius',
    maxStacks: 3,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'volatile_orbit',
    name: 'Plasma Saw Discs',
    description: '+40% Disc Saw DMG',
    category: 'weapon',
    buffText: '+40% Spinning Disc DMG',
    tip: 'Superheated discs shred melee packs on contact',
    rarity: 'common',
    iconKey: 'orbit_dmg',
    maxStacks: 4,
    requiresWeapon: 'arcOrbit'
  },
  {
    id: 'nova_amplifier',
    name: 'Nova Burst',
    description: 'Periodic radial shockwave',
    category: 'weapon',
    buffText: '+40% Nova DMG',
    tip: 'Clears space when enemies box you in',
    rarity: 'rare',
    iconKey: 'nova_dmg',
    maxStacks: 4
  },
  {
    id: 'expanded_wave',
    name: 'Shockwave Reach',
    description: '+30% Nova Blast Radius',
    category: 'weapon',
    buffText: '+30% Nova Radius',
    tip: 'Sweeps ranged drones off the perimeter',
    rarity: 'common',
    iconKey: 'nova_radius',
    maxStacks: 3,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'quick_recharge',
    name: 'Nova Capacitor',
    description: '-25% Nova Cooldown',
    category: 'weapon',
    buffText: '-25% Nova Cooldown',
    tip: 'Fires defensive shockwaves more often',
    rarity: 'rare',
    iconKey: 'nova_cd',
    maxStacks: 3,
    requiresWeapon: 'novaBurst'
  },
  {
    id: 'reinforced_plating',
    name: 'Titan Plating',
    description: '+35 Max HP & +10% Armor / -6% Speed',
    category: 'defense',
    buffText: '+35 Max HP & +10% Armor',
    tradeoffText: '-6% Move Speed',
    tip: 'Heavy durability for close combat',
    rarity: 'common',
    iconKey: 'plating',
    maxStacks: 4
  },
  {
    id: 'kinetic_servos',
    name: 'Kinetic Servos',
    description: '+16% Speed & -18% Dash CD',
    category: 'tactical',
    buffText: '+16% Move Speed & -18% Dash CD',
    tip: 'Outrun lasers and weave bullet salvos',
    rarity: 'common',
    iconKey: 'servos',
    maxStacks: 3
  },
  {
    id: 'energy_magnet',
    name: 'Mag Field',
    description: '+75% XP Pickup Reach',
    category: 'tactical',
    buffText: '+75% XP Pickup Radius',
    tip: 'Collect shards safely without diving in',
    rarity: 'common',
    iconKey: 'magnet',
    maxStacks: 3
  },
  {
    id: 'emergency_shield',
    name: 'Last Stand',
    description: '1× Lethal Hit Rescue',
    category: 'defense',
    buffText: '1× Cheat-Death Shockwave',
    tip: 'Restores 35% HP & blasts attackers away',
    rarity: 'epic',
    iconKey: 'shield',
    maxStacks: 1,
    minLevel: 4
  },
  {
    id: 'scavenger_protocol',
    name: 'Overharvest',
    description: '+30% XP & +12% All DMG',
    category: 'tactical',
    buffText: '+30% XP & +12% Damage',
    tip: 'Accelerates scaling into boss fights',
    rarity: 'rare',
    iconKey: 'scavenger',
    maxStacks: 3
  },
  {
    id: 'aegis_capacitor',
    name: 'Aegis Bank',
    description: '+25 Shield & +35% Recharge',
    category: 'defense',
    buffText: '+25 Max Shield & +35% Recharge',
    tip: 'Absorbs chip shots between waves',
    rarity: 'rare',
    iconKey: 'aegis',
    maxStacks: 4,
    minLevel: 4
  },
  {
    id: 'nano_regenerator',
    name: 'Nano Repair',
    description: '+1.8 HP/sec Regeneration',
    category: 'defense',
    buffText: '+1.8 HP/sec Regen',
    tip: 'Steady jacket self-repair under pressure',
    rarity: 'rare',
    iconKey: 'regen',
    maxStacks: 3,
    minLevel: 5
  },
  {
    id: 'flux_capacitor',
    name: 'Overclock Core',
    description: '+25% Ability Haste / -10 Max HP',
    category: 'overclock',
    buffText: '+25% Ability Haste',
    tradeoffText: '-10 Max HP',
    tip: 'High-risk rapid Nova & Shield cycles',
    rarity: 'epic',
    iconKey: 'flux',
    maxStacks: 3
  },
  {
    id: 'jump_thrusters',
    name: 'Aero Thrusters',
    description: 'High Jump & -20% Jump CD',
    category: 'tactical',
    buffText: 'High Jump & -20% Jump CD',
    tip: 'Vault tall Bulwarks and sweeper beams',
    rarity: 'rare',
    iconKey: 'jump',
    maxStacks: 2,
    minLevel: 3
  },
  {
    id: 'sky_lance_overclock',
    name: 'Sky Lance+',
    description: '+35% Anti-Air DMG & Rate',
    category: 'weapon',
    buffText: '+35% Sky Lance Power',
    tip: 'Melts flying Sentries & Aerial Harvester',
    rarity: 'rare',
    iconKey: 'skylance',
    maxStacks: 3,
    requiresWeapon: 'skyLance'
  },
  {
    id: 'recon_optics',
    name: "Bird's-Eye View",
    description: '3s Sky Flyover (V) · +12% Range & +6% Crit',
    category: 'tactical',
    buffText: '3s Sky Flyover · +12% Range · +6% Crit',
    tip: 'Soars into the sky for 3s to survey the map, then swoops back',
    rarity: 'rare',
    iconKey: 'optics',
    maxStacks: 2
  },
  {
    id: 'gun_unlock_smg',
    name: 'Neon SMG',
    description: 'Unlock rapid twin-barrel SMG',
    category: 'weapon',
    buffText: 'NEW GUN · 2.5× Fire Rate',
    tip: 'Swap with Q or HUD rack to shred swarms',
    rarity: 'rare',
    iconKey: 'pulse_rate',
    maxStacks: 1
  },
  {
    id: 'gun_unlock_rail',
    name: 'Rail Cannon',
    description: 'Unlock heavy piercing railgun',
    category: 'weapon',
    buffText: 'NEW GUN · 2.8× DMG & +4 Pierce',
    tip: 'Punches hyper-velocity beams through bosses & lines',
    rarity: 'epic',
    iconKey: 'pulse_pierce',
    maxStacks: 1
  }
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = UPGRADE_POOL.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<UpgradeId, UpgradeDefinition>
);
