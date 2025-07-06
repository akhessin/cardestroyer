---
description: Deploy with comprehensive safety checks and rollback preparation
allowed-tools: Bash, Read
---

Perform a safe deployment to production:

## Pre-Deployment Checks

1. **Translation Validation**:
   !npm run i18n:check

2. **Build Test**:
   !npm run build

3. **Version Check**:
   - Review src/version.js changelog
   - Confirm version increment is appropriate

4. **Critical Features Test**:
   - [ ] Intro animation works
   - [ ] Game maintains 60fps
   - [ ] Name change functions
   - [ ] Super skills activate
   - [ ] Leaderboard updates
   - [ ] All destroyers purchasable

5. **Safari Compatibility**:
   - [ ] No black screens
   - [ ] Touch controls work
   - [ ] No console errors breaking gameplay

## Deployment Process

1. **Create Rollback Point**:
   !git tag rollback-$(date +%Y%m%d-%H%M%S)

2. **Deploy**:
   !npm run deploy:all

3. **Post-Deployment Verification**:
   - Check https://cardestroyer-a61d1.web.app
   - Test core gameplay
   - Verify leaderboard connectivity
   - Confirm version updated

## Rollback Commands (if needed)
```bash
# List recent tags
git tag -l | tail -10

# Rollback to specific version
git checkout [rollback-tag]
npm run build
firebase deploy --only hosting
```

Report deployment status and any issues encountered.