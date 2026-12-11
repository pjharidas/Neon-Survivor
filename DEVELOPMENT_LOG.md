# Neon Survivor — Development Log

## 2026-12-11 — Project Initialization & Environment Audit
- **Workspace Inspection:** Started in an empty directory (`/Users/avinashmerusdesk/Prathmesh/Neon Survivor`). No on-disk `/references` folder existed; all 12 conversation-attached reference images (`media_1796970592554_d2615c95.jpg` through `media_1796970679687_bc54cced.jpg`) were inspected directly and documented in `docs/VISUAL_DIRECTION.md`.
- **Git & GitHub Setup:** Initialized local git repository on `main` and configured `origin` -> `git@github.com:pjharidas/Neon-Survivor.git`.
  - *Remote Note:* `git ls-remote git@github.com:pjharidas/Neon-Survivor.git` failed with `Permission denied (publickey)` on this machine, while `git ls-remote https://github.com/pjharidas/Neon-Survivor.git` confirmed the remote repository exists and is empty. Per safety policy, nothing is pushed automatically; user can push after adding SSH key or switching remote URL to HTTPS.
- **Android Toolchain Check:** Node `v22.23.4`, npm `10.9.9`, and Android SDK (`~/Library/Android/sdk`) are present. No JDK is installed (`/usr/libexec/java_home -V` reports no Java Runtime), which blocks running `./gradlew assembleDebug` locally until JDK 17+ is installed.
- **Customizations:** Created `.agents/rules/` and `.agents/skills/` following Antigravity's documented workspace discovery paths, plus `.agents/agents/README.md` documenting studio role boundaries.

## 2026-12-11 — Core Implementation, Automated Verification & Visual QA Polish
- **Architecture:** Implemented strictly decoupled pure-TS simulation (`src/core/`, `src/data/`, `src/gameplay/`, `src/systems/`) verified free of `react` and `three` imports, paired with Three.js procedural rendering (`The Neon Foundry`, Survivor, Scrapper, Needle, Sentry, Bulwark, Reactor Warden, XP Crystal, pooled VFX), offline Web Audio procedural synth (12 event hooks) + Capacitor Haptics, and portrait-first React UI (`390×844` safe-area layout).
- **Automated Tests:** 5 Vitest suites (15 tests) and Playwright mobile portrait E2E passed with zero console/page errors.
- **Visual QA Fix:** Screenshot review showed `ACESFilmicToneMapping` washed out neon emissives and darkened floor/player silhouettes; switched to `NoToneMapping`, added subtle `AmbientLight` + stronger `HemisphereLight`, refined graphite/charcoal contrast, adjusted portrait camera framing, and re-verified updated screenshots.
- **Capacitor Android:** Generated `android/` project (`com.neonsurvivor.game`), synced `dist/`, locked `android:screenOrientation="portrait"`, and removed `INTERNET` permission for offline-first operation. `./gradlew assembleDebug` remains blocked pending local JDK 17+ installation.

## 2026-12-11 — Combat Feel, XP Clarity, Scattered Health Drops & Recharge-Over-Time Overhaul
- **XP Clarity & Transformative Upgrades:** Exposed `XP x/y` and `SHD x/y` in the HUD, added Level-1 crystal/pod hint banner, guaranteed early weapon unlock / Twin Discharge visibility on Levels 2–3, buffed all 15 original upgrades, and added `BEFORE → AFTER` stat previews + `NEW WEAPON` badges on Level-Up cards.
- **Scattered Health Drops & Enemy Bullet Destruction:** Spawn 3 initial scattered Health Pods (`+25 HP` & `+5 Max HP`) + periodic replenishments; hostile enemy/boss projectiles collide with and destroy scattered drops on impact (`pickup_destroyed` event + shatter VFX).
## 2026-12-11 — Difficulty Rebalance, Earned Leveling Pace & Conditional Health Pods
- **Leveling & Difficulty:** Slowed XP threshold progression (`28` XP for Level 2, steeper scaling thereafter), toughened enemy HP/speed/damage and wave scaling, tuned starting Pulse Bolt (`18` dmg, `0.62s` interval), and set base Aegis Shield to `15` (`4.5/s` recharge after `5s` delay).
- **Low-HP Health Drops:** Stopped spawning health pods at full HP; scattered Health Pods now deploy only when player HP drops `<= 75%` (capped at `2` active on map with `18s` respawn cooldown).
- **Git Author Fix:** Configured local repo-only `user.name` / `user.email` to `Prathmesh Haridas <87001747+pjharidas@users.noreply.github.com>` and rebased commit authorship across `main`.

## 2026-12-11 — Movement Mechanics, Volatile Big-Enemy Explosions, Graphics & Clear HUD Upgrade
- **Movement Mechanics:** Added **Momentum Sprint** (`+18%` top speed ramp during sustained movement), 4 diagonal interactive **Turbo Boost Pads** (`+65%` speed surge + radial knockback), and **Phase Dodge** (dashing near enemy bullets or critical volatile blasts refunds 50% Dash cooldown, +8 Shield, and +1.2s Overdrive).
- **Volatile Big-Enemy Explosions:** Bulwark (`3.8u` radius, `26` dmg, `0.85s` fuse) and Elite (`3.3u` radius, `22` dmg, `0.8s` fuse) deaths now arm glowing danger-ring fuse bombs that damage the player if still inside on detonation and chain-blast nearby enemies.
- **Graphics & Clear HUD:** Generated procedural `CanvasTexture` beveled floor tiles & additive neon ground glow pools under entities, added diagonal conduit lanes, Boost Pad meshes, drifting dust motes, Bulwark volatile vents, Survivor pauldrons/thruster, and replaced the ambiguous top-left bars with 3 explicitly labeled, high-contrast meters (`HP`, `SHIELD`, `LVL x XP`) plus a `SPRINT`/`TURBO` indicator below Dash.

