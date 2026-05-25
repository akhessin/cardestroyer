# Car Destroyer v2.0 — "Showroom Edition"

**Release date:** 2026-05-25
**Branch shipped:** `feat/v1.9.0-full-audit-rollout` → `main`
**Tagline:** _The full luxury rebuild — every pixel, every transition, every locale._

---

## Why v2.0 (and not v1.9.0)

v1.9.0-alpha was the staging name for the deep-audit rollout. By the time the audit finished, **every visible surface in the app had been redesigned at least once** — sprites, buttons, modals, intro, HUD, menus, locale strings, motion language. That isn't a minor bump. v2.0 marks the first time the app feels like a single coherent product instead of an arcade game with mismatched UI patches accreted over a year.

The product thesis for v2.0:

> _A casual web arcade game shouldn't feel like a casual website. It should feel like an Apple product wrapping a Bugatti showroom wrapping a Saturday afternoon._

Everything below is downstream of that.

---

## 1. Visual identity

### 1.1 New luxury palette

Replaced the previous saturated red/blue gradient soup with a **disciplined four-color luxury palette** mapped to Tailwind v4 `@theme` tokens (`src/index.css`):

| Role | Color | Hex | Used for |
|---|---|---|---|
| **Bugatti blue** | royal blue | `#1c4f8a` | hero car, accents, "Play" champagne ring |
| **Platinum** | cool gray-blue | `#3a5f78` | secondary surfaces, glass borders |
| **Champagne** | warm gold | `#c9a96a` | wordmark gradient bottom, premium accents |
| **Carbon** | near-black | `#0c0f14` | base layer behind glass |

Every gradient in the app now resolves to one of these four anchors or a tonal step between them. No more random hex values inline in JSX.

### 1.2 Chrome→gold premium wordmark

`CAR DESTROYER` is now a single chrome→silver→champagne gradient on Bungee with a soft showroom spotlight behind it. Replaces the chrome+red-fire treatment that fought with the new palette.

A second smaller variant of the same wordmark is reused inside `ZoneIntro` so the intro and menu feel like one product.

### 1.3 Apple Liquid Glass button system

All `Button3D` variants rewritten from solid gradient fills to **Apple Liquid Glass / Aqua treatment**:

- Translucent base tint (e.g., `rgba(28,79,138,0.20)`)
- Heavy `backdrop-filter: blur(24px) saturate(180%)`
- Inner light reflection via `inset 0 1px 0 rgba(255,255,255,0.18)`
- Ring-1 white/30 outer rim
- Hover state lifts brightness, never the y-axis (no more bouncy buttons)

User-reported issue _"buttons look dirty"_ was the muddy mid-tone solids; they're all gone.

### 1.4 Showroom spotlight + champagne ring

`Play` button on the main menu is now wrapped in a slow-pulsing champagne radial ring + a static showroom spotlight cone behind the destroyer card. Two-frame animation only, no perf cost.

---

## 2. The 13 destroyers

### 2.1 Side-profile Bugatti Chiron Super Sport (standard.png)

Replaced the topdown sprite shown in shop / menu / select-level with a **side-profile illustrated Bugatti Chiron Super Sport** in royal blue, racing number **#11**, with the **"MARK" decal** preserved (the owner's son's name).

The original topdown sprite is preserved as `public/destroyers/standard-topdown.png` and is what the game canvas still draws during gameplay — only the UI representations changed.

### 2.2 12 weapon-typed destroyers

Each of the 12 unlockable destroyers now has its own visually distinct sprite, generated via Gemini and validated by dual-judge (Opus + Gemini-Pro-Preview) at ≥8/10:

`double` · `hyper` · `spread` · `sniper` · `laser` · `frost` · `plasma` · `gravity` · `lightning` · `mega` · `ferrara` · `nuke`

All composited over the same Bugatti chassis with weapon-specific turret/livery so the family resemblance reads at a glance.

---

## 3. Cinematic Zone Intros v2 ⭐ flagship feature

User asked for: _"something like a Dune 2000 style intro of 5–10 seconds, but not a video — a buttery smooth animation, full of ultra realistic graphics."_

Built exactly that, across **all 10 zones**.

### 3.1 Hero key-arts

10 hand-curated Gemini-generated **1280×714 progressive JPEGs** (`public/zone-heros/*.jpg`), ~91–248 KB each, totaling ~1.7 MB:

| Zone | Levels | Hero theme |
|---|---|---|
| City Lights | 1–5 | Neon-soaked street with skyscraper glow |
| Sandstorms | 6–10 | Dune ridges + dust columns at golden hour |
| Ice World | 11–15 | Cracked glacier valley with aurora streaks |
| Neon City | 16–20 | Cyberpunk magenta rain |
| Industrial District | 21–25 | Refinery silhouette + ember sparks |
| Wasteland | 26–30 | Cracked earth + scrap towers |
| Volcanic Zone | 31–35 | Lava river under ash sky |
| Coastal Paradise | 36–40 | Turquoise sea + palm silhouettes |
| Cosmic Nebula | 41–45 | Purple nebula + warp streaks |
| Enchanted Forest | 46–50 | Bioluminescent mushrooms + fireflies |

### 3.2 Multi-stage choreography (6 seconds)

Per Gemini-Pro-Preview architecture critique, the cinematic plays in five overlapping stages, all GPU-composited (`will-change: transform`, `translateZ(0)`):

| Time | Stage |
|---|---|
| 0.0–0.6s | Hero image fade-in + start of Ken-Burns zoom (scale 1.0 → 1.08) |
| 0.4–1.0s | Particle overlay activates (per-zone physics) + ambient flare |
| 0.9–1.3s | "Zone" label tracks in from below with letter-spacing animation |
| 1.3–2.0s | Big Bungee title slam — blur 8px→0, scale 0.32 → 1.18 → 1.0 |
| 2.0–3.0s | Tagline cross-fades under title |
| 3.0–5.0s | Hold |
| 4.8–6.0s | Graceful fade-out, GameCanvas (mounted behind) takes over |

### 3.3 Per-zone particle physics

Per Gemini Pro: _"ice should drive horizontally, embers should meander upward — vary the motion, not just the color."_

| Particle | Behavior |
|---|---|
| `cityNeon` | slow drifting bokeh, warm hue |
| `sand` | high-velocity horizontal sweep |
| `snow` | driving sideways + falling |
| `cyberRain` | vertical streak rain |
| `spark` | upward bursts |
| `dust` | horizontal drift |
| `ember` | meandering upward with curl |
| `wave` | horizontal ripples |
| `warp` | cosmic streaks at speed |
| `firefly` | gentle random walk with flicker |

### 3.4 Always-fire trigger (v2.0 H1)

**Earlier behavior:** intro played once per zone per device, gated by `localStorage.cd_seen_zone_*`.

**New behavior (per user request):** the intro fires **every time** the player enters the entry level of a zone (1, 6, 11, 16, 21, 26, 31, 36, 41, 46). Non-entry levels skip the intro automatically since `zoneIdForLevel()` returns null for them.

Two code paths updated:

- `handleLevelSelect()` in `App.jsx` — the normal path from the level-select grid.
- `window.__cdJumpTo()` debug helper — the audit pipeline path.

Both now unconditionally call `setActiveZoneIntro(zoneId)` for entry levels.

### 3.5 Translated in all 10 locales

Zone names and taglines live in `src/locales/{en,de,es,fr,it,pt,el,ro,zh,ja}.json` under `zones.<zoneId>.{name,tagline}`. Earlier alpha showed English even when German was selected — fixed by moving the literals out of `ZONE_CONFIGS` and accepting a `t` prop.

### 3.6 Architecture: overlay above GameCanvas

The intro is an absolutely-positioned overlay above the `GameCanvas`, which mounts behind it. This means the game can initialize (load sprites, build particles, set up canvas) during the 6 seconds the cinematic plays — by the time the intro fades, gameplay starts instantly.

---

## 4. Level-Complete Celebration (v2.0 E2)

User asked: _"redesign this box window completely … the 'Play Level 2' is less prominent than 'Back to Menu'."_

### 4.1 Layout

Replaced the 2×2 stat grid with a cinematic vertical flow (top-to-bottom):

1. **Trophy header** — gold-ray burst behind a circular glass trophy badge, scale-in animation
2. **3-star cascade** — each star pops in with bounce + golden drop-shadow, 220ms stagger
3. **Hero stat** — huge animated count-up of points earned, Bungee chrome→gold gradient, slow pulse
4. **Three glass tiles** — Cars / Bikes / Coins in luxury palette, each with count-up
5. **Weekly subtotal** — understated chrome→blue divider, count-up

### 4.2 Count-up animation

Custom `useCountUp` hook uses `requestAnimationFrame` with ease-out cubic. Numbers tick from 0 to target over ~900–1200ms with staggered delays so the eye follows the cascade.

### 4.3 Share button removed

User feedback: _"remove the 'share' button."_ Done — translation keys preserved in locales for future re-use, but no button in the UI.

### 4.4 Action button hierarchy

The success modal's "Play Level N" button is now `color="green"` so it dominates the secondary "Back to Menu". Previously fell through `color="primary"` which doesn't exist in `UiButton`'s color map.

---

## 5. Per-screen redesigns

### 5.1 Main menu

- New chrome→gold wordmark
- Showroom spotlight cone behind destroyer card
- "Daily Mark message" removed (was distracting)
- Trailing colons stripped from chips (`Destroyers`, `Levels unlocked`, `Week score`)

### 5.2 Select Level

- "CURRENTLY USING:" header + actual destroyer sprite (replaced confusing lucide rocket icon)
- Per-level cards consistent across all 50
- Play hover overlay z-index promoted to z-30 (no longer hides behind stat chip — D3 fix)

### 5.3 Shop

- All 13 destroyers shown with new V2 sprites
- Glass-morphic cards consistent with rest of app
- Hero sprite fills the destroyer banner correctly (D4 fix)

### 5.4 Leaderboard

- Emoji clutter replaced with consistent lucide icons
- Date locales now follow the selected UI language (not always English)
- 2-week name-check window reduced from 4 weeks to optimize Firestore reads

### 5.5 Help

- 160 leading emojis stripped from bullet text
- Cleaner typography matches the rest of the app

### 5.6 Settings

- Glass card unification
- Trailing colons removed

### 5.7 Game Header (HUD)

- Deep-glass dashboard with `backdrop-filter: blur(...) saturate(180%)`
- Inset border highlight for the glass-bezel look
- Time-low red flash when timer ≤5s

### 5.8 Game Over

- Lives row redesigned for visibility — empty hearts now `text-white/25 strokeWidth=2` (previously `text-gray-600/50` which disappeared on dark glass)

---

## 6. Confetti — actual physics

Old confetti was a CSS keyframe block animation that looked "awkward." Rewritten as canvas physics:

- Gravity + air drag
- Per-particle rotation (random axis)
- Flutter via sin-wave on horizontal velocity
- Particle pool (no GC churn)
- Color sampling from the luxury palette

Now actually feels like a winning moment, not a stutter.

---

## 7. Critical bug fixes carried over from v1.8.x

- **Levels 41–45 Cosmic Nebula freeze** — background renderer was throwing ReferenceError every frame because of missing render-quality variable declarations. Fixed.
- **Safari title disappear on hover** — the `CAR DESTROYER` title was using nested `<span>`s with WebKit text-clip + 3D perspective, triggering a paint glitch on hover. Removed the nesting + transform; replaced with a `filter: brightness` hover affordance that survives the WebKit repaint.
- **Firebase Safari CORS noise** — error suppression in `safari-polyfill.js` preserved.

---

## 8. Performance and infrastructure

- React error boundary at root catches and reports gracefully instead of white-screening.
- Firestore-write guard during gameplay — no writes inside the 60fps loop.
- Safari error visibility restored (logs to `localStorage` ring buffer instead of silently dropping; surface via `?cd_debug=1`).
- Gradient cache wired into the cosmic theme (previously rebuilt every frame).
- Off-screen vehicle culling — entities outside ±100px of the viewport skip render.
- Particle pool reused across confetti + zone-intro overlays.
- Dropped unused Lobster font, optimized favicon, added og:image.
- `desynchronized: true` on the main canvas context.
- ServiceWorker registration gated to production so dev never gets stale assets.
- Document-level scrollbar nuke (`overflow: hidden` on html/body/#root, `scrollbar-width: none`) — no more outer scrollbar in the embedded preview.

---

## 9. Internationalization

- 10 locales fully updated: `en`, `de`, `es`, `fr`, `it`, `pt`, `el`, `ro`, `zh`, `ja`.
- New keys added: `zones.{cityLights,sandstorms,iceWorld,neonCity,industrialDistrict,wasteland,volcanicZone,coastalParadise,cosmicNebula,enchantedForest}.{name,tagline}` + `zones.zoneLabel` + `zones.skipHint` + `share.{button,copiedToast,scoreText}` (kept for future use).
- Date locales in leaderboard now match selected language.
- 160 stale emojis stripped from help bullet text across all 10 files.

---

## 10. Accessibility

- Skip-to-main link (visually hidden until keyboard focus).
- `focus-visible` rings (`focus:ring-2 focus:ring-amber-400/50`) on every interactive element.
- `aria-label` on quit button.
- `prefers-reduced-motion` respected on the kinetic title and zone-intro Ken Burns.

---

## 11. PWA

- Installable on iOS and Android (`vite-plugin-pwa` + `workbox`).
- Manifest with proper icons (192/512 maskable).
- Precaching of app shell + all 13 destroyer sprites + 10 zone hero key-arts + `car.png`.
- iOS Add-to-Home-Screen hint shown after first level completion (`InstallPromptIOS` component).

---

## 12. Internal: debug-mode infrastructure

Audit pipeline support (not user-facing). Enable via `?cd_debug=1` or `localStorage.cd_debug = '1'`:

- `window.__cdJumpTo(N)` — teleport to any level, bypassing unlocks, with full zone-intro replay
- `window.__cdGotoScreen(s)` — jump to any screen
- `window.__cdGetScreen()` / `window.__cdGetLevel()` — read current state
- `window.__cdSnap()` — capture base64 PNG of the full DOM via `modern-screenshot` (oklch-compatible, unlike html2canvas)

Auto-grants 99,999 coins + all 50 levels + all 13 destroyers + 5 lives for capture passes.

---

## 13. The build / verification pipeline (for next time)

For posterity — what worked in this rollout:

- **Multi-LLM judge framework**: Claude Opus 4.7 (architect + critic) + Gemini 3.1 Pro Preview (architecture review) + Gemini 3.5 Flash (rapid asset judging). Same image judged 2–4 points apart between runs — accept the noise, apply each concrete fix.
- **Gemini image generation**: `gemini-3.1-flash-image-preview` for hero key-arts and destroyer sprites. `gemini-3-pro-image-preview` as fallback.
- **Avoid**: `gemini-3-pro` and `gemini-3-pro-preview` — not allowlisted on this project.
- **Capture**: `modern-screenshot.domToPng` for full-page DOM (oklch-compatible). `canvas.toDataURL` for game-only.
- **Preview**: Firebase Hosting preview channel `preview-v1-9-0-full` for staging — push to channel, screenshot, judge, iterate, then merge to main.

---

## What changed by the numbers

- **Files touched**: ~30
- **`App.jsx` lines changed**: ~1,400 (out of 19,500)
- **New components**: `ZoneIntro.jsx`, `LevelCompleteCelebration.jsx`, `InstallPromptIOS.jsx`
- **New assets**: 10 zone hero JPEGs (~1.7 MB), 13 V2 destroyer PNGs, 1 standard-topdown.png preserved
- **Locale keys added**: 22 per locale × 10 locales = 220 new strings
- **Bundles**: gzipped JS unchanged within ±5% of v1.8.1 despite the feature additions (Liquid Glass is CSS-only; zone heroes are precached but lazy-rendered)

---

## Migration / compatibility

- No saved-game-data schema changes — v1.8.x users see the new visuals on first load without losing progress.
- `cd_seen_zone_*` localStorage flags are now harmless dead keys; not migrated, but not read either.
- Firestore security rules unchanged from v1.8.0 (owner-only player progress, validated leaderboard writes).

---

## Credits

- **Architect / engineer**: Arthur Khessin + Claude Opus 4.7
- **Asset generation**: Gemini 3.1 Flash Image
- **Architectural critique + multi-stage choreography spec**: Gemini 3.1 Pro Preview
- **Rapid asset judging**: Gemini 3.5 Flash
- **Inspiration / model**: Mark's blue Bugatti Chiron

---

_See `src/version.js` `VERSION_HISTORY` for the machine-readable list._
