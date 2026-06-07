// weeklyScore.js — Car Destroyer
// Week-aware reconciliation of a player's weekly leaderboard score during
// real-time (onSnapshot) cross-device sync.
//
// WHY THIS EXISTS (the weekly-reset bug, fixed v2.4.1):
// The weekly leaderboard is partitioned by ISO week — reads/writes go to
// `leaderboard_weekly/{weekId}/entries`, so a new week is a fresh, empty
// collection. For the board to actually look reset, each player's
// `currentWeekScore` must drop to 0 at the week boundary. The initial load
// (loadPlayerDataFromFirestore) does zero it correctly when the stored week is
// stale — but the very next real-time snapshot used to carry the still-stale
// cloud doc back and revert it, because the merge reconciled currentWeekScore
// with WEEK-BLIND rules (synced → remote-wins; anonymous → Math.max) and never
// reconciled currentWeekId. A past week's score therefore flowed into the new
// week and was then persisted, defeating the reset.
//
// This helper applies the SAME rollover guard the load path uses: a weekly
// score only counts if it belongs to the live ISO week; a score tagged with any
// other week contributes 0. It also returns the live weekId so the score field
// and the week field can never describe different weeks.
//
// Pure + dependency-free on purpose, so it is unit-testable in isolation
// (see test/weeklyScore.test.mjs). `liveWeekId` is injected by the caller
// (App.jsx passes getWeekId()).
//
// @param {{currentWeekId?: string, currentWeekScore?: number}} prev   - local state before merge
// @param {{currentWeekId?: string, currentWeekScore?: number}} remote - incoming Firestore doc
// @param {boolean} synced   - true for password-protected (cross-device authoritative) accounts
// @param {string}  liveWeekId - the current ISO week id, e.g. "2026-W24"
// @returns {{currentWeekId: string, currentWeekScore: number}}
export function reconcileWeeklyScore(prev, remote, synced, liveWeekId) {
  const p = prev || {};
  const r = remote || {};
  const remoteFresh = r.currentWeekId === liveWeekId;
  // A stale week's score is worth 0 toward the live week — this is what makes
  // the weekly leaderboard reset.
  const remoteScore = remoteFresh ? (Number(r.currentWeekScore) || 0) : 0;
  const prevScore = (p.currentWeekId === liveWeekId) ? (Number(p.currentWeekScore) || 0) : 0;

  // synced (password) accounts keep "remote wins" — but ONLY when remote is for
  //   the live week; a stale remote week must never wipe this device's
  //   legitimate current-week progress.
  // anonymous accounts keep the higher LIVE-week value (data-loss safety net),
  //   so last week's score can no longer Math.max its way into the new week.
  const currentWeekScore = synced
    ? (remoteFresh ? remoteScore : prevScore)
    : Math.max(prevScore, remoteScore);

  return { currentWeekId: liveWeekId, currentWeekScore };
}
