# Car Destroyer: Massive Realism Upgrade Plan

**Date**: 2026-05-26
**Designed by**: Claude (Opus) synthesis + Gemini art direction + Gemini technical feasibility + Gemini plan critique
**Target**: Elevate gameplay graphics from 2.2/10 to 7+/10 while maintaining 60fps on mobile
**Platform constraint**: Canvas 2D only (no WebGL, no PixiJS). `desynchronized: true`.

---

## Design Philosophy

**"Chunky Retro-Modern 2.5D"** — the visual language of Crossy Road meets Road Fighter meets Horizon Chase. Clean, stylized, physically grounded arcade art with consistent perspective, real shadows, atmospheric lighting, and environmental storytelling.

The game already has more rendering infrastructure than the screenshots suggest:
- Shadow system using `ctx.shadowColor/shadowBlur` (~200 instances)
- 3-layer parallax in Cosmic zone (lines 9574-9610)
- Heat shimmer in Desert (sine-wave distortion)
- Fog layers in Wasteland and Enchanted
- Post-processing: vignette (15673), atmospheric haze (15687), speed streaks (15700)
- 9 particle types already implemented
- Road grain texture simulation via random rectangles

**The problem isn't missing features — it's that the existing features are undermined by JIGGLY animations, perspective clash, art style inconsistency, and insufficient environmental density.**

---

## Plan Critique Integration

Gemini rated the naive sequential plan **3/10** and identified these fatal flaws:
1. Vehicle redesign in Phase 7 invalidates work done in Phases 1-6
2. Road texture work duplicated across Phase 3 and Phase 9
3. Day counts wildly optimistic for art production
4. Missing: memory management, DPR handling, screen shake, debris system
5. `ctx.filter` and excessive `globalCompositeOperation` will kill mobile performance

**This plan incorporates all critique feedback with corrected ordering.**

---

## Phase 0: Instant Wins — Fix What's Broken (Day 1)

**Rationale**: These changes fix bugs in the EXISTING rendering system. They don't add new features — they make what's already there work correctly. No art dependency. Immediate visible improvement.

### 0A: JIGGLY Animation Fixes (~35 minutes)

| # | File:Line | Current | Fix | Impact |
|---|-----------|---------|-----|--------|
| 1 | App.jsx:13116 | `Math.sin(timestamp / 200 + vehicle.id) * 1.5` | `Math.sin(timestamp / 1000 + vehicle.id) * 0.5` | Every car stops vibrating |
| 2 | App.jsx:7635 | `2 + Math.random() * 3` (bubble radius) | Seeded pseudo-random: `2 + ((i * 7919 + Math.floor(ts/500)) % 1000) / 1000 * 3` | Volcanic bubbles stabilize |
| 3 | App.jsx:7683 | `grassY - 10 - Math.random() * 5` | Seeded pseudo-random by blade index | Grass tips stop teleporting |
| 4 | App.jsx:7695 | `3 + Math.random() * 5` (rock radius) | Seeded pseudo-random by rock index | Rocks stop resizing |
| 5 | App.jsx:8954-8955 | Both crack endpoints random | Seeded by crack index + slow time | Cracks stop redrawing |
| 6 | App.jsx:12522 | `Math.random() * 10 + 5` (debris width) | Seeded by debris index | Road debris stops flickering |
| 7 | App.jsx:6359 | `Math.floor(Math.random() * 1000)` (container ID) | Seeded by container index (stable) | Container IDs stop changing |
| 8 | App.jsx:4640,5961 | Walking at `timestamp / 100` (10Hz) | `timestamp / 400` (2.5Hz) | People stop vibrating |
| 9 | App.jsx:6024 | Horse gallop at 10Hz ±3px | `timestamp / 300` ±1px | Horses stop juddering |
| 10 | App.jsx:6039 | Spider legs at 20Hz | `timestamp / 200` (5Hz) | Legs smooth out |
| 11 | App.jsx:14279 | Sparkle alpha 0-1 at 10Hz | Range 0.5-0.85 at `timestamp / 800` | Sparkles stop strobing |
| 12 | App.jsx:14202 | Wisp alpha 0-1 at 5Hz | Range 0.4-0.8 at `timestamp / 1200` | Wisps gentle pulse |
| 13 | App.jsx:6220 | Worker arm swing 10Hz ±5px | `timestamp / 400` ±2px | Arms natural motion |

**Validation**: Run game at each zone, visually confirm all jitter eliminated.

### 0B: Shadow System Upgrade (~1 hour)

The game already uses `ctx.shadowColor/shadowBlur` in 200+ places. This is a **known performance killer** on mobile. Replace ALL instances with pre-baked shadow sprites.

**Implementation**:
```javascript
// At startup: bake a soft ellipse shadow to offscreen canvas
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = 64; shadowCanvas.height = 32;
const sCtx = shadowCanvas.getContext('2d');
const grad = sCtx.createRadialGradient(32, 16, 0, 32, 16, 32);
grad.addColorStop(0, 'rgba(0,0,0,0.4)');
grad.addColorStop(1, 'rgba(0,0,0,0)');
sCtx.fillStyle = grad;
sCtx.fillRect(0, 0, 64, 32);

// In render loop: replace ctx.shadowBlur with drawImage
ctx.drawImage(shadowCanvas, vehicleX - 32, vehicleY + vehicleH - 8, 64, 32);
```

**Why first**: Removes performance-killing `shadowBlur` calls AND adds visible grounding. Double win.

---

## Phase 1: Art Direction Decision (Day 2-3)

**Rationale**: Gemini critique identified this as the fatal flaw — all subsequent work depends on the art style choice. Decide BEFORE writing rendering code.

### The Perspective Question

Three options, each with trade-offs:

| Option | Description | Effort | Result |
|--------|------------|--------|--------|
| **A: Keep side-profile, match player** | Redraw player car as side-profile to match NPCs | LOW (1 asset) | Consistent but less premium |
| **B: 3/4 Oblique (Crossy Road style)** | Redraw ALL vehicles in 3/4 view showing top + side | VERY HIGH (30+ assets) | Best visual result, massive effort |
| **C: Enhanced top-down** | Keep player top-down, improve NPC art quality while keeping side-profile BUT add visual tricks to reduce the clash | MEDIUM | Pragmatic compromise |

**Recommendation: Option C (Enhanced Pragmatic)**

Why: The game is a vertical lane-dodger, not a side-scroller. The player naturally moves UP the screen. The side-profile NPCs work as a stylistic choice IF they're drawn with enough quality, consistent style, and proper shadows/lighting to feel intentional rather than accidental.

**What "Enhanced Pragmatic" means**:
1. Keep player car top-down (it's the best asset in the game)
2. Redraw NPC vehicles in a **consistent, high-quality cartoon style** — same line weight, same shading model, same proportions
3. Add a slight 3/4 tilt to NPC vehicles (show a sliver of roof) to reduce the perspective gap
4. Ground EVERYTHING with shadows, lighting, and environmental integration
5. Make the style gap feel like an intentional "arcade hero vs traffic" design choice

### Art Style Specification

**NPC Vehicles**: "Chunky Vinyl Toy" style
- Rounded corners, slightly oversized wheels
- 2-layer shading: base color + dark multiply overlay for panel gaps/wheel wells
- Glossy highlight sprite on roof/hood using `'screen'` composite
- Consistent outline weight (2px dark stroke)
- Zone-specific paint jobs and accessories

**Environment**: "Illustrated Diorama" style
- Clean geometric shapes with subtle gradients
- Every object has visible volume (not flat)
- Consistent light direction per zone
- Rich, saturated zone-specific color palettes

---

## Phase 2: Road System Overhaul (Day 3-5)

**Rationale**: Roads are the largest visual element on screen (occupying ~60% of visible area). Upgrading them has the highest ROI per pixel.

### 2A: Road Texture Engine

Replace current flat `fillRect` roads with textured surfaces.

**Implementation** (performance-safe):
```javascript
// At zone load: pre-render a 1024x256 road tile to offscreen canvas
const roadTileCanvas = document.createElement('canvas');
roadTileCanvas.width = 1024;
roadTileCanvas.height = 256;
const rCtx = roadTileCanvas.getContext('2d');

// Base asphalt
rCtx.fillStyle = '#212129';
rCtx.fillRect(0, 0, 1024, 256);

// Noise grain (subtle, 8% opacity)
for (let i = 0; i < 2000; i++) {
  const v = 20 + Math.random() * 30;
  rCtx.fillStyle = `rgba(${v},${v},${v},0.08)`;
  rCtx.fillRect(Math.random() * 1024, Math.random() * 256, 2, 2);
}

// Zone-specific decals baked in...
```

At runtime: single `drawImage()` call per road, integer-aligned.

**Performance**: LOW cost. One `drawImage` per road replaces dozens of `fillRect` calls.

### 2B: Zone-Specific Road Treatments

| Zone | Base Color | Decals | Edge Treatment |
|------|-----------|--------|----------------|
| City Lights | Dark charcoal `#212129` | Skid marks, oil stains, manhole covers | Concrete curb with streetlight glow pools |
| Desert | Sandy grey `#8B7D6B` | Sand drift patches, cracked surface | Sand encroachment, faded edges |
| Ice World | Blue-grey `#4A5568` | Ice patches (translucent blue), tire tracks | Snow buildup on shoulders |
| Neon City | Wet black `#0A0A12` | Neon reflections (colored streaks), puddles | Cyan neon edge glow |
| Industrial | Stained grey `#3D3D3D` | Oil stains, tire marks, metal plates | Rusted guardrails |
| Wasteland | Cracked brown `#5D4E37` | Potholes, debris patches, faded markings | Broken barriers |
| Volcanic | Scorched dark `#1A1210` | Heat cracks (orange glow), charred areas | Molten edge glow |
| Coastal | Sun-bleached `#9CA3AF` | Sand patches, faded markings, shells | Beach sand transition |
| Cosmic | Deep purple `#1A0A2E` | Energy veins (glowing lines), star dust | Neon energy borders |
| Enchanted | Mossy stone `#2D3B2D` | Rune patterns, moss, embedded crystals | Glowing mushroom border |

### 2C: Lane Markings Upgrade

Replace uniform white dashes with zone-appropriate markings:
- **Standard zones**: Worn white dashes with variable opacity (some faded, some bright)
- **Neon City**: Glowing cyan/magenta dashes
- **Enchanted**: Luminescent rune symbols instead of dashes
- **Cosmic**: Pulsing energy lines
- **Volcanic**: Partially melted/deformed markings

---

## Phase 3: Parallax Background System (Day 5-8)

**Rationale**: The game already has parallax in Cosmic zone (lines 9574-9610). Extend this to all 10 zones.

### Architecture

```
Layer 0: Sky gradient (CSS background-color, never redrawn)
Layer 1: Far background (10% scroll speed) — distant silhouettes
Layer 2: Mid background (30% scroll speed) — zone scenery  
Layer 3: Game field (100% scroll speed) — roads, vehicles, props
```

**Performance strategy**: 
- Sky = CSS background on canvas element (zero draw cost)
- Layers 1-2 = pre-rendered offscreen canvases, drawn with `drawImage` and scroll offset
- Never exceed 2048x1024px per layer (mobile GPU limit)
- Only redraw layer when scroll offset changes by 1+ pixel

### Per-Zone Background Layers

| Zone | Layer 1 (Far, 10%) | Layer 2 (Mid, 30%) |
|------|--------------------|--------------------|
| City Lights | Distant skyline silhouettes, antenna lights | Mid-rise buildings with lit windows, billboards |
| Desert | Layered sand dune ridgeline | Cacti, rock formations, tents |
| Ice World | Snow-capped mountain range | Pine trees, cabins, frozen lake |
| Neon City | Towering skyscraper silhouettes with neon glow | Holographic billboards, flying traffic lines |
| Industrial | Factory smokestacks, water tower silhouettes | Cranes, conveyor structures, pipe networks |
| Wasteland | Ruined skyline, collapsed buildings | Wrecked vehicles, rubble piles, toxic barrels |
| Volcanic | Volcanic peaks, lava glow on horizon | Rock formations, steam vents, hardened lava |
| Coastal | Ocean horizon with distant sailboats | Palm trees, beach huts, lighthouse |
| Cosmic | Nebula clouds, distant planet | Asteroid field, space station fragment |
| Enchanted | Aurora/northern lights, mountain silhouette | Giant enchanted trees, floating crystals |

### Implementation Pattern (extending existing Cosmic parallax)

The Cosmic zone already uses this pattern at lines 9574-9610:
```javascript
const parallaxSpeed = 1 + layer * 0.5;
```

Generalize to all zones by extracting the parallax renderer and parameterizing per zone.

---

## Phase 4: Environmental Density (Day 8-12)

**Rationale**: The space between roads is often empty flat color. Populate it with zone-specific props.

### 4A: Prop Density Targets

| Zone | Current Between-Road Props | Target Props |
|------|---------------------------|--------------|
| City Lights | Floating mailbox, hydrant | Sidewalks, parked cars, street vendors, trash cans, neon signs |
| Desert | Scattered cacti, rocks | Dense cacti clusters, animal burrows, tire remnants, wind turbine |
| Ice World | Snowmen, icicles | Snow-covered pines, frozen ponds, ski lodge, ice sculptures |
| Neon City | Almost empty | Data terminals, hologram displays, drone ports, neon arches |
| Industrial | Sparse cranes | Pipe networks, storage tanks, conveyor belts, warning signs |
| Wasteland | Warning flags only | Wrecked cars, rubble, toxic barrels, campfire, survivor tent |
| Volcanic | Yellow dots only | Lava pools with crust, steam vents, obsidian formations |
| Coastal | Umbrella, sandcastle | Dense umbrellas, towels, surfboards, palm trees, tide pools |
| Cosmic | Grey asteroids | Satellite dishes, space debris, energy crystals, wormhole |
| Enchanted | Trees, mushrooms (good!) | Add fairy houses, crystal formations, glowing flowers, streams |

### 4B: Prop Rendering Strategy

- Pre-render each prop type to small offscreen canvases at zone load
- Draw with `drawImage` (fastest possible render path)
- Y-sort all props with vehicles for correct depth ordering
- Max 20 visible props between any two roads

---

## Phase 5: Lighting & Atmosphere (Day 12-16)

### 5A: Ambient Zone Lighting

The game already has vignette (line 15673) and atmospheric haze (line 15687). Enhance these:

**Per-zone ambient overlay** (single screen-wide `drawImage`):
```javascript
// Pre-render at zone load
const ambientCanvas = document.createElement('canvas');
// ...render zone-specific gradient
// At frame end:
ctx.globalAlpha = 0.15;
ctx.drawImage(ambientCanvas, 0, 0, canvasW, canvasH);
ctx.globalAlpha = 1.0;
```

| Zone | Ambient Tint | Blend | Opacity |
|------|-------------|-------|---------|
| City Lights | Warm amber center, dark purple edges | source-over | 12% |
| Desert | Hot orange-yellow | source-over | 8% |
| Ice World | Cool blue | source-over | 10% |
| Neon City | Purple-magenta | source-over | 15% |
| Industrial | Brown smog | source-over | 12% |
| Wasteland | Sickly green-yellow | source-over | 10% |
| Volcanic | Deep red-orange | source-over | 18% |
| Coastal | Warm golden | source-over | 6% |
| Cosmic | Deep purple | source-over | 8% |
| Enchanted | Mystical teal-purple | source-over | 12% |

### 5B: Glow Effects (Neon, Fairy, Lava)

**NEVER use `ctx.filter = 'blur()'`** — kills mobile performance.

Instead: pre-bake glow sprites as soft radial gradient circles on offscreen canvas. Draw with `globalCompositeOperation = 'lighter'`:

```javascript
// Pre-bake at startup
const glowSprite = document.createElement('canvas');
glowSprite.width = 128; glowSprite.height = 128;
const gCtx = glowSprite.getContext('2d');
const grad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
grad.addColorStop(0, 'rgba(255,100,255,0.6)');
grad.addColorStop(1, 'rgba(255,100,255,0)');
gCtx.fillStyle = grad;
gCtx.fillRect(0, 0, 128, 128);

// In render loop (batched):
ctx.save();
ctx.globalCompositeOperation = 'lighter';
for (const light of visibleLights) {
  ctx.drawImage(glowSprite, light.x - 64, light.y - 64);
}
ctx.restore();
```

**Performance**: LOW — single state change, batch all glows together.

### 5C: Headlight Cones (Night Levels)

For City Lights and Neon City: vehicles project forward-facing light wedges.
- Draw as path + radial gradient fill
- `globalCompositeOperation = 'screen'` at 20% opacity
- Only render for vehicles currently on screen
- Batch all headlights in one composite mode bracket

---

## Phase 6: Particle System Enhancement (Day 16-18)

The game already has 9 particle types. Enhance density and add missing types.

### 6A: Performance Upgrade — TypedArray Migration

Current: JavaScript objects in array (`backgroundParticlesRef.current`)
Target: Flat TypedArrays for zero-GC particle updates

```javascript
const MAX_BG_PARTICLES = 400;
const pX = new Float32Array(MAX_BG_PARTICLES);
const pY = new Float32Array(MAX_BG_PARTICLES);
const pVX = new Float32Array(MAX_BG_PARTICLES);
const pVY = new Float32Array(MAX_BG_PARTICLES);
const pLife = new Float32Array(MAX_BG_PARTICLES);
const pSize = new Float32Array(MAX_BG_PARTICLES);
const pActive = new Uint8Array(MAX_BG_PARTICLES);
```

This alone doubles the safe particle budget on mobile (from ~200 to ~500).

### 6B: New Zone-Specific Particles

| Zone | Existing | Add |
|------|----------|-----|
| City Lights | distantLight | Manhole steam wisps, drifting paper/trash |
| Desert | dust | Heat shimmer lines (already exists, enhance), tumbleweeds |
| Ice World | snow | Breath puffs from vehicles, ice crystal glints |
| Neon City | rain | Neon spark drips, hologram static |
| Industrial | steam | Welding sparks (near cranes), smoke puffs from stacks |
| Wasteland | (none) | Toxic mist, floating ash, ember specs |
| Volcanic | ash | Lava bubble pops, rising heat distortion |
| Coastal | seafoam | Spray mist, seagull silhouettes, wave foam |
| Cosmic | stardust | Meteor streaks, energy wisps |
| Enchanted | sparkles | Fireflies (with light glow), falling leaves, pollen |

---

## Phase 7: Vehicle Art Polish (Day 18-25)

### 7A: NPC Vehicle Consistency Pass

Rather than complete redesign (which Gemini estimated at 3 vehicles/day = unrealistic), do a **consistency pass**:

1. **Standardize proportions**: All vehicles same wheel size, consistent body-to-wheel ratio
2. **Add shading layer**: Dark multiply overlay for wheel wells, panel gaps, undercarriage
3. **Add highlight layer**: `'screen'` composite white glint on roof/windshield
4. **Consistent outline**: 2px dark stroke on all vehicles
5. **Zone-specific accessories**: Roof racks (desert), snow chains (ice), neon underglow (cyber)

**Implementation**: Keep existing vehicle drawing code but add post-processing passes:
```javascript
// After drawing vehicle body:
// Shadow pass
ctx.globalCompositeOperation = 'multiply';
ctx.fillStyle = 'rgba(0,0,0,0.15)';
ctx.fillRect(vehicleX, vehicleY + vehicleH * 0.6, vehicleW, vehicleH * 0.4);
// Highlight pass
ctx.globalCompositeOperation = 'screen';
ctx.fillStyle = 'rgba(255,255,255,0.12)';
ctx.fillRect(vehicleX + 4, vehicleY + 2, vehicleW * 0.6, vehicleH * 0.25);
ctx.globalCompositeOperation = 'source-over';
```

### 7B: Themed Vehicle Enforcement

Increase themed vehicle spawn rate from ~50% to ~80% in their zones. Reduce generic sedans/bicycles in specialized zones (no bicycles on volcanic highways or cosmic roads).

---

## Phase 8: Animated Terrain & Water (Day 22-25)

### 8A: Lava Flow Animation (Volcanic Zone)

The game already has lava terrain as flat gradient bands. Animate with pre-rendered frame loop:

```javascript
// At zone load: pre-render 12 frames of lava animation
const lavaFrames = [];
for (let f = 0; f < 12; f++) {
  const fc = document.createElement('canvas');
  fc.width = 1024; fc.height = 128;
  const fCtx = fc.getContext('2d');
  // Draw lava with sine-offset horizontal slices unique to this frame
  for (let s = 0; s < 16; s++) {
    const xOff = Math.sin((f / 12) * Math.PI * 2 + s * 0.4) * 6;
    // Draw lava slice...
  }
  lavaFrames.push(fc);
}
// In render loop: cycle through frames
const frameIdx = Math.floor(timestamp / 100) % 12;
ctx.drawImage(lavaFrames[frameIdx], lavaX, lavaY);
```

**Performance**: LOW — single `drawImage` per lava band. Frame generation is startup cost only.

### 8B: Ocean Wave Animation (Coastal Zone)

Same approach — 12-frame pre-rendered wave cycle with foam overlay. Add shoreline gradient transition.

### 8C: Heat Shimmer Enhancement (Desert)

The game already has shimmer (sine-wave distortion). Increase amplitude slightly and add a warm-orange semi-transparent overlay.

---

## Phase 9: Game Feel & Feedback (Day 25-27)

**Added based on Gemini critique — these were missing from the original plan.**

### 9A: Screen Shake Engine

```javascript
let shakeIntensity = 0;
function triggerShake(intensity) { shakeIntensity = intensity; }

// In render loop:
if (shakeIntensity > 0.1) {
  const sx = Math.sin(timestamp * 0.05) * shakeIntensity;
  const sy = Math.cos(timestamp * 0.07) * shakeIntensity;
  ctx.save();
  ctx.translate(sx, sy);
  // ...draw everything...
  ctx.restore();
  shakeIntensity *= 0.85;
}
```

Note: CLAUDE.md says screen shake was disabled. Re-enable with REDUCED intensity (max 3px, rapid decay) that enhances feel without causing nausea.

### 9B: Destruction Debris System

When a car is destroyed, emit 4-6 chunky debris particles (wheel, bumper, glass shard) that arc and bounce using basic physics:
- Gravity: `vy += 0.3`
- Bounce: `vy *= -0.5` when `y > groundY`
- Rotation: each piece rotates as it flies
- Fade after 1.5 seconds

### 9C: Hit Flash

1-frame white overlay on damaged vehicle using `globalCompositeOperation = 'source-atop'`.

---

## Performance Budget & Mobile Safety

### DPR Cap
```javascript
const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
```
Cap at 2.0 to protect GPU fill-rate on 3x Retina devices.

### Memory Budget
- Max offscreen canvases per zone: 8 (road tile + 2 parallax + shadow + 3 glow sprites + ambient overlay)
- Destroy previous zone's offscreen canvases on zone transition
- Max texture size: 2048x1024px per canvas
- Total canvas memory budget: ~32MB (safe for iOS Safari)

### Frame Time Budget (16.67ms for 60fps)

| System | Budget | Technique |
|--------|--------|-----------|
| Clear + sky | 0.5ms | `fillRect` or skip (CSS bg) |
| Parallax layers (2) | 1.0ms | `drawImage` × 2 |
| Road rendering (4 roads) | 1.5ms | Pre-baked tiles via `drawImage` |
| Props between roads | 1.0ms | Pre-baked sprite `drawImage` |
| Vehicle shadows (20) | 0.5ms | Pre-baked shadow `drawImage` |
| Vehicles (20) | 2.0ms | Existing draw code + overlay passes |
| Particles (400) | 1.5ms | TypedArray + sprite atlas |
| Lighting/glow | 1.0ms | Pre-baked sprites + `'lighter'` batch |
| Post-processing | 0.5ms | Vignette + ambient overlay |
| Player + UI | 1.0ms | Existing code |
| **Total** | **10.5ms** | **6ms headroom** |

### Performance Testing Gates

Before merging each phase, validate:
1. 60fps sustained on iPhone SE (lowest-end target)
2. No GC pauses > 2ms (check DevTools Performance tab)
3. Canvas memory < 32MB total (check Safari Memory Inspector)
4. No `ctx.filter`, `ctx.shadowBlur`, or `getImageData` in render loop

---

## Implementation Timeline (Realistic)

| Phase | Days | Depends On | Deliverable |
|-------|------|-----------|-------------|
| 0: Instant Wins | 1 | Nothing | All jitter eliminated, shadows upgraded |
| 1: Art Direction | 2 | Nothing | Style guide document, approved by Arthur |
| 2: Road System | 3 | Phase 1 | 10 zone road textures, decals, markings |
| 3: Parallax Backgrounds | 4 | Phase 1 | 20 background layers (2 per zone) |
| 4: Environmental Density | 4 | Phases 2-3 | 10+ props per zone between roads |
| 5: Lighting & Atmosphere | 4 | Phases 2-4 | Ambient overlays, glow system, headlights |
| 6: Particle Enhancement | 3 | Phase 5 | TypedArray migration, 10 new particle profiles |
| 7: Vehicle Polish | 7 | Phase 1 | Consistent shading, themed accessories |
| 8: Animated Terrain | 3 | Phase 2 | Lava, water, shimmer animations |
| 9: Game Feel | 2 | Phases 5-7 | Screen shake, debris, hit flash |

**Total: ~33 working days for one developer**
**Critical path: Phases 0 → 1 → 2 → 3 → 4 → 5 (18 days to core visual overhaul)**

---

## Validation Strategy

### Per-Phase Validation
After each phase, capture screenshots of all 50 levels and run Gemini multimodal analysis to compare before/after scores.

### Target Scores

| Category | Current Avg | Phase 0 Target | Phase 5 Target | Final Target |
|----------|-------------|----------------|----------------|--------------|
| Sky/Background | 3.3 | 3.3 | 6.0 | 7.0 |
| Terrain/Scenery | 2.3 | 2.3 | 5.0 | 6.5 |
| Roads | 2.6 | 2.6 | 6.5 | 7.5 |
| Vehicles | 3.0 | 3.0 | 3.5 | 5.5 |
| Player | 4.1 | 4.1 | 4.5 | 5.0 |
| Env Details | 2.2 | 2.5 | 5.5 | 7.0 |
| Composition | 2.7 | 3.0 | 5.5 | 6.5 |
| **Overall** | **2.2** | **2.8** | **5.2** | **6.4** |

### A/B Screenshot Comparison

For each phase, compare the same 10 representative levels (L03, L08, L13, L18, L23, L28, L33, L38, L43, L48) before and after.

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Mobile performance drop | HIGH | CRITICAL | Performance gate per phase; DPR cap; no ctx.filter |
| iOS Safari canvas memory crash | MEDIUM | HIGH | Destroy offscreen canvases on zone change; stay under 32MB |
| Art style still feels inconsistent | MEDIUM | HIGH | Phase 1 style guide; validate with Gemini after Phase 7 |
| Scope creep to WebGL/3D | LOW | HIGH | Hard constraint: Canvas 2D only |
| Player nostalgia for old style | LOW | MEDIUM | Preview before deploy (Arthur's policy); A/B with users |

---

## What This Plan Does NOT Include

1. **Full vehicle perspective redesign** — deferred to v3.0 if warranted by player feedback
2. **Multi-canvas architecture** — would improve perf but requires deep refactor of 19,500-line monolith
3. **WebGL migration** — out of scope per constraint
4. **UI/HUD overhaul** — important but separate initiative
5. **Sound design** — visual-only scope

---

*Designed by: Claude (Opus) + Gemini 3.5 Flash (Art Direction) + Gemini 3.5 Flash (Technical Feasibility) + Gemini 3.5 Flash (Plan Critique)*
*Total multi-LLM analysis: 15 Gemini calls + 10 background agents + 2 code exploration agents*
