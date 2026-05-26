# Master Execution Plan — Realism Upgrade

**Status**: Triple-validated by Opus + Gemini 3.5 Flash + Gemini 3.1 Pro Preview, ready for execution.
**Target**: 2.2/10 → 6.5/10 realism, maintain 60fps on mobile.
**Codebase**: `src/App.jsx` (19,992 lines), version 2.0.3, React + Canvas 2D.

---

## Execution Sequence

1. **A0**: Architectural foundations (perfMon, asset cache, feature flags, helpers)
2. **0**: JIGGLY fixes (13 lines) + shadowBlur replacement (~100 sites)
3. **1**: Hybrid art direction — top-6 vehicle redraw
4. **2**: Core render pipeline + vehicle pre-bake + road tile system
5. **3**: Environmental density (per-zone props)
6. **4**: TypedArray particle migration
7. **5**: Parallax + lighting (per-zone)
8. **6**: Game feel (shake, debris, flash)

Each phase: implement → preview screenshot → validate with Gemini 3.1 Pro → fix issues → mark complete → next.

---

## Phase A0: Architectural Foundations

### A0.1 — Performance monitor

Add to App.jsx near the top (after imports, before component):

```javascript
// === Performance Monitor ===
if (typeof window !== 'undefined' && !window.__perfMonitor) {
  const frameLog = new Float32Array(120); // 2 seconds @ 60fps
  let frameIdx = 0;
  let lastTime = performance.now();
  window.__perfMonitor = {
    log() {
      const now = performance.now();
      frameLog[frameIdx] = now - lastTime;
      lastTime = now;
      frameIdx = (frameIdx + 1) % 120;
    },
    stats() {
      const sorted = Array.from(frameLog).filter(v => v > 0).sort((a, b) => a - b);
      const p50 = sorted[Math.floor(sorted.length * 0.5)] || 0;
      const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;
      const avg = sorted.reduce((s, v) => s + v, 0) / sorted.length || 0;
      return { p50: p50.toFixed(2), p99: p99.toFixed(2), avg: avg.toFixed(2), fps: (1000 / avg).toFixed(1) };
    }
  };
}
```

Call `window.__perfMonitor.log()` at top of every animation frame.

### A0.2 — Feature flag system

```javascript
// === Visual mode feature flag ===
const getVisualMode = () => {
  if (typeof window === 'undefined') return 'enhanced';
  return localStorage.getItem('cd_visual_mode') || 'enhanced';
};
window.__cdSetVisualMode = (mode) => {
  localStorage.setItem('cd_visual_mode', mode);
  location.reload();
};
```

### A0.3 — Pre-baked sprite cache

Module-level singleton at top of file:

```javascript
// === Pre-baked sprite cache ===
const SpriteCache = {
  shadow: null,           // ImageBitmap - generic drop shadow
  shadowColored: {},      // { color: ImageBitmap } - for neon zones
  glowSprites: {},        // { color: ImageBitmap } - for glow effects
  roadTiles: {},          // { zoneType: ImageBitmap } - per-zone road
  parallaxFar: {},        // { zoneType: ImageBitmap }
  parallaxMid: {},        // { zoneType: ImageBitmap }
  propAtlas: {},          // { zoneType: ImageBitmap }
  ambientOverlay: {},     // { zoneType: ImageBitmap }
  ready: false,
};

async function bakeShadowSprite() {
  const c = document.createElement('canvas');
  c.width = 80; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(40, 16, 0, 40, 16, 38);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.25)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 80, 32);
  return createImageBitmap(c);
}

async function bakeGlowSprite(color) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color.replace(')', ',0.7)').replace('rgb', 'rgba'));
  g.addColorStop(0.5, color.replace(')', ',0.3)').replace('rgb', 'rgba'));
  g.addColorStop(1, color.replace(')', ',0)').replace('rgb', 'rgba'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return createImageBitmap(c);
}

async function initSpriteCache() {
  if (SpriteCache.ready) return;
  SpriteCache.shadow = await bakeShadowSprite();
  // Glow sprites for common colors
  const glowColors = {
    white: 'rgb(255,255,255)',
    yellow: 'rgb(255,220,120)',
    red: 'rgb(255,80,80)',
    cyan: 'rgb(100,220,255)',
    magenta: 'rgb(255,100,220)',
    green: 'rgb(120,255,180)',
    orange: 'rgb(255,150,80)',
  };
  for (const [name, color] of Object.entries(glowColors)) {
    SpriteCache.glowSprites[name] = await bakeGlowSprite(color);
  }
  SpriteCache.ready = true;
  console.log('[SpriteCache] Ready');
}

// Call initSpriteCache() on first GameCanvas mount via useEffect
```

### A0.4 — Drop shadow helper

```javascript
// Draw shadow under any object. shadowOffsetY is positive (down).
function drawShadow(ctx, x, y, width, scale = 1.0, alpha = 1.0) {
  if (!SpriteCache.shadow) return;
  const w = width * scale;
  const h = w * 0.3; // shadow aspect ratio
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(SpriteCache.shadow, (x - w/2) | 0, (y - h/2) | 0, w | 0, h | 0);
  ctx.restore();
}
```

### A0.5 — Coordinate flooring helper

Reference: just use `| 0` bitwise floor in drawImage destination coords. No wrapper needed — too perf-critical to abstract.

**Validation**: Open app, run `window.__perfMonitor.stats()` in console after 5s of gameplay. Should report fps near 60 and p99 < 18ms.

---

## Phase 0: Bug Fixes (Always On)

### 0A — JIGGLY animation fixes (13 line changes)

All changes are surgical. Each line replaced with deterministic equivalent.

| # | Line | Element | Current | Fix |
|---|------|---------|---------|-----|
| 1 | 6359 | Container label | `${Math.floor(Math.random() * 1000)}` | `${(stack * 731 + c * 47) % 1000}` |
| 2 | 7635 | Volcanic bubble | `2 + Math.random() * 3` | `2 + ((bubbleX * 7919) % 100) / 100 * 3` |
| 3 | 7683 | Grass blade tip | `grassY - 10 - Math.random() * 5` | `grassY - 10 - ((b * 6151) % 100) / 100 * 5` |
| 4 | 7695 | Volcanic rock | `3 + Math.random() * 5` | `3 + ((rockX * 5419) % 100) / 100 * 5` |
| 5 | 8954 | Crack X1 | `ctx.moveTo(Math.random() * width, road.y);` | `ctx.moveTo(((i * 8191 + Math.floor(timestamp/2000)) % 1000)/1000 * width, road.y);` |
| 6 | 8955 | Crack X2 | `ctx.lineTo(Math.random() * width, road.y + road.height);` | `ctx.lineTo(((i * 8191 + 4099 + Math.floor(timestamp/2000)) % 1000)/1000 * width, road.y + road.height);` |
| 7 | 12522 | Road debris | `ctx.fillRect(x, y, Math.random() * 10 + 5, 2);` | `ctx.fillRect(x, y, ((x*7919)%100)/100 * 10 + 5, 2);` |
| 8 | 13116 | Vehicle suspension | `Math.sin(timestamp / 200 + vehicle.id) * 1.5` | `Math.sin(timestamp / 1000 + vehicle.id) * 0.5` |
| 9 | 4640 | Crowd walking | `Math.sin(timestamp / 100 + p)` | `Math.sin(timestamp / 400 + p)` |
| 10 | 5961 | Worker walking | `Math.sin(timestamp / 100 + w)` | `Math.sin(timestamp / 400 + w)` |
| 11 | 6024 | Horse gallop | `Math.sin(timestamp / 100 + c) * 3` | `Math.sin(timestamp / 300 + c) * 1` |
| 12 | 6039 | Spider leg | `Math.sin(timestamp / 50 + leg * Math.PI / 2) * 5` | `Math.sin(timestamp / 200 + leg * Math.PI / 2) * 2` |
| 13 | 6220 | Worker arm | `Math.sin(timestamp / 100) * 5` | `Math.sin(timestamp / 400) * 2` |
| 14 | 14202 | Wisp alpha | `Math.sin(timestamp / 200 + ws * 2) * 0.5 + 0.5` | `Math.sin(timestamp / 1200 + ws * 2) * 0.2 + 0.6` |
| 15 | 14279 | Sparkle alpha | `Math.sin(timestamp / 100 + st) * 0.5 + 0.5` | `Math.sin(timestamp / 800 + st) * 0.175 + 0.675` |

(14 line changes — turned out to be 15 because crack has two endpoints.)

### 0B — shadowBlur replacement strategy

**Pattern**: Find `ctx.shadowBlur = X` and `ctx.shadowColor = ...`. Most appear in `before/after` pairs:
```javascript
ctx.shadowBlur = 10; ctx.shadowColor = 'red';
ctx.fillRect(...);
ctx.shadowBlur = 0;
```

**Replacement**: Remove the shadowBlur lines entirely (they're decorative — the `fillRect`/`arc` still draws). For elements where the glow is essential (neon signs, fairy lights), batch-render with `globalCompositeOperation = 'lighter'` and a pre-baked glow sprite.

**Strategy**: Three categories:

1. **Drop**: shadowBlur on regular UI text / minor elements — just delete the 2 lines. Visual loss minimal.
2. **Replace with shadow sprite**: under-vehicle shadows — use `drawShadow(...)`.
3. **Replace with glow sprite**: emissive elements (neon signs, headlights) — use glow sprite with `'lighter'` blend.

I'll do this with a careful sed-based approach that removes shadowBlur lines (they're performance killers) and adds back glow where visually needed.

**Validation**: P99 frame time should drop by 2-4ms. No visible artifacts.

---

## Phase 1: Hybrid Vehicle Redraw

### Decision

Redraw 6 most-common vehicles as 3/4 view (showing top + side). Keep specialized/themed vehicles in current side-profile. Per Gemini 3.1 Pro: pre-bake the multi-pass blending at LOAD time, render only `source-over` at runtime.

### Vehicles to redraw

1. **Standard sedan** (`drawNPCVehicle` default type) — appears 50/50 levels
2. **Bus** (longer body, more wheels)
3. **Truck** (cab + container)
4. **Bicycle** (critical for readability — negative point trigger)
5. **Police car** (sedan + lights)
6. **Ambulance** (truck + red cross)

### Implementation strategy

The existing vehicle drawing in App.jsx (lines ~12868-14845) uses canvas primitives drawn in side-profile. For each of the 6 vehicles:

1. Create a new draw function `drawVehicleTopdown_<type>(ctx, x, y, width, color, options)`
2. Draw in 3/4 perspective showing:
   - Roof (top) as a darker color
   - Front windshield wedge
   - Side panels with shading gradient
   - Wheels visible at corners (not full circles — partial visibility)
3. Pre-bake to ImageBitmap on first use, cache by `${type}_${color}_${width}`
4. Runtime: single `ctx.drawImage(cachedBitmap, x, y)`

### Validation

Compare screenshots before/after with Gemini 3.1 Pro. Goal: "sliding sideways" perception eliminated for these 6 vehicle types.

---

## Phase 2: Render Pipeline + Pre-Bake

### 2A — Vehicle pre-bake (eliminates Y-sort + blend trap)

Per Gemini 3.1 Pro: NEVER apply `multiply`/`screen` blend during runtime Y-sort. Instead:

1. At first render of each vehicle type+color combo, render to offscreen canvas with all blend passes applied
2. Convert offscreen canvas to ImageBitmap
3. Cache in `Map<string, ImageBitmap>`
4. Runtime: single `drawImage` per vehicle, all source-over

### 2B — Road tile baking

10 zones × 1 baked tile each at 1024×256:

```javascript
async function bakeRoadTile(zoneType) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  const config = ROAD_CONFIGS[zoneType]; // base color, decals
  
  // Base
  ctx.fillStyle = config.baseColor;
  ctx.fillRect(0, 0, 1024, 256);
  
  // Noise grain
  for (let i = 0; i < 2000; i++) {
    const v = config.grainBase + Math.random() * 30;
    ctx.fillStyle = `rgba(${v},${v},${v},0.08)`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 256, 2, 2);
  }
  
  // Zone-specific decals
  config.decals(ctx);
  
  return createImageBitmap(c);
}
```

`ROAD_CONFIGS` maps each zoneType to colors and decal functions.

### 2C — Road rendering replacement

Current (line ~12500): multiple fillRect calls per road. Replace with:

```javascript
const roadTile = SpriteCache.roadTiles[zoneType];
if (roadTile && visualMode === 'enhanced') {
  ctx.drawImage(roadTile, 0, road.y | 0, cssCanvasWidth, road.height | 0);
} else {
  // Existing fallback
  ctx.fillStyle = '#212129';
  ctx.fillRect(0, road.y, cssCanvasWidth, road.height);
}
// Lane markings drawn on top (existing code)
```

### Validation

P99 frame time stable or improved. Each zone has visually distinct road.

---

## Phase 3: Environmental Density

10 zones, each gets a prop atlas (single ImageBitmap, ~1024×512) with 8-15 prop variants.

### Per-zone prop atlas

```javascript
const PROP_CONFIGS = {
  cityLights: { 
    props: ['streetlight', 'sidewalk', 'trashcan', 'mailbox', 'firehydrant', 'newsstand'],
    spawnDensity: 0.6 
  },
  desert: { 
    props: ['cactus_small', 'cactus_large', 'rock_round', 'rock_pointed', 'tent', 'tumbleweed', 'oasis_palm'],
    spawnDensity: 0.5
  },
  // ... etc for all 10 zones
};
```

Props rendered Y-sorted with vehicles via single draw queue. All `source-over`.

### Validation

Each zone visually distinct, populated, no empty voids. P99 stable.

---

## Phase 4: TypedArray Particle Migration

### Current state

`backgroundParticlesRef.current` is array of JS objects (each particle = object with x, y, vx, vy, color, life, etc.). GC pressure from object churn.

### Migration

Flat typed arrays:

```javascript
const MAX_BG_PARTICLES = 500;
const pState = {
  x: new Float32Array(MAX_BG_PARTICLES),
  y: new Float32Array(MAX_BG_PARTICLES),
  vx: new Float32Array(MAX_BG_PARTICLES),
  vy: new Float32Array(MAX_BG_PARTICLES),
  life: new Float32Array(MAX_BG_PARTICLES),
  initialLife: new Float32Array(MAX_BG_PARTICLES),
  size: new Float32Array(MAX_BG_PARTICLES),
  colorIdx: new Uint8Array(MAX_BG_PARTICLES),  // index into color palette
  typeIdx: new Uint8Array(MAX_BG_PARTICLES),   // index into type palette
  active: new Uint8Array(MAX_BG_PARTICLES),
  nextFree: 0,
};
const PARTICLE_COLORS = ['rgba(255,255,255,1)', 'rgba(255,220,120,1)', ...];
const PARTICLE_TYPES = ['snow', 'rain', 'dust', 'steam', 'distantLight', 'ash', 'seafoam', 'stardust', 'sparkles', 'firefly', 'ember', 'leaf'];
```

### Validation

500 active particles + 30 vehicles at 60fps on dev machine. No GC pauses > 2ms.

---

## Phase 5: Parallax + Lighting

### 5A — Parallax (2 layers per zone)

Pre-render at zone load. 768×432 (reduced res, upscaled at render).

```javascript
async function bakeParallax(zoneType, layer) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 432;
  // Layer-specific drawing based on PARALLAX_CONFIGS[zoneType][layer]
  return createImageBitmap(c);
}
```

Runtime:
```javascript
const scrollFar = (timestamp * 0.005) % 768;
ctx.drawImage(SpriteCache.parallaxFar[zoneType], -scrollFar, 0, cssCanvasWidth, parallaxHeight);
ctx.drawImage(SpriteCache.parallaxFar[zoneType], cssCanvasWidth - scrollFar, 0, cssCanvasWidth, parallaxHeight);
// Similar for mid layer with faster scroll
```

### 5B — Ambient overlay per zone

Pre-baked screen-wide overlay. Single drawImage at frame end.

### 5C — Glow effects (batched)

```javascript
const glows = []; // populated during scene draw
// At end of frame:
ctx.save();
ctx.globalCompositeOperation = 'lighter';
for (const g of glows) {
  ctx.globalAlpha = g.alpha;
  ctx.drawImage(SpriteCache.glowSprites[g.color], (g.x - 64) | 0, (g.y - 64) | 0);
}
ctx.restore();
glows.length = 0;
```

### 5D — Headlight cones (night levels)

Pre-baked cone sprite. Used in cityLights and neonCity zones.

### Validation

Visual quality leap. P99 < 18ms.

---

## Phase 6: Game Feel

### 6A — Screen shake

```javascript
let shakeIntensity = 0;
window.__cdShake = (intensity) => { shakeIntensity = Math.min(3, intensity); };
// In render loop:
if (shakeIntensity > 0.1) {
  const sx = (Math.sin(timestamp * 0.07) * shakeIntensity) | 0;
  const sy = (Math.cos(timestamp * 0.09) * shakeIntensity) | 0;
  ctx.save();
  ctx.translate(sx, sy);
}
// ... existing render ...
if (shakeIntensity > 0.1) {
  ctx.restore();
  shakeIntensity *= 0.82;
}
```

Call `window.__cdShake(2)` on car destruction.

### 6B — Debris on destruction

```javascript
// On car destruction, spawn 4-6 debris in particle pool (typed-array based)
// Each debris: simple physics (gravity, ground bounce, rotation, fade)
```

### 6C — Hit flash

```javascript
// Track vehicle.hitFlashTime; on damage set to timestamp.
// While timestamp - hitFlashTime < 50ms, overlay white at 60% alpha source-over.
```

---

## Validation Strategy Per Phase

For each phase:
1. Make code changes
2. Verify build doesn't break (`npm run build` succeeds)
3. Open preview, capture screenshots from 3 representative levels (L01, L18, L33)
4. Send to Gemini 3.1 Pro Preview with comparison prompt
5. Check P99 frame time via `window.__perfMonitor.stats()` (target < 18ms)
6. Mark phase complete only after all 3 validations pass

---

## Risk Mitigations

- **Feature flag**: Every Phase 2+ change wrapped in `if (visualMode === 'enhanced')`. Set `cd_visual_mode='classic'` in localStorage to disable everything.
- **No commits during execution**: All work in working tree until phases complete and user approves.
- **No production deploy**: All work stays local. User triggers preview/deploy themselves.

---

## Definition of Done

- All 18 tasks marked completed
- All 7 phase validations passed by Gemini 3.1 Pro
- P99 frame time < 18ms in `window.__perfMonitor.stats()`
- Final screenshots show realism improvement vs original baseline
- `MASTER-EXECUTION-PLAN.md` (this doc) updated with actual outcomes per phase

---

## Gemini 3.1 Pro Implementation-Level Validation Corrections

Round 4 validation caught 10 code-level issues. Applied during execution:

1. **Seeded random**: Use 2+ inputs (id + position) to avoid vertical banding. Pattern: `((id * 7919) ^ (y * 2749)) % 1000 / 1000`.
2. **shadowBlur dropping**: For each callsite, check if the underlying `fillStyle` is transparent. If so, the shadowBlur IS the rendering — replace with glow sprite, don't drop.
3. **ImageBitmap.close()**: Call `.close()` when replacing or discarding bitmaps to prevent VRAM leak.
4. **Cache key quantization**: `Math.round(width / 4) * 4` for cache keys to prevent explosion.
5. **Ring buffer size**: 1024 samples (~17 seconds) for stable P99, not 120.
6. **Pre-bake timing**: Render `'Loading...'` text until `SpriteCache.ready === true`.
7. **Zone memory**: Bake current + next zone only. `.close()` previous zone's bitmaps on transition.
8. **Parallax seam**: `tileWidth = layer.width * (cssCanvasWidth / layer.width)` or use modulo on drawn width.
9. **Glow batching**: Inline-flush glows when Y-depth context changes, not deferred to end-of-frame.
10. **Feature flag integrity**: Phase 0 wraps changes in `if (visualMode === 'enhanced') { new } else { old }` to preserve classic mode.
