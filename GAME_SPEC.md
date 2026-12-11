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
- **Aegis Energy Shield:** 15 base max shield; absorbs hits before HP and recharges automatically over time (`4.5/s` after `5.0s` delay)
- **Move Speed:** 5.4 u/s
- **Base Damage Multiplier:** 1.0 | **Crit Chance:** 15% (`1.75×` damage)
- **Pickup / Magnet Radius:** 2.0 u
- **Dash:** 1.5 s cooldown, 0.2 s duration, 16.5 u/s burst speed, invulnerable + radial kinetic shockwave
- **Momentum Sprint:** Continuous movement builds up to `+18%` top speed (`2.5s` ramp; resets on HP damage)
- **Turbo Boost Pads:** 4 diagonal arena pads granting `+65%` speed surge for `0.95s` (`4.0s` cooldown)
- **Phase Dodge:** Dashing within `1.9u` of a hostile bullet or critical volatile blast refunds `50%` Dash cooldown, restores `+8` Shield, and grants `+1.2s` Overdrive
- **Volatile Big-Enemy Explosions:** **Bulwarks** (`3.8u` radius, `26` dmg, `0.85s` fuse) and **Elites** (`3.3u` radius, `22` dmg, `0.8s` fuse) detonate after death, damaging the player if still inside the danger ring and blasting nearby enemies
- **Hit Invulnerability:** 0.45 s after taking damage
- **Starting Weapon:** Pulse Bolt (Level 1)
- **Conditional Health Pods & Elites:** **Health Pods** (`+25 HP` & `+5 Max HP`) deploy across the arena only when HP drops `<= 75%` (max 2 on map, 18s respawn cooldown); **hostile enemy/boss bullets destroy scattered drops on impact**. Level-ups present a **live non-pausing 3-card upgrade dock** (`state === 'PLAYING'`, tap or press `1–3`), while **Overdrive Core** pickups and **Phase Dodge** trigger **Overdrive** (`+35%` fire rate), and **Elites** spawn every 18 kills dropping XP + Magnet/Overdrive pickups.
- **3D Jump & Thrusters:** Unlocks at Level 3 or `60s`. Base jump (`1.65u`, `1.55s` cooldown) vaults cleanly over small bots (`Scrapper` `1.15u`, `Needle` `1.05u`). Upgrading **Aero Thrusters** (`2.6u` -> `3.25u`) clears big `Bulwark` bots (`2.35u`), while high-flying `Sentry` drones (`4.2u`) can never be jumped over.

## Enemy Roster (`src/data/enemies.ts`)
| Archetype | Unlock Time | HP | Speed | Contact / Attack Damage | Behaviour |
|---|---|---|---|---|---|
| **Scrapper** | 0:00 | 20 | 2.2 | 8 | Direct chaser with soft separation steering (`1.15u` clearance) |
| **Needle** | 1:00 | 12 | 3.8 | 6 | Fast curved flanker (`1.05u` clearance) |
| **Sentry** | 85s | 28 | 1.5 | 9 (descending bolt from `4.2u`, 0.65s orange wind-up) | High-flying drone (`4.2u` altitude, immune to ground shots; weight ramps `0.10 -> 0.15 -> 0.22 -> 0.28`) |
| **Bulwark** | 3:00 | 100 | 1.15 | 18 | Heavy slow tank (`2.35u` clearance); volatile explosion on death |

- Active normal-enemy cap: **45**.
- Spawn radius: perimeter spawn strictly `>= 9.0` units from player.

## Weapons (`src/data/weapons.ts`)
1. **Pulse Bolt (Starter):** Auto-targets nearest valid ground enemy in `10.0u` range. `18` dmg, `0.62s` interval, `12.0 u/s` projectile speed. Upgradable for damage, fire rate, pierce, and extra angled bolts.
2. **Arc Orbit (Unlockable via Orbit Shard):** `2.2u` orbit radius, `24` dmg, `1.0s` per-target hit cooldown against ground enemies. Upgradable for blade count, radius, and damage.
3. **Nova Burst (Unlockable via Nova Amplifier):** Triggers when >=1 ground enemy is inside radius (`4.0u`), `35` dmg, `5.0s` cooldown. Upgradable for damage, radius, and cooldown.
4. **Sky Lance (Anti-Air, Auto-Arms on Flier Arrival):** Locks and blasts high-flying `Sentry` drones (`34` dmg, `0.9s` interval, `16.0u` range) only when facing within `aimConeRadians` (`0.56 rad`).

## Upgrade Pool (`src/data/upgrades.ts`) — 20 Upgrades
1. **Overcharge:** Pulse Bolt damage +35%
2. **Rapid Cycling:** Pulse Bolt fire interval -22% (min 0.14s)
3. **Piercing Core:** Pulse Bolt pierces +2 enemies & +15% bolt speed
4. **Twin Discharge:** Pulse Bolt fires +1 bolt & +10% damage
5. **Orbit Shard:** Unlock Arc Orbit (2 blades) / +1 orbiting blade & +15% spin (max 6)
6. **Wide Orbit:** Arc Orbit radius +25% & +20% spin speed (requires Arc Orbit)
7. **Volatile Orbit:** Arc Orbit damage +35% (requires Arc Orbit)
8. **Nova Amplifier:** Unlock Nova Burst / Nova Burst damage +40%
9. **Expanded Wave:** Nova Burst radius +30% (requires Nova Burst)
10. **Quick Recharge:** Nova Burst cooldown -25% (requires Nova Burst, min 1.1s)
11. **Reinforced Plating:** Max HP +30, heal 35 immediately & +8% damage reduction
12. **Kinetic Servos:** Movement speed +16% & Dash cooldown -18%
13. **Energy Magnet:** Pickup attraction radius +75%
14. **Emergency Shield:** Once per run, prevent a lethal hit, restore 40 HP & trigger shockwave blast (Unlocks Lvl 4+)
15. **Scavenger Protocol:** XP gained +30% & global damage +10%
16. **Aegis Capacitor:** Max Shield +25 & Shield recharges 35% faster over time (Unlocks Lvl 4+)
17. **Nano Regenerator:** Passively regenerate +1.8 HP/sec continuously over time (Unlocks Lvl 5+)
18. **Flux Capacitor:** All weapon, dash & shield recharges run +20% faster
19. **Aero Thrusters:** Jump height boost (`2.6u` -> `3.25u`) & faster jump CD (Lvl 3+)
20. **Sky Lance+:** +35% Anti-Air Dmg, faster interval & wider aim cone (requires Sky Lance)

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
