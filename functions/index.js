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

initializeApp();

exports.mintmigrationtoken = onCall(
  {
    region: 'us-central1',
    maxInstances: 10,
    timeoutSeconds: 10,
    memory: '256MiB',
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError('unauthenticated', 'You must be signed in to migrate.');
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
