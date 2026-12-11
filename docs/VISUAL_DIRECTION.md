# Neon Survivor — Visual Direction & Reference Analysis

> **Source-of-Truth Rule:** The 12 approved reference images are **art-direction references only**. Never copy, embed, or render these images as textures, backgrounds, sprites, planes, or screenshots inside the game. All in-game visuals must be built from original procedural 3D low-poly meshes, reusable Three.js materials, pooled shader/mesh VFX, and original SVG UI icons.

---

## Reference Audit Note

- **Workspace `/references` directory:** Checked on disk during project initialization; no `/references` directory existed in the workspace.
- **Conversation-attached visual references:** All **12** user-approved visual reference images attached to the conversation (`media_1796970592554_d2615c95.jpg` through `media_1796970679687_bc54cced.jpg`) were directly inspected and serve as the visual source of truth documented below.
- Where individual references diverge (for example, daytime ink-outlined floors, white armor, voxel blocks, or fantasy themes), conflicts are resolved in favor of the locked **stylized low-poly cyberpunk arena at night** direction.

---

## Image-by-Image Reference Analysis

| # | Attachment Identifier | Subject | What to Take | What NOT to Copy |
|---|---|---|---|---|
| 1 | `media_1796970592554_d2615c95.jpg` | Isometric Cyberpunk Cityscape | Matte charcoal/indigo building blocks contrasted against crisp cyan, magenta, and warm orange emissive trims; architectural skyline massing for the background ring around The Neon Foundry. | Do NOT use heavy tilt-shift depth-of-field blur, dense high-poly window micro-details, or explorable city streets. |
| 2 | `media_1796970599705_a9001d05.jpg` | Tactical Industrial Rooftop | Clear top-down modular rooftop reading, rectangular container/vent silhouettes, wide sightlines, and uncluttered kiting lanes. | Do NOT copy the bright daytime cyan/blue floor wash or black comic-ink outlines (`toon` edge strokes). |
| 3 | `media_1796970607398_a9f9ddf8.jpg` | Top-Down Survivor Gameplay | Ideal gameplay readability: hero-to-swarm-to-pickup scale ratio, dark tiled arena floor that lets glowing pickups pop, and edge-anchored HUD leaving the center arena unobstructed. | Do NOT copy the fantasy monsters, gold coins, warm yellow melee aura, or medieval knight character. |
| 4 | `media_1796970614558_e1234295.jpg` | Neon Arena Floor Blueprint | Primary structural layout for **The Neon Foundry**: rounded-square bounded platform, glowing cyan perimeter rails, central reactor landmark pad, and four cardinal edge machinery gates. | Do NOT render a flat 2D pre-baked floor texture or overly bright grey tiles that wash out cyan projectiles; darken tiles to deep graphite. |
| 5 | `media_1796970624088_a6436aeb.jpg` | Low-Poly Cyberpunk Survivor | Clean flat-shaded faceted humanoid silhouette, hooded visor with sharp cyan V-glow, geometric coat/armor planes, and glowing cyan boot/limb trim readable from isometric height. | Do NOT keep the bright white coat dominant; darken main armor to charcoal/graphite with a bright cyan chest energy core so the hero reads crisply against all floor zones. |
| 6 | `media_1796970631394_de487ca7.jpg` | Magenta Hover Drone | Floating spherical/octagonal ranged turret silhouette with side emitter pods, glowing magenta core/eye, and sharp polygonal triangular burst shards. | Do NOT copy the high-frequency carbon-weave bump texture or circular pedestal base. |
| 7 | `media_1796970637515_54ead00b.jpg` | Industrial Mech Colossus | Heavy imposing silhouette for **Reactor Warden**: massive broad shoulders, twin angled dorsal exhaust stacks, and a blazing orange central chest reactor core. | Do NOT use blocky Minecraft-style voxel cubes or noisy pixel textures; translate the silhouette into clean faceted low-poly geometry. |
| 8 | `media_1796970644018_2231be15.jpg` | Faceted Cyan Crystal | Exact silhouette for **XP Energy Fragments**: elongated hexagonal bipyramid crystal with crisp faceted bevels and teal/cyan translucency. | Do NOT add small surface blemish/crater decals or high-res subsurface scattering shaders. |
| 9 | `media_1796970653538_bc7a3532.jpg` | Geometric Energy Bolt | Sharp crystalline cyan-to-violet faceted shards and concentric geometric ring emitter for **Pulse Bolt** projectiles and **Arc Orbit** blades. | Do NOT include tiny unreadable holographic floating text tags (`POWER`, `MODE`) on fast-moving combat projectiles. |
| 10 | `media_1796970662257_00c3b2f7.jpg` | Radial Neon Shockwave | Concentric expanding ring geometry, petal/shard radial pulses, and chaining energy arcs for **Nova Burst** and **Boss Ground Pulse**. | Do NOT allow screen-filling particle density or sustained full-screen bloom that obscures incoming enemies on mobile portrait displays. |
| 11 | `media_1796970672995_2b2bd439.jpg` | Cyberpunk HUD Kit | 45-degree chamfered corner frames, segmented cyan energy/XP bars, bold geometric uppercase typography, and high-contrast cyan/magenta/amber status callouts. | Do NOT copy the FPS center crosshair, ammo counter, or character portrait badge (Neon Survivor uses automatic top-down combat). |
| 12 | `media_1796970679687_bc54cced.jpg` | Sci-Fi Level-Up Modal | Dark translucent navy modal container, glowing cyan hexagonal icon badges, bold card titles, and crisp exact-stat descriptions. | Do NOT use the 3-column horizontal desktop layout (which cramps portrait phones) or red outer metal bevels; adapt into 3 portrait-friendly stacked cards with cyan/magenta chamfered framing. |

---

## 1. Art Style and Geometry

- **Core Aesthetic:** Stylized **flat-shaded low-poly 3D** cyberpunk arcade at night. Clean, deliberate facets and bold silhouettes take priority over texture detail.
- **Coordinate & Scale Standard:** `1 world unit = 1 meter`, Y-up (`+Y` vertical, `XZ` arena ground plane). Every character, enemy, prop, and pickup mesh is authored with its pivot at `(0, 0, 0)` on the floor plane (`y = 0`) so grounding, collision radii, and scale comparisons stay exact.
- **Geometry Budget:**
  - Low polygon counts using `BoxGeometry`, `CylinderGeometry`, `ConeGeometry`, `OctahedronGeometry`, `IcosahedronGeometry`, `TorusGeometry`, and `ExtrudeGeometry` with `flatShading: true`.
  - No high-poly smoothed spheres, no photogrammetry textures, and zero reference image planes or sprites.
- **Silhouette Discipline:** Every gameplay entity (player, 4 enemy archetypes, boss, XP shard) must be distinguishable at mobile portrait scale from its silhouette and accent hue alone, even without texture maps.

---

## 2. Color Palette

| Role | Hex / Value | Usage |
|---|---|---|
| **Abyss Void / Sky** | `#070A12` | Scene background, exponential distance fog, outer city void |
| **Deep Navy Foundation** | `#0E131F` | Arena sub-structure, distant skyline hulls, modal backdrops |
| **Graphite Floor Panels** | `#171E2E` | Modular arena floor tiles (low-glare matte surface) |
| **Structural Charcoal** | `#242E42` | Floor seams, perimeter walls, player & enemy armor plating |
| **Primary Neon Cyan** | `#00F0FF` | Player chest core/visor/trim, arena perimeter rail, Pulse Bolt, Arc Orbit, HUD XP/primary highlights |
| **XP Crystal Teal** | `#2CF2D6` | Faceted XP shards and pickup magnet rings |
| **Secondary Magenta** | `#FF2BD6` | Scrapper eye/core, edge machinery signage, Nova Burst outer ring, secondary HUD accents |
| **Enemy / Tech Violet** | `#8B5CF6` | Needle & Bulwark armor accents, corner pylon strips, Arc Orbit core trail |
| **Danger Orange** | `#FF6B1A` | Sentry wind-up warning, enemy/boss projectiles, Reactor Warden core |
| **Critical Red** | `#FF2E4C` | Boss Ground Pulse / Charge floor telegraphs, low-HP warning, damage flash |
| **HUD Panel Base** | `rgba(10, 15, 28, 0.86)` | Translucent dark glass backing for portrait HUD & modals |

---

## 3. Environment Design — The Neon Foundry

- **Playable Footprint:** `40 × 40` world units (`[-20, 20]` on X and Z) with chamfered/rounded visual corners and hard gameplay clamping inside `[-18.6, 18.6]` so entities never clip the perimeter barrier.
- **Floor Composition:** Modular `4 × 4` dark graphite plates (`#171E2E`) separated by recessed `#0E131F` seams, sparse geometric hazard chevrons near the cardinal gates, and subtle low-contrast center plating so cyan/magenta/orange combat cues pop immediately.
- **Perimeter & Landmarks:**
  - Continuous glowing **cyan safety rail** around the arena edge (`#00F0FF` emissive strip atop dark `#242E42` curb).
  - **4 Corner Pylons:** Tall faceted industrial towers with restrained cyan/violet vertical light bars anchoring spatial orientation.
  - **4 Cardinal Edge Gates:** Low-profile industrial vents, conduits, and machinery alcoves (`N, S, E, W`) marking enemy entry zones—North gate reserved for Reactor Warden's entrance.
  - **Center Reactor Landmark:** Flush/low-relief octagonal energy platform (`y <= 0.12`) with a slow-pulsing cyan core ring in the center—serves as a spatial anchor without blocking player kiting paths.
- **Kiting & Collision Rules:** Wide, unobstructed movement lanes everywhere inside the perimeter; decorative props sit outside the playable curb (`|x|, |z| > 19.2`) so neither the player nor enemies can snag on geometry.
- **Background Skyline:** Decorative ring of low-poly matte dark-navy towers (`26–42` units out) with sparse vertical cyan/magenta/amber window strips, receding into `#070A12` exponential fog.

---

## 4. Player and Enemy Design

| Entity | Height / Radius | Base Armor | Accent Hue | Silhouette & Motion Signature |
|---|---|---|---|---|
| **Survivor (Player)** | `1.9u` tall / `0.55u` hit | Dark charcoal `#242E42` | Cyan `#00F0FF` | Faceted hooded cyber-scavenger, angled coat tails, bright cyan V-visor, glowing chest core & boot edges; procedural stride bob, leans into velocity, faces movement/target. |
| **Scrapper** (Basic Chaser) | `1.05u` tall / `0.5u` | Charcoal `#262B3D` | Magenta `#FF2BD6` | Squat, hunched triangular chassis with wide claw arms and one glowing magenta central eye; rapid waddling march. |
| **Needle** (Fast Flanker) | `0.95u` tall / `0.42u` | Dark slate `#1C2236` | Violet `#8B5CF6` | Sleek, forward-swept dart/chevron hover-blade silhouette with twin violet wing fins; banks laterally while flanking. |
| **Sentry** (Ranged Turret) | `1.45u` tall / `0.58u` | Dark iron `#22283A` | Magenta `#FF2BD6` & Orange `#FF6B1A` | Floating faceted octahedron hull with dual side barrel pods; hovers gently, flares central emitter bright orange (`0.65s`) before firing. |
| **Bulwark** (Tank) | `2.05u` tall / `0.95u` | Heavy charcoal `#2B3147` | Violet `#8B5CF6` | Broad, blocky shield-bearing juggernaut with wide shoulder pauldrons and heavy front armor slab; slow heavy march + conditional health bar when damaged. |
| **Reactor Warden** (Boss) | `4.2u` tall / `1.75u` | Dark gunmetal `#1F2436` | Orange `#FF6B1A` & Red `#FF2E4C` | Towering colossus (`~3×` normal enemy scale) with wide angular shoulders, twin angled dorsal reactor stacks, and a blazing spinning orange chest core. |
| **XP Crystal** | `0.65u` tall | Translucent teal | `#2CF2D6` | Faceted hexagonal bipyramid shard hovering above the floor, rotating smoothly and gliding cleanly into the player on magnet pull. |

---

## 5. Camera Perspective

- **Type:** Fixed-angle isometric follow `THREE.PerspectiveCamera`.
- **FOV & Framing:** `42°` vertical FOV (portrait-tuned so vertical height remains clean while keeping flanking threats visible).
- **Offset & Damping:** Base follow offset `(0, 22, 14)` looking at `(player.x, 0.5, player.z)`, smoothed with frame-rate-independent exponential damping (`1 - Math.exp(-8 * dt)`).
- **Portrait Aspect Compensation:** Automatically scales camera distance slightly when viewport aspect `< 0.7` (`~9:16` / `9:19.5` phones) so at least `16–18` world units of horizontal arena width stay visible around the player.
- **Camera Shake:** Strictly restrained micro-impulse (`<= 0.18u`) on player hit, Nova Burst, and Boss Ground Pulse—never disorienting.

---

## 6. Lighting and Materials

- **Lighting Rig (Mobile-Friendly):**
  - 1 `HemisphereLight` (`#4B6B9A` sky, `#0B0F1A` ground, intensity `0.95`) for clean ambient separation of dark armor facets.
  - 1 `DirectionalLight` (`#C8E6FF`, intensity `1.15`, position `(14, 28, 12)`) casting crisp directional shading (optional soft shadow map in High quality mode only; disabled in Low quality mode).
  - `THREE.FogExp2('#070A12', 0.014)` blending the distant skyline smoothly into the void.
  - Zero dynamic per-projectile point lights.
- **Material Strategy:**
  - Shared `MeshStandardMaterial` instances in `src/rendering/materials.ts` with `flatShading: true`, high roughness (`0.72–0.88`) on floors/armor, and selective `emissive` + `emissiveIntensity` (`1.6–2.4`) on cores, visors, rails, and projectiles.
  - **No heavy post-processing bloom pass:** Emissive halos use lightweight additive/translucent geometric rings (`MeshBasicMaterial` with `AdditiveBlending`, `depthWrite: false`) to preserve 60 FPS on mid-range Android GPUs.

---

## 7. Combat Effects

- **Pulse Bolt:** Faceted cyan crystal dart (`#00F0FF`) with a compact trailing shard fin and brief cyan impact spark burst (`4–6` pooled polygons).
- **Arc Orbit:** Rotating faceted cyan/violet energy blades orbiting the player at `2.2u` radius connected by a faint (`opacity: 0.18`) cyan circular guide arc.
- **Nova Burst:** Rapid `0.28s` expanding flat cyan/magenta ring mesh (`#00F0FF` / `#FF2BD6`) that fades out cleanly without hiding enemies underneath.
- **Dash Effect:** Brief cyan ghost-shard burst at the player's departure point and temporary bright cyan core flare during the `0.18s` i-frame dash.
- **Enemy Spawn & Death:** Compact vertical cyan/magenta spawn ring flash (`0.35s`) on perimeter entry; `5–8` pooled low-poly shards scattering and shrinking on death.
- **Boss Telegraphs:**
  - **Core Volley:** 5 crisp orange aim-ray lines extending along the fan angles during wind-up.
  - **Ground Pulse:** Translucent red/orange floor warning circle (`#FF2E4C`) with an inner filling timer ring expanding to full radius right before detonation.
  - **Charge:** Glowing orange/red corridor lane locked on the floor from the Warden across the arena before its dash.

---

## 8. UI / HUD Design

- **Orientation & Safe Areas:** Portrait-first (`360–430px` logical width, `9:16` to `9:20`), respecting `env(safe-area-inset-top/bottom/left/right)` for notches and gesture bars.
- **Visual Language:** Dark translucent navy panels (`rgba(10, 15, 28, 0.86)`) with `clip-path` 45-degree chamfered corners, `1px` `#00F0FF` (primary) or `#FF2BD6` (secondary) borders, bold geometric uppercase headers, and tabular numerals.
- **In-Game HUD Layout:**
  - **Top-Left:** Level badge + segmented cyan XP progress bar + compact HP bar (`HP / MaxHP`).
  - **Top-Center:** Run timer (`MM:SS`) + compact kill/score pill.
  - **Top-Right:** High-contrast Pause button (`>= 44×44px` touch target) + compact active weapon icon pills.
  - **Upper-Center (Conditional):** **REACTOR WARDEN** boss health bar (`#FF6B1A` / `#FF2E4C`) and brief `WARNING: REACTOR WARDEN INCOMING` banner.
  - **Bottom Controls:** Left-hand virtual joystick (`130px` capture zone, cyan ring) and right-hand **DASH** button (`72×72px` octagonal touch button with radial/vertical cooldown fill).
- **Level-Up Modal:** Dark backdrop overlay with 3 vertically stacked portrait cards, each featuring a **glowing cyan hexagonal SVG icon badge**, rarity tag, bold title, and exact effect description (`1`/`2`/`3` keyboard shortcuts supported).
- **Offline Typography:** System geometric sans/mono font stack (`'Rajdhani', 'Orbitron', 'Inter', system-ui, -apple-system, sans-serif` with crisp uppercase letter-spacing and `tabular-nums`)—zero external font requests.
