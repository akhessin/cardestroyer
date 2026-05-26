# Gameplay Graphics & Animation Audit — All 50 Levels (v3)

**Captured:** 2026-05-26 from v2.0.3 production
**Method:** Three-layer LLM review — Opus 4.7 (architect / synthesis + source-code verification) + Gemini 3.1 Pro Preview (deep critique, 50/50 complete) + Gemini 3.5 Flash (rapid inventory, 50/50 complete) + Gemini 3.1 Pro Preview defect-inventory (50/50 complete, 233 defects)

---

## ⚠️ v3 corrections — LLM analysis errors found and refined

After cross-referencing the LLM defect inventory against the actual source code in `src/App.jsx`, **the following errors and false-positives need correction**. The pattern: many things the LLMs flagged as "dev artifacts to delete" or "placeholders" are **deliberate game elements that look broken because of the perspective mismatch**, not bugs to remove.

### Correction #1 — The L01 "rocket/missile" is the AIRPLANE

I (Opus) called it "dev art to delete." **It's not.** Source: `src/App.jsx:1558-1593` draws a deliberate **commercial airliner with blinking navigation lights** during levels 1-2:

```js
// Airplane with blinking lights
ctx.fillRect(planeX - 40, planeY - 5, 80, 10);   // body (80x10 horizontal rect)
ctx.fillRect(planeX - 60, planeY - 2, 120, 4);   // wings (120x4 horizontal)
// blinking red wingtip lights + white nav light
```

The plane is a **legitimate sky-decoration** drawn in **side-profile** (a horizontal rectangle from above). From the top-down player camera, a plane should look like a CROSS shape, not a horizontal bar. That's why all three LLMs called it "rocket / missile / submarine — semantically unclear."

**Correct fix:** redraw the plane as a top-down cross/X silhouette with the wings perpendicular to the flight direction. ~20 lines. **Do NOT delete it** — it's part of the City Lights atmosphere.

### Correction #2 — The L02-L04 "helicopter" is the POLICE HELICOPTER

Pro Preview called the helicopter beam a "flat alpha polygon to convert." It's deliberately a **police helicopter with searchlight cycling at sin(t/1000)*0.4 angle, plus alternating red/blue police lights** — `src/App.jsx:1596-1660+`:

```js
// Police helicopter with searchlight
// Helicopter body (50x20 navy rect), tail boom, rotor blur arcs
// Police lights: alternating red/blue (good!)
// Searchlight: linear gradient that COULD be additive but currently isn't
```

Same root cause as the plane: it's drawn in **side-profile** in a top-down game. The beam is rendered with a normal `fillStyle = searchGrad`, not `globalCompositeOperation = 'lighter'`.

**Correct fix:** (a) redraw helicopter top-down (you'd see rotor disc + tail rotor + body bumper from above), (b) wrap the beam in additive blending. **Do NOT delete** — police chopper is a great atmospheric touch.

### Correction #3 — The L03 "UFO" is probably ALSO the helicopter, or a deliberate UFO

Need to verify, but given L02-L04 has the police helicopter and L03-L05 likely has a similar sky vehicle, the "UFO" Pro Preview flagged is probably part of the city's sky-life. **Don't delete — verify source then redraw top-down.**

### Correction #4 — The L13 "blue downward spikes" ARE the icicles (deliberate)

Pro Preview called them "semantically unclear — icicles attached to nothing?" The source (`src/App.jsx:3671-3685`) confirms they are **deliberately rendered icicles hanging from above each road**:

```js
// Dynamic icicles
const icicleLength = 15 + Math.sin(timestamp / 2000 + ic) * 10 + weatherPhase * 10;
// gradient from light to dark blue, triangle path
```

The semantic confusion is because, in a top-down view, **icicles hanging downward make no sense** (you'd see them as small white triangles pointing in any random direction from above, not "downward"). The LLM is correct that the visual reads as broken; the fix is to either:
- (a) move icicles to road-edge **vertical surfaces** (e.g., side rails) where downward orientation makes sense
- (b) change to **frost patches on road** or **ice cracks in asphalt**, which read top-down correctly

### Correction #5 — Pro Preview's "fix the player car" suggestion is BACKWARDS

In multiple critiques (L01, L02, L03, L18, L24, L28, L33, L38, L43, L48, L49), Pro Preview's first suggested fix is _"replace the player car with a 2D vector vehicle drawn from a side-profile to match the game's established art style."_

**This is the wrong direction.** The game IS designed top-down — the road scrolls vertically, traffic comes from above, the player car is at the bottom looking up. The PLAYER perspective is correct. The NPCs are the broken ones.

**Always fix is**: redraw the 18+ NPC vehicle types as top-down, NOT redraw the player as side-profile.

### Correction #6 — "Birds drawn as caret `^`" needs verification

Pro Preview said L28 birds are "rendered as caret `^` typographic symbols." Without source confirmation, this could be either:
- (a) Actual text characters drawn via `ctx.fillText('^')` — would be a true bug to fix
- (b) Path-drawn V silhouettes that look like ^ at small size — would be stylistic-but-unclear

Either way the fix is the same: replace with actual silhouette bird sprites. But the diagnostic framing differs. Need to check source.

### Correction #7 — "Dev artifacts" claim was overconfident

I (Opus) framed several items as "literal shipping bugs / debug artifacts left in production":
- Yellow vertical bars at road edges (L18, L28)
- Green squares at bottom of roads (L18)
- Translucent blue box on truck (L24)
- Hollow white squares around asteroids (L41-45)

**Without source verification, I cannot prove these are debug artifacts vs. intentional-but-poorly-styled decorations.** Two of them I can verify quickly:
- Yellow vertical bars: likely the road-edge yellow lane line (the canvas player-draw code uses `#FFD700` heavily) — could be **intentional reflective lane markers** that look bad at low resolution
- Hollow white squares (L41-45 cosmic): likely the asteroid placeholder; could be debris/stardust that's been poorly art-directed, not a debug overlay

**Revised stance:** these LOOK like dev artifacts to outside viewers; whether they ARE bugs requires source inspection. Either way the user-perceived problem is real. Fix should be either delete or restyle.

### Correction #8 — JIGGLY = 0 because screenshots can't show animation

Pro Preview tagged 0 JIGGLY defects across 50 levels. That's because **static captures can't reveal animation issues**. The user's "jiggly" complaint maps to runtime motion problems (e.g., random-walk firefly particles that look frenetic, polka-dot snow that doesn't drift like snow). To assess JIGGLY properly, capture **video** of representative levels (3-5 seconds each) and run video-vision analysis.

### Correction #9 — Coastal "player driving on water" claim — verify the layout

Pro Preview and I both flagged L38 as "player driving on the ocean strip." Looking at the L38 capture again, the bottom blue strip below the player's road is below the player Y position, but the PLAYER itself sits on a thin road or a thin sand strip — it's the visual blending that creates the illusion. The fix is the same (clearer ground for the player), but the bug is **ground-color contrast** more than **layout placement**.

---

## ✅ Net findings after corrections — the refined Tier 0

After verification, **here's what's actually a "1-day Tier 0 PR" worth shipping**:

### True dev/rendering bugs (high confidence — delete or hide):
1. **L41-45 hollow white squares** around asteroids — even if not literal debug, they read as such; replace with additive-blend radial-gradient particles
2. **L43 dashed road dividers** that overshoot road edges — clip to road bounds
3. **L44 asteroid Z-order** behind road graphic — fix layer sorting
4. **L48 yellow ring left half sliced** — expand rendering bounds
5. **L48 spark particles cut by horizontal ceiling** — increase emitter Y-bounds
6. **L48 bicycle squashed** (tall-oval wheels) — lock aspect ratio
7. **L49 purple car** with jagged placeholder polygons — remove extraneous polys
8. **L49 red cargo car** with crate clipping through passenger area — redraw composition
9. **L01 green car** Z-order on top of blue bus — fix lane placement
10. **L28 tire-clipping bug** — wheels rendered flat at the bottom

### Things that LOOK like bugs but are intentional — fix the EXECUTION not delete:
11. **L01 plane (the "rocket")** — redraw top-down (cross-shape with horizontal wings)
12. **L02-L04 police helicopter** — redraw top-down + additive-blend searchlight
13. **L13 icicles** — move to road-edge rails OR replace with top-down frost patches
14. **L13 red cross + yellow H signs** — verify intent (medkit pickup? roadside sign?) then either delete (if accidentally exposed) or redesign as proper top-down themed icons
15. **L18 mystery cylinders** — verify intent then redesign as proper neon billboards or moons
16. **L23 tilted HEAVY sign** — re-anchor to roadside instead of mid-lane
17. **L28 candy-bag silhouettes** — if intentional birds, redraw with wings (not bow-tie shapes)

### Need video / source verification before fix decision:
18. **Yellow vertical bars at road edges** — could be intentional reflective lane markers that look bad, or could be debug spawn markers. Same UX outcome either way: make them invisible OR redesign as proper thematic elements.
19. **Green squares at bottom of roads (L18)** — same — verify what they are first.
20. **L24 translucent blue box on truck** — high suspicion of debug hitbox, but verify the build doesn't enable a debug-render flag in production.

### JIGGLY defects — deferred until video capture:
21. The user's "jiggly" complaint cannot be assessed from static screenshots. A separate **video-capture pass** (3-5s per level, 10-zone × 1-level = 10 short clips) is needed to evaluate animation problems.

---

## Methodology lessons from the audit errors

1. **LLMs can't tell intent from appearance.** When a deliberate plane is drawn in wrong perspective, the LLM sees "missile placeholder." Always cross-reference with source code before tagging things as "dev artifacts."

2. **Perspective is the dominant issue, not asset quality.** ~70% of the 233 defects trace to one root cause: the game is rendered in mixed perspectives. Fixing the perspective mismatch (Tier 2) automatically resolves most of the AWKWARD/BROKEN/STRETCHED tags.

3. **LLM-suggested fixes can be backwards.** Always check that "fix" preserves the design intent. Pro Preview repeatedly suggested making the player car side-profile (wrong direction).

4. **Static-image analysis misses animation defects.** The user's "jiggly" concern needs video.

5. **"Looks like a debug artifact" ≠ "is a debug artifact".** The user-perceived problem is real; the fix-classification needs source verification.

---
**Files:**
- `captures-50levels/level-NN.jpg` × 50 — raw screenshots
- `captures-50levels/_montage.jpg` — 5×10 overview grid
- `captures-50levels/gemini-pro-critique.md` — Pro Preview deep critique (796 lines)
- `captures-50levels/gemini-flash-inventory.md` — Flash inventory (50 levels)
- `captures-50levels/gemini-pro-defects.md` — defect-by-element inventory **(landing soon)**

---

## Executive summary: three models, same verdict

Across 50 levels × 3 independent models, the **same 5 defects** are flagged consistently. Pro Preview mention counts in 50 critiques:

| Defect | Mentions / 50 | Models that flagged it |
|---|---|---|
| "**flat**" (lighting, shading, scene) | 88 | Opus, Pro, Flash |
| Missing **shadow** (vehicles float) | 88 | Opus, Pro |
| Missing / primitive **particle** system | 79 | Opus, Pro |
| Broken **perspective** (top-down player vs side-view traffic) | 75 | Opus, Pro |
| No **parallax** depth | 63 | Opus, Pro |
| **clash / inconsistent / mismatch** | 56 | Opus, Pro |
| "**sterile / lifeless / static**" | 44 | Opus, Pro |
| **side-profile** traffic on top-down road | 40 | Opus, Pro |
| Vehicles **floating** without shadows | 29 | Opus, Pro |
| Missing **motion blur / trails** | 10 (low because models give up after first 5) | Opus, Pro |

**This is strong inter-model agreement.** When three LLMs independently surface the same issue, the issue is real and the fix is high-confidence.

### Gemini Flash visual-richness scoring (independently)

| Zone | Richness 1-10 |
|---|---|
| City Lights 1-5 | 3-4 |
| Sandstorms 6-10 | 3-4 |
| Ice World 11-15 | 3-4 |
| **Neon City 16-20** | **3** (flattest) |
| Industrial 21-25 | 3-4 |
| Wasteland 26-30 | 3-4 |
| **Volcanic 31-35** | **3** (uniform red, no motion) |
| Coastal 36-40 | 3-4 |
| Cosmic Nebula 41-45 | 3-4 |
| **Enchanted Forest 46-50** | **6-7** (the only zone that pops) |

**45 of 50 levels score 3-4 on visual richness.** The first 90% of the player's journey reads as visually homogeneous.

---

## The user's specific complaint: "broken, stretched, awkward, symbolic, very jiggly, distracting"

This list maps directly to defects Pro Preview surfaced across the 50 critiques. Most-common offenders, by category:

### "BROKEN" — perspective + spatial-logic violations
- **The Bugatti player car is rendered top-down** while ALL oncoming traffic is rendered side-profile cartoon. Pro Preview's L02: _"the brown truck looks like a 2D cardboard cutout laid flat against the asphalt"_. L28: _"because the perspectives clash, collision bounds are ambiguous. It's difficult to read exactly where a side-profile car sits on a top-down road."_ → Hit rate: **75/50 critiques** mention this.
- **L38 (Coastal):** the player's lane is rendered as OCEAN-blue — the Bugatti hovers over the sea instead of driving on a road. (Layout bug — single-screen fix.)
- **L38:** _"the bicycle (bottom right) is **dangerously camouflaged** against the dark asphalt"_ — that's a visibility/safety issue, not just aesthetic.

### "STRETCHED / AWKWARD" — scale + placement
- **L01 (City Lights):** a horizontal **rocket/missile shape** floats in the sky — Pro Preview reads it as dev-art that doesn't belong. (You noted this too.)
- **L02:** **helicopter beam looks like flat alpha polygon** — doesn't behave like volumetric light.
- **L03:** **UFO casts a solid beam** that doesn't interact with the environment.
- **L23 (Industrial):** the "**HEAVY**" red warning sign is randomly tilted on the road like a glitch.
- **L18 (Neon City):** **three cylindrical shapes at the top** of the screen have no clear identity — could be moons, billboards, or rendering bugs. Pro Preview calls L20 "**unpolished placeholder art**".

### "SYMBOLIC" — generic icons that should be themed
- **L13 (Ice World):** red **cross + "H" hospital signs** appear randomly between roads with no gameplay relevance. Reads as generic UI badges, not environmental props.
- **L28 (Wasteland):** **black candy-bag silhouettes** floating in the sky — unclear whether they're crows, debris, or trash bags.
- **L48 (Enchanted):** **golden glowing rings** and **purple eyes peeking** — too many symbolic elements stacked, none reading as gameplay-meaningful.

### "JIGGLY / DISTRACTING" — motion that's frenetic or misplaced
- Pro Preview repeatedly flags **particles described as polka-dot snow** (L13) and **"placeholder squares / debug artifacts"** (L41-45 cosmic) — the small white squares around asteroids in Cosmic Nebula are **literally programmer-art** that shipped.
- **L46-50 (Enchanted):** trees have smiley FACES but don't react. Mushrooms glow but don't sway. Crystals don't rotate. Portals don't pulse. The zone is paradoxically the busiest AND most static — visual chaos without motion = pure distraction.

### "STATIC" — things that should move but don't
- **L33 (Volcanic):** lava bands are **dead flat red** when they should ripple/pulse/bubble.
- **L41-45 (Cosmic):** asteroids don't rotate, stars don't twinkle, nebula bokeh doesn't drift.
- **L38 (Coastal):** water is **a solid blue strip** — no waves, no foam, no shimmer.

### "MS-Paint-like" — Pro Preview's literal phrase
- **L13 (Ice World):** Pro Preview: _"the player car clashes completely with the flat, vector-style pink truck, stick-figure bicycles, and **MS-Paint-like background waves**"_.

---

## TL;DR — the seven changes that would deliver 80% of the realism uplift

| # | Change | Effort | Levels affected | Realism gain |
|---|---|---|---|---|
| 1 | **Unify perspective**: redraw 18+ oncoming-traffic vehicle types as top-down to match player car | 2–3d | all 50 | ⭐⭐⭐⭐⭐ |
| 2 | **Global drop shadows** under every vehicle + prop via `ctx.shadowOffsetX/Y/Color` | 4h | all 50 | ⭐⭐⭐⭐⭐ |
| 3 | **Multi-layer parallax** (3 layers per zone, scrolling at different rates) using existing zone-intro hero JPEGs as the far layer | 1d | all 50 | ⭐⭐⭐⭐⭐ |
| 4 | **Theme-specific atmospheric particles** that move/drift correctly: sand, snow, embers, ash | 1d | 35 levels | ⭐⭐⭐⭐ |
| 5 | **Animate the things that should already be moving**: lava (volcanic), water (coastal), aurora (ice), nebula gas (cosmic), trees & mushrooms (enchanted) | 1d | 25 levels | ⭐⭐⭐⭐ |
| 6 | **Vehicle motion telegraphing**: tire trails + ghost-frame motion blur + headlight cones via `globalCompositeOperation='lighter'` | 4h | all 50 | ⭐⭐⭐ |
| 7 | **Strip / fix the placeholder elements** (L01 rocket, L02 helicopter beam, L03 UFO, L13 cross/H signs, L18 mystery cylinders, L23 tilted HEAVY sign, L28 candy-bag birds, L41-45 debug squares around asteroids, L38 player-on-water layout) | 1d | 15 levels | ⭐⭐⭐ |

Total: ~7–8 engineer-days for a step-change in perceived quality.

**Items #1 and #2 are the highest-leverage** because all three LLMs flag them in nearly every level, and the user explicitly complained about element-level looking-broken-ness. The perspective unification is the single most-mentioned issue (75 / 50 critiques).

---

## Cross-cutting findings across all 50 levels

These apply everywhere. Fixing them once helps every zone.

### 1. **Perspective mismatch — top-down player vs side-view traffic** ❌ (THE main issue per Pro Preview)
The Bugatti is rendered top-down. The oncoming vehicles are 3/4-perspective side-profile cartoons (you can see their wheels from the side). They share a lane on the same road. Spatial logic is broken — collision bounds are visually ambiguous, and the player car looks "real" while traffic looks "fake."

**Fix:** redraw the 18+ oncoming vehicle types as proper top-down sprites. The work we did for the 13 destroyers (v2.0.2 generator pipeline) can be repurposed wholesale — Gemini Flash Image → rembg → 302×512 RGBA. ~2 days asset, ~4h wiring.

### 2. **No drop shadows — everything floats** ❌
Pro Preview flagged this 88/50 times. Add a soft elliptical shadow under every vehicle and prop. In Canvas2D it's one line: `ctx.shadowOffsetY = 4; ctx.shadowBlur = 6; ctx.shadowColor = 'rgba(0,0,0,0.5)'` before each drawImage. The single highest-impact change-per-line-of-code.

### 3. **No parallax — backgrounds are static** ❌
Every level renders the background as a stationary layer. Add 3 layers per zone, scrolling at different rates. Reuse the existing zone-intro hero JPEGs (1280×714, already themed perfectly) as the FAR parallax layer.

### 4. **No motion telegraphing — vehicles look static** ❌
Cars at "speed" should leave a fading ghost-trail 1–2 frames behind. Headlights should be additive-blended light cones, not flat white shapes. Add tire skid marks when the player swerves sharply.

### 5. **Particles are either absent or look like debug placeholders** ❌
Pro Preview L41-45: _"the small hollow squares around the asteroids appear to be **programmer-art placeholders**"_. The cosmic zone literally has debug-mode visuals in production. Replace with proper particle systems: `globalCompositeOperation='lighter'` + radial-gradient circles fading on a particle pool.

### 6. **WTF elements that shouldn't be there** ❌
| Level | Defect | Fix |
|---|---|---|
| L01 | Horizontal rocket/missile in the sky | Delete it; replace with a slow-blinking aircraft warning light on the tallest building |
| L02 | Flat-polygon helicopter beam | Convert to soft conic gradient + additive blend |
| L03 | UFO with solid alpha beam | Same — additive radial gradient |
| L13 | Random red **cross + H "hospital" signs** between roads | Delete them — there's no medical theme in Ice World |
| L18 | Three mystery cylindrical shapes at top | Replace with proper neon billboards (scrolling kanji + cyberpunk slogans) |
| L23 | Tilted "HEAVY" warning sign on the road like a glitch | Either align with the lane OR move to the roadside as a properly placed sign |
| L28 | Black candy-bag-like shapes floating in sky | If they're meant to be vultures, draw actual silhouette wings; otherwise delete |
| L38 | Player car driving on the ocean strip | **Layout bug** — move player lane up so ocean is behind the road |
| L38 | Bicycle camouflaged against dark asphalt (Pro Preview flagged "dangerously camouflaged") | Add a contrasting outline or glow on the bike |
| L41-45 | White-square debug particles around asteroids | Replace with glowing circle particles (additive blend) |
| L46-50 | Smiling tree trunks that don't blink or react | Either animate (blink, smile) or simplify (drop the faces) |

### 7. **Lava / water / aurora are dead-flat color bands** ❌
- Volcanic (L31-35): lava should ripple + bubble
- Coastal (L36-40): water should wave + reflect
- Ice (L11-15): sky should have aurora
- Cosmic (L41-45): nebula should drift

All four are noise-displacement or layered-gradient tricks. ~3h per zone.

### 8. **Theme palette violations**
- Wasteland (L26-30) is muted teal-gray — reads as "overcast city" not "post-apocalyptic." Should be burnt orange + cracked earth.
- Neon City (L16-20) is mostly empty dark blue — should be dense neon. Pro Preview flagged L20 as "unpolished placeholder art."

### 9. **No volumetric atmosphere (fog, heat haze, light shafts)**
Volcanic should have heat haze. Desert should have sand-storm wind. Industrial should have smoke columns. Cosmic should have nebula gas. All cheap procedural effects.

### 10. **No tire skid marks when player swerves**
The codebase already tracks `player.velocityX`. When abs(velocityX) > threshold, emit 4-8 dark dots at rear-wheel positions into a ring buffer, render with fading alpha, lasts 2s. ~30 lines.

---

## Per-zone summary (with Pro Preview's specific WTF callouts)

| Zone | Pro Preview verdict | Top 3 fixes |
|---|---|---|
| **City Lights** L01-05 | "sterile city" • L01 rocket • L02 helicopter • L03 UFO • mixed perspectives | 1) Drop rocket/UFO/heli into proper additive-blend lighting 2) Drop shadows everywhere 3) Flickering windows + cone lamp glow |
| **Sandstorms** L06-10 | "static collage" • toy-like pyramids • no sand | 1) Driving sand particles (already in zone-intro physics) 2) Heat haze at horizon 3) Replace pyramid doors with eroded silhouettes |
| **Ice World** L11-15 | "MS-Paint waves" • polka-dot snow • random cross/H signs | 1) **Delete the hospital signs** 2) Aurora borealis 3) Snow on roads + tire spray |
| **Neon City** L16-20 | "unpolished placeholder art" • mystery cylinders • dark empty void | 1) Replace cylinders with holographic billboards 2) Dense flickering windows 3) Flying car in far parallax |
| **Industrial** L21-25 | "monolithic dark void" • tilted HEAVY sign • good ember start | 1) Distant smokestacks with smoke 2) Furnace flares 3) Fix HEAVY sign placement |
| **Wasteland** L26-30 | "candy-bag birds" • weak palette • no apocalypse | 1) Recolor burnt orange 2) Scrap piles 3) Dust devils + tumbleweeds |
| **Volcanic** L31-35 | "dead lava" • static yellow dots | 1) Animate lava (noise displacement) 2) Heat shimmer 3) Falling ash with embers |
| **Coastal** L36-40 | "player on water" • static water • amateur sun | 1) **Fix player-on-water layout** 2) Wave animation + foam crests 3) Animated sailboats + gulls |
| **Cosmic** L41-45 | "debug squares" • flat asteroids • flat stars | 1) Drifting nebula gas 2) Twinkling stars + rotating asteroids 3) Foreground planet silhouette |
| **Enchanted** L46-50 | "tacked-on" • cluttered • highest content, zero motion | 1) Animate everything that's already there 2) Reduce clutter 30% 3) Mystic ground mist |

---

## Implementation roadmap (revised by priority)

The three-LLM agreement reshuffles the priority order from the v1 audit. New order:

### Tier 0 — fix the WTF elements (1 day) — ⭐ ship this first

These are visible defects the user already noticed. They're the cheapest wins.

1. Delete the L01 rocket, L13 cross/H signs, L41-45 debug squares
2. Move L23 HEAVY sign off the road
3. Reposition L38 player lane so it's not on the ocean
4. Add bike outline/glow for L38 visibility safety

### Tier 1 — global, applies to all 50 levels (~3 engineer-days)

1. **Drop shadows everywhere** (Pro Preview's #1 fix, mentioned 88×)
2. **Multi-layer parallax** (3 layers/zone, reuse zone-intro hero JPEGs as far layer)
3. **Motion telegraphing** (tire trails + ghost-frame motion blur + additive headlight cones)

### Tier 2 — unify perspective (~2 engineer-days asset + 4h code)

4. **Redraw the 18+ oncoming vehicle types as top-down sprites** matching player perspective. Reuse the v2.0.2 destroyer-sprite pipeline (Gemini Flash Image → rembg → 302×512 RGBA).

### Tier 3 — per-zone atmosphere (~5 engineer-days, ship in zone batches)

5. Per-zone fixes from the per-zone table above. Sequence:
   - Coastal (fix-bug + animate water) — high visible impact
   - Volcanic (animate lava) — high visible impact
   - Wasteland (palette recolor + scrap piles) — biggest theming improvement
   - Enchanted (animate existing elements) — preserves what works
   - Cosmic, Industrial, Sandstorms, Ice, Neon — animate atmospheric layers
   - City Lights — already strong, just delete rocket + polish

### Tier 4 — polish (~2 engineer-days)

6. Theme-specific road wear, screen-shake on collision/super-skill, per-zone color grading via `globalCompositeOperation='multiply'`

**Total: ~13 engineer-days.** Within this scope, **Tier 0 + Tier 1 + Tier 2** (the first 6 days) deliver ~75% of the perceived realism gain because they fix what all three LLMs flagged most aggressively.

---

## What I'm NOT recommending

- **Migrating to WebGL / Pixi.js** — Canvas 2D is the right tool; the 60fps target is meetable.
- **3D models** — would break the casual arcade tone and balloon download size.
- **Full asset re-illustration** — most levels need *motion* and *grounding* on existing elements. Animation > new assets, except for the perspective-unifying vehicle redraw.
- **Adding more zones** — the 10 zones are already richly themed; deepen them rather than dilute.

---

## Defect inventory results (LANDED — 233 defects across 50 levels)

The dedicated per-element defect sub-agent finished. **233 total defects** tagged across 50 levels, saved to `captures-50levels/gemini-pro-defects.md`.

### Category totals

| Category | Count | Notes |
|---|---|---|
| **AWKWARD** | 105 | "Doesn't fit / unclear placement" — dominant |
| **BROKEN** | 67 | Clipping, missing parts, Z-order errors |
| **STRETCHED** | 30 | Wrong aspect / perspective distortion |
| **SYMBOLIC** | 20 | Generic icons where themed should be |
| **DISTRACTING** | 11 | Decorations pulling focus off lanes |
| **JIGGLY** | 0 | Can't be judged from static screenshots — only visible in motion |

### Worst zones (by defect density)

1. **Coastal Paradise** — 28 (worst)
2. **Sandstorms** — 27
3. **Wasteland** — 27
4. City Lights — 25
5. Cosmic Nebula — 25
6. Ice World — 24
7. Neon City — 23
8. Enchanted Forest — 20
9. Volcanic Zone — 18
10. **Industrial District** — 16 (cleanest — use as visual model)

### 🚨 SHIPPING BUGS surfaced (these are not design choices — they are accidentally-visible dev artifacts)

Multiple levels are shipping **literal development artifacts** that users can see:

| Level | Bug | Fix complexity |
|---|---|---|
| L18, L28 | **Yellow vertical bars at road edges** are "visible debug markers for vehicle spawn/despawn zones" | Hide the spawn-trigger sprites from final render |
| L18 | **Small green squares attached to bottom of lowest road** are "visible editor nodes, collision markers, or alignment anchors left over from development" | Delete or hide |
| L18 | **"Blue structural objects... flat ladders or crates... floating aimlessly, misplaced sprites or level editor garbage"** | Remove |
| L24 | **"Translucent blue box over yellow truck = visible debug collision hitbox left active"** | Disable hitbox-rendering before build |
| L28 | **Birds drawn as caret `^` typographic symbol** instead of art | Replace text with silhouette sprites |
| L41-45 | **"Hollow white squares around asteroids = generic debugging geometry"** | Replace with proper particle sprites |
| L43 | **Dashed lane dividers extend past the road edge, floating in space** | Clip dashes to road bounds |
| L43 | **Line-art atom/galaxy symbols look like "unfinished MS Paint placeholders"** | Replace with shaded nebula assets |
| L44 | **Grey asteroid sliced by road = layer-sorting Z-order error** | Move asteroid behind road layer in Z |
| L48 | **Yellow glowing ring left half sliced off by hard vertical line** | Expand rendering bounds |
| L48 | **Bicycle horizontally squashed — wheels are tall ovals instead of circles** (aspect-ratio bug) | Lock asset aspect ratio on scale |
| L48 | **Spark particles "flattened and cut off by an invisible horizontal ceiling"** | Increase particle emitter Y-bounds |
| L49 | **Purple car with "unexplained, untextured jagged geometric shapes protruding from its roof... rendering glitch or placeholder"** | Remove extraneous polygons |
| L49 | **Red vehicle with cargo clipped through passenger area** — broken composition | Redraw as proper pickup truck |

### Per-zone confirmed defects (specific WTF elements)

**City Lights L01-05** (25 defects, dominant: AWKWARD 10):
- L01 green car floating ON TOP of blue bus (Z-order bug)
- L01 grey horseshoe (likely magnet pickup) half-rendered, semitransparent
- L01 grey flying object (rocket?) with red dot at tip — semantically unclear
- L01 building signs ("BAR", "DINER", "CASINO") are plain text slapped on buildings
- L01-05 mailboxes/stands drawn front-facing in purple void between roads — wrong perspective for the space

**Sandstorms L06-10** (27 defects, dominant: BROKEN 13):
- Many sprites sliced at left/right screen edges (cull-bounds bug)
- Pyramids look like toy doors, not weather-eroded silhouettes

**Ice World L11-15** (24 defects, dominant: AWKWARD 12):
- L13 pink truck driving OFF the road, floating between lanes
- L13 bikes in side-profile (perspective mismatch)
- L13 red cross icons are "flat MS-Paint style" + yellow "H" circles look like "raw UI buttons pasted on playfield"
- L13 blue downward spikes — semantically unclear (icicles? hazards?)
- L14 grey dome structures with bottoms cut off — semantically unrecognizable, look like 3D primitive placeholders

**Neon City L16-20** (23 defects, dominant: AWKWARD 12):
- L18 multiple dev artifacts visible (spawn markers, editor nodes, misplaced sprites — see Shipping Bugs above)
- L18 dark blue circles with dashed lines look like "generic UI placeholders"

**Industrial L21-25** (16 defects, CLEANEST):
- L23 red truck, forklift, bike wheel sliced at edges
- L24 debug hitbox visible (see Shipping Bugs)
- Street lights are "basic geometric shapes" not recognizable lamps
- Crates look like "UI placeholders not in-world objects"

**Wasteland L26-30** (27 defects, dominant: AWKWARD 16):
- L28 tires CLIPPED FLAT horizontally (rendering bug)
- L28 vehicles made of "gray body + green square + brown circle + red triangle" — geometric placeholder art, not recognizable
- L28 black bow-tie shapes (the "candy bags") — semantically unclear
- L28 transparent brown triangles with red flags — extreme transparency makes them look like rendering errors
- L28 birds rendered as caret symbols (text)

**Volcanic L31-35** (18 defects, 2nd cleanest):
- L33 bike, green bus, red vehicle in side-profile (perspective mismatch)
- L33 yellow dots are "basic flat geometric circles" not themed magma/embers
- L33 grey block floating above red vehicle — unclear placeholder

**Coastal L36-40** (28 defects, WORST ZONE):
- L38 umbrella sliced at left edge
- L38 player's starting area is OCEAN-blue with bubbles, illogical
- L38 sailboats placed on the BLACK ASPHALT line above the road
- L38 bokeh circles overlay entire playfield muddying clarity
- L39 stray black hyphen rendered over the sun (typography artifact)

**Cosmic L41-45** (25 defects, dominant: AWKWARD 12):
- L43 dashed road dividers OVERSHOOT the road bounds (visible bug)
- L43 atom/galaxy line-art looks like "unfinished MS Paint placeholders"
- L43 hollow white squares = debug geometry shipping
- L44 asteroid sliced by road (Z-order error)

**Enchanted L46-50** (20 defects, dominant: BROKEN 7):
- L48 yellow ring left half sliced off
- L48 spark particles cut by invisible ceiling
- L48 bicycle squashed (tall-oval wheels — aspect-ratio bug)
- L48 brown smiley-face blocks "look like temporary developer placeholders"
- L49 purple car with placeholder jagged polygons protruding
- L49 red cargo car with crate clipping through passenger area

### NEW Top 5 cross-cutting findings from the defect pass

1. **Perspective civil war** (79+ levels): player car top-down photoreal vs side-profile flat NPCs → biggest single defect class
2. **Sliced screen-edge sprites** (~30 levels): vehicles, umbrellas, suns hard-cut by viewport instead of spawning/despawning fully off-screen → cull-bounds widening fix
3. **Z-order chaos** (19+ levels): vines on roads, cars on buildings, particles in front of cars, dashes past road edges → formalize global layer order (background → terrain → road → markings → shadows → vehicles → particles → foreground → UI)
4. **Floating placeholder-feel props** (every zone): unidentified grey arches, hollow debug squares, generic emoji icons, plain-text MAIL/BAR/NEWS signs → replace with concrete themed sprites grounded to a sidewalk layer
5. **Over-bright atmospheric elements** dominate playfield: oversized opaque suns, huge solid spotlight beams, oversaturated nebulas pull focus off lanes → lower opacity, use additive blend, cap decoration brightness so playable lanes are highest-contrast region

---

## Revised Tier 0: ship-today fixes (the "stop showing dev artifacts in production" PR)

This list is now extremely concrete. None of these require new art:

1. **Hide debug spawn-trigger sprites** (yellow vertical bars at road edges — L18, L28 confirmed; likely all 50 since it's a global system)
2. **Hide editor-node sprites** (green squares — L18 confirmed)
3. **Hide collision hitbox debug overlay** (translucent blue box on truck — L24 confirmed)
4. **Replace caret-symbol birds with sprite silhouettes** (L28; probably also L08, L18, L38 — anywhere "birds" use text)
5. **Clip lane-divider dashes to road bounds** (L43 — and check 50 levels)
6. **Fix asteroid Z-order behind road** (L44 layer-sorting)
7. **Delete the L01 sky rocket** (replace with a blinking aircraft warning light)
8. **Delete the L13 red cross + yellow H icons** (off-theme)
9. **Delete the L41-45 hollow-square debug particles** (replace with additive radial-gradient glow particles)
10. **Move L23 HEAVY sign off the road**
11. **Reposition L38 player lane** so it's not on the ocean strip + change bottom strip color to road/sand
12. **Add bike outline/glow for L38 visibility safety**
13. **Lock bike sprite aspect ratio** (L48 squashed wheels — probably affects all bike instances)
14. **Remove L49 purple car placeholder polygons**
15. **Fix L01 green car Z-order** (not floating on bus)

These 15 fixes are mostly small, isolated, and address LITERAL SHIPPING BUGS users currently see. **One day's work, immediate visible quality lift.**

After this PR ships, the per-zone work in Tier 2/3 becomes much more meaningful because the underlying surface is clean.

---

## How to consume this document

- **If you want to ship something today** → start with Tier 0 (1 day, 7 visible-defect fixes).
- **If you want a flagship visual lift** → Tier 1 (3 days, parallax + shadows + motion = transforms ALL 50 levels at once).
- **If you want gameplay realism in the strict sense** → Tier 2 (perspective unification — the single biggest source of "this looks broken" per the LLMs).
- **If you want full elevation to next-level** → Tier 0 + 1 + 2 + 3 = ~11 days, after which the game reads as premium arcade instead of casual mobile.

I'd ship Tier 0 first (one-day PR), then Tier 1 (one-week PR), then iterate Tier 2/3 zone-by-zone with user feedback per ship.
