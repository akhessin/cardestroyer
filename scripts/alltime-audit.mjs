// Read-only AUDIT of the all-time leaderboard for carry-over inflation.
//   node scripts/alltime-audit.mjs
// The all-time board stores each player's best-single-weekly-score (the max
// currentWeekScore ever submitted). The pre-v2.4.1 bug made currentWeekScore
// CUMULATIVE across weeks, so inflated values were submitted here too.
//
// Reconstruction: pull every weekly-board entry for the player, sort by week.
// During a cumulative run the per-week REAL points = thisWeek - prevWeek; a DROP
// between consecutive played weeks marks a clean reset (use the raw value). The
// true best-single-week = max of those per-week reals. NO WRITES.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');

const APP_ID = '1:697751104520:web:ad679042e60851f21175bd';
admin.initializeApp({ projectId: 'cardestroyer-a61d1' });
const db = admin.firestore();
const fmt = (n) => (n ?? 0).toLocaleString('en-US');

async function main() {
  const allTimePath = `artifacts/${APP_ID}/public/data/leaderboard_alltime`;
  const weeklyRoot = `artifacts/${APP_ID}/public/data/leaderboard_weekly`;

  // 1) all-time entries
  const atSnap = await db.collection(allTimePath).get();
  const allTime = {};
  atSnap.forEach(d => { allTime[d.id] = { name: d.data().name, score: Number(d.data().totalScore) || 0 }; });
  console.log(`\nall-time board: ${atSnap.size} entries\n`);

  // 2) every weekly board → per-player history
  const weekDocs = await db.collection(weeklyRoot).listDocuments();
  const weekIds = weekDocs.map(w => w.id).sort();
  const hist = {}; // uid -> [{week, score}]
  let totalEntries = 0;
  for (const wd of weekDocs) {
    const entries = await wd.collection('entries').get();
    entries.forEach(e => { (hist[e.id] ||= []).push({ week: wd.id, score: Number(e.data().totalScore) || 0 }); totalEntries++; });
  }
  console.log(`weekly boards scanned: ${weekIds.length} weeks (${weekIds[0]} … ${weekIds[weekIds.length-1]}), ${totalEntries} entries total\n`);

  // 3) reconstruct true best-single-week per player
  const rows = [];
  for (const uid of Object.keys(allTime)) {
    const h = (hist[uid] || []).slice().sort((a, b) => a.week.localeCompare(b.week));
    const rawMax = h.reduce((m, x) => Math.max(m, x.score), 0);
    let recon = 0, prev = null, bestWeek = null;
    for (const { week, score } of h) {
      let real;
      if (prev === null) real = score;                 // first observed week
      else if (score >= prev) real = score - prev;     // cumulative continuation → real increment
      else real = score;                               // drop = clean reset → fresh week
      if (real > recon) { recon = real; bestWeek = week; }
      prev = score;
    }
    const stored = allTime[uid].score;
    rows.push({ uid, name: allTime[uid].name, stored, recon, rawMax, bestWeek, weeks: h.length, delta: stored - recon });
  }

  const inflated = rows.filter(r => r.delta > 0).sort((a, b) => b.delta - a.delta);
  const noHist = rows.filter(r => r.weeks === 0);

  console.log('── ALL-TIME entries with inflation (stored > reconstructed best-single-week) ──');
  console.log(`   ${'name'.padEnd(18)} ${'stored'.padStart(10)} ${'true-best'.padStart(10)} ${'rawMaxWk'.padStart(10)}  weeks  bestWeek`);
  for (const r of inflated) {
    console.log(`   ${(r.name||'?').padEnd(18)} ${fmt(r.stored).padStart(10)} ${fmt(r.recon).padStart(10)} ${fmt(r.rawMax).padStart(10)}  ${String(r.weeks).padStart(5)}  ${r.bestWeek||'-'}`);
  }
  console.log(`\nsummary: ${inflated.length} inflated / ${rows.length} all-time entries`);
  if (noHist.length) console.log(`note: ${noHist.length} all-time entries have NO weekly-board history (can't reconstruct — left as-is): ${noHist.slice(0,8).map(r=>r.name||r.uid.slice(0,6)).join(', ')}${noHist.length>8?'…':''}`);
  console.log('\n🔍 AUDIT only — no writes.\n');
}
main().then(() => process.exit(0)).catch(e => { console.error('AUDIT ERROR:', e); process.exit(1); });
