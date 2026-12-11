---
name: neon-qa
description: Verification and QA procedure for Neon Survivor (unit, integration, portrait Playwright E2E, and visual screenshot inspection).
---

# Neon Survivor QA Skill

1. Run TypeScript check: `npx tsc --noEmit`.
2. Run unit & integration suite: `npx vitest run`.
3. Build production bundle: `npm run build`.
4. Run mobile portrait Playwright E2E tests (`390×844`, `hasTouch: true`): `npx playwright test`.
5. Visually inspect every screenshot in `artifacts/screenshots/` against `docs/VISUAL_DIRECTION.md`.
6. Update `QA_REPORT.md`, explicitly separating automated browser tests from unverified physical Android device tests.
