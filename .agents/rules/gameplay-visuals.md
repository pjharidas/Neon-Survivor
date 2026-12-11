---
trigger: always_on
---

# Gameplay & Visual Direction Rules

- Follow `docs/VISUAL_DIRECTION.md` as the visual source of truth.
- Stylized flat-shaded low-poly 3D cyberpunk arena (**The Neon Foundry**) at night: `#070A12` void, `#171E2E` graphite floor, `#242E42` charcoal armor, `#00F0FF` primary cyan, `#FF2BD6` magenta, `#8B5CF6` violet, `#FF6B1A`/`#FF2E4C` danger & boss telegraphs.
- Never copy, import, or render reference images inside `public/`, `src/`, CSS, or Three.js textures.
- All combat, enemy, weapon, wave, and boss tuning belongs in `src/data/*.ts`.
- Ensure portrait touch layouts (`360–430px` wide) keep controls inside safe areas with `>= 44×44px` touch targets.
