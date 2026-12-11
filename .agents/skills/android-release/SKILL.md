---
name: android-release
description: Capacitor Android packaging and release-readiness checklist for Neon Survivor.
---

# Neon Survivor Android Release Skill

1. Verify `vite.config.ts` uses `base: './'` and `npm run build` succeeds offline.
2. Verify `capacitor.config.ts` sets `appId: 'com.neonsurvivor.game'`, `appName: 'Neon Survivor'`, and `webDir: 'dist'`.
3. Sync web assets to Android: `npx cap sync android`.
4. Confirm `android/app/src/main/AndroidManifest.xml` locks `android:screenOrientation="portrait"` and adds no unnecessary permissions.
5. Check JDK availability (`java -version`); if available run `cd android && ./gradlew assembleDebug`. If JDK is missing, document the blocker in `RELEASE_CHECKLIST.md`.
6. Never commit keystores/passwords or upload/publish externally without explicit human approval.
