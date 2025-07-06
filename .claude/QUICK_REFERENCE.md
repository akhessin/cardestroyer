# Claude Code Quick Reference - Car Destroyer

## 🚀 Essential Commands

### Daily Workflow
```bash
/project:context-prime     # Start your day - load full context
/project:daily-summary     # Check what needs attention
/project:think-game       # Complex problem solving
```

### Development
```bash
/project:test-destroyer [name]   # Test specific destroyer
/project:add-level [number]      # Add new level
/project:verify-translations     # Check all languages
/project:check-performance       # Analyze FPS impact
```

### Deployment
```bash
npm run check:predeploy    # Pre-flight checks
/project:safe-deploy       # Deploy with safety
npm run health:check       # Post-deploy verification
npm run rollback -l        # List rollback options
```

## 🧠 Thinking Modes

| Use Case | Command | Tokens | Example |
|----------|---------|--------|---------|
| Simple fix | (none) | 500-1K | "Fix typo in button text" |
| Debug | `think` | ~4K | "think why particles cause lag" |
| Feature | `think hard` | ~10K | "think hard about new destroyer mechanics" |
| Complex | `ultrathink` | ~32K | "ultrathink collision optimization strategy" |

## 📁 Project Structure

```
.claude/
├── commands/          # Your slash commands
├── workflows/         # Multi-step processes
├── templates/         # Code templates
├── hooks.json        # Safety rules
└── QUICK_REFERENCE.md # This file

CLAUDE.md             # Project brain (auto-loaded)
scripts/
├── pre-deploy-check.sh
├── rollback.sh
└── health-check.js
```

## ⚡ Performance Rules

1. **ALWAYS use refs** for real-time game values
2. **NEVER use setState** in game loop
3. **Max 500 particles** active at once
4. **60fps is non-negotiable**

## 🌍 Translation Workflow

1. Add key to English first: `src/locales/en.json`
2. Run: `/project:verify-translations`
3. Add suggested translations to all 10 files
4. Test with language selector

## 🚨 Common Pitfalls

### Safari Issues
- Black screens → Check intro animation
- CORS errors → Already suppressed, ignore
- Touch not working → Check event handlers

### Performance
- Lag during gameplay → Check particle count
- Frame drops → Profile with `/project:check-performance`
- Memory leaks → Check ref cleanup

### Deployment
- Version mismatch → Update both package.json AND version.js
- Firebase errors → Check console for permissions
- Rollback needed → `npm run rollback -v 1.2.83`

## 🔄 Workflows

### Bug Fix Flow
1. `/project:daily-summary` - Check current state
2. Research with `Grep` and `Read`
3. `think` about the solution
4. Implement fix
5. `/project:verify-translations` if UI changed
6. `npm run check:predeploy`
7. `/project:safe-deploy`

### New Feature Flow
1. Use `research-first.md` workflow
2. Create plan with `plan-review.md`
3. Get approval
4. Implement incrementally
5. Test thoroughly
6. Update CLAUDE.md
7. Deploy with `safe-deploy.md`

## 🎮 Game-Specific

### Test Commands (Console)
```javascript
// Skip to any level
playerData.unlockedLevels = Array.from({length: 35}, (_, i) => i + 1);

// Test super skill
superSkillHitsRef.current = 10;
activateSuperSkill();

// Force win
carsDestroyedRef.current = targetCarsForLevelRef.current;

// Add coins
playerData.coins += 1000;
```

## 📞 Help & Issues

- Check CLAUDE.md for known issues
- Update CLAUDE.md when you find solutions
- Use workflows for complex tasks
- Remember: "The robot REALLY wants to commit"

---
Last Updated: 2025-07-05
Pro Tip: Start every session with `/project:context-prime`