# Neon Survivor — Asset Manifest

All in-game assets are original procedural 3D meshes, reusable Three.js materials, pooled procedural VFX, synthesized Web Audio events, and original inline SVG icons authored specifically for Neon Survivor in accordance with [`docs/VISUAL_DIRECTION.md`](docs/VISUAL_DIRECTION.md).

**Zero** reference images are copied, embedded, or loaded as textures or backgrounds.

| Asset ID | Category | Path / Symbol | Method | Reference Inspiration | Pivot / Scale | License | Status |
|---|---|---|---|---|---|---|---|
| `arena-neon-foundry` | 3D Environment | `src/rendering/assets/arenaBuilder.ts` | Procedural Three.js + CanvasTexture | Refs #1, #2, #4 | `40×40`u bump-mapped floor, outer reactor ring + spokes, hologram perimeter ribbons, conduit pulses, illuminated skyline | Original Project Asset | Integrated |
| `textures-procedural` | 2D Procedural Textures | `src/rendering/materials.ts` | Canvas2D -> THREE.CanvasTexture | Refs #2, #4 | `256×256` metallic panel diffuse/bump maps, `128×128` radial glow & skyline window maps | Original Project Asset | Integrated |
| `char-survivor` | 3D Character | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #5 | `1.9u` tall, pauldron & coat neon trim, dynamic thruster jet, player PointLight & cyan glow | Original Project Asset | Integrated |
| `enemy-scrapper` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #3, #4 | `1.05u` tall, magenta claw tips + ground glow | Original Project Asset | Integrated |
| `enemy-needle` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #9 | `0.95u` tall, cyan nose trim + violet wing fins & glow | Original Project Asset | Integrated |
| `enemy-sentry` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #6 | High-flying at `4.2u`, spinning torus halo, under-core, vertical laser tether & floor target glow | Original Project Asset | Integrated |
| `enemy-bulwark` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #5, #7 | `2.05u` tall, shield visor bar, volatile dorsal vents & orange glow | Original Project Asset | Integrated |
| `boss-reactor-warden` | 3D Boss | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #7 | `4.2u` tall, counter-rotating reactor ring, red vent caps & blazing orange ground glow | Original Project Asset | Integrated |
| `pickup-xp-crystal` | 3D Pickup | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #8 | `0.65u` crystal + additive teal floor aura | Original Project Asset | Integrated |
| `vfx-weapons-combat` | 3D Pooled VFX | `src/rendering/effects/vfxPool.ts` | Procedural Three.js | Refs #6, #9, #10 | Plasma bolt halos, 16-slot additive flashes, 8-slot dash ghosts, Sky Lance sightline & beams, jump rings | Original Project Asset | Integrated |
| `overlay-combat-2d` | 2D Combat Overlay | `src/rendering/combatOverlay2d.ts` | Canvas2D HUD Overlay | Refs #3, #11 | Damage/crit/XP popups, boss arrow, vignette | Original Project Asset | Integrated |
| `audio-synth-events` | Offline Audio | `src/audio/audioManager.ts` | Web Audio API Synth | Arcade brief | Rhythmic synth loop + 16 event hooks | Original Project Asset | Integrated |
| `ui-svg-icons` | UI Icons & Logo | `src/ui/icons/GameIcons.tsx` | Inline SVG | Refs #11, #12 | Vector `24–48px` | Original Project Asset | Integrated |
