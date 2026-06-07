// Validation for the v2.4.1 weekly-reset fix.
// Run: node test/weeklyScore.test.mjs
// Imports the REAL shipped helper (src/weeklyScore.js) — no copy, no drift.
import assert from 'node:assert/strict';
import { reconcileWeeklyScore } from '../src/weeklyScore.js';

const LIVE = '2026-W24';   // the live ISO week
const PREVW = '2026-W23';  // last week (stale)
const PREV2 = '2026-W22';  // two weeks ago (stale)

let passed = 0;
const check = (name, got, expectScore) => {
  assert.equal(got.currentWeekId, LIVE, `${name}: currentWeekId must realign to ${LIVE}, got ${got.currentWeekId}`);
  assert.equal(got.currentWeekScore, expectScore, `${name}: currentWeekScore expected ${expectScore}, got ${got.currentWeekScore}`);
  console.log(`  ✓ ${name}  → {${got.currentWeekId}, ${got.currentWeekScore}}`);
  passed++;
};

// The OLD (buggy) merge logic, replicated to demonstrate the regression it caused.
const oldBuggy = (prev, remote, synced) => synced
  ? ((typeof remote.currentWeekScore === 'number') ? remote.currentWeekScore : prev.currentWeekScore)
  : Math.max(prev.currentWeekScore || 0, remote.currentWeekScore || 0);

console.log('\nWeekly-reset fix — reconcileWeeklyScore\n');

// ── The bug: fresh load in a new week, stale cloud doc flows back via onSnapshot ──
console.log('Core bug (stale remote week must NOT bleed into the new week):');
{
  const prev = { currentWeekId: LIVE, currentWeekScore: 0 };       // load just reset
  const remote = { currentWeekId: PREVW, currentWeekScore: 50000 }; // stale cloud doc
  check('S1 anon  fresh-load + stale remote', reconcileWeeklyScore(prev, remote, false, LIVE), 0);
  check('S2 synced fresh-load + stale remote', reconcileWeeklyScore(prev, remote, true,  LIVE), 0);
  // Prove the old logic was wrong:
  assert.equal(oldBuggy(prev, remote, false), 50000, 'old anon should have reverted to 50000');
  assert.equal(oldBuggy(prev, remote, true), 50000, 'old synced should have reverted to 50000');
  console.log('    (old logic returned 50000 here — the reverted carry-over that broke the reset)');
}

// ── This week's legitimate progress must survive a stale remote ──
console.log('\nDo not wipe this device\'s current-week progress:');
{
  const prev = { currentWeekId: LIVE, currentWeekScore: 1200 };     // played this week here
  const remote = { currentWeekId: PREVW, currentWeekScore: 50000 }; // stale
  check('S3 anon  keep local this-week', reconcileWeeklyScore(prev, remote, false, LIVE), 1200);
  check('S4 synced keep local this-week', reconcileWeeklyScore(prev, remote, true,  LIVE), 1200);
}

// ── Legitimate SAME-week cross-device sync must still work (v2.2.0 semantics) ──
console.log('\nSame-week cross-device sync still works:');
{
  const prev = { currentWeekId: LIVE, currentWeekScore: 1200 };
  const remote = { currentWeekId: LIVE, currentWeekScore: 3000 };  // higher, same week
  check('S5 synced remote-wins same-week', reconcileWeeklyScore(prev, remote, true,  LIVE), 3000);
  check('S6 anon  max same-week',          reconcileWeeklyScore(prev, remote, false, LIVE), 3000);
}
{
  // synced "remote wins" must hold even when remote is LOWER (authoritative latest)
  const prev = { currentWeekId: LIVE, currentWeekScore: 5000 };
  const remote = { currentWeekId: LIVE, currentWeekScore: 4000 };
  check('S7 synced remote-wins even if lower', reconcileWeeklyScore(prev, remote, true, LIVE), 4000);
  // anon keeps the higher value as a data-loss safety net
  check('S8 anon  keeps higher (safety net)',  reconcileWeeklyScore(prev, remote, false, LIVE), 5000);
}

// ── Both sides stale → the new week genuinely starts at 0 ──
console.log('\nBoth sides stale → fresh week starts at 0:');
{
  const prev = { currentWeekId: PREVW, currentWeekScore: 40000 };
  const remote = { currentWeekId: PREV2, currentWeekScore: 50000 };
  check('S9 synced both-stale', reconcileWeeklyScore(prev, remote, true,  LIVE), 0);
  check('S10 anon both-stale',  reconcileWeeklyScore(prev, remote, false, LIVE), 0);
}

// ── Robustness: missing / undefined fields ──
console.log('\nRobustness (missing fields, no weekId):');
{
  check('S11 empty objects',     reconcileWeeklyScore({}, {}, false, LIVE), 0);
  check('S12 null inputs',       reconcileWeeklyScore(null, null, true, LIVE), 0);
  const prev = { currentWeekId: LIVE, currentWeekScore: 800 };
  check('S13 remote has no week', reconcileWeeklyScore(prev, { currentWeekScore: 9999 }, false, LIVE), 800);
}

console.log(`\n✅ All ${passed} assertions passed.\n`);
