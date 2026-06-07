// One-time weekly-leaderboard scrub for the pre-v2.4.1 carry-over corruption.
// Admin (firebase-admin via gcloud ADC). DRY-RUN by default; pass --apply to write.
//   node scripts/weekly-scrub.mjs            # dry run (read-only)
//   node scripts/weekly-scrub.mjs --apply    # perform non-destructive updates
//
// Strategy (NON-DESTRUCTIVE — updates only, no deletes):
//   trueWeekScore = max(0, storedScore - prevWeekBoardBaseline[id])
//   - game_progress/main: set currentWeekScore = trueWeekScore (+ scrub marker)
//   - current-week board entry: set totalScore = trueWeekScore
// The prev-week board holds each player's end-of-last-week score = the baseline
// that bled into this week, so subtracting it isolates this week's real points.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');

const APPLY = process.argv.includes('--apply');
const PROJECT = 'cardestroyer-a61d1';
const APP_ID = '1:697751104520:web:ad679042e60851f21175bd';

// ── replicate getWeekId / getPreviousWeekId from App.jsx (ISO-8601) ──
const getWeekId = (date = new Date()) => { const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); const weekNumber = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7); return `${d.getUTCFullYear()}-W${String(weekNumber).padStart(2, '0')}`; };
const getPreviousWeekId = (currentWeekId) => { const [yearStr, weekNumStr] = currentWeekId.split('-W'); const year = parseInt(yearStr); const weekNum = parseInt(weekNumStr); const dateInCurrentWeek = new Date(Date.UTC(year, 0, (weekNum - 1) * 7 + 4)); dateInCurrentWeek.setUTCDate(dateInCurrentWeek.getUTCDate() - 7); return getWeekId(dateInCurrentWeek); };

admin.initializeApp({ projectId: PROJECT });
const db = admin.firestore();

const boardPath = (weekId) => `artifacts/${APP_ID}/public/data/leaderboard_weekly/${weekId}/entries`;
const progressPath = (uid) => `artifacts/${APP_ID}/users/${uid}/game_progress/main`;

const CUR = getWeekId();
const PREV = getPreviousWeekId(CUR);
const SCRUB_MARK = `${CUR}-carryover-fix-v2.4.1`;

const fmt = (n) => (n ?? 0).toLocaleString('en-US');

async function main() {
  console.log(`\n${APPLY ? '🛠  APPLY' : '🔍 DRY-RUN'}  weekly scrub  (current=${CUR}, prev=${PREV})\n`);

  // 1) prev-week board → baseline map {id: score}
  const prevSnap = await db.collection(boardPath(PREV)).get();
  const baseline = {};
  prevSnap.forEach(d => { baseline[d.id] = Number(d.data().totalScore) || 0; });
  console.log(`prev-week board (${PREV}): ${prevSnap.size} entries (baseline reference)`);

  // 2) current-week board entries
  const curSnap = await db.collection(boardPath(CUR)).get();
  console.log(`current-week board (${CUR}): ${curSnap.size} entries\n`);

  // 3) all game_progress docs
  const userRefs = await db.collection(`artifacts/${APP_ID}/users`).listDocuments();
  const progress = [];
  for (const uref of userRefs) {
    const snap = await uref.collection('game_progress').doc('main').get();
    if (snap.exists) progress.push({ uid: uref.id, ...snap.data() });
  }
  console.log(`game_progress docs scanned: ${progress.length}\n`);

  // ── Analyse board entries ──
  const boardPlan = [];
  curSnap.forEach(d => {
    const cur = Number(d.data().totalScore) || 0;
    const base = baseline[d.id] || 0;
    const already = d.data().scrubReason === SCRUB_MARK; // idempotency: never re-scrub
    const truth = already ? cur : Math.max(0, cur - base);
    boardPlan.push({ id: d.id, name: d.data().name, stored: cur, baseline: base, truth, delta: cur - truth, already });
  });
  boardPlan.sort((a, b) => b.stored - a.stored);

  console.log('── current-week BOARD entries (stored → reconstructed) ──');
  for (const p of boardPlan) {
    const flag = p.delta > 0 ? `  ⚠ -${fmt(p.delta)} carry-over` : (baseline[p.id] === undefined ? '  (no prev entry)' : '  ✓ clean');
    console.log(`  ${(p.name||'?').padEnd(16)} ${fmt(p.stored).padStart(9)} → ${fmt(p.truth).padStart(9)}${flag}`);
  }

  // ── Analyse game_progress ──
  // ONLY docs tagged with the LIVE week carry bug corruption (the rollover bug
  // advanced currentWeekId to the live week and persisted a carried-over score).
  // Docs tagged with any OTHER (older) week are just normal stale docs — a
  // player's last-played-week score sitting idle; they self-reset to 0 on their
  // next load (the stale-week path, reinforced by v2.4.1). We deliberately leave
  // those untouched to keep the write blast-radius minimal.
  const progPlan = [];
  for (const pr of progress) {
    const onLiveWeek = pr.currentWeekId === CUR;
    const cur = Number(pr.currentWeekScore) || 0;
    const base = baseline[pr.uid] || 0;
    const alreadyScrubbed = pr.weeklyScrubEpoch === SCRUB_MARK; // idempotency guard
    const truth = alreadyScrubbed ? cur : Math.max(0, cur - base);
    // Only live-week docs with a real carry-over delta are scrubbed.
    const change = onLiveWeek && !alreadyScrubbed && (cur !== truth);
    progPlan.push({ uid: pr.uid, name: pr.playerName, weekId: pr.currentWeekId, stored: cur, baseline: base, truth, onLiveWeek, change });
  }
  const changed = progPlan.filter(p => p.change);
  const staleLeft = progPlan.filter(p => !p.onLiveWeek && p.stored > 0).length;
  console.log(`\n── game_progress: ${changed.length} live-week doc(s) to scrub (of ${progress.length} scanned) ──`);
  for (const p of changed.sort((a,b)=>b.stored-a.stored)) {
    console.log(`  ${(p.name||'?').padEnd(16)} week=${p.weekId||'∅'} ${fmt(p.stored).padStart(9)} → ${fmt(p.truth).padStart(9)}`);
  }
  console.log(`  (${staleLeft} stale older-week docs left untouched — they self-reset to 0 on next load)`);

  if (!APPLY) {
    console.log(`\n🔍 DRY-RUN only — no writes. Re-run with --apply to perform the updates.\n`);
    return;
  }

  // ── APPLY (non-destructive updates) ──
  let bw = 0, pw = 0;
  for (const p of boardPlan) {
    if (p.stored === p.truth) continue;
    await db.doc(`${boardPath(CUR)}/${p.id}`).set({ totalScore: p.truth, scrubbedAt: admin.firestore.FieldValue.serverTimestamp(), scrubReason: SCRUB_MARK }, { merge: true });
    bw++;
  }
  for (const p of progPlan) {
    if (!p.change) continue;
    await db.doc(progressPath(p.uid)).set({ currentWeekScore: p.truth, currentWeekId: CUR, weeklyScrubEpoch: SCRUB_MARK, lastUpdated: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    pw++;
  }
  console.log(`\n✅ APPLIED — board entries updated: ${bw}, game_progress docs updated: ${pw}\n`);
}

main().then(() => process.exit(0)).catch(e => { console.error('SCRUB ERROR:', e); process.exit(1); });
