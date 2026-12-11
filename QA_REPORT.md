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
- **Result:** **5 / 5 test files passed, 20 / 20 tests passed**
  - `tests/unit/combatAndWeapons.test.ts` (7 tests): centralized damage calc, Pulse Bolt nearest-target + pierce + knockback, Arc Orbit (2 blades) & Nova Burst unlocks/damage, Aegis Shield absorption + recharge over time + dash i-frames + Emergency Shield blast, conditional low-HP Health Drops + enemy bullet destruction, Bulwark/Elite Volatile Death Explosions, and 3D Jump clearance (`Scrapper` base vault -> `Bulwark` vault with `jump_thrusters`) + high-flying `Sentry` ground-weapon immunity & aimed `Sky Lance`.
  - `tests/unit/xpAndUpgrades.test.ts` (3 tests): monotonic XP curve & live non-pausing multi-level queue (`state === 'PLAYING'`), distinct 3-card rolls + `statPreview` + early-game regen gating (`minLevel`), exact effects for all 20 upgrades (including `aegis_capacitor`, `nano_regenerator`, `flux_capacitor`, `jump_thrusters`, `sky_lance_overclock`).
  - `tests/unit/enemiesAndWaves.test.ts` (3 tests): safe perimeter spawn distance (`>= 9u`) + 45-enemy cap, 8-minute phase schedule with escalating `Sentry` spawn frequency (`0.10 -> 0.15 -> 0.22 -> 0.28`) + boss timing, and high-flying `Sentry` descending bolt (`vy < 0`).
  - `tests/unit/bossAndPersistence.test.ts` (2 tests): Reactor Warden Volley/Ground Pulse/Charge cycle bounded inside arena, corrupt `localStorage` recovery & save persistence.
  - `tests/integration/gameLoop.test.ts` (5 tests): initial 4-Scrapper + 0-Health-Drop setup, arena boundary clamping, pause/resume freeze, clean restart reset, Elite 18-kill spawn + Jump unlock at Level 3 / 60s, Momentum Sprint + Boost Pads + Phase Dodge during dash, accelerated boss Victory -> Results, and player death Defeat -> Results.

### 3. Portrait Mobile Playwright E2E (`npx playwright test`)
- **Result:** **1 / 1 E2E suite passed** (`390×844` portrait viewport, `hasTouch: true`, SwiftShader WebGL)
- **Console / Page Errors:** **0** `console.error`, **0** `pageerror`
- Verified user flow:
  - Main Menu render & live 3D arena background -> How To Play modal -> Settings toggles (`haptics`, `quality`) persisting across full `page.reload()` -> Play -> Keyboard (`WASD`, `Space` dash) + Touch virtual joystick drag -> Auto-combat & score increase -> Pause freezing timer -> Resume -> Live non-pausing Upgrade Dock (clock keeps ticking during upgrade selection, zero `COMBO` pill) -> Accelerated Reactor Warden boss spawn -> Victory Results & score -> Play Again clean reset (`00:00`, boss bar hidden) -> Defeat Results -> Main Menu showing persisted Best Score > 0.

### 4. Visual Screenshot Inspection (`artifacts/screenshots/`)
Inspected updated screenshots (`02-gameplay-combat.png`, `03-level-up.png`, `04-boss-fight.png`) against [`docs/VISUAL_DIRECTION.md`](docs/VISUAL_DIRECTION.md):
- `02-gameplay-combat.png`: Top-left explicit `HP` / `SHIELD` / `LVL 1 XP` meters, top-center timer/kills/score, top-right Pause + weapon icon strip, diagonal Turbo Boost Pads, bottom virtual joystick, and right `DASH` + `SPRINT` indicator cleanly inside portrait safe margins.
- `03-level-up.png`: Non-pausing `Live Upgrade Dock` (`LVL 2 UPGRADE • TAP OR 1–3`) with 3 concise horizontal cards positioned cleanly between the Survivor and bottom touch controls, leaving combat fully visible.
- `04-boss-fight.png`: Violet `JUMP` button (`1.6U`) cleanly stacked above `DASH` and `SPRINT`, Reactor Warden health bar crisp at top-center, projectile fan & crit damage numbers readable.

---

## Known Unverified Items (Require Human / Device)
- Physical Android APK build (`cd android && ./gradlew assembleDebug` blocked by missing JDK on host).
- On-device portrait playtest, real-device frame-time profiling (60 FPS validation), hardware back button, and Capacitor background/foreground lifecycle on physical Android hardware.
