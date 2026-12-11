# Neon Survivor — Autonomous Studio Charter (`AGENTS.md`)

## Mission
Build **Neon Survivor**, an offline-first, portrait-mode 3D arena-survival roguelike for Android using TypeScript (strict), React, Three.js, Vite, and Capacitor.

## Visual Direction Lock
- Follow [`docs/VISUAL_DIRECTION.md`](docs/VISUAL_DIRECTION.md) strictly.
- Stylized low-poly 3D cyberpunk arena (**The Neon Foundry**) at night.
- Near-black/navy & charcoal foundations, neon cyan primary player/HUD accents, magenta/violet secondary accents, warm orange/red reserved strictly for danger, enemy projectiles, and Reactor Warden boss telegraphs.
- Never copy reference images into the game as textures, sprites, or backgrounds. Build original procedural 3D meshes, materials, pooled VFX, and SVG UI icons.

## Specialist Ownership
- **Director / Orchestrator:** Scope, architecture contracts, `TASKS.md`, integration, and release gates.
- **Gameplay Engineer:** `src/core/`, `src/data/`, `src/gameplay/`, `src/systems/` (simulation, combat, enemies, XP/upgrades, waves, boss, persistence). Must remain 100% independent of `react` and `three`.
- **Graphics Engineer:** `src/rendering/` (The Neon Foundry arena, original low-poly characters/boss, materials, pooled VFX, isometric follow camera, GPU disposal).
- **UI Engineer:** `src/ui/`, `src/input/`, `src/audio/`, `src/styles/` (portrait-first HUD, virtual joystick, dash, menus, modals, SVG icons, offline Web Audio).
- **QA Engineer:** `tests/unit/`, `tests/integration/`, `tests/e2e/`, `QA_REPORT.md`, screenshot inspection.
- **Release Engineer:** `capacitor.config.ts`, `android/`, `RELEASE_CHECKLIST.md`, `.github/workflows/ci.yml`.

## Mandatory Engineering & Safety Rules
1. TypeScript `strict: true`; avoid `any`.
2. Fixed/bounded delta-time simulation (`dt <= 0.05s`) independent from React & Three.js.
3. No per-frame React state updates; push throttled `HudSnapshot` updates (~15 Hz + immediate state changes).
4. Reuse Three.js geometries and materials; pool frequent VFX/projectiles; dispose GPU resources cleanly on teardown.
5. 100% offline-first: zero runtime network calls, zero external CDN fonts/scripts, safe fallback if WebGL or `localStorage` is unavailable.
6. Never fabricate test results, benchmarks, or device tests. Never commit secrets/keystores or push/publish externally without explicit user approval.
