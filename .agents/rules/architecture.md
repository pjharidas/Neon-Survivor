---
trigger: always_on
---

# Architecture & Simulation Isolation Rules

- Keep `src/core/`, `src/data/`, `src/gameplay/`, and `src/systems/` strictly independent from `react` and `three`.
- Use TypeScript strict mode with zero `any` leaks.
- Use delta-time simulation clamped to `<= 0.05s` per tick so focus switches or mobile suspension never cause entity tunneling.
- React components in `src/ui/` only render `HudSnapshot` and invoke `GameController` commands; never place combat, wave, or upgrade math inside React components.
- Never update React state per frame (push throttled HUD snapshots around 15 Hz plus immediate state transitions).
