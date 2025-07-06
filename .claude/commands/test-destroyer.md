---
description: Test specific destroyer mechanics and super skills
allowed-tools: Read, Grep, Bash(npm run dev)
---

Test the destroyer mechanics for: $ARGUMENTS

Please perform the following checks:

1. **Weapon Behavior**:
   - Find the destroyer definition in DESTROYERS_DATA_BASE
   - Check projectile type, color, shape, size
   - Verify fire rate and damage values
   - Test special weapon patterns (spread, laser, etc.)

2. **Super Skill**:
   - Locate super skill in SUPER_SKILLS object
   - Verify activation after 10 hits
   - Check skill duration and effects
   - Test visual feedback

3. **Shop Integration**:
   - Verify purchase flow
   - Check cost deduction
   - Confirm unlock persistence

4. **Performance Impact**:
   - Monitor particle generation
   - Check collision detection efficiency
   - Verify 60fps maintained

5. **Console Commands for Testing**:
```javascript
// Select destroyer
playerData.selectedDestroyer = '$ARGUMENTS';
playerData.ownedDestroyers.push('$ARGUMENTS');

// Test super skill
superSkillHitsRef.current = 10;
activateSuperSkill();
```

Report any issues or unexpected behaviors.