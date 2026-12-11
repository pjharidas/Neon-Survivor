# Neon Survivor — Asset Manifest

All in-game assets are original procedural 3D meshes, reusable Three.js materials, pooled procedural VFX, synthesized Web Audio events, and original inline SVG icons authored specifically for Neon Survivor in accordance with [`docs/VISUAL_DIRECTION.md`](docs/VISUAL_DIRECTION.md).

**Zero** reference images are copied, embedded, or loaded as textures or backgrounds.

| Asset ID | Category | Path / Symbol | Method | Reference Inspiration | Pivot / Scale | License | Status |
|---|---|---|---|---|---|---|---|
| `arena-neon-foundry` | 3D Environment | `src/rendering/assets/arenaBuilder.ts` | Procedural Three.js + CanvasTexture | Refs #1, #2, #4 | `40×40`u bump-mapped floor, outer reactor ring + spokes, hologram perimeter ribbons, conduit pulses, skyline recovery searchlights | Original Project Asset | Integrated |
| `textures-procedural` | 2D Procedural Textures | `src/rendering/materials.ts` | Canvas2D -> THREE.CanvasTexture | Refs #2, #4 | `256×256` metallic panel diffuse/bump maps, `128×128` radial glow & skyline window maps | Original Project Asset | Integrated |
| `portraits-story` | Offline Character Portraits | `public/assets/portraits/*.png` | Generated Original Art (`256×256` PNG) | Story & Soul | `kai-rookie.png`, `kai-awakened.png`, `warden-09.png` for menu motive, comms cutscenes & epilogues | Original Project Asset | Integrated |
| `char-survivor` | 3D Character | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #5 | Humanized silver-white Hero evolving across 4 stages (Cute Rookie beanie/antenna -> Striker scarf -> Cyber Knight visor -> Apex Overlord wings & crown) | Original Project Asset | Integrated |
| `enemy-scrapper` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #3, #4 | Villainized obsidian predator: slanted brow, glaring crimson eyes, fangs, dorsal spines & scythe claws | Original Project Asset | Integrated |
| `enemy-needle` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #9 | Villainized cyber-wasp: crimson eyes, curved mandibles, jagged razor wings & scorpion stinger | Original Project Asset | Integrated |
| `enemy-sentry` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #6 | High-flying Dread-Eye turret (`4.2u`): 6-spike iron crown, glaring crimson eye, hanging talons & laser tether | Original Project Asset | Integrated |
| `enemy-bulwark` | 3D Enemy | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #5, #7 | Horned demon-brute (`2.05u`): twin curved horns, glaring crimson eyes, spiked battering shield & volatile vents | Original Project Asset | Integrated |
| `boss-reactor-warden` | 3D Boss | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #7 | Mechanical tyrant colossus (`4.2u`): massive demon horns, crimson eyes, furnace jaw & spinning reactor | Original Project Asset | Integrated |
| `pickup-xp-crystal` | 3D Pickup | `src/rendering/assets/characterMeshes.ts` | Procedural Three.js | Ref #8 | `0.65u` crystal + additive teal floor aura | Original Project Asset | Integrated |
| `vfx-weapons-combat` | 3D Pooled VFX | `src/rendering/effects/vfxPool.ts` | Procedural Three.js | Refs #6, #9, #10 | Plasma bolt halos, 16-slot additive flashes, 8-slot dash ghosts, Sky Lance sightline & beams, jump rings | Original Project Asset | Integrated |
| `overlay-combat-2d` | 2D Combat Overlay | `src/rendering/combatOverlay2d.ts` | Canvas2D HUD Overlay | Refs #3, #11 | Damage/crit/XP popups, boss arrow, vignette | Original Project Asset | Integrated |
| `audio-synth-events` | Offline Audio | `src/audio/audioManager.ts` | Web Audio API Synth | Arcade brief | Rhythmic synth loop + 16 event hooks | Original Project Asset | Integrated |
| `ui-svg-icons` | UI Icons & Logo | `src/ui/icons/GameIcons.tsx` | Inline SVG | Refs #11, #12 | Vector `24–48px` | Original Project Asset | Integrated |
