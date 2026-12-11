# Neon Survivor — Android Release Checklist

## Configuration & Offline Readiness
- [x] `capacitor.config.ts` configured (`appId: com.neonsurvivor.game`, `appName: Neon Survivor`, `webDir: dist`)
- [x] `vite.config.ts` uses `base: './'` for local Capacitor asset loading
- [x] `index.html` & CSS contain zero external network/font dependencies
- [x] `android/app/src/main/AndroidManifest.xml` locked to `android:screenOrientation="portrait"` and `INTERNET` permission removed for strict offline-first footprint
- [x] `@capacitor/app` lifecycle pause/resume & Android back button wired in `src/engine/gameController.ts`

## Build Verification
- [x] `npx tsc --noEmit` passes
- [x] `npx vitest run` passes (5 files, 15/15 tests)
- [x] `npm run build` succeeds
- [x] `npx playwright test` passes (portrait `390×844`, 0 console/page errors)
- [x] `npx cap sync android` succeeds
- [ ] **Android Debug APK (`cd android && ./gradlew assembleDebug`):** Blocked on host because no JDK (`java` runtime) is installed (`/usr/libexec/java_home -V` fails). Install JDK 17+ (or Android Studio JBR) and run `cd android && ./gradlew assembleDebug`.

## Human Final Sign-Off Required Before Publishing
1. (Optional CI workflow) Because the local `gh` OAuth token lacked `workflow` scope during initial push, the CI definition is stored at `docs/ci.yml.example`. Enable it via `mkdir -p .github/workflows && cp docs/ci.yml.example .github/workflows/ci.yml` after `gh auth refresh -s workflow` (or via the GitHub web UI).
2. Install JDK 17+ locally and run `cd android && ./gradlew assembleDebug` to generate the debug APK.
3. Install and playtest on a physical Android phone (verify real-device 60 FPS performance, touch joystick/dash feel, notch safe areas, Android back button, and background/foreground pause).
4. Configure secure release keystore (never commit keystore/passwords) to build signed AAB (`./gradlew bundleRelease`).
5. Prepare Play Store listing, icon/store graphics, and approve publication.
