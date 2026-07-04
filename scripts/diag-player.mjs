// Read-only diagnostic: show the live game_progress state for matching players.
//   node scripts/diag-player.mjs Arthur
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');
const APP_ID = '1:697751104520:web:ad679042e60851f21175bd';
const FILTER = (process.argv[2] || 'Arthur').toLowerCase();
admin.initializeApp({ projectId: 'cardestroyer-a61d1' });
const db = admin.firestore();
const iso = (ts) => { try { return ts?.toDate?.().toISOString().replace('T',' ').slice(0,19) + 'Z'; } catch { return String(ts); } };

const SCRUB_TIME = '2026-06-07 14:2'; // approx when the weekly scrub ran (UTC) — for reference only

async function main() {
  const userRefs = await db.collection(`artifacts/${APP_ID}/users`).listDocuments();
  const rows = [];
  for (const uref of userRefs) {
    const snap = await uref.collection('game_progress').doc('main').get();
    if (!snap.exists) continue;
    const d = snap.data();
    const name = (d.playerName || '').toLowerCase();
    if (!name.includes(FILTER) && !(Number(d.currentWeekScore) >= 40000)) continue;
    rows.push({
      uid: uref.id,
      name: d.playerName,
      weekId: d.currentWeekId,
      weekScore: Number(d.currentWeekScore) || 0,
      scrubbed: d.weeklyScrubEpoch || '—',
      hasPassword: !!d.hasPassword,
      lastUpdated: iso(d.lastUpdated),
    });
  }
  rows.sort((a, b) => b.weekScore - a.weekScore);
  console.log(`\nmatches for "${FILTER}" (or weekScore≥40k): ${rows.length}`);
  console.log(`(weekly scrub ran ~${SCRUB_TIME}Z; if lastUpdated is AFTER that AND weekScore is high again → client re-wrote it)\n`);
  for (const r of rows) {
    console.log(`  ${(r.name||'?').padEnd(16)} uid=${r.uid.slice(0,10)} week=${r.weekId||'∅'} score=${r.weekScore.toLocaleString().padStart(8)} pw=${r.hasPassword?'YES':'no '} scrub=${r.scrubbed===''?'(set,empty)':r.scrubbed.slice(0,14)} lastUpd=${r.lastUpdated}`);
  }
  console.log();
}
main().then(() => process.exit(0)).catch(e => { console.error('DIAG ERROR:', e); process.exit(1); });
