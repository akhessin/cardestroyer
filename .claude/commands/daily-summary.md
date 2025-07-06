---
description: Get a daily summary of what changed and what needs attention
---

Provide a comprehensive daily summary for Car Destroyer:

## 1. Recent Changes
Check and summarize:
- Recent commits: !git log --oneline -10
- Modified files: !git status --short
- Current version from src/version.js

## 2. Build Status
- Run: !npm run build
- Check for any build warnings or errors

## 3. Translation Status  
- Run: !npm run i18n:check
- Highlight any missing translations

## 4. Performance Metrics
Review App.jsx for:
- Current particle limits
- Any new performance-impacting code
- Frame rate optimizations needed

## 5. Firebase Status
- Check recent deployments
- Any error patterns in console
- Leaderboard functionality

## 6. Action Items
Based on the above, list:
- [ ] Urgent fixes needed
- [ ] Features in progress
- [ ] Documentation updates required
- [ ] Testing priorities

## 7. Deployment Readiness
Is the current build ready for deployment?
- Yes/No and why
- Any blockers?

Provide a concise summary focusing on what needs immediate attention.