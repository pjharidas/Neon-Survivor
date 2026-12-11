# Neon Survivor — QA Report

## Verification Scope & Honesty Boundary
- **Automated Node Simulation QA (Vitest):** Executed in Node on pure TypeScript simulation/core/system modules (`tests/unit/`, `tests/integration/`).
- **Automated Portrait Browser QA (Playwright Chromium `390×844`, `hasTouch: true`):** Executed against the production Vite preview build (`npm run build` -> `dist/`). Uses an explicit accelerated test fixture (`window.__NEON_SURVIVOR_TEST__`) solely to reach XP level-up, Reactor Warden boss encounter, victory, and defeat within a 10-second E2E run without claiming an unaccelerated 8-minute wall-clock browser playthrough.
- **Physical Android Device QA:** **NOT EXECUTED.** Neither a physical Android device nor a local JDK (`java` runtime) is available on this host, so on-device APK install, thermal profiling, hardware back button, and real-device 60 FPS measurements remain unverified for human testing.

---

## Automated Test Results

### 1. TypeScript & Production Build
- `npx tsc --noEmit`: **PASS** (0 errors, `strict: true`)
- `npm run build`: **PASS** (clean `dist/` bundle with relative `./` asset paths; zero external CDN fonts/scripts)
- Architecture isolation check (`grep` on `src/core`, `src/data`, `src/gameplay`, `src/systems`): **PASS** (0 `react` or `three` imports)

### 2. Vitest Unit & Integration Suites (`npx vitest run`)
- **Result:** **5 / 5 test files passed, 19 / 19 tests passed**
  - `tests/unit/combatAndWeapons.test.ts` (6 tests): centralized damage calc, Pulse Bolt nearest-target + pierce + knockback, Arc Orbit (2 blades) & Nova Burst unlocks/damage, Aegis Shield absorption + recharge over time + dash i-frames + Emergency Shield blast, conditional low-HP Health Drops + enemy bullet destruction, and Bulwark/Elite Volatile Death Explosions damaging players inside blast radius.
  - `tests/unit/xpAndUpgrades.test.ts` (3 tests): monotonic XP curve & multi-level queue, distinct 3-card rolls + `statPreview` + dependent weapon unlock gating, exact effects for all 18 upgrades (including `aegis_capacitor`, `nano_regenerator`, `flux_capacitor` + passive HP regen & `magnetizeAllXp`).
  - `tests/unit/enemiesAndWaves.test.ts` (3 tests): safe perimeter spawn distance (`>= 9u`) + 45-enemy cap, 8-minute phase schedule + boss warning/spawn timing, Sentry ranged wind-up & projectile firing.
  - `tests/unit/bossAndPersistence.test.ts` (2 tests): Reactor Warden Volley/Ground Pulse/Charge cycle bounded inside arena, corrupt `localStorage` recovery & save persistence.
  - `tests/integration/gameLoop.test.ts` (5 tests): initial 4-Scrapper + 0-Health-Drop setup, arena boundary clamping, pause/resume freeze, clean restart reset, Overdrive 20-kill surge + Elite 18-kill spawn, Momentum Sprint + Boost Pads + Phase Dodge during dash, accelerated boss Victory -> Results, and player death Defeat -> Results.

### 3. Portrait Mobile Playwright E2E (`npx playwright test`)
- **Result:** **1 / 1 E2E suite passed** (`390×844` portrait viewport, `hasTouch: true`, SwiftShader WebGL)
- **Console / Page Errors:** **0** `console.error`, **0** `pageerror`
- Verified user flow:
  - Main Menu render & live 3D arena background -> How To Play modal -> Settings toggles (`haptics`, `quality`) persisting across full `page.reload()` -> Play -> Keyboard (`WASD`, `Space` dash) + Touch virtual joystick drag -> Auto-combat & score increase -> Pause freezing timer -> Resume -> Level-Up modal & upgrade selection -> Accelerated Reactor Warden boss spawn -> Victory Results & score -> Play Again clean reset (`00:00`, boss bar hidden) -> Defeat Results -> Main Menu showing persisted Best Score > 0.

### 4. Visual Screenshot Inspection (`artifacts/screenshots/`)
Inspected all 5 screenshots against [`docs/VISUAL_DIRECTION.md`](docs/VISUAL_DIRECTION.md):
- `01-main-menu.png`: Neon Survivor emblem, Best Score/Time card, Play/How To Play/Settings buttons clear and centered; 3D Neon Foundry floor grid, central octagonal reactor, cyan perimeter rail, and skyline towers visible behind UI.
- `02-gameplay-combat.png`: Portrait HUD corners clean inside safe margins (top-left Level/XP/HP, top-center Timer/Kills/Score, top-right Pause + weapon pill, bottom-left virtual joystick, bottom-right Dash button). Survivor cyan visor/core/boot trim clearly readable on dark graphite floor.
- `03-level-up.png`: 3 vertically stacked chamfered cards with glowing cyan hexagonal SVG icon badges, rarity labels, and exact effect text.
- `04-boss-fight.png`: Reactor Warden boss health bar at top-center, orange 5-bolt fan projectiles and cyan Pulse Bolt dart crisp against dark arena floor.
- `05-results.png`: Victory summary card showing Score, Duration, Enemies Defeated, Final Level, Boss Status, Build Summary chips, Play Again & Main Menu buttons.
- **Visual Fix Applied During QA:** Initial inspection revealed `ACESFilmicToneMapping` + dim ambient lighting washed out emissive cyan saturation and made the floor/player overly dark; switched to `NoToneMapping`, added subtle `AmbientLight` + raised `HemisphereLight` intensity, adjusted floor/charcoal contrast, and widened portrait camera framing before re-capturing and verifying.

---

## Known Unverified Items (Require Human / Device)
- Physical Android APK build (`cd android && ./gradlew assembleDebug` blocked by missing JDK on host).
- On-device portrait playtest, real-device frame-time profiling (60 FPS validation), hardware back button, and Capacitor background/foreground lifecycle on physical Android hardware.
