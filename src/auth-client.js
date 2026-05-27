// ============================================================================
// auth-client.js — client-side wrapper for /api/* endpoints
// ============================================================================
// All calls go through Firebase Hosting rewrites (NOT directly to the
// cloudfunctions.net domain) so the __session cookie is preserved.
//
// The cookie name MUST be __session (Firebase Hosting strips all others).
// All requests use credentials: 'include' so the cookie is sent automatically.
// ============================================================================

const API_BASE = '/api';

// Lightweight error type so callers can switch on .code
export class AuthClientError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = 'AuthClientError';
  }
}

/**
 * Call a POST /api/* endpoint. Always sends cookies. Optional ID token in Authorization.
 *
 * @param {string} path - e.g. "/setPassword"
 * @param {object} body - JSON body
 * @param {object} [opts]
 * @param {string} [opts.idToken] - Firebase ID token for authenticated endpoints
 * @param {AbortSignal} [opts.signal]
 * @returns {Promise<object>}
 */
async function call(path, body = {}, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (opts.idToken) headers.Authorization = `Bearer ${opts.idToken}`;

  let resp;
  try {
    resp = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      credentials: 'include', // critical: send/receive __session cookie
      headers,
      body: JSON.stringify(body),
      signal: opts.signal,
    });
  } catch (e) {
    throw new AuthClientError('network', e.message || 'Network error', 0);
  }

  let data = null;
  try { data = await resp.json(); } catch { /* non-json response */ }

  if (!resp.ok) {
    const code = data?.error?.code || 'internal';
    const message = data?.error?.message || `HTTP ${resp.status}`;
    throw new AuthClientError(code, message, resp.status);
  }
  return data;
}

// ----- Helper: get current ID token from Firebase Auth instance -----
async function getIdToken(auth, forceRefresh = false) {
  if (!auth.currentUser) throw new AuthClientError('unauthenticated', 'No signed-in user.', 401);
  return await auth.currentUser.getIdToken(forceRefresh);
}

// ============================================================================
// API methods
// ============================================================================

/** POST /api/setPassword — requires auth. Returns { recoveryCode, bonusCoins }. */
export async function setPassword(auth, password) {
  const idToken = await getIdToken(auth, true);
  return call('/setPassword', { password }, { idToken });
}

/** POST /api/restoreByPassword — no auth. Returns { customToken, uid, displayName, mustResetPassword }. */
export async function restoreByPassword(username, password) {
  return call('/restoreByPassword', { username, password });
}

/** POST /api/changePassword — requires auth. Returns { recoveryCode }. */
export async function changePassword(auth, oldPassword, newPassword) {
  const idToken = await getIdToken(auth, true);
  return call('/changePassword', { oldPassword, newPassword }, { idToken });
}

/** POST /api/regenerateRecoveryCode — requires auth + password challenge. Returns { recoveryCode }. */
export async function regenerateRecoveryCode(auth, password) {
  const idToken = await getIdToken(auth, true);
  return call('/regenerateRecoveryCode', { password }, { idToken });
}

/** POST /api/renamePlayer — requires auth. Returns { newName }. */
export async function renamePlayer(auth, newName) {
  const idToken = await getIdToken(auth, true);
  return call('/renamePlayer', { newName }, { idToken });
}

/** POST /api/deleteAccount — requires auth + typed username confirmation. */
export async function deleteAccount(auth, confirmUsername) {
  const idToken = await getIdToken(auth, true);
  return call('/deleteAccount', { confirmUsername }, { idToken });
}

/** POST /api/recoverByCode — no auth. Returns { customToken, uid, displayName, mustResetPassword }. */
export async function recoverByCode(username, recoveryCode) {
  return call('/recoverByCode', { username, recoveryCode });
}

/** POST /api/issueDeviceToken — requires auth. Sets __session cookie. */
export async function issueDeviceToken(auth) {
  const idToken = await getIdToken(auth, true);
  return call('/issueDeviceToken', {}, { idToken });
}

/**
 * POST /api/restoreFromDeviceToken — no auth required, uses __session cookie.
 * Returns { customToken, uid } on success or throws 401 if no/invalid cookie.
 */
export async function restoreFromDeviceToken() {
  return call('/restoreFromDeviceToken', {});
}

/** POST /api/mintMigrationCode — requires auth. Returns { code } for cross-domain transfer. */
export async function mintMigrationCode(auth) {
  const idToken = await getIdToken(auth, true);
  return call('/mintMigrationCode', {}, { idToken });
}

/** POST /api/exchangeMigrationCode — no auth. Returns { customToken, uid }. */
export async function exchangeMigrationCode(code) {
  return call('/exchangeMigrationCode', { code });
}

/**
 * POST /api/whoAmI — requires auth. Returns the CURRENT auth user's actual
 * credentials state on the server. Used as a preflight before opening
 * Save Progress / Change Password / Regen Code modals so the UI routes to
 * the right modal based on server truth, instead of stale local
 * playerData.hasPassword. Also backfills game_progress.hasPassword to
 * match reality every call (eventual UI convergence via onSnapshot).
 *
 * Returns: { ok, uid, hasCredentials, mustResetPassword, authTime }
 */
export async function whoAmI(auth) {
  const idToken = await getIdToken(auth, false);
  return call('/whoAmI', {}, { idToken });
}
