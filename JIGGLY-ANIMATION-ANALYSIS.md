# JIGGLY Animation Analysis — Car Destroyer

**Date**: 2026-05-26  
**Method**: Source-code extraction of all 417 `sin/cos` animations + 154 `Math.random()` render calls  
**Canvas note**: `desynchronized: true` prevents JavaScript pixel readback between frames, so analysis is code-based, not pixel-based.

---

## Executive Summary

The game has **5 root causes** of JIGGLY animations, ranked by visual impact:

| # | Root Cause | Instances | Severity | Fix Difficulty |
|---|-----------|-----------|----------|----------------|
| 1 | `Math.random()` in render loop | 10+ | **CRITICAL** | Medium |
| 2 | Vehicle suspension at 5 Hz | Every car | **HIGH** | Easy |
| 3 | Fast oscillation (≥10 Hz) | 20 | **HIGH** | Easy |
| 4 | globalAlpha flicker | 20 | **MEDIUM** | Easy |
| 5 | Ultra-fast dash animation | 2 | **LOW** | Easy |

---

## Root Cause 1: Math.random() in Render Loop (CRITICAL)

**The problem**: `Math.random()` called during `requestAnimationFrame` returns a different value every frame. Elements drawn with random positions/sizes visibly jump 60 times per second — the worst possible jitter.

**Affected elements**:

| Line | Zone | Element | What's random | Visual impact |
|------|------|---------|--------------|---------------|
| 7635 | Volcanic | Bubbles | `2 + Math.random() * 3` (radius) | Bubbles resize every frame |
| 7683 | Volcanic | Grass blades | `grassY - 10 - Math.random() * 5` (tip Y) | Grass tips teleport each frame |
| 7695 | Volcanic | Rocks | `3 + Math.random() * 5` (radius) | Rocks change size each frame |
| 8954-8955 | Enchanted | Road cracks | Both X endpoints random | Entire crack pattern redraws each frame |
| 9197 | Enchanted | Particles | `3 + Math.random() * 4` (radius) | Particles resize each frame |
| 10537 | Coastal | Splash particles | `Math.random() * 2 + 1` (radius) | Splashes jitter each frame |
| 12522 | All zones | Road debris | `Math.random() * 10 + 5` (width) | Debris flickers on every road |
| 15502 | Enchanted | Sparks | `1 + Math.random()` (radius) | Sparks pulsate chaotically |
| 6359 | Industrial | Container labels | `Math.floor(Math.random() * 1000)` (text) | Container IDs change every frame |

**Fix pattern**: Replace `Math.random()` with a deterministic pseudo-random seeded by element index + a slow time component:
```javascript
// Before (jittery):
ctx.arc(x, y, 2 + Math.random() * 3, 0, Math.PI * 2);

// After (stable):
const seed = (elementIndex * 7919 + Math.floor(timestamp / 500)) % 1000;
ctx.arc(x, y, 2 + (seed / 1000) * 3, 0, Math.PI * 2);
```

---

## Root Cause 2: Vehicle Suspension at 5 Hz (HIGH)

**The problem**: Every vehicle on screen bounces at 5 full cycles per second with ±1.5px amplitude. This is the most visible jitter because it affects the largest, most attention-grabbing elements (cars/trucks).

**Location**: `App.jsx:13116`
```javascript
const suspensionOffset = Math.sin(timestamp / 200 + vehicle.id) * 1.5;
ctx.translate(-vehicleCenterX, -vehicleCenterY + suspensionOffset);
```

**Why it's too fast**: Real vehicle suspension bounces at 1-2 Hz. At 5 Hz, every car on screen visibly vibrates, creating a "jello" effect. The phase offset (`+ vehicle.id`) means adjacent vehicles bounce out of sync, amplifying the visual chaos.

**Additional suspension jitter**:
| Line | Element | Frequency | Amplitude |
|------|---------|-----------|-----------|
| 13116 | All vehicles | 5 Hz | ±1.5px |
| 6072 | Vintage trucks (Industrial) | 6.7 Hz | ±2px |
| 5976 | Horse carriages (Industrial) | 5 Hz | ±3px |

**Fix**: Slow to 1 Hz, reduce amplitude to ±0.5px:
```javascript
const suspensionOffset = Math.sin(timestamp / 1000 + vehicle.id) * 0.5;
```

---

## Root Cause 3: Fast Oscillation Frequencies ≥10 Hz (HIGH)

**The problem**: 20 animations run at `timestamp / 100` (10 Hz = 10 full sine cycles per second). At 60fps, this means each cycle is only 6 frames — too fast for smooth motion, creating a "vibrating" look.

### 20 Hz animations (timestamp / 50) — 2 instances

| Line | Element | Expression | Impact |
|------|---------|-----------|--------|
| 6039 | Spider legs (Wasteland) | `Math.sin(timestamp / 50 + leg * π/2) * 5` | Legs blur into vibration |
| 5207 | Data stream dash offset | `lineDashOffset = -timestamp / 50` | Road markings race past |

### 10 Hz animations (timestamp / 100) — 20 instances

| Line | Zone | Element | Amplitude | Assessment |
|------|------|---------|-----------|------------|
| 4640 | Neon City | Crowd walking | ±1 (normalized) | Walk cycle too fast — people look like they're vibrating |
| 5961 | Industrial | Worker walking | ±1 (normalized) | Same — vibrating workers |
| 6024 | Industrial | Horse gallop | ±3px | Horses judder violently |
| 6220 | Industrial | Worker arm swing | ±5px | Arms flail wildly |
| 8319, 8510, 9351, 10439, 14161 | Multiple | Wing flaps | ±0.3 rad | Acceptable for hummingbirds, too fast for large birds |
| 1624, 3537, 3854, 13228 | Multiple | Flashing lights | Binary on/off | Acceptable for emergency lights |
| 2880 | Desert | Campfire flames | ±5px height | Flames vibrate instead of flickering naturally |
| 14279 | Enchanted | Sparkle alpha | 0-1 range | Sparkles strobe rapidly |
| 14876 | Enchanted | Shimmer wave | ±3px | Shimmer too fast |

### 6.7 Hz animations (timestamp / 150) — 6 instances

| Line | Element | Amplitude | Issue |
|------|---------|-----------|-------|
| 6072 | Vintage truck suspension | ±2px | Trucks bounce like they're on springs |
| 8218 | Volcanic flames | ±10px height | Flame height oscillates visibly |
| 8413 | Animal hopping | varies | Acceptable for small creatures |
| 14021 | Light flashing | binary | Fast but acceptable |
| 14820 | Pulse alpha | 0.1-0.7 | Noticeable pulse |

**Fix pattern**: Divide frequency by 3-5x for natural motion:
```javascript
// Walking: timestamp/100 → timestamp/400 (2.5 Hz, natural stride)
// Flames: timestamp/100 → timestamp/300 (3.3 Hz, natural flicker)
// Wings: timestamp/100 → timestamp/200 (5 Hz, OK for small birds)
```

---

## Root Cause 4: globalAlpha Oscillation (MEDIUM)

**The problem**: 20 elements have `globalAlpha = base ± Math.sin(...)` making them visibly flicker in/out. Worst offenders have large alpha ranges at fast frequencies.

### Worst alpha flicker

| Line | Zone | Element | Frequency | Alpha range | Severity |
|------|------|---------|-----------|-------------|----------|
| 14279 | Enchanted | Sparkles | 10 Hz | 0.0–1.0 | CRITICAL — full strobe |
| 14202 | Enchanted | Wisps | 5 Hz | 0.0–1.0 | HIGH — full strobe |
| 5731 | Industrial | Traffic lights | 3.3 Hz | 0.3 / 0.9 step | HIGH — abrupt snap |
| 4633 | Neon City | Cyber implants | 5 Hz | 0.6–1.0 | MEDIUM — noticeable |
| 6787 | Industrial | AI elements | 5 Hz | 0.6–1.0 | MEDIUM |
| 14305 | Enchanted | Sprites | 3.3 Hz | 0.3–0.9 | MEDIUM |

### Acceptable alpha oscillation

| Line | Zone | Element | Frequency | Alpha range |
|------|------|---------|-----------|-------------|
| 2951 | Desert | Atmospheric | 1 Hz | 0.6–1.0 |
| 4146 | Neon City | Corporate logos | 0.5 Hz | 0.3–0.5 |
| 4860 | Neon City | Holo displays | 1 Hz | 0.2–0.6 |
| 5876 | Industrial | Smoke | 2 Hz | 0.1–0.5 |

**Fix**: Reduce range and slow frequency:
```javascript
// Before (strobing):
ctx.globalAlpha = Math.sin(timestamp / 100 + st) * 0.5 + 0.5; // 0-1 at 10Hz

// After (gentle pulse):
ctx.globalAlpha = Math.sin(timestamp / 800 + st) * 0.15 + 0.7; // 0.55-0.85 at 1.25Hz
```

---

## Root Cause 5: Ultra-fast Dash Animation (LOW)

Two `lineDashOffset` animations move road markings/data streams at extreme speed:

| Line | Element | Speed | Issue |
|------|---------|-------|-------|
| 4094 | Flying vehicle lanes (Neon City) | `timestamp / 100` | Dashes race at 10 Hz |
| 5207 | Data streams (Neon City L20) | `-timestamp / 50` | Dashes at 20 Hz |

These create a blur effect rather than smooth motion. Fix by slowing 3-5x.

---

## Animation Frequency Distribution (all 417 sin/cos calls)

| Frequency (Hz) | Divisor | Count | Assessment |
|----------------|---------|-------|------------|
| 20 | /50 | 2 | **Too fast** — reduce to ≤5 Hz |
| 10 | /100 | 20 | **Too fast** for most uses — reduce non-light elements |
| 6.7 | /150 | 6 | **Borderline** — acceptable for small elements only |
| 5 | /200 | 27 | **Borderline** — acceptable for subtle effects, too fast for large elements |
| 3.3 | /300 | 20 | **OK** for decorative elements |
| 2.5 | /400 | 6 | **Good** — natural walking/swaying speed |
| 2 | /500 | 38 | **Good** — natural ambient motion |
| 1.25 | /800 | 12 | **Excellent** — smooth, subtle |
| 1 | /1000 | 40 | **Excellent** — ambient breathing |
| 0.5 | /2000 | 18 | **Excellent** — very subtle |
| 0.33 | /3000 | 7 | **Excellent** — barely perceptible |

**Recommendation**: Target ≤3 Hz for large/attention-drawing elements, ≤5 Hz for small decorative elements. Only emergency/strobe lights should exceed 5 Hz.

---

## Priority Fix Order

### Tier 0 — Immediate (biggest visual improvement, easiest fixes)
1. **Replace all `Math.random()` in render loop** with seeded pseudo-random (~10 locations)
2. **Slow vehicle suspension** from 5 Hz to 1 Hz, reduce amplitude from ±1.5px to ±0.5px (1 line change)
3. **Slow walking animations** from 10 Hz to 2.5 Hz (4 locations)

### Tier 1 — High impact
4. **Reduce alpha oscillation ranges** for sparkles/wisps from 0-1 to 0.5-0.85 (6 locations)
5. **Slow spider legs** from 20 Hz to 5 Hz (1 location)
6. **Slow horse gallop amplitude** from ±3px to ±1px (1 location)
7. **Slow worker arm swing** from 10 Hz ±5px to 3 Hz ±2px (1 location)

### Tier 2 — Polish
8. Slow dash animations from 20 Hz to 5 Hz (2 locations)
9. Slow flame height oscillation from 10 Hz to 3 Hz (2 locations)
10. Reduce vintage truck suspension from 6.7 Hz ±2px to 1.5 Hz ±0.8px (1 location)
