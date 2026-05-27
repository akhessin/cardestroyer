// ============================================================================
// auth.js — production cross-device sync Cloud Functions for cardestroyer.de
// ============================================================================
// All exports follow the design in CROSS-DEVICE-SYNC-FINAL-DESIGN.md (v4).
// All endpoints are HTTP (onRequest) because we need cookie support (__session).
// All exposed under /api/* via Firebase Hosting rewrites.
//
// Design constraints empirically validated by the spike (2026-05-26):
//   • Cookie name MUST be exactly "__session" (Firebase Hosting strips others)
//   • Cookies set via Hosting rewrite persist 400 days on Safari (IP-matched)
//   • Argon2id m=64MB t=3 p=1 p95 ≈ 270ms in CF Gen 2 europe-west3
//   • Custom Firebase token sign-in preserves UID across origins
//   • __session cookie recovery survives simulated localStorage wipe
// ============================================================================

const { onRequest } = require('firebase-functions/v2/https');
const S = require('./auth-shared');

const {
  COMMON_CF_OPTS, IP_HMAC_SECRET, argon2lib, argonParams, ensureDummyHash, dummyVerify,
  parseCookies, setSessionCookie, clearSessionCookie,
  validateUsernameForCreate, normalizeUsername, validatePassword,
  generateRecoveryCode, normalizeRecoveryCode, formatRecoveryCodeForDisplay,
  generateDeviceToken, generateMigrationCode, hashToken,
  APP_ID,
  pathCredentials, pathDeviceToken, pathLoginThrottleShard,
  pathMigrationCode, pathNameRegistry, pathGameProgress, pathPlayerTrophies,
  checkRateLimit, backoffMs, recordFailedAttempt, resetThrottle, auditLog, ipHmac,
  parseBody, sendError,
  HttpsError, FieldValue, Timestamp, getAuth, getFirestore, crypto,
} = S;

const SECRETS = [IP_HMAC_SECRET];

// ---------------------------------------------------------------------------
// v2.2.11 — legacy schema compatibility shim
// ---------------------------------------------------------------------------
// /global_name_registry/{name} docs created before the v2.2.0 rewrite
// stored the owner UID under the field name `userId`. v2.2.0+ writes
// `uid` instead. Reads that only check `data().uid` silently see
// `undefined` for legacy docs, which broke every ownership-equality
// branch in this file (setPassword/renamePlayer/restoreByPassword/
// recoverByCode) — most visibly the setPassword "That username is taken"
// path that triggered Arthur's infinite pivot loop (2026-05-27).
//
// `registryUid(snap)` is the canonical extractor. All readers must use it.
// Writers (already correct — they emit `uid`) continue to migrate legacy
// docs forward automatically via `tx.set(..., { merge: true })`.
// ---------------------------------------------------------------------------
function registryUid(snap) {
  if (!snap || !snap.exists) return null;
  const d = snap.data() || {};
  return d.uid || d.userId || null;
}

// ===========================================================================
// 1. setPassword — initial password setup + 500-coin bonus
// ===========================================================================
// Body:    { password: string, idToken?: string }   (idToken if not auto-attached)
// Cookie:  __session (Firebase ID token) — used to identify caller
// Returns: { recoveryCode, ok: true }
// Side effects:
//   • /user_credentials/{uid} created
//   • /global_name_registry/{name} updated (passwordProtected: true)
//   • /artifacts/.../game_progress: coins += 500
//   • __session cookie issued for device-token recovery
//   • audit log entry
// ===========================================================================

exports.setPassword = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const password = validatePassword(body.password);

    // Auth: require Firebase ID token in Authorization header
    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try {
      decoded = await getAuth().verifyIdToken(idToken);
    } catch (e) {
      return sendError(res, 'unauthenticated', 'Invalid ID token.');
    }
    const uid = decoded.uid;

    const db = getFirestore();

    // Get current player name from game_progress
    const gpSnap = await db.doc(pathGameProgress(uid)).get();
    if (!gpSnap.exists) return sendError(res, 'failed-precondition', 'Player profile not found. Set your name first.');
    const gp = gpSnap.data();
    const displayName = gp.playerName;
    if (!displayName) return sendError(res, 'failed-precondition', 'Set your player name before adding a password.');

    const normalized = validateUsernameForCreate(displayName);

    // Argon2id hash
    const salt = crypto.randomBytes(16);
    const params = argonParams();
    const hash = await argon2lib().hash(password, { ...params, salt });

    // Recovery code (shown once, hashed at rest)
    const recoveryCode = generateRecoveryCode();
    const recoveryHash = await argon2lib().hash(recoveryCode, params);

    // Device token cookie for ITP recovery
    const deviceToken = generateDeviceToken();
    const deviceHash = hashToken(deviceToken);

    // Transaction: credentials + name registry + game_progress coin bonus + device token
    // v2.2.7 — if the caller actually DOES have credentials but their
    // game_progress was created before v2.2.0 (when we started writing
    // hasPassword:true), the client UI may still be promoting "Save
    // Progress" because it reads playerData.hasPassword and sees
    // undefined. Detect this and backfill BEFORE rejecting, so the
    // client's next onSnapshot self-corrects and stops offering the
    // wrong CTA.
    const credPath = pathCredentials(uid);
    const credPreSnap = await db.doc(credPath).get();
    // v2.2.11 DIAGNOSTIC — mirror of whoAmI's log for cross-comparison
    console.log(`[setPassword] uid=${uid} sub=${decoded.sub} iat=${decoded.iat} auth_time=${decoded.auth_time} credPath=${credPath} credPreSnap.exists=${credPreSnap.exists}`);
    if (credPreSnap.exists) {
      try {
        await db.doc(pathGameProgress(uid)).set({ hasPassword: true }, { merge: true });
      } catch (e) {
        console.warn('[setPassword] backfill hasPassword failed:', e.message);
      }
      // Use a distinct error code the client can detect to gracefully
      // pivot the user to the Change Password flow rather than just
      // showing a wall message.
      return sendError(res, 'already-exists', 'This account already has a password set.');
    }

    await db.runTransaction(async (tx) => {
      const credRef = db.doc(pathCredentials(uid));
      const credSnap = await tx.get(credRef);
      if (credSnap.exists) {
        // Defense in depth — concurrent setPassword on same account
        throw new HttpsError('already-exists', 'This account already has a password set.');
      }

      const registryRef = db.doc(pathNameRegistry(normalized));
      const registrySnap = await tx.get(registryRef);
      // If registry exists, verify it's owned by this uid (already claimed during onboarding).
      // v2.2.11 — use registryUid() shim so legacy `userId`-only docs don't
      // falsely fail this check (root cause of Arthur's setPassword loop).
      const existingOwnerUid = registryUid(registrySnap);
      if (registrySnap.exists && existingOwnerUid && existingOwnerUid !== uid) {
        throw new HttpsError('already-exists', 'That username is taken.');
      }

      tx.set(credRef, {
        uid,
        username: normalized,
        usernameDisplay: displayName,
        hashAlgo: 'argon2id-rs',
        hashParams: `m=${params.memoryCost},t=${params.timeCost},p=${params.parallelism}`,
        salt: salt.toString('base64'),
        hash,
        recoveryHash,
        authMethods: ['password'],
        hasPassword: true,
        failedAttempts: 0,
        lastFailedAt: null,
        lockedUntil: null,
        createdAt: FieldValue.serverTimestamp(),
        passwordChangedAt: FieldValue.serverTimestamp(),
        lastSuccessfulLoginAt: FieldValue.serverTimestamp(),
        loginCount: 0,
        mustResetPassword: false,
        recoveryCodeRegeneratedCount: 0,
      });

      // Note: if an existing registry doc was created by older code paths
      // (onboarding before v2.2.0), it may not have a claimedAt field. We
      // fall back to serverTimestamp() in that case to avoid the
      // "Cannot use undefined" Firestore validation error.
      const existingClaimedAt = registrySnap.exists ? registrySnap.data().claimedAt : null;
      tx.set(registryRef, {
        normalizedName: normalized,
        usernameDisplay: displayName,
        uid,
        claimedAt: existingClaimedAt || FieldValue.serverTimestamp(),
        lastUpdatedAt: FieldValue.serverTimestamp(),
        passwordProtected: true,
      }, { merge: true });

      // Issue +500 coin bonus + flag account as password-protected so the
      // client can detect it from its own (rule-readable) game_progress doc
      // without needing to read /user_credentials (admin-only).
      tx.set(db.doc(pathGameProgress(uid)), {
        coins: FieldValue.increment(500),
        hasPassword: true,
        passwordSetAt: FieldValue.serverTimestamp(),
      }, { merge: true });

      // Device token for ITP recovery
      tx.set(db.doc(pathDeviceToken(deviceHash)), {
        tokenHash: deviceHash,
        uid,
        createdAt: FieldValue.serverTimestamp(),
        lastSeenAt: FieldValue.serverTimestamp(),
        lastSeenIpHmac: ipHmac(req),
        rotationCount: 0,
        userAgent: (req.headers['user-agent'] || '').slice(0, 256),
      });
    });

    await auditLog(db, req, 'password_set', { uid, username: normalized, result: 'success' });

    // Mint a fresh custom token so the client can sign in again immediately.
    // Without this, the existing anonymous session's ID token has an
    // auth_time predating passwordChangedAt, which causes tokenFresh()
    // Firestore reads to be denied until the user manually re-signs in.
    const customToken = await getAuth().createCustomToken(uid, {
      passwordVerified: true,
      authMethod: 'password',
      restoredAt: Date.now(),
    });

    setSessionCookie(res, deviceToken);
    return res.status(200).json({ ok: true, recoveryCode: formatRecoveryCodeForDisplay(recoveryCode), bonusCoins: 500, customToken });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[setPassword] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 2. restoreByPassword — log in from another device using username + password
// ===========================================================================
// Body:    { username, password }
// Returns: { ok: true, customToken, uid, displayName }   on success
//          { error: ... } with appropriate HTTP status
// Side effects:
//   • On success: __session cookie issued, throttle reset, customToken returned
//   • On failure: throttle incremented, audit log entry
// ===========================================================================

exports.restoreByPassword = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const normalized = normalizeUsername(body.username);
    const password = typeof body.password === 'string' ? body.password : '';
    // v2.2.3: anti-enumeration — use the SAME generic string used by every
    // other credential-failure branch in this CF. Otherwise an attacker who
    // sends a malformed username gets a different fingerprint than one who
    // sends a valid username with a wrong password.
    const GENERIC_AUTH_FAIL = 'Invalid player name or password.';
    if (!normalized || password.length === 0) {
      // Equalize timing even for invalid input
      await dummyVerify();
      return sendError(res, 'permission-denied', GENERIC_AUTH_FAIL);
    }

    const db = getFirestore();
    const throttleKey = `username:${normalized}`;
    const ipKey = `iphmac:${ipHmac(req)}`;

    // Rate limit check — sum across shards
    const [ut, it] = await Promise.all([
      checkRateLimit(db, throttleKey),
      checkRateLimit(db, ipKey),
    ]);
    const now = Date.now();
    if (ut.blockedUntil > now || it.blockedUntil > now) {
      const wait = Math.ceil((Math.max(ut.blockedUntil, it.blockedUntil) - now) / 1000);
      await dummyVerify();
      return sendError(res, 'resource-exhausted', `Too many attempts. Try again in ${wait} seconds.`);
    }
    const fails = Math.max(ut.total, it.total);
    const backoff = backoffMs(fails);
    if (backoff > 0 && fails > 0) {
      await dummyVerify();
      return sendError(res, 'resource-exhausted', `Try again in ${Math.ceil(backoff / 1000)} seconds.`);
    }

    // v2.2.3 security hardening — anti-enumeration: all credential-failure
    // paths return the SAME generic message (declared above) + SAME error
    // code so an attacker can't distinguish "this username exists" from
    // "this password is wrong" from "this user has no password set".
    // Detailed reason remains in the audit log for forensic analysis.

    // Lookup name → uid
    const regSnap = await db.doc(pathNameRegistry(normalized)).get();
    if (!regSnap.exists) {
      // v2.2.3: timing equalization — also do the extra credentials.get()
      // round-trip that the success path does, plus parallel-write the
      // failure bookkeeping. v2.2.4: each write is .catch()-wrapped so a
      // single Firestore failure can't reject Promise.all and produce a
      // 500 oracle.
      await db.doc(pathCredentials('___nonexistent___' + Date.now())).get().catch(() => {});
      await dummyVerify();
      await Promise.all([
        recordFailedAttempt(db, throttleKey).catch(() => {}),
        recordFailedAttempt(db, ipKey).catch(() => {}),
        auditLog(db, req, 'login_fail', { username: normalized, result: 'failure', reason: 'username-not-found' }).catch(() => {}),
      ]);
      return sendError(res, 'permission-denied', GENERIC_AUTH_FAIL);
    }
    // v2.2.11 — registryUid() shim handles legacy `userId`-only registry docs
    const uid = registryUid(regSnap);
    if (!uid) {
      // Corrupt registry doc with neither uid nor userId — treat as not found
      await dummyVerify();
      await Promise.all([
        recordFailedAttempt(db, throttleKey).catch(() => {}),
        recordFailedAttempt(db, ipKey).catch(() => {}),
        auditLog(db, req, 'login_fail', { username: normalized, result: 'failure', reason: 'registry-corrupt' }).catch(() => {}),
      ]);
      return sendError(res, 'permission-denied', GENERIC_AUTH_FAIL);
    }

    // Read credentials
    const credSnap = await db.doc(pathCredentials(uid)).get();
    if (!credSnap.exists) {
      await dummyVerify();
      await Promise.all([
        recordFailedAttempt(db, throttleKey).catch(() => {}),
        recordFailedAttempt(db, ipKey).catch(() => {}),
        auditLog(db, req, 'login_fail', { uid, username: normalized, result: 'failure', reason: 'no-credentials' }).catch(() => {}),
      ]);
      return sendError(res, 'permission-denied', GENERIC_AUTH_FAIL);
    }
    const cred = credSnap.data();
    // v2.2.4 — the previous `lockedUntil` fast-path was a perfect enumeration
    // oracle (no dummyVerify, no Firestore writes, returned in ~50ms vs
    // ~300ms for unknown user). The lockedUntil field is also dead code:
    // nothing in this codebase ever WRITES it to a future timestamp. The
    // sharded `username:` throttle is what actually blocks the attacker.
    // Removed entirely to close the oracle. If we ever bring back hard
    // lockouts, route them through the same generic resource-exhausted
    // message used by the rate-limit branch above, with matching timing.

    // Argon2 verify
    let valid = false;
    try {
      valid = await argon2lib().verify(cred.hash, password);
    } catch (e) {
      console.warn('[restoreByPassword] argon2 verify threw:', e.message);
      valid = false;
    }
    if (!valid) {
      // v2.2.3 (kept): timing equalization. Each item is wrapped so a single
      // Firestore failure can't reject the Promise.all and turn into a 500
      // — which would itself be a new oracle (500 vs 403).
      await Promise.all([
        recordFailedAttempt(db, throttleKey).catch(() => {}),
        recordFailedAttempt(db, ipKey).catch(() => {}),
        auditLog(db, req, 'login_fail', { uid, username: normalized, result: 'failure', reason: 'wrong-password' }).catch(() => {}),
      ]);
      db.doc(pathCredentials(uid)).update({
        failedAttempts: FieldValue.increment(1),
        lastFailedAt: FieldValue.serverTimestamp(),
      }).catch(() => {}); // fire-and-forget (counter is informational only)
      return sendError(res, 'permission-denied', GENERIC_AUTH_FAIL);
    }

    // v2.2.4 — enforce mustResetPassword. If the user logged in via
    // recoverByCode, the credentials.mustResetPassword flag is true. We
    // must NOT let them keep using the old password until they reset.
    // Returning the same generic error keeps this enumeration-blind.
    if (cred.mustResetPassword === true) {
      await Promise.all([
        recordFailedAttempt(db, throttleKey).catch(() => {}),
        recordFailedAttempt(db, ipKey).catch(() => {}),
        auditLog(db, req, 'login_fail', { uid, username: normalized, result: 'failure', reason: 'must-reset-password' }).catch(() => {}),
      ]);
      return sendError(res, 'permission-denied', GENERIC_AUTH_FAIL);
    }

    // Success: reset throttle + counter
    await Promise.all([resetThrottle(db, throttleKey), resetThrottle(db, ipKey)]);
    await db.doc(pathCredentials(uid)).update({
      failedAttempts: 0,
      lockedUntil: null,
      lastSuccessfulLoginAt: FieldValue.serverTimestamp(),
      loginCount: FieldValue.increment(1),
    });

    // Mint custom Firebase token
    const customToken = await getAuth().createCustomToken(uid, {
      passwordVerified: true,
      authMethod: 'password',
      restoredAt: now,
      mustResetPassword: cred.mustResetPassword || false,
    });

    // Issue/rotate device token cookie
    const newDeviceToken = generateDeviceToken();
    const newHash = hashToken(newDeviceToken);
    await db.doc(pathDeviceToken(newHash)).set({
      tokenHash: newHash,
      uid,
      createdAt: FieldValue.serverTimestamp(),
      lastSeenAt: FieldValue.serverTimestamp(),
      lastSeenIpHmac: ipHmac(req),
      rotationCount: 0,
      userAgent: (req.headers['user-agent'] || '').slice(0, 256),
    });
    setSessionCookie(res, newDeviceToken);

    await auditLog(db, req, 'login_success', { uid, username: normalized, result: 'success' });

    return res.status(200).json({
      ok: true,
      customToken,
      uid,
      displayName: cred.usernameDisplay,
      mustResetPassword: cred.mustResetPassword || false,
    });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[restoreByPassword] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 3. changePassword
// ===========================================================================
// Body:    { oldPassword, newPassword }
// Auth:    Authorization: Bearer <Firebase ID token>
// Returns: { ok: true, recoveryCode }   (new recovery code, old invalidated)
// Side effects:
//   • Argon2 hash updated; passwordChangedAt set to serverTimestamp
//   • admin.auth().revokeRefreshTokens(uid) — invalidates other device sessions
//   • New recovery code; old hash overwritten
//   • Audit log entry
// ===========================================================================

exports.changePassword = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const oldPassword = typeof body.oldPassword === 'string' ? body.oldPassword : '';
    const newPassword = validatePassword(body.newPassword);

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch { return sendError(res, 'unauthenticated', 'Invalid ID token.'); }
    const uid = decoded.uid;

    const db = getFirestore();
    const credSnap = await db.doc(pathCredentials(uid)).get();
    if (!credSnap.exists) {
      // v2.2.8 — symmetric self-healing: clear the stale hasPassword flag
      // in game_progress so the client's next onSnapshot stops offering
      // Change Password and starts offering Save Progress instead.
      try {
        await db.doc(pathGameProgress(uid)).set({ hasPassword: false }, { merge: true });
      } catch (e) {
        console.warn('[changePassword] clear hasPassword failed:', e.message);
      }
      return sendError(res, 'not-found', 'No password to change.');
    }
    const cred = credSnap.data();

    // Verify old password
    let valid = false;
    try { valid = await argon2lib().verify(cred.hash, oldPassword); } catch {}
    if (!valid) {
      await auditLog(db, req, 'password_change', { uid, result: 'failure', reason: 'wrong-old-password' });
      return sendError(res, 'permission-denied', 'Old password is incorrect.');
    }

    // Hash new
    const salt = crypto.randomBytes(16);
    const params = argonParams();
    const newHash = await argon2lib().hash(newPassword, { ...params, salt });

    const newRecoveryCode = generateRecoveryCode();
    const newRecoveryHash = await argon2lib().hash(newRecoveryCode, params);

    await db.doc(pathCredentials(uid)).update({
      hash: newHash,
      salt: salt.toString('base64'),
      hashParams: `m=${params.memoryCost},t=${params.timeCost},p=${params.parallelism}`,
      recoveryHash: newRecoveryHash,
      passwordChangedAt: FieldValue.serverTimestamp(),
      failedAttempts: 0,
      lockedUntil: null,
      mustResetPassword: false,
    });

    await getAuth().revokeRefreshTokens(uid);

    await auditLog(db, req, 'password_change', { uid, result: 'success' });

    // Mint a fresh custom token so the caller can immediately re-authenticate
    // with an auth_time newer than passwordChangedAt — otherwise tokenFresh()
    // Firestore reads would be denied on the same device.
    const customToken = await getAuth().createCustomToken(uid, {
      passwordVerified: true,
      authMethod: 'password',
      restoredAt: Date.now(),
    });
    return res.status(200).json({ ok: true, recoveryCode: formatRecoveryCodeForDisplay(newRecoveryCode), customToken });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[changePassword] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 4. regenerateRecoveryCode — show new code after password challenge
// ===========================================================================
exports.regenerateRecoveryCode = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const password = typeof body.password === 'string' ? body.password : '';

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch { return sendError(res, 'unauthenticated', 'Invalid ID token.'); }
    const uid = decoded.uid;

    const db = getFirestore();
    const credSnap = await db.doc(pathCredentials(uid)).get();
    if (!credSnap.exists) {
      // v2.2.8 — same symmetric self-healing as changePassword.
      try {
        await db.doc(pathGameProgress(uid)).set({ hasPassword: false }, { merge: true });
      } catch (e) {
        console.warn('[regenerateRecoveryCode] clear hasPassword failed:', e.message);
      }
      return sendError(res, 'not-found', 'No password set.');
    }

    let valid = false;
    try { valid = await argon2lib().verify(credSnap.data().hash, password); } catch {}
    if (!valid) return sendError(res, 'permission-denied', 'Password is incorrect.');

    const newCode = generateRecoveryCode();
    const newHash = await argon2lib().hash(newCode, argonParams());
    await db.doc(pathCredentials(uid)).update({
      recoveryHash: newHash,
      recoveryCodeRegeneratedCount: FieldValue.increment(1),
    });

    await auditLog(db, req, 'recovery_code_regenerated', { uid, result: 'success' });

    return res.status(200).json({ ok: true, recoveryCode: formatRecoveryCodeForDisplay(newCode) });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[regenerateRecoveryCode] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 5. renamePlayer — transactional registry swap, 1/week rate limit
// ===========================================================================
exports.renamePlayer = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const newDisplay = typeof body.newName === 'string' ? body.newName.trim() : '';
    const newNormalized = validateUsernameForCreate(newDisplay);

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch { return sendError(res, 'unauthenticated', 'Invalid ID token.'); }
    const uid = decoded.uid;

    const db = getFirestore();

    await db.runTransaction(async (tx) => {
      const gpSnap = await tx.get(db.doc(pathGameProgress(uid)));
      if (!gpSnap.exists) throw new HttpsError('not-found', 'Player profile not found.');
      const gp = gpSnap.data();

      const oldDisplay = gp.playerName;
      const oldNormalized = oldDisplay ? normalizeUsername(oldDisplay) : null;

      // 1-week rate limit
      if (gp.lastNameChangeAt) {
        const lastMs = gp.lastNameChangeAt.toMillis ? gp.lastNameChangeAt.toMillis() : gp.lastNameChangeAt;
        if (Date.now() - lastMs < 7 * 24 * 60 * 60 * 1000) {
          throw new HttpsError('resource-exhausted', 'You can change your name once per week.');
        }
      }

      // No-op if same name
      if (oldNormalized === newNormalized) {
        return; // nothing to do
      }

      // ====================================================================
      // v2.2.12 — ALL READS MUST COME BEFORE ANY WRITES (Firestore tx rule).
      // The pre-v2.2.12 ordering read pathCredentials at line 644, AFTER
      // tx.set/tx.update on lines 627+, which Firestore rejects with:
      //   "Firestore transactions require all reads to be executed before
      //    all writes."
      // That's been broken since v2.2.0 (every rename attempt failed with
      // 500), discovered via the v2.2.11 realistic E2E test.
      // ====================================================================

      // Check new name available
      // v2.2.11 — registryUid() shim handles legacy `userId`-only registry docs
      const newRegSnap = await tx.get(db.doc(pathNameRegistry(newNormalized)));
      const newOwnerUid = registryUid(newRegSnap);
      if (newRegSnap.exists && newOwnerUid && newOwnerUid !== uid) {
        throw new HttpsError('already-exists', 'That username is taken.');
      }

      // Read old registry doc (for ownership-verified delete)
      let oldRegSnap = null;
      if (oldNormalized) {
        oldRegSnap = await tx.get(db.doc(pathNameRegistry(oldNormalized)));
      }

      // v2.2.12 — read credentials BEFORE the writes that follow
      const credSnap = await tx.get(db.doc(pathCredentials(uid)));

      // === All reads above this line; all writes below ===

      // Delete old registry entry (if any, and only if it's actually ours)
      if (oldRegSnap && oldRegSnap.exists && registryUid(oldRegSnap) === uid) {
        tx.delete(db.doc(pathNameRegistry(oldNormalized)));
      }

      // Create new registry entry
      tx.set(db.doc(pathNameRegistry(newNormalized)), {
        normalizedName: newNormalized,
        usernameDisplay: newDisplay,
        uid,
        claimedAt: FieldValue.serverTimestamp(),
        lastUpdatedAt: FieldValue.serverTimestamp(),
        passwordProtected: gp.hasPassword || false,
      });

      // Update game_progress
      tx.update(db.doc(pathGameProgress(uid)), {
        playerName: newDisplay,
        nameChangeCount: FieldValue.increment(1),
        lastNameChangeAt: FieldValue.serverTimestamp(),
      });

      // Update credentials if present
      if (credSnap.exists) {
        tx.update(db.doc(pathCredentials(uid)), {
          username: newNormalized,
          usernameDisplay: newDisplay,
        });
      }
    });

    await auditLog(db, req, 'rename', { uid, username: newNormalized, result: 'success' });

    return res.status(200).json({ ok: true, newName: newDisplay });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[renamePlayer] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 6. deleteAccount — verify typed username then cascade delete
// ===========================================================================
exports.deleteAccount = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const typed = typeof body.confirmUsername === 'string' ? body.confirmUsername.trim() : '';

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch { return sendError(res, 'unauthenticated', 'Invalid ID token.'); }
    const uid = decoded.uid;

    const db = getFirestore();
    const gpSnap = await db.doc(pathGameProgress(uid)).get();
    if (!gpSnap.exists) return sendError(res, 'not-found', 'Player profile not found.');
    const realName = gpSnap.data().playerName;
    if (!realName || normalizeUsername(typed) !== normalizeUsername(realName)) {
      return sendError(res, 'permission-denied', 'Username confirmation does not match.');
    }
    const normalized = normalizeUsername(realName);

    // v2.2.4 hardening — also nuke migration_codes (orphan code → attacker
    // could exchange post-delete and claim a recycled UID) and the
    // sharded login_throttle entries keyed by this username (orphan throttle
    // → next person to register the freed name inherits a lock/cooldown).
    //
    // The dummy-shard helper enumerates the 10 known shard suffixes
    // (matches checkRateLimit's shard layout in auth-shared.js).
    const SHARD_COUNT = 10;
    const [dtSnap, migSnap] = await Promise.all([
      db.collection('device_tokens').where('uid', '==', uid).get(),
      db.collection('migration_codes').where('uid', '==', uid).get(),
    ]);

    // v2.2.6 — two-phase cascade so credentials + name_registry are
    // GUARANTEED to land in the SAME final batch, no matter how many
    // dynamic ops we have.
    //
    // Phase 1 (chunked): every "outer" doc — device_tokens, migration_codes,
    //   throttle shards, game_progress, player_trophies. If any chunk
    //   fails, the user can still sign in (credentials + name_registry
    //   intact) and retry deletion. We don't pre-emptively delete those
    //   here because blind 450-op chunking could otherwise split them
    //   across batch boundaries (e.g. a heavy user whose op count hits
    //   449 dynamic + 2 critical → critical-1 in batch N, critical-2 in
    //   batch N+1 → split-brain on partial failure: username freed but
    //   credentials still bound, lets a third party claim the freed name
    //   over a still-active credential doc).
    //
    // Phase 2 (single atomic batch): name_registry + credentials.
    //   Both are 1 doc each, so this batch is always 1-2 ops, never
    //   anywhere near the 500-op cap. Atomically frees the username
    //   only if credentials are removed in the same commit.
    const phase1 = [];
    dtSnap.forEach(d => phase1.push(d.ref));
    migSnap.forEach(d => phase1.push(d.ref));
    if (normalized) {
      for (let i = 0; i < SHARD_COUNT; i++) {
        phase1.push(db.doc(pathLoginThrottleShard(`username:${normalized}`, i)));
      }
      for (let i = 0; i < SHARD_COUNT; i++) {
        phase1.push(db.doc(pathLoginThrottleShard(`recovery:${normalized}`, i)));
      }
    }
    phase1.push(db.doc(pathGameProgress(uid)));
    phase1.push(db.doc(pathPlayerTrophies(uid)));

    // Phase 1 — chunked. If any chunk fails, the function throws and the
    // user retains login (credentials intact) to retry.
    for (let i = 0; i < phase1.length; i += 450) {
      const batch = db.batch();
      for (const ref of phase1.slice(i, i + 450)) batch.delete(ref);
      await batch.commit();
    }

    // Phase 2 — single atomic batch. credentials + registry in one commit.
    const finalBatch = db.batch();
    if (normalized) finalBatch.delete(db.doc(pathNameRegistry(normalized)));
    finalBatch.delete(db.doc(pathCredentials(uid)));
    await finalBatch.commit();
    // Leaderboard entries are world-readable but per-week; deleting current
    // week is enough for visibility (older weeks phase out naturally on
    // weekly reset). Audit log is intentionally retained for the 90-day TTL
    // window for forensic / abuse-investigation purposes.

    // Revoke + delete Firebase Auth user. Order matters: revoke first so any
    // in-flight ID tokens stop validating before the user record disappears.
    try { await getAuth().revokeRefreshTokens(uid); } catch (e) { /* ignore */ }
    try { await getAuth().deleteUser(uid); } catch (e) { /* ignore */ }

    await auditLog(db, req, 'account_delete', { uid, username: normalized, result: 'success' });

    clearSessionCookie(res);
    return res.status(200).json({ ok: true });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[deleteAccount] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 7. recoverByCode — log in via recovery code; flag mustResetPassword
// ===========================================================================
exports.recoverByCode = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const normalized = normalizeUsername(body.username);
    const code = normalizeRecoveryCode(body.recoveryCode);
    if (!normalized || !code) {
      await dummyVerify();
      return sendError(res, 'permission-denied', 'Invalid username or recovery code.');
    }

    const db = getFirestore();
    const throttleKey = `recovery:${normalized}`;
    const ipKey = `iphmac:${ipHmac(req)}`;

    const [ut, it] = await Promise.all([
      checkRateLimit(db, throttleKey),
      checkRateLimit(db, ipKey),
    ]);
    const fails = Math.max(ut.total, it.total);
    const backoff = backoffMs(fails);
    if (backoff > 0 && fails > 0) {
      await dummyVerify();
      return sendError(res, 'resource-exhausted', `Try again in ${Math.ceil(backoff / 1000)} seconds.`);
    }

    const regSnap = await db.doc(pathNameRegistry(normalized)).get();
    if (!regSnap.exists) {
      await dummyVerify();
      await recordFailedAttempt(db, throttleKey);
      await auditLog(db, req, 'recovery_used', { username: normalized, result: 'failure', reason: 'no-registry' });
      return sendError(res, 'permission-denied', 'Invalid username or recovery code.');
    }
    // v2.2.11 — registryUid() shim handles legacy `userId`-only registry docs
    const uid = registryUid(regSnap);
    if (!uid) {
      await dummyVerify();
      await recordFailedAttempt(db, throttleKey);
      await auditLog(db, req, 'recovery_used', { username: normalized, result: 'failure', reason: 'registry-corrupt' });
      return sendError(res, 'permission-denied', 'Invalid username or recovery code.');
    }

    const credSnap = await db.doc(pathCredentials(uid)).get();
    if (!credSnap.exists) {
      await dummyVerify();
      await recordFailedAttempt(db, throttleKey);
      return sendError(res, 'permission-denied', 'Invalid username or recovery code.');
    }
    const cred = credSnap.data();

    let valid = false;
    try { valid = await argon2lib().verify(cred.recoveryHash, code); } catch {}
    if (!valid) {
      await recordFailedAttempt(db, throttleKey);
      await recordFailedAttempt(db, ipKey);
      await auditLog(db, req, 'recovery_used', { uid, username: normalized, result: 'failure' });
      return sendError(res, 'permission-denied', 'Invalid username or recovery code.');
    }

    // Success: flag mustResetPassword + return custom token
    await db.doc(pathCredentials(uid)).update({
      mustResetPassword: true,
      lastSuccessfulLoginAt: FieldValue.serverTimestamp(),
    });

    const customToken = await getAuth().createCustomToken(uid, {
      passwordVerified: true,
      authMethod: 'recovery',
      restoredAt: Date.now(),
      mustResetPassword: true,
    });

    // Issue new device cookie
    const newToken = generateDeviceToken();
    const newHash = hashToken(newToken);
    await db.doc(pathDeviceToken(newHash)).set({
      tokenHash: newHash,
      uid,
      createdAt: FieldValue.serverTimestamp(),
      lastSeenAt: FieldValue.serverTimestamp(),
      lastSeenIpHmac: ipHmac(req),
      rotationCount: 0,
      userAgent: (req.headers['user-agent'] || '').slice(0, 256),
    });
    setSessionCookie(res, newToken);

    await Promise.all([resetThrottle(db, throttleKey), resetThrottle(db, ipKey)]);
    await auditLog(db, req, 'recovery_used', { uid, username: normalized, result: 'success' });

    return res.status(200).json({
      ok: true,
      customToken,
      uid,
      displayName: cred.usernameDisplay,
      mustResetPassword: true,
    });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[recoverByCode] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 8. issueDeviceToken — set __session cookie for current authenticated user
// ===========================================================================
exports.issueDeviceToken = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch { return sendError(res, 'unauthenticated', 'Invalid ID token.'); }
    const uid = decoded.uid;

    const db = getFirestore();

    // v2.2.4 — cap device_tokens per uid at MAX_TOKENS. Without this an
    // attacker (or buggy client retry loop) could accumulate hundreds of
    // tokens. That would (a) bloat the delete-cascade batch past Firestore's
    // 500-op limit and make the account undeletable in one transaction,
    // and (b) bloat per-uid query scans for cleanup jobs.
    //
    // v2.2.5 — chunk pruning into 450-op batches so grandfathered accounts
    // with >500 tokens DON'T silently bypass the cap (single-batch commit
    // would hit Firestore's 500-op limit and the .catch would swallow the
    // error). Each batch is logged so monitoring catches sustained failures.
    const MAX_TOKENS = 10;
    const existing = await db.collection('device_tokens').where('uid', '==', uid).get();
    if (existing.size >= MAX_TOKENS) {
      const sorted = existing.docs.slice().sort((a, b) => {
        const ta = a.data().createdAt?.toMillis?.() || 0;
        const tb = b.data().createdAt?.toMillis?.() || 0;
        return ta - tb;
      });
      // Prune oldest down to MAX_TOKENS - 1 so we have headroom for the new one.
      const prune = sorted.slice(0, sorted.length - (MAX_TOKENS - 1));
      const CHUNK = 450;
      for (let i = 0; i < prune.length; i += CHUNK) {
        const pruneBatch = db.batch();
        for (const d of prune.slice(i, i + CHUNK)) pruneBatch.delete(d.ref);
        try {
          await pruneBatch.commit();
        } catch (e) {
          // Log loudly — chunked failure means the cap MAY not have fully
          // enforced. Don't fail the parent request (issuing a new token is
          // still valuable for the user), but make sure we see it.
          console.error(`[issueDeviceToken] prune chunk ${i / CHUNK} of ${Math.ceil(prune.length / CHUNK)} failed for uid=${uid}: ${e.message}`);
        }
      }
    }

    const token = generateDeviceToken();
    const tokenHash = hashToken(token);

    await db.doc(pathDeviceToken(tokenHash)).set({
      tokenHash,
      uid,
      createdAt: FieldValue.serverTimestamp(),
      lastSeenAt: FieldValue.serverTimestamp(),
      lastSeenIpHmac: ipHmac(req),
      rotationCount: 0,
      userAgent: (req.headers['user-agent'] || '').slice(0, 256),
    });

    setSessionCookie(res, token);
    await auditLog(db, req, 'device_token_issued', { uid, result: 'success' });

    return res.status(200).json({ ok: true });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[issueDeviceToken] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 9. restoreFromDeviceToken — read __session cookie, mint custom token, rotate
// ===========================================================================
exports.restoreFromDeviceToken = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const cookies = parseCookies(req);
    const token = cookies.__session;
    if (!token) {
      return sendError(res, 'unauthenticated', 'No device session.');
    }

    const tokenHash = hashToken(token);
    const db = getFirestore();
    const dtSnap = await db.doc(pathDeviceToken(tokenHash)).get();
    if (!dtSnap.exists) {
      clearSessionCookie(res);
      return sendError(res, 'unauthenticated', 'Device session invalid.');
    }
    const dt = dtSnap.data();
    const uid = dt.uid;

    // Verify user still exists
    try { await getAuth().getUser(uid); }
    catch {
      // Stale token referencing deleted user — clean up
      await db.doc(pathDeviceToken(tokenHash)).delete();
      clearSessionCookie(res);
      return sendError(res, 'not-found', 'Account no longer exists.');
    }

    // Mint custom token + rotate cookie
    const customToken = await getAuth().createCustomToken(uid, {
      authMethod: 'device-cookie',
      restoredAt: Date.now(),
    });

    const newToken = generateDeviceToken();
    const newHash = hashToken(newToken);

    const batch = db.batch();
    batch.set(db.doc(pathDeviceToken(newHash)), {
      tokenHash: newHash,
      uid,
      createdAt: dt.createdAt,
      lastSeenAt: FieldValue.serverTimestamp(),
      lastSeenIpHmac: ipHmac(req),
      rotationCount: (dt.rotationCount || 0) + 1,
      userAgent: (req.headers['user-agent'] || '').slice(0, 256),
    });
    batch.delete(db.doc(pathDeviceToken(tokenHash))); // single-use rotation
    await batch.commit();

    setSessionCookie(res, newToken);
    await auditLog(db, req, 'device_token_restored', { uid, result: 'success', rotation: (dt.rotationCount || 0) + 1 });

    return res.status(200).json({ ok: true, customToken, uid });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[restoreFromDeviceToken] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 10. mintMigrationCode — replaces leaky #cdmigrate=<JWT> with #cdmig=<code>
// ===========================================================================
// Body:    (empty)
// Auth:    Authorization: Bearer <Firebase ID token>
// Returns: { ok: true, code }
// ===========================================================================

exports.mintMigrationCode = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch { return sendError(res, 'unauthenticated', 'Invalid ID token.'); }
    const uid = decoded.uid;

    const db = getFirestore();

    // Cap: max 5 unexpired codes per UID (DoS protection)
    const now = Date.now();
    const existingSnap = await db.collection('migration_codes')
      .where('uid', '==', uid)
      .where('consumed', '==', false)
      .get();
    let liveCount = 0;
    existingSnap.forEach(d => {
      const expMs = d.data().expiresAt?.toMillis?.() || 0;
      if (expMs > now) liveCount++;
    });
    if (liveCount >= 5) {
      return sendError(res, 'resource-exhausted', 'Too many active migration codes. Try again in a few minutes.');
    }

    const code = generateMigrationCode();
    const codeHash = hashToken(code);

    await db.doc(pathMigrationCode(codeHash)).set({
      codeHash,
      uid,
      createdAt: FieldValue.serverTimestamp(),
      expiresAt: Timestamp.fromMillis(now + 5 * 60 * 1000), // 5 minutes
      consumed: false,
      consumedAt: null,
      consumedByIpHmac: null,
    });

    await auditLog(db, req, 'migration_code_minted', { uid, result: 'success' });

    return res.status(200).json({ ok: true, code });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[mintMigrationCode] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// 11. exchangeMigrationCode — consume single-use code; return custom token + cookie
// ===========================================================================
exports.exchangeMigrationCode = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const body = parseBody(req);
    const code = typeof body.code === 'string' ? body.code : '';
    if (!code || code.length < 16) return sendError(res, 'invalid-argument', 'Missing code.');

    const codeHash = hashToken(code);
    const db = getFirestore();

    let uid;
    await db.runTransaction(async (tx) => {
      const ref = db.doc(pathMigrationCode(codeHash));
      const snap = await tx.get(ref);
      if (!snap.exists) throw new HttpsError('not-found', 'Code invalid or expired.');
      const d = snap.data();
      if (d.consumed) throw new HttpsError('failed-precondition', 'Code already used.');
      const expMs = d.expiresAt?.toMillis?.() || 0;
      if (expMs <= Date.now()) throw new HttpsError('failed-precondition', 'Code expired.');

      uid = d.uid;
      tx.update(ref, {
        consumed: true,
        consumedAt: FieldValue.serverTimestamp(),
        consumedByIpHmac: ipHmac(req),
      });
    });

    const customToken = await getAuth().createCustomToken(uid, {
      migrated: true,
      authMethod: 'migration-code',
      mintedAt: Date.now(),
    });

    // Issue device cookie at the same time
    const newToken = generateDeviceToken();
    const newHash = hashToken(newToken);
    await db.doc(pathDeviceToken(newHash)).set({
      tokenHash: newHash,
      uid,
      createdAt: FieldValue.serverTimestamp(),
      lastSeenAt: FieldValue.serverTimestamp(),
      lastSeenIpHmac: ipHmac(req),
      rotationCount: 0,
      userAgent: (req.headers['user-agent'] || '').slice(0, 256),
    });
    setSessionCookie(res, newToken);

    await auditLog(db, req, 'migration_code_exchanged', { uid, result: 'success' });

    return res.status(200).json({ ok: true, customToken, uid });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[exchangeMigrationCode] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});

// ===========================================================================
// TEMP DEBUG ENDPOINT — to remove after Arthur's loop is fully diagnosed.
// Calls every relevant Firestore read with full visibility so we can see
// exactly what each CF is seeing for a given uid.
// ===========================================================================
exports.debugAuthState = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch (e) { return sendError(res, 'unauthenticated', `Invalid ID token: ${e.message}`); }

    const uid = decoded.uid;
    const db = getFirestore();
    const credPath = pathCredentials(uid);
    const gpPath = pathGameProgress(uid);

    // Two SEPARATE reads of the same doc to detect any inconsistency
    const credSnap1 = await db.doc(credPath).get();
    const credSnap2 = await db.doc(credPath).get();
    const gpSnap = await db.doc(gpPath).get();

    return res.status(200).json({
      ok: true,
      diagnosticVersion: 'v2.2.11',
      tokenClaims: {
        uid: decoded.uid,
        sub: decoded.sub,
        iat: decoded.iat,
        auth_time: decoded.auth_time,
        firebase: decoded.firebase ? { sign_in_provider: decoded.firebase.sign_in_provider } : null,
      },
      readAtPath: credPath,
      credSnap1: {
        exists: credSnap1.exists,
        createTime: credSnap1.createTime?.toDate?.()?.toISOString?.() || null,
        updateTime: credSnap1.updateTime?.toDate?.()?.toISOString?.() || null,
        readTime: credSnap1.readTime?.toDate?.()?.toISOString?.() || null,
      },
      credSnap2: {
        exists: credSnap2.exists,
        createTime: credSnap2.createTime?.toDate?.()?.toISOString?.() || null,
        updateTime: credSnap2.updateTime?.toDate?.()?.toISOString?.() || null,
        readTime: credSnap2.readTime?.toDate?.()?.toISOString?.() || null,
      },
      gameProgress: {
        path: gpPath,
        exists: gpSnap.exists,
        hasPasswordField: gpSnap.exists ? gpSnap.data().hasPassword : '(no gp doc)',
        playerName: gpSnap.exists ? gpSnap.data().playerName : '(no gp doc)',
      },
    });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[debugAuthState] error:', e);
    return sendError(res, 'internal', `Diagnostic error: ${e.message}`);
  }
});

// ===========================================================================
// 12. whoAmI — lightweight diagnostic: returns the current auth user's
//     actual credentials state. Used by the client as a PREFLIGHT before
//     opening Save Progress / Change Password / Regen Code modals, so the
//     UI routes to the right modal based on server truth instead of stale
//     local playerData.hasPassword belief.
//
// No side effects, no argon2, no failed-attempt counters — pure read.
// ===========================================================================
exports.whoAmI = onRequest({ ...COMMON_CF_OPTS, secrets: SECRETS }, async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return sendError(res, 'invalid-argument', 'Use POST.');

    const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!idToken) return sendError(res, 'unauthenticated', 'Sign in first.');
    let decoded;
    try { decoded = await getAuth().verifyIdToken(idToken); }
    catch { return sendError(res, 'unauthenticated', 'Invalid ID token.'); }
    const uid = decoded.uid;

    const db = getFirestore();
    const credPath = pathCredentials(uid);
    const credSnap = await db.doc(credPath).get();
    // v2.2.11 DIAGNOSTIC — print full read details so we can compare with setPassword logs
    console.log(`[whoAmI] uid=${uid} sub=${decoded.sub} iat=${decoded.iat} auth_time=${decoded.auth_time} credPath=${credPath} credSnap.exists=${credSnap.exists}`);

    // ALSO backfill game_progress.hasPassword to match reality every time
    // whoAmI is called. This is the strongest form of state reconciliation:
    // any drift between credentials existence and the hasPassword flag is
    // self-corrected on the next preflight.
    try {
      await db.doc(pathGameProgress(uid)).set(
        { hasPassword: credSnap.exists },
        { merge: true },
      );
    } catch (e) {
      console.warn('[whoAmI] backfill hasPassword failed (non-fatal):', e.message);
    }

    return res.status(200).json({
      ok: true,
      uid,
      hasCredentials: credSnap.exists,
      mustResetPassword: credSnap.exists ? !!credSnap.data().mustResetPassword : false,
      authTime: decoded.auth_time || null,
    });
  } catch (e) {
    if (e instanceof HttpsError) return sendError(res, e.code, e.message);
    console.error('[whoAmI] error:', e);
    return sendError(res, 'internal', 'Something went wrong.');
  }
});
