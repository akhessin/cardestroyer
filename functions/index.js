// Migration Cloud Function for cardestroyer.de domain transition
// See REALISM-UPGRADE / v2.1.2 plan. Single endpoint:
//   mintMigrationToken({ /* no body */ }) -> { token: <customToken> }
// Caller must be authenticated (Firebase Anonymous Auth on old domain).
// Returns a 1-hour Firebase Custom Token bound to the caller's UID.
// Receiving domain (cardestroyer.de) calls signInWithCustomToken(token)
// to sign in as the SAME UID — preserving all Firestore data.

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();

// v2.2.0 — Cross-device sync auth Cloud Functions (see CROSS-DEVICE-SYNC-FINAL-DESIGN.md).
// All endpoints exposed under /api/* via Firebase Hosting rewrites.
Object.assign(exports, require('./auth'));

// v2.1.4: rate-limit token mints per UID (60s lockout) to prevent billing DOS
// via ?cd_force_migrate=1 query-param bypass on the old domain.
const RATE_LIMIT_MS = 60 * 1000;

exports.mintmigrationtoken = onCall(
  {
    region: 'us-central1',
    maxInstances: 10,
    timeoutSeconds: 10,
    memory: '256MiB',
    // v2.1.6 FIX: Use the App Engine default service account, which has
    // iam.serviceAccounts.signBlob by default for Firebase Auth operations.
    // The Cloud Functions v2 default (PROJECT_NUMBER-compute@developer.gserviceaccount.com)
    // lacks this permission, causing createCustomToken to fail with
    // auth/insufficient-permission.
    serviceAccount: 'cardestroyer-a61d1@appspot.gserviceaccount.com',
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError('unauthenticated', 'You must be signed in to migrate.');
    }

    // Per-UID rate-limit (60s) — protects against billing abuse from
    // anyone scripting cd_force_migrate=1 cycles.
    const db = getFirestore();
    const rateLimitRef = db.collection('migration_mints').doc(uid);
    try {
      const snap = await rateLimitRef.get();
      const now = Date.now();
      if (snap.exists) {
        const last = snap.data().lastMintMs || 0;
        if (now - last < RATE_LIMIT_MS) {
          throw new HttpsError(
            'resource-exhausted',
            `Migration token recently issued. Retry in ${Math.ceil((RATE_LIMIT_MS - (now - last)) / 1000)}s.`
          );
        }
      }
      // Record this mint (idempotent overwrite)
      await rateLimitRef.set({
        lastMintMs: now,
        lastMintISO: new Date(now).toISOString(),
        mintCount: FieldValue.increment(1),
      }, { merge: true });
    } catch (rlErr) {
      // Rethrow HttpsError as-is; otherwise log and proceed (don't block on rate-limit infra failure)
      if (rlErr.code === 'resource-exhausted') throw rlErr;
      console.warn('[migration] rate-limit check failed, proceeding:', rlErr?.message);
    }

    try {
      const token = await getAuth().createCustomToken(uid, {
        migrated: true,
        src: 'webapp-bridge',
        mintedAt: Date.now(),
      });
      return { token };
    } catch (e) {
      console.error('Token mint failed for uid=' + uid, e);
      throw new HttpsError('internal', 'Token generation failed');
    }
  }
);
