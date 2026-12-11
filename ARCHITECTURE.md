# Neon Survivor — Technical Architecture

## Layer Boundaries
```text
src/
  data/       Pure immutable configuration & tuning tables (palette, config, enemies, weapons, upgrades, waves)
  core/       Types, finite state machine, deterministic PRNG, versioned local persistence
  gameplay/   Central Simulation engine (arena clamping, player, orchestrating systems)
  systems/    Decoupled pure-TS systems (combatSystem, enemySystem, xpSystem, upgradeSystem, waveDirector, bossSystem)
  input/      Keyboard + multi-touch Virtual Joystick & Dash input state
  rendering/  Three.js WebGL sceneManager, shared materials, procedural arena/character/boss meshes, pooled VFX
  audio/      Offline Web Audio procedural synthesizer + Capacitor Haptics wrapper
  engine/     GameController tying rAF loop, clamped dt, Capacitor App lifecycle, Simulation, Scene, Audio & React snapshots
  ui/         Portrait React HUD, menus, modals, and inline SVG icons (reads HudSnapshot, dispatches commands only)
```

## Key Architectural Invariants
1. **Strict Simulation Isolation:** `src/core`, `src/data`, `src/gameplay`, and `src/systems` never import `react` or `three`. Every gameplay mechanic is unit/integration-testable in Node via Vitest.
2. **State Machine:**
   `BOOT -> MAIN_MENU -> STARTING_RUN -> PLAYING <-> PAUSED`
   `PLAYING -> LEVEL_UP -> PLAYING`
   `PLAYING -> VICTORY | GAME_OVER -> RESULTS -> MAIN_MENU | STARTING_RUN`
3. **Controlled UI Updates:** Simulation updates at display refresh rate with clamped `dt <= 0.05s`; React receives immutable `HudSnapshot` objects at ~15 Hz and immediately on state/level/health transitions.
4. **Object Pooling & GPU Lifecycle:** Projectiles, enemy bolts, and polygonal shard particles are pooled in `VfxPool`. Shared `MeshStandardMaterial` instances live in `materials.ts` and are disposed cleanly on controller teardown.
5. **Android Lifecycle:** `@capacitor/app` pauses active gameplay on background (`appStateChange`) and routes Android hardware `backButton` cleanly through pause/modal navigation.
