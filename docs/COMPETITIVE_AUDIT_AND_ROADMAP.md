# Neon Survivor — Competitive Audit & Implementation Roadmap

## 1. Current Implementation Audit
- **Functional & Verified Core (`src/gameplay/simulation.ts`, `src/systems/`, `src/rendering/`):**
  - Strictly isolated pure-TS simulation (`dt <= 0.05s`) independent from React & Three.js.
  - Stylized low-poly 3D *Neon Foundry* arena (`arenaBuilder.ts`) using `InstancedMesh` batching (~15 static arena draw calls), procedural `PMREMGenerator` reflections, `512×512` shadow map, archetype-keyed enemy/XP visual pools (`sceneManager.ts`), and blur-free landscape WebView HUD (`global.css`).
  - Movement & verticality: virtual thumbstick + keyboard, Dash (`1.5s` CD + radial knockback), Phase Dodge (`1.9u` timing window refunding cooldown/shield/overdrive), 4 Boost Pads, Momentum Sprint (`+18%`), and 3D Jump (`1.65u → 3.3u`).
  - Combat & v2.0 expansion: 4 weapons (`Pulse Bolt`, `Arc Orbit`, `Nova Burst`, directional anti-air `Sky Lance`) + 3 behavioral evolutions (`Chain Reactor`, `Singularity Ring`, `Reactor Collapse`) + 5 passive synergies; 6 distinct enemy roles (`Scrapper`, `Needle`, `Sentry`, `Bulwark`, `Aegis Node`, `Mine Weaver`); 4-phase `ArenaDirector` (`Security Lockdown`, `Reactor Overload`, `Warden's Domain`, `Warden Encounter`); 2 mini-bosses (`Foundry Breaker`, `Aerial Harvester`) + 3-phase `Warden-09` with Energy Anchors; "The Last Spark" story beats with custom 256×256 portraits (`kai-rookie`, `kai-awakened`, `mina`, `vex`, `grid-ghost`, `warden-09`).
  - Offline meta-progression & accessibility (`persistence.ts` v2): `Grid Fragments`, `ArmoryModal` (cosmetics, modest perks, Challenge Modes `Overload`/`No Backup`/`Glass Core`), Persistent City Restoration, `upgradePauseMode` (`Live 5s` vs. `Pause`), left-handed/large controls, reduced visual clutter, and battery saver.

## 2. Competitive Improvement Matrix
| Benchmark | Competitor Strength | Neon Survivor Differentiation | Rejected Cliché |
| :--- | :--- | :--- | :--- |
| **Vampire Survivors** | Satisfying evolutions & horde pacing | Weapon evolutions tied to movement & air-ground splits (`Chain Reactor`, `Singularity Ring`, `Reactor Collapse`) | Zero passive-only stat bloat; capped at 45 active ground/air enemies for 60 FPS mobile readability |
| **Brotato** | Crisp danger zones & wave identity | Compact 7-minute single-facility mission across 4 evolving arena phases (`ArenaDirector`) | Avoided pausing between every 30s wave to keep combat tension continuous |
| **20 Minutes Till Dawn** | Active aiming + dodge synergy | `Sky Lance` directional anti-air cone + `Phase Dodge` rewarding late dashes | Avoided twin-stick clutter on small portrait/landscape phone thumbs |
| **Soulstone Survivors** | Clear ground telegraphs | Jumpable low laser sweepers, cover panels blocking bullets, overload pylons & volatile boss vulnerabilities | Avoided overwhelming particle bloom that stalls mobile GPUs |
| **VampTech** | Tight neon cyber readability | Locked Void `#070A12` + Cyan Hero / Magenta FX / Orange-Red Danger visual grammar | Zero generic asset-store UI clutter or external network calls |

## 3. Upgrade UX Evaluation
- **Dual-Mode Architecture Implemented (`SettingsModal.tsx` → `UPGRADE SELECTION`):**
  - **Live 5s Mode (`live`, default):** Keeps high-adrenaline non-pausing thumb/hold-`1–3` choices with slow-mo story freeze buffer and 5s countdown, paired with immediate temporary battlefield drops (`Health Pods`, `Overdrive`, `Magnet`).
  - **Calm Pause Mode (`pause`):** Transitions cleanly into `LEVEL_UP` state (freezing combat & timers) for accessibility and strategic comparison on demand—keeping battlefield pickups completely separate from build decisions.

## 4. Prioritized Backlog & Status
- **P0 (Implemented & Tested):**
  - 4-phase `ArenaDirector` with `inactive → warning → active → cooldown` hazards + cover panels + launch pad + pylons.
  - `Foundry Breaker` (2:30), `Aerial Harvester` (5:00), and 3-phase `Warden-09` (with airborne anti-armor chip fallback & Sky Lance auto-arming at Phase 3 so builds never soft-lock).
  - 3 weapon evolutions + 5 passive synergies + `Aegis Node` & `Mine Weaver`.
  - Mobile quality/accessibility (`upgradePauseMode`, `controlLayout`, `controlScale`, `reducedVisualClutter`, `batterySaver`).
- **P1 (Implemented & Tested):**
  - Persistent City Restoration, `ArmoryModal` (cosmetics, perks, Challenge Modes), expanded "The Last Spark" comms with Mina, Vex & Grid Ghost.
- **P2 (Future Roadmap Post-v2.0):**
  - Endless Survival Loop after clearing `Warden-09`, localized string packs, and Google Play App Bundle (`.aab`) CI release pipeline.

## 5. Architecture & Dependency Impact
- `src/core/`, `src/data/`, `src/gameplay/`, `src/systems/`: **0** imports of `react` or `three` (verified by grep isolation gate).
- Render layer cleanly consumes read-only snapshots (`ArenaHazardState`, `MineEntity[]`, `BossEntity`, `SceneRenderState`) using `InstancedMesh` and pooled VFX.

## 6. Agent Task Assignments & Acceptance Criteria
- **Gameplay Engineer:** `arenaDirector.ts`, `bossSystem.ts`, `enemySystem.ts`, `combatSystem.ts`, `upgradeSystem.ts`, `simulation.ts`, `persistence.ts` — verified via `vitest` unit/integration suites (`30+` assertions).
- **Graphics Engineer:** `characterMeshes.ts`, `arenaBuilder.ts`, `vfxPool.ts`, `sceneManager.ts`, `combatOverlay2d.ts` — verified via screenshot inspection & pooled GPU disposal.
- **UI/Audio Engineer:** `ArmoryModal.tsx`, `SettingsModal.tsx`, `Hud.tsx`, `LevelUpModal.tsx`, `ResultsModal.tsx`, `audioManager.ts` — verified via landscape `844×390` Playwright E2E.
- **QA & Release Engineer:** `tsc --noEmit`, `vitest run`, Playwright E2E, `cap sync android`, Gradle `assembleRelease`, and `apksigner verify`.

## 7. Build & Testing Roadmap
1. TypeScript strict check (`npx tsc --noEmit`) + Architecture Isolation check.
2. Unit & Integration suites (`npx vitest run`).
3. Production Web bundle (`npm run build`) + Landscape Playwright E2E (`npx playwright test`) + Screenshot review.
4. Capacitor Android sync + Signed Release APK build (`app-release.apk`) + `apksigner verify`.
