# Plan & Review Workflow

Creates a detailed plan before any implementation.

## Step 1: Analyze Request

### Questions to Answer:
- What feature/fix is requested?
- What's the current implementation?
- What are the constraints?
- What's the expected outcome?

## Step 2: Create Detailed Plan

### Plan Structure:
```markdown
# Implementation Plan: [Feature/Fix Name]

## Overview
[Brief description of what we're doing]

## Current State
- How it works now
- Known issues
- Related code locations

## Proposed Changes
1. [Change 1] - File: path/to/file (lines X-Y)
2. [Change 2] - File: path/to/file (lines X-Y)
3. [Change 3] - File: path/to/file (lines X-Y)

## Implementation Steps
- [ ] Step 1: [Description]
- [ ] Step 2: [Description]
- [ ] Step 3: [Description]

## Testing Plan
- [ ] Test case 1
- [ ] Test case 2
- [ ] Safari mobile test
- [ ] Performance verification

## Risks & Mitigation
- Risk 1: [Description] → Mitigation: [Plan]
- Risk 2: [Description] → Mitigation: [Plan]

## Rollback Plan
1. Git commands to revert
2. Firebase deployment rollback
3. Verification steps

## Success Criteria
- [ ] Feature works as expected
- [ ] No performance regression
- [ ] All tests pass
- [ ] Works on Safari
```

## Step 3: Review Checklist

Before implementation:
- [ ] Plan covers all edge cases
- [ ] Performance impact assessed
- [ ] Safari compatibility considered
- [ ] Translation needs identified
- [ ] Deployment strategy clear

## Step 4: Get Approval

Present plan to user and wait for approval.

## Step 5: Execute Plan

Follow the implementation steps exactly as planned.

## Step 6: Post-Implementation

- Update CLAUDE.md with lessons learned
- Document any deviations from plan
- Note unexpected issues for future reference