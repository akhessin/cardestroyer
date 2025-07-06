# Safe Deployment Workflow

Ensures zero-downtime, safe deployments with rollback capability.

## Pre-Deployment Phase

### 1. Code Freeze
- No new changes during deployment
- All features merged and tested
- Version number decided

### 2. Pre-Flight Checks
```bash
# Run all checks
npm run i18n:check
npm run lint
npm run build
```

### 3. Create Safety Net
```bash
# Tag current version for rollback
git tag pre-deploy-$(date +%Y%m%d-%H%M%S)
git push origin --tags

# Document current Firebase state
firebase hosting:releases:list > releases-backup.txt
```

## Deployment Phase

### 1. Version Management
- Update version in package.json
- Update APP_VERSION in src/version.js
- Add comprehensive changelog entry

### 2. Final Verification
- [ ] Intro animation tested
- [ ] Game runs at 60fps
- [ ] All destroyers work
- [ ] Super skills activate
- [ ] Leaderboard updates
- [ ] Name change works
- [ ] Safari mobile tested

### 3. Deploy Command
```bash
# Use the all-in-one deployment
npm run deploy:all
```

## Post-Deployment Phase

### 1. Immediate Verification
- Visit https://cardestroyer-a61d1.web.app
- Check version number displayed
- Test core gameplay loop
- Verify Firebase connectivity

### 2. Monitor for Issues
- Check browser console for errors
- Test on multiple devices
- Verify leaderboard updates
- Check translation display

### 3. User Communication
- Note deployment in team channel
- Document any issues found
- Update status dashboard

## Rollback Procedure (If Needed)

### Quick Rollback
```bash
# Find the last working version
git tag -l | grep pre-deploy | tail -5

# Checkout that version
git checkout pre-deploy-YYYYMMDD-HHMMSS

# Rebuild and deploy
npm run build
firebase deploy --only hosting
```

### Firebase Rollback
```bash
# List recent releases
firebase hosting:releases:list

# Rollback to specific release
firebase hosting:rollback
```

## Post-Mortem (If Rollback Needed)

1. Document what went wrong
2. Update CLAUDE.md with issue
3. Create fix plan
4. Test more thoroughly
5. Retry deployment

## Success Criteria

- [ ] Site loads without errors
- [ ] Version number updated
- [ ] Core features functional
- [ ] No performance regression
- [ ] Mobile experience intact
- [ ] Leaderboard operational