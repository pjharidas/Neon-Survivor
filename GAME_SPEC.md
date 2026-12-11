# Neon Survivor — Game Specification

## Overview
- **Title:** Neon Survivor
- **Genre:** Portrait 3D arena-survival roguelike
- **Platform:** Android (Capacitor) + Browser QA target
- **Orientation:** Portrait (`9:16` / `9:19.5`), fixed isometric follow camera
- **Session Target:** ~8 minutes (7:00 boss arrival -> boss defeat for victory)

## Arena: The Neon Foundry
- Bounded `40 × 40` unit modular graphite rooftop (`[-18.6, 18.6]` clamped play space).
- Continuous glowing cyan perimeter safety rail, 4 corner pylons, 4 cardinal edge spawn gates (North reserved for Reactor Warden), central low-relief octagonal reactor landmark (non-blocking), and distant decorative low-poly skyline.

## Player Baseline (`src/data/config.ts`)
- **Max Health:** 100
- **Move Speed:** 5.0 u/s
- **Base Damage Multiplier:** 1.0
- **Pickup / Magnet Radius:** 1.6 u
- **Dash:** 1.8 s cooldown, 0.18 s duration, 15.5 u/s burst speed, invulnerable during dash
- **Hit Invulnerability:** 0.45 s after taking damage
- **Starting Weapon:** Pulse Bolt (Level 1)

## Enemy Roster (`src/data/enemies.ts`)
| Archetype | Unlock Time | HP | Speed | Contact / Attack Damage | Behaviour |
|---|---|---|---|---|---|
| **Scrapper** | 0:00 | 20 | 2.2 | 8 | Direct chaser with soft separation steering |
| **Needle** | 1:00 | 12 | 3.8 | 6 | Fast curved flanker |
| **Sentry** | 2:00 | 28 | 1.5 | 9 (projectile, speed 4.5, 2.5s interval, 0.65s orange wind-up) | Kites at 7–10u range |
| **Bulwark** | 3:00 | 100 | 1.15 | 18 | Heavy slow tank; shows HP bar when damaged |

- Active normal-enemy cap: **45**.
- Spawn radius: perimeter spawn strictly `>= 9.0` units from player.

## Weapons (`src/data/weapons.ts`)
1. **Pulse Bolt (Starter):** Auto-targets nearest valid enemy in `10.0u` range. `18` dmg, `0.8s` interval, `12.0 u/s` projectile speed. Upgradable for damage, fire rate, pierce, and extra angled bolts.
2. **Arc Orbit (Unlockable via Orbit Shard):** `2.2u` orbit radius, `24` dmg, `1.0s` per-target hit cooldown. Upgradable for blade count (max 5), radius, and damage.
3. **Nova Burst (Unlockable via Nova Amplifier):** Triggers when >=1 enemy is inside radius (`4.0u`), `35` dmg, `5.0s` cooldown. Upgradable for damage, radius, and cooldown.

## Upgrade Pool (`src/data/upgrades.ts`) — 15 Upgrades
1. **Overcharge:** Pulse Bolt damage +20%
2. **Rapid Cycling:** Pulse Bolt fire interval -12% (min 0.2s)
3. **Piercing Core:** Pulse Bolt pierces +1 enemy
4. **Twin Discharge:** Pulse Bolt fires +1 bolt with spread
5. **Orbit Shard:** Unlock Arc Orbit / +1 orbiting blade (max 5)
6. **Wide Orbit:** Arc Orbit radius +20% (requires Arc Orbit)
7. **Volatile Orbit:** Arc Orbit damage +20% (requires Arc Orbit)
8. **Nova Amplifier:** Unlock Nova Burst / Nova Burst damage +25%
9. **Expanded Wave:** Nova Burst radius +20% (requires Nova Burst)
10. **Quick Recharge:** Nova Burst cooldown -15% (requires Nova Burst, min 1.5s)
11. **Reinforced Plating:** Max HP +20 and heal 20 immediately
12. **Kinetic Servos:** Movement speed +10%
13. **Energy Magnet:** Pickup attraction radius +50%
14. **Emergency Shield:** Once per run, prevent a lethal hit and restore 20 HP (max 1)
15. **Scavenger Protocol:** XP gained +15%

## Wave Timeline (`src/data/waves.ts`)
- `0:00–1:00` Warm-up (Scrappers)
- `1:00–2:00` First Pressure (Scrappers + Needles)
- `2:00–3:00` Ranged Threat (+ Sentries)
- `3:00–4:30` Heavy Pressure (+ Bulwarks)
- `4:30–6:00` Survival Test (high-pressure mixed waves)
- `6:00–7:00` Pre-Boss Escalation + Warning at `6:50` (`410s`)
- `7:00` (`420s`) **Reactor Warden** Boss Arrival at reserved North Gate `(0, -17.5)`

## Boss: Reactor Warden (`src/systems/bossSystem.ts`)
- **HP:** 1,800 | **Move Speed:** 2.1 | **Contact Damage:** 20
- **Attack Cycle (`CHASE -> WINDUP -> EXECUTE -> RECOVERY`):**
  1. **Core Volley:** `0.75s` aim-ray telegraph -> fires 5-bolt fan (`12` dmg, speed `5.2`).
  2. **Ground Pulse:** `1.1s` red/orange floor circle warning (`4.6u` radius) -> expanding shockwave (`22` dmg).
  3. **Charge:** `0.9s` locked floor lane telegraph -> high-speed charge (`14 u/s`, `24` dmg), clamped inside arena.

## Scoring & Persistence Formula
`score = enemyKillScore + bossKillBonus (1,500) + Math.floor(elapsedSeconds) * 5 + (playerLevel - 1) * 50`
Local persistence (`localStorage` key `neon_survivor_save_v1`) stores: `bestScore`, `bestTimeSeconds`, `totalRuns`, `totalKills`, `victories`, and `settings` (`masterVolume`, `musicVolume`, `sfxVolume`, `hapticsEnabled`, `quality`).
