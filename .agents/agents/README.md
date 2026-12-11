# Specialist Agent Roles — Neon Survivor

Antigravity discovers project rules under `.agents/rules/` and skills under `.agents/skills/`.
This directory documents the logical studio role boundaries enforced across the codebase:

- **Studio Director:** `AGENTS.md`, `TASKS.md`, `DEVELOPMENT_LOG.md`, integration & verification.
- **Gameplay Engineer:** `src/core/`, `src/data/`, `src/gameplay/`, `src/systems/`.
- **Graphics Engineer:** `src/rendering/` (`sceneManager.ts`, `materials.ts`, `assets/`, `effects/`).
- **UI & Audio Engineer:** `src/ui/`, `src/input/`, `src/audio/`, `src/styles/`.
- **QA Engineer:** `tests/`, `QA_REPORT.md`, screenshot inspection.
- **Release Engineer:** `capacitor.config.ts`, `android/`, `RELEASE_CHECKLIST.md`, `.github/workflows/ci.yml`.
