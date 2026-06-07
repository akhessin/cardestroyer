// Cap PROVABLY-inflated all-time entries down to the player's highest real
// weekly-board score. "Provable" = stored all-time > max weekly entry the player
// ever actually posted (i.e. the all-time value came from a cumulative
// currentWeekScore that never existed as a single weekly result). This is the
// only safe correction — it never lowers a score below a real weekly achievement.
//   node scripts/alltime-cap.mjs            # dry run
//   node scripts/alltime-cap.mjs --apply    # apply (non-destructive merge update)
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');

const APPLY = process.argv.includes('--apply');
const APP_ID = '1:697751104520:web:ad679042e60851f21175bd';
const MARK = '2026-W23-carryover-fix-v2.4.1';
admin.initializeApp({ projectId: 'cardestroyer-a61d1' });
const db = admin.firestore();
const fmt = (n) => (n ?? 0).toLocaleString('en-US');

async function main() {
  console.log(`\n${APPLY ? '🛠  APPLY' : '🔍 DRY-RUN'}  all-time cap (provable inflation only)\n`);
  const allTimePath = `artifacts/${APP_ID}/public/data/leaderboard_alltime`;
  const weeklyRoot = `artifacts/${APP_ID}/public/data/leaderboard_weekly`;

  // per-player highest REAL weekly-board score
  const weekDocs = await db.collection(weeklyRoot).listDocuments();
  const rawMax = {};
  for (const wd of weekDocs) {
    const entries = await wd.collection('entries').get();
    entries.forEach(e => { const s = Number(e.data().totalScore) || 0; if (s > (rawMax[e.id] || 0)) rawMax[e.id] = s; });
  }

  const atSnap = await db.collection(allTimePath).get();
  const targets = [];
  atSnap.forEach(d => {
    const stored = Number(d.data().totalScore) || 0;
    const cap = rawMax[d.id] || 0;
    const alreadyCapped = d.data().alltimeScrub === MARK;
    if (!alreadyCapped && stored > cap && cap > 0) {
      targets.push({ id: d.id, name: d.data().name, stored, cap });
    }
  });

  console.log(`provably-inflated all-time entries (stored > highest real weekly): ${targets.length}\n`);
  for (const t of targets) {
    console.log(`  ${(t.name||'?').padEnd(18)} ${fmt(t.stored).padStart(10)} → ${fmt(t.cap).padStart(10)}  (-${fmt(t.stored - t.cap)})`);
  }

  if (!APPLY) { console.log(`\n🔍 DRY-RUN — no writes. Re-run with --apply.\n`); return; }

  let n = 0;
  for (const t of targets) {
    await db.doc(`${allTimePath}/${t.id}`).set({ totalScore: t.cap, alltimeScrub: MARK, scrubbedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    n++;
  }
  console.log(`\n✅ APPLIED — ${n} all-time entr${n===1?'y':'ies'} capped.\n`);
}
main().then(() => process.exit(0)).catch(e => { console.error('CAP ERROR:', e); process.exit(1); });
