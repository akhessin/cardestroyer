# Car Destroyer - Claude Code Guide

## Project Overview
Car Destroyer is a fast-paced arcade game where players destroy cars while avoiding bicycles. Built with React and Firebase, featuring 13 unique destroyers, 35 levels, weekly leaderboards, and support for 10 languages.

**Critical Performance Requirement**: Game MUST maintain 60fps during gameplay.

## Quick Commands

### Essential Commands
```bash
npm run dev              # Start development server
npm run build            # Build for production
npm run deploy:all       # Deploy to Firebase + GitHub (RECOMMENDED)
npm run deploy:quick     # Quick deploy with auto-commit
npm run i18n:check       # Validate all translations
```

### Version Management
```bash
npm run deploy:patch     # Bug fixes (1.2.X)
npm run deploy:minor     # New features (1.X.0)
npm run deploy:major     # Breaking changes (X.0.0)
```

## Architecture Overview

### Core Structure
- **Single File Design**: `src/App.jsx` (11,000+ lines) - All game logic in one file for performance
- **Why?**: Minimizes module loading overhead, ensures consistent 60fps gameplay
- **Trade-off**: Harder to navigate but faster runtime performance

### Key Components
```
GameCanvas (lines 5300-6600)     # Core game loop and rendering
GameHeader (lines 6475-6609)     # Real-time UI with 60fps updates  
Shop (lines 9200-9500)           # Destroyer and super skill purchasing
Leaderboard (lines 9600-10000)   # Weekly competition system
IntroAnimation                   # Smooth onboarding experience
```

### State Management Pattern
```javascript
// Game uses refs for real-time values (60fps requirement)
const gameRefs = useRef({
  carsDestroyed: 0,
  timeRemaining: 30,
  score: 0,
  superSkillHits: 0
});

// UI reads from refs with requestAnimationFrame
useEffect(() => {
  const updateDisplay = () => {
    setDisplayValues({
      score: gameRefs.current.score
    });
    requestAnimationFrame(updateDisplay);
  };
}, []);
```

## Common Mistakes to Avoid

### 1. State vs Refs
❌ **WRONG**: Using React state for gameplay values
```javascript
const [score, setScore] = useState(0); // Causes lag
```

✅ **CORRECT**: Using refs for real-time updates
```javascript
scoreRef.current += 10; // Instant, no re-renders
```

### 2. Firebase + Safari
**Issue**: Safari throws CORS errors with Firebase
**Solution**: Errors are suppressed in safari-polyfill.js - ignore console warnings

### 3. Translation Keys
**Always** check all 10 language files when adding UI text:
```
src/locales/en.json, de.json, es.json, fr.json, it.json, 
pt.json, el.json, ro.json, zh.json, ja.json
```

### 4. Performance Killers
- Screen shake effects (disabled for smooth gameplay)
- Too many particles (limit: 500 active)
- Unoptimized collision detection
- State updates during game loop

## Deployment Checklist

### 🛑 GIT PUSH != DEPLOY (changed 2026-05-28 after an incident)

**Pushing commits to `main` does NOT deploy.** As of v2.2.16+, the GitHub Actions workflow (`.github/workflows/firebase-deploy.yml`) only deploys on:
- A version tag push matching `v*.*.*` (e.g. `git tag v2.2.17 && git push origin v2.2.17`)
- A manual run from the GitHub Actions UI ("Run workflow" button)

**Why this policy exists**: under the previous "push to main = auto-deploy" rule, two WIP commits (v2.2.17 SVG car, v2.2.18 photoreal PNG) made it to production within ~90 seconds despite the user explicitly saying "DO NOT DEPLOY". Code on main no longer implies code on prod.

**To deploy** (after committing AND user explicitly says ship it) — two equivalent triggers:
```bash
# From a machine with full git credentials:
git tag v2.4.7
git push origin v2.4.7        # CI auto-deploys this tag
```
Or dispatch the workflow (Actions UI "Run workflow" button, or from a Claude session via the GitHub MCP `actions_run_trigger` on `firebase-deploy.yml` with the target branch/ref).

**Claude Code remote sessions CANNOT push tags** — the git credentials are scoped to the working branch only (tag pushes 403). Use workflow_dispatch from those sessions; a successful dispatch deploy auto-creates the vX.Y.Z tag from `package.json` (v2.4.7+ workflow), so releases stay tagged either way.

**How CI verifies a deploy (v2.4.6+)**: the build emits `dist/version.json` (npm postbuild → `scripts/write-version-json.cjs`) and the workflow's gate polls `https://cardestroyer-a61d1.web.app/version.json` until it serves the `package.json` version (up to 5 min), dumping response diagnostics on failure. Do NOT "verify" a release by grepping the big JS bundle from CI — that false-failed three deploys on 2026-08-09 (runner-side fetches of the ~800KB asset returned wrong content while the release was verifiably live). Firestore rules deploy runs BEFORE the gate so a gate failure can't skip it; deploys are serialized via a concurrency group.

**Never deploy without explicit user approval, no matter how confident the change is.** Commit + push freely; deploy is gated.

### Pre-Deployment MUST DO:
1. ✓ **Bump version** — every prod deploy gets a new SemVer in `src/version.js` AND `package.json`, with a `VERSION_HISTORY` entry summarizing the change (USER POLICY: "i need you to bump every deployed update to a new version!" — 2026-05-25). Patch bump for fixes, minor for new features, major for breaking changes.
2. ✓ Run `npm run i18n:check` - All languages complete?
3. ✓ Test intro animation on Safari mobile
4. ✓ Verify 60fps maintained during gameplay
5. ✓ Check name change functionality works
6. ✓ Test super skills activation
7. ✓ Verify leaderboard updates
8. ✓ Build locally first: `npm run build`

### Deployment Commands
```bash
# ALWAYS use this for production:
npm run deploy:all

# This handles:
# - Version bumping
# - Changelog update  
# - Git commits with proper messages
# - Firebase deployment
# - GitHub push
```

## Game-Specific Patterns

### Adding a New Destroyer
1. Add to `DESTROYERS_DATA_BASE` array (line ~350)
2. Add translations to all 10 language files
3. Add super skill definition to `SUPER_SKILLS` object
4. Test weapon mechanics in game loop
5. Verify shop display and purchase flow

### Adding a New Level
1. Update `TOTAL_LEVELS` constant (currently 35)
2. Add level to appropriate theme in `LEVEL_THEMES`
3. Adjust `getLevelTarget()` for difficulty
4. Test road generation with `getNumberOfRoads()`

### Themed Vehicles System (v1.4.0+)
Each zone has 3 unique themed vehicles that:
- Appear ~50% of the time in their respective levels
- Give 1.5x points (15 base instead of 10)
- Have unique visual designs

Theme mapping:
- City Lights (1-5): taxi, deliveryVan, cityBus
- Desert (6-10): duneBuggy, safariJeep, camelTruck
- Ice World (11-15): snowplow, iceCreamTruck, skiPatrol
- Neon City (16-20): cybertruck, hoverCar, neonRacer
- Industrial (21-25): forklift, dumpTruck, cargoHauler
- Wasteland (26-30): warRig, scavengerBuggy, fuelTanker
- Volcanic (31-35): lavaTruck, researchRover, magmaTransport
- Coastal (36-40): beachBuggy, surfVan, lifeguardTruck
- Cosmic (41-45): spaceRover, antiGravCar, cosmicTransport
- Enchanted (46-50): fairyCarriage, mushroomCar, crystalTransporter

### Translation Workflow
```bash
# After adding new keys:
npm run i18n:validate    # Check structure
npm run i18n:detect      # Find missing translations
```

## Firebase Integration

### Key Collections
```
leaderboard_weekly/{weekId}/entries    # Weekly scores
player_trophies/{userId}               # Trophy counts
global_name_registry                   # Name availability
```

### Common Issues
- **Permission Errors**: Check Firestore rules
- **Offline Mode**: Persistence enabled by default
- **Name Conflicts**: 4-week availability window

## Performance Guidelines

### Particle System
- Max particles: 500 (combined gameplay + background)
- Particle pooling implemented for efficiency
- Background particles vary by level (15-40)

### Rendering Optimizations
- Canvas uses `desynchronized: true`
- Image smoothing enabled for quality
- Device pixel ratio considered
- Transform3d for hardware acceleration

### Memory Management
- Refs cleared on unmount
- Event listeners properly removed
- Animation frames cancelled
- Touch events cleaned up

## Testing Patterns

### Quick Gameplay Test
```javascript
// In console during dev:
gameRefs.current.carsDestroyed = 11;  // Near victory
gameRefs.current.timeRemaining = 5000; // 5 seconds left
```

### Super Skill Testing
```javascript
// Force activation:
superSkillHitsRef.current = 10;
activateSuperSkill();
```

### Level Jumping
```javascript
// In console:
playerData.unlockedLevels = Array.from({length: 35}, (_, i) => i + 1);
```

## Safari-Specific Considerations

1. **Intro Animation**: May show black screen - fixed with explicit frame rendering
2. **Touch Events**: Special handling for iOS Safari
3. **CORS Errors**: Suppressed but Firebase still works
4. **Scroll Issues**: Fixed positioning avoided

## Debug Commands

### Check Current State
```javascript
console.log({
  score: scoreRef.current,
  cars: carsDestroyedRef.current,
  time: gameTimeMsRef.current,
  particles: particlesRef.current.length
});
```

### Force Win/Loss
```javascript
// Win:
carsDestroyedRef.current = targetCarsForLevelRef.current;

// Loss:
gameTimeMsRef.current = 0;
```

## Known Issues & Workarounds

1. **Name Change Modal**: Uses local state component to avoid closure issues
2. **Super Skill Display**: Must check ownedSuperSkills array
3. **Button Text Overflow**: Wrapped in flex containers
4. **Leaderboard Flicker**: Sequential animation delays applied

## Productivity Tips

### Maximize Efficiency
- Use thinking modes appropriately (think, think hard, ultrathink)
- Batch related tasks in single sessions
- Keep CLAUDE.md updated with learnings
- Use slash commands for common operations
- Reference specific line numbers when discussing code

### Session Management
- Start with `/project:context-prime`
- Use `/compact` after major features
- Clear context when switching between unrelated tasks
- Run multiple instances for parallel work

## Update After Mistakes
When Claude makes an error, add it here to prevent recurrence:
- [Date] - [Issue] - [Solution]
- 2025-07-06 - Mirage effect using undefined cssHeight in game loop - Use cssCanvasHeight (defined in game loop) instead of cssHeight
- 2026-08-09 - v2.2.20 fixed the WRITE side of life persistence but left the READ side: the load path refilled lives when nextLivesResetTime was past without clearing the timestamp, making the refill fire on every reload (infinite lives) - Whenever a scheduled reset/refill is consumed, clear its trigger timestamp in the SAME change; audit both load and save sides when fixing persistence bugs
- 2026-08-09 - CI deploy gate grep'd the ~800KB bundle for the version string and false-failed 3 straight deploys (releases were live; the runner's fetches of the big asset returned wrong content) - Verify releases via a tiny dedicated endpoint (/version.json emitted at build), never by reading large CDN assets from CI; make failure paths dump the actual response so false negatives self-diagnose

---
Last Updated: 2025-07-06
Version: 1.4.0