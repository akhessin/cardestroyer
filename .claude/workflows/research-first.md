# Research-First Workflow

This workflow ensures thorough research before any implementation.

## Phase 1: Research (DO NOT SKIP)

### Understand the Request
- What is the user trying to achieve?
- What are the performance implications?
- How does this affect the 60fps requirement?

### Research Steps
1. **Search Existing Code**:
   - Use Grep to find related implementations
   - Check for similar patterns in App.jsx
   - Look for potential conflicts

2. **Check Side Effects**:
   - What other systems might be affected?
   - Are there Firebase implications?
   - Will this work on Safari mobile?

3. **Review History**:
   - Check version.js for related changes
   - Look for previous attempts in changelog
   - See if CLAUDE.md mentions this issue

## Phase 2: Planning

### Create Implementation Plan
1. List all files that need changes
2. Identify potential risks
3. Define success criteria
4. Plan rollback strategy

### Document Findings
- Summarize research results
- List implementation options
- Recommend best approach
- Note any concerns

## Phase 3: Get Approval

Present the plan to the user:
- Research summary
- Proposed implementation
- Risk assessment
- Alternative approaches

**WAIT FOR USER APPROVAL BEFORE PROCEEDING**

## Phase 4: Implementation

Only after approval:
1. Make changes incrementally
2. Test each step
3. Verify performance maintained
4. Update documentation

## Phase 5: Verification

- Run translation checks
- Test on Safari
- Verify 60fps maintained
- Update CLAUDE.md if needed