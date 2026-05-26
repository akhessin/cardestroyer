# Changelog

All notable changes to Car Destroyer will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.1.7] - 2026-05-26

### Patch
- fix: v2.1.8 — silence spurious permission-denied modal during migration

## [2.1.6] - 2026-05-26

### Patch
- fix: v2.1.7 — actually consume migration token + don't strand user on onboarding
- fix: v2.1.6 — CF service account permission for custom token signing

## [2.1.5] - 2026-05-26

### Patch
- fix: v2.1.5 — old domain ALWAYS redirects, debounce was preventing the migration

## [2.1.4] - 2026-05-26

### Patch
- feat: v2.1.4 — hardened migration with rate-limit + custom-claim suppression

## [2.1.3] - 2026-05-26

### Patch
- feat: v2.1.3 — recover-profile banner for direct visitors to cardestroyer.de

## [2.1.2] - 2026-05-26

### Patch
- feat: v2.1.2 — zero-click domain migration via Firebase custom token bridge

## [2.1.1] - 2026-05-26

### Patch
- fix: spawn rate guarantees target cars in 30s window

## [2.1.0] - 2026-05-26

### Minor
- feat: v2.1 realism upgrade — shadows, road textures, ambient overlays
- Merge pull request #14 from akhessin/feat/v2.0.3-canonical-link
- chore(version): correct v2.0.3 release date to deploy date
- feat(v2.0.3): add canonical link + custom-domain migration guide
- Merge pull request #13 from akhessin/fix/v2.0.2-destroyer-sprites-redesign
- fix(v2.0.2): 12 distinct destroyer archetypes + transparent backgrounds
- Merge pull request #12 from akhessin/chore/v2.0.1-bump
- chore(release): bump 2.0.0 → 2.0.1
- Merge pull request #11 from akhessin/fix/v2-three-issues
- fix(v2.0): boot watchdog — prevent 2-min loading spinner on slow Firestore
- fix(v2.0): three production issues — zone-intro overflow, sniper defense, per-destroyer sprites
- Merge pull request #10 from akhessin/fix/firestore-rules-match-app-paths
- fix(firestore): rules now match app's real artifacts/* paths
- fix(ci): firestore:rules auth via GOOGLE_APPLICATION_CREDENTIALS (#9)
- Merge v2.0.0 — showroom edition (full luxury rebuild)
- release(v2.0.0): showroom edition — full luxury rebuild
- feat(v1.9.0): cinematic zone intros v2 — hero key-art + multi-stage choreography
- fix(v1.9.0): F1 lives visibility + F2 Play CTA prominence + F3 zone i18n
- feat(v1.9.0-alpha): zone-intro cinematics + Level-Complete redesign
- feat(menu): bump Play CTA prominence per F2 hierarchy fix
- feat(v1.9.0): Aqua/Liquid Glass + side-profile Bugatti + clarity fixes
- feat(menu): metallic champagne edge on Play CTA
- feat(menu): luxury palette + showroom spotlight + champagne Play ring
- feat(menu): premium chrome+gold title (judge consensus fix)
- feat(menu+UI): cycle 2 polish — hide scrollbars, nowrap buttons, strip colons
- fix(menu): force overflow-hidden on App root + bump coin chip padding
- feat(v1.9.0-alpha): full-page capture + menu APPDIIV cycle 1 (8.6→9.0)
- fix(levels): two-suns bug on level 6 + cross-theme depth haze
- feat(v1.9.0-alpha): premium redesign — share trans + level-select + modal
- feat(v1.9.0-alpha): consistency pass — emoji → lucide icons across UI
- feat(v1.9.0-alpha): R1 hero shop cards + canvas player fix + R6 audit overlay
- feat(v1.9.0-alpha): 13 unique destroyers + de-boxify + kinetic confetti + R2/R3 removal
- fix(name-check): cancel timeout when check resolves to silence false warning
- fix(onboarding): cap name-check at 6s; disable PWA service worker
- feat(shop): surface H1-bis destroyer sprites on shop cards
- feat(v1.9.0-alpha): premium rollout — H1 + H1-bis + H2 + H3 + P1/3/7/10 + F1 + F2

## [1.8.1] - 2026-05-24

### Patch — Critical Bug Fixes
- **Fix levels 41–45 (Cosmic Nebula) freezing on entry.** The `cosmicNebula` background renderer referenced `shouldRenderComplex` and `quality` without declaring them in scope, throwing `ReferenceError` every frame and killing the game loop. No player car, no vehicle spawns, score stuck at 0. Added the missing const declarations to match the `apocalypticWasteland` and `enchantedForest` cases. See `src/App.jsx:9494`.
- **Fix Safari title-hover bug.** Hovering "CAR" or "DESTROYER" on the main menu made the word disappear due to a WebKit text-clip + 3D-perspective repaint glitch triggered by a nested `<span>` with `hover:*` transitions. Removed the inner spans entirely (the title is decorative). See `src/App.jsx:18292` and `:18313`.

## [1.8.0] - 2025-11-15

### Major Release - Security & Infrastructure
- **BREAKING**: Updated Firebase SDK from 11.9.1 to 12.6.0 (major version)
- Updated React and React-DOM to 19.2.0 (latest stable)
- Updated lucide-react to 0.553.0
- Fixed all 5 security vulnerabilities (Vite, ESLint, js-yaml, brace-expansion)
- **CRITICAL**: Tightened Firestore security rules (closed all open access points)
  - Player progress now restricted to owner-only access
  - Added leaderboard entry validation
  - Prevented leaderboard deletion
  - Changed default fallback from allow-all to deny-all
  - Added global name registry and player data security rules
- Set up GitHub Actions for automated CI/CD deployment
- Added automated deployment on push to main and claude/* branches
- Fixed Firebase hosting configuration (added site name)
- Build tested successfully with no breaking changes

## [1.7.30] - 2025-07-29

### Patch
- Optimized all level themes for consistent 60fps performance
- Enhanced gradient caching for Enchanted Forest levels (45-50)
- Improved Cosmic Nebula theme performance (41-45)
- Optimized Apocalyptic Wasteland rendering (26-30)
- Added quality-based particle scaling for all themes
- Integrated enchanted particles with performance system
- Fixed frame stuttering on M1 MacBook Pro
- Reduced GPU load across all level backgrounds

## [1.4.0] - 2025-07-07

### Minor


## [1.3.8] - 2025-07-06

### Patch


## [1.3.7] - 2025-07-06

### Patch
- Deploy version 1.3.6 to production
- Fix critical bug: levels 6-10 unplayable due to hoisting issue
- Deploy version 1.3.6 to production
- Desert Adventures: Complete immersive redesign of levels 6-10
- Deploy to production

## [1.3.6] - 2025-07-06

### Patch


## [1.3.5] - 2025-07-06

### Patch


## [1.3.4] - 2025-07-06

### Patch
- Revert desertDusk and cyberpunkCity backgrounds to v1.2.50

## [1.3.3] - 2025-07-06

### Patch
- Remove performance-heavy effects from levels 6-10

## [1.3.2] - 2025-07-06

### Patch
- Fix critical performance issues in levels 6-10 and 16-20

## [1.3.1] - 2025-07-06

### Patch
- Fix broken backgrounds for levels 1-20

## [1.3.0] - 2025-07-06

### Minor
- Deploy version 1.2.84 to production
- Add animated billboards and helicopter to night city background
- Deploy version 1.2.84 to production
- Add 15 new levels (36-50) with 3 immersive themes
- Add automated deployment to both Firebase and GitHub
- Fix name change functionality and add missing translations (v1.2.84)
- Fix critical initialization error (v1.2.76)
- Fix destroyer shop UI issues (v1.2.75)
- Fix super skill progress tracking with real-time updates (v1.2.74)
- Rebuild gameplay header with real-time updates (v1.2.73)
- Fix hardcoded theme names in level selection (v1.2.72)
- Add missing 'coins' translations to 6 language files
- Clean up destroyer shop UI for better space utilization
- Improve destroyer shop UI and add detailed descriptions
- Update localization files and App.jsx
- Major UI redesign for shop, leaderboard, and help pages (v1.2.71)
- Fix Safari mobile intro animation and excessive re-renders (v1.2.70)
- Fix Safari mobile intro and scroll issues
- Fix Safari mobile scroll issues by preventing constant re-renders
- Fix Safari mobile black screen and scrolling issues
- Add Safari mobile debugging logs for black screen issue
- fix: mobile Safari scrolling and width issues (v1.2.60)
- feat: complete redesign of scrolling architecture (v1.2.59)
- fix: critical scrolling issue on Destroyer page (v1.2.58)
- fix: resolve scrolling issue on Destroyer/Shop page (v1.2.57)
- fix: thoroughly resolve Safari intro animation issues (v1.2.56)
- fix: resolve intro animation and text visibility issues (v1.2.55)
- fix: version display and Safari intro animation completion
- fix: Safari performance and scrolling issues

## [1.2.53] - 2025-07-04

### Patch


## [1.2.52] - 2025-07-04

### Patch


## [1.2.51] - 2025-07-03

### Patch
- docs: add Git and GitHub setup documentation

## [1.2.50] - 2025-07-03

### Added
- Git version control system implementation
- CHANGELOG.md for tracking all changes
- Proper semantic versioning with Git tags
- GitHub repository integration

### Changed
- Updated headline styling with creative fire and chrome effects
- Improved responsive design for title display
- Enhanced spacing above main menu title
- Font updates: system-ui for intro, Bungee 700 for game menu

### Fixed
- Missing translation for accessibility.shortcut.skipToMain
- Empty leaderboard display issue
- Leaderboard styling improvements (borders, animations)
- Title font consistency across screens
- Coins display styling
- Intro animation restarting issue
- Intro animation black screen bug
- Game page styling (background, spacing, button animations)
- Glass morphism effects on buttons
- Mobile Safari scrolling on shop/destroyer pages

### Previous Versions
See `src/version.js` for the complete version history prior to Git implementation.