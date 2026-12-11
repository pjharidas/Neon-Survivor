# Neon Survivor — Asset Manifest

All in-game assets are original procedural 3D meshes, reusable Three.js materials, pooled procedural VFX, synthesized Web Audio events, and original inline SVG icons authored specifically for Neon Survivor in accordance with [`docs/VISUAL_DIRECTION.md`](docs/VISUAL_DIRECTION.md).

**Zero** reference images are copied, embedded, or loaded as textures or backgrounds.

| Asset ID | Category | Path / Symbol | Method | Reference Inspiration | Pivot / Scale | License | Status |
|---|---|---|---|---|---|---|---|
| `arena-neon-foundry` | 3D Environment | `src/rendering/assets/arenaBuilder.ts` | Procedural Three.js | Refs #1, #2, #4 | `40×40`u, `y=0` floor | Original Project Asset | Integrated |
| `char-survivor` | 3D Character | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #5 | `1.9u` tall, `y=0` base | Original Project Asset | Integrated |
| `enemy-scrapper` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #3, #4 | `1.05u` tall, `y=0` base | Original Project Asset | Integrated |
| `enemy-needle` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #9 | `0.95u` tall, `y=0` base | Original Project Asset | Integrated |
| `enemy-sentry` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #6 | `1.45u` tall, `y=0` base | Original Project Asset | Integrated |
| `enemy-bulwark` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #5, #7 | `2.05u` tall, `y=0` base | Original Project Asset | Integrated |
| `boss-reactor-warden` | 3D Boss | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #7 | `4.2u` tall, `y=0` base | Original Project Asset | Integrated |
| `pickup-xp-crystal` | 3D Pickup | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #8 | `0.65u` tall, centered | Original Project Asset | Integrated |
| `vfx-weapons-combat` | 3D Pooled VFX | `src/rendering/effects/vfxPool.ts` | Procedural Three.js | Refs #6, #9, #10 | Pooled meshes | Original Project Asset | Integrated |
| `audio-synth-events` | Offline Audio | `src/audio/audioManager.ts` | Web Audio API Synth | Arcade brief | 12 event hooks | Original Project Asset | Integrated |
| `ui-svg-icons` | UI Icons & Logo | `src/ui/icons/GameIcons.tsx` | Inline SVG | Refs #11, #12 | Vector `24–48px` | Original Project Asset | Integrated |
