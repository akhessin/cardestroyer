# Cross-Device Sync — Final Approved Design (v4)

**Status**: ✅ Approved after 8-pass validation including 2026 web research
**Implementation-ready** — single source of truth.

## Changelog

- **v4**: 2026 web-research pass: incorporated OWASP Argon2id 2026, Safari ITP 16.4+ IP-matching rule, Firebase Hosting `__session` cookie requirement (critical undocumented gotcha), passkey-readiness schema. Single-region accepted (user confirmed).
- **v3**: Pass 7 caught CRITICAL regression — query-string vs URL-fragment for migration code.
- **v2**: First synthesis from edge cases.

## 0. Headline Decisions

| Aspect | Decision | Source |
|--------|----------|--------|
| Auth method | Username + password, no email | User constraint |
| Hash | Argon2id m=65536 t=3 p=1 via `@node-rs/argon2` | OWASP 2026 + Gemini perf |
| Hash library | `@node-rs/argon2` (Rust, 1.47× faster than npm `argon2`) | 2026 benchmark |
| Recovery code | 8-char Crockford base32 + branded image to Photos | UX |
| Login errors | Specific ("Player not found" / "Wrong password") | Casual game threat model |
| Backoff | 30s/1m/3m exponential | UX |
| Confirm pwd field | Single field + show/hide; rely on OS Keychain | UX |
| Adoption hook | 🎁 +500 coins for setting password | Supercell pattern |
| CF region | **europe-west3 (Frankfurt) — single region** | User confirmed |
| CF concurrency | **1** | Prevent OOM with 64MB argon2 |
| CF memory | **512MB** (minimum) | Argon2 headroom |
| CF service account | Dedicated `cf-auth-worker@...` (Datastore User + Firebase Auth Admin only) | Security |
| Migration code | URL fragment `#cdmig=` (NOT query string) | Server-log leak |
| **Cookie name** | **MUST be `__session`** | Firebase Hosting strips all others on CF rewrite |
| Cookie path | Via Firebase Hosting rewrite `/api/*` | Safari IP-matching → 400-day persistence |
| Refresh token revoke | `revokeRefreshTokens` + rule check `auth_time > passwordChangedAt` | Closes 1h window |
| Game writes | Debounced 5-10s OR on game-over | 1-write/sec/doc cliff |
| Username | ASCII `/^[a-zA-Z0-9_-]{3,24}$/` validated BEFORE normalize | Path injection |
| Throttle counters | Sharded across 10 docs per key | Hot-doc contention |
| Throttle contention | try/catch fail-CLOSED on `ABORTED` | Bypass attack |
| Timing attack | Dummy argon2 verify on missing user | Username enumeration |
| Anonymous Auth auto-cleanup | **DISABLED** (we want permanent anonymous identity) | Identity Platform 2026 setting |
| PiTR | 7 days (Firestore max) + weekly GCS export for 90-day history | Firestore docs |
| App Check | **enforceAppCheck: true** on ALL CFs incl. unauthenticated ones | Security |
| Passkey readiness | Schema includes `authMethods: []` array for v2 | 53% adoption in EU/US/UK |

## 1. Architecture

```
Player devices (iOS Safari · Android Chrome · Desktop · PWA)
   │ HTTPS · App Check token · refresh token in IndexedDB · __session cookie
   ▼
cardestroyer.de (Firebase Hosting CDN — Fastly IP)
   │ rewrites:
   │   "/api/restoreFromDeviceToken" → CF
   │   "/api/issueDeviceToken" → CF
   │   "/api/mintMigrationCode" → CF
   │   "/api/exchangeMigrationCode" → CF
   │   "/api/setPassword" → CF
   │   "/api/restoreByPassword" → CF
   │   ... etc
   ▼
Cloud Functions Gen 2 (europe-west3 only, minInstances:1, concurrency:1, 512MB)
   │ Dedicated cf-auth-worker SA, App Check enforced on ALL endpoints
   ▼
Firestore (europe-west3)
   │
   Public:    /global_name_registry/{name}  /leaderboard_weekly/...  /player_trophies/{uid}
   Per-user:  /artifacts/{appId}/users/{uid}/game_progress/main  (anti-cheat rules)
   Admin:     /user_credentials/{uid}
              /device_tokens/{tokenHash}    (NEW for ITP resilience)
              /login_throttle/{key}_shard{0-9}  (sharded)
              /audit_log/{eventId}    (90-day TTL)
              /migration_codes/{codeHash}  (5-min TTL)
```

## 2. Why `__session` is mandatory (the undocumented Firebase gotcha)

Firebase Hosting strips ALL cookies on requests routed to Cloud Functions via rewrites, EXCEPT for one specifically named `__session`. This is a hardcoded behavior for CDN cache integrity.

If you name your cookie `cd_device` or anything else:
- Client sends cookie to `cardestroyer.de/api/restoreFromDeviceToken`
- Firebase Hosting CDN intercepts, strips ALL non-`__session` cookies
- CF receives the request with NO cookies
- The entire device-token recovery fails silently

**Required**:
```javascript
// Cookie name MUST be exactly "__session"
res.cookie('__session', tokenValue, {
  maxAge: 31536000 * 1000,  // 1 year (Safari can keep 400 days)
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
});
```

Store JSON-encoded payload inside the cookie if you need multiple values:
```javascript
const payload = JSON.stringify({ token: '...', issuedAt: Date.now() });
res.cookie('__session', payload, { ... });
```

## 3. Why Firebase Hosting rewrites are required (Safari ITP 16.4+)

Safari 16.4+ caps HTTP-set cookies to **7 days** if the cookie-setting server IP doesn't match the website's hosting IP.

- `us-central1-cardestroyer.cloudfunctions.net` is on Google CF infrastructure IPs
- `cardestroyer.de` is on Firebase Hosting CDN (Fastly) IPs
- Direct CF call → cookie capped to 7 days (defeats the purpose)

With Firebase Hosting rewrite:
- Client calls `https://cardestroyer.de/api/restoreFromDeviceToken`
- DNS resolves to Firebase Hosting CDN IP
- CDN terminates TLS, proxies to CF in backend
- Response goes BACK through CDN
- Safari sees: response came from the SAME IP as the website
- Cookie persists up to 400 days

## 4. Data Schema

### 4.1 `/user_credentials/{uid}` (admin-only, v2 passkey-ready)

```typescript
{
  uid: string,
  username: string,                  // normalized
  usernameDisplay: string,            // original casing

  // v1 (this design): password only
  hashAlgo: 'argon2id-rs',
  hashParams: 'm=65536,t=3,p=1',
  salt: string,                      // base64, 16 bytes crypto.randomBytes
  hash: string,
  recoveryHash: string,

  // v2-ready passkey hooks (gap field, populated when we add WebAuthn)
  authMethods: ['password'],          // future: ['password','passkey']
  hasPassword: true,                  // quick-check field for UI
  passkeyCredentialIds: [] as string[],  // future-ready

  failedAttempts: number,             // counter
  lastFailedAt: Timestamp,
  lockedUntil: Timestamp | null,
  createdAt: Timestamp,
  passwordChangedAt: Timestamp,       // rules use for token freshness
  lastSuccessfulLoginAt: Timestamp,
  loginCount: number,
  mustResetPassword: boolean,
}
```

Regex `/^[a-zA-Z0-9_-]{3,24}$/` validated BEFORE normalize — blocks path injection.

### 4.2 `/device_tokens/{tokenHash}` (NEW — ITP resilience)

```typescript
{
  tokenHash: string,                 // sha256(token) — doc ID
  uid: string,
  createdAt: Timestamp,
  lastSeenAt: Timestamp,
  lastSeenIpHmac: string,             // HMAC(ip, secret)
  rotationCount: number,
  userAgent: string,
}
```

### 4.3 `/login_throttle/{key}_shard{N}` (sharded counters, N=0..9)

```typescript
// Doc IDs: "username:apple_neo:shard0" .. "shard9"
//      OR: "iphmac:<hmac>:shard0" .. "shard9"
{
  count: number,                     // FieldValue.increment(1)
  windowStart: Timestamp,
  blockedUntil: Timestamp | null,
  lastAttemptAt: Timestamp,
}
```

CF reads all 10 shards, sums total; writes to random shard.

### 4.4 `/audit_log/{eventId}` (90-day TTL)

```typescript
{
  eventId: string,
  eventType: 'password_set' | 'password_change' | 'login_success' | 'login_fail'
           | 'rename' | 'account_delete' | 'recovery_used'
           | 'migration_code_minted' | 'migration_code_exchanged'
           | 'device_token_issued' | 'device_token_restored',
  uid: string | null,
  username: string | null,            // normalized
  ipHmac: string,                     // HMAC-SHA256(ip, secret) — NOT plain SHA256
  userAgent: string,
  appCheckResult: 'valid' | 'missing' | 'invalid',
  result: 'success' | 'failure',
  reason: string | null,
  at: Timestamp,
}
```

On account delete: async Pub/Sub redacts all entries (GDPR).

### 4.5 `/global_name_registry/{normalizedName}` (CF-only write)

```typescript
{
  normalizedName: string,
  usernameDisplay: string,
  uid: string,
  claimedAt: Timestamp,
  lastUpdatedAt: Timestamp,
  passwordProtected: boolean,
}
```

### 4.6 `/migration_codes/{codeHash}` (5-min TTL)

```typescript
{
  codeHash: string,                   // sha256(code) — doc ID
  uid: string,
  createdAt: Timestamp,
  expiresAt: Timestamp,
  consumed: boolean,
  consumedAt: Timestamp | null,
  consumedByIpHmac: string | null,
}
```

### 4.7 `/artifacts/{appId}/users/{uid}/game_progress/main` (modified)

```typescript
{
  playerName: string,
  isGuestAccount: true,
  preferredLanguage: string | null,
  selectedDestroyer: string,
  ownedDestroyers: string[],
  ownedSuperSkills: string[],

  // Was: unlockedLevels: number[] — replaced (gap-state prevention)
  maxUnlockedLevel: number,

  // Was: currentWeekScore + currentWeekId — replaced (rollover-race-free)
  weeklyScores: { [weekId: string]: number },
  totalScore: number,
  lastSessionScoreForFee: number,

  // Was: playerLives (number) — replaced (timezone-safe, anti-cheat)
  livesRefillBaseAt: Timestamp,
  livesRefillBaseValue: number,

  // Atomic-only via FieldValue.increment
  coins: number,

  nameChangeCount: number,
  lastNameChangeAt: Timestamp,

  // Observational
  _rev: number,
  _lastWriterDevice: string,
  _lastUpdated: Timestamp,
  _schemaVersion: 3,
}
```

## 5. Cloud Functions (Final Specs)

ALL functions:
- Region: `europe-west3`
- `minInstances: 1`, `concurrency: 1`, memory `512MiB`, timeout `10s`
- `serviceAccount: 'cf-auth-worker@cardestroyer-a61d1.iam.gserviceaccount.com'`
- `enforceAppCheck: true` (including unauthenticated endpoints — Gemini Pass 8)
- All accessed via Firebase Hosting rewrites under `/api/*`
- Cookie operations use name `__session` ONLY

### 5.1 `setPassword({ password })` → `/api/setPassword`
1. App Check OK; auth required
2. Validate password 8-128 chars, no nullbytes, no smart quotes
3. Get current username from game_progress
4. Validate regex BEFORE normalize
5. Argon2id hash (m=65536, t=3, p=1)
6. Generate 8-char recovery code (Crockford base32, no `0OIl1`)
7. Transaction: abort if /user_credentials/{uid} exists; else write credentials
8. Set `authMethods: ['password']`, `hasPassword: true`
9. Update name registry with `passwordProtected: true`
10. **Grant +500 coins** via `FieldValue.increment(500)`
11. Issue device token cookie (call into 5.7 logic inline)
12. Audit log
13. Return `{ recoveryCode }`

### 5.2 `restoreByPassword({ username, password })` → `/api/restoreByPassword`
1. App Check OK; no auth required
2. Normalize username + regex check
3. Read all 10 sharded throttle docs; sum
4. Exponential backoff check (30s/1m/3m)
5. Lookup name → uid
6. **If missing: run dummy argon2 verify** (timing equalization), throw `permission-denied`
7. Read credentials, argon2 verify
8. **try/catch on throttle write — fail-CLOSED on `ABORTED`**
9. On miss: `FieldValue.increment(failedAttempts)`; >=5 → set lockedUntil
10. On success: mint custom Firebase token + claims, reset counter, issue NEW device token cookie
11. Audit log
12. Return `{ token }` (in JSON body — token NEVER in URL/Set-Cookie)

### 5.3 `changePassword`
- Verify old, hash new, set `passwordChangedAt: serverTimestamp()`
- `admin.auth().revokeRefreshTokens(uid)`
- Generate new recovery code (old invalidated)
- Rotate device token cookie
- Audit log

### 5.4 `regenerateRecoveryCode({ password })`
- Password challenge → generate new code → update `recoveryHash` + counter

### 5.5 `renamePlayer({ newName })`
- Regex + reserved word check + profanity filter
- Transaction across 3 docs (registry swap)
- Rate limit 1/week per UID
- Audit log

### 5.6 `deleteAccount({ confirmUsername })`
- Verify typed match
- Batched delete: credentials, registry, game_progress, trophies, leaderboard entries, device_tokens for uid
- `revokeRefreshTokens` + `deleteUser`
- Clear cookie (`Set-Cookie: __session=; Max-Age=0`)
- Pub/Sub async-redact audit_log entries (GDPR)

### 5.7 `issueDeviceToken({})` → `/api/issueDeviceToken` (NEW — ITP resilience)
1. App Check OK; auth required
2. Generate 32-char random token via `crypto.randomBytes`
3. Compute sha256(token); write `/device_tokens/{hash}` with `{ uid, createdAt }`
4. Set cookie: `__session=<token>; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax; Path=/`
5. Audit log `device_token_issued`
6. Return `{ ok: true }` (token is in cookie, not body)

### 5.8 `restoreFromDeviceToken({})` → `/api/restoreFromDeviceToken` (NEW)
1. App Check OK; no auth required
2. Read `__session` cookie from request headers (Firebase Hosting rewrite preserves this)
3. Parse cookie value as token
4. Compute sha256(token); read `/device_tokens/{hash}`
5. If not found: return 401 (client falls through to signInAnonymously)
6. Mint custom Firebase token for the uid
7. **Rotate**: generate new token; write new `/device_tokens/{newHash}`; delete old hash; set new cookie
8. Audit log `device_token_restored`
9. Return `{ token }` in JSON body

### 5.9 `recoverByCode({ username, recoveryCode })`
- Same as restoreByPassword but verifies recoveryHash
- Sets `mustResetPassword: true`
- Returns token + sets badge in Settings

### 5.10 `mintMigrationCode({})` → `/api/mintMigrationCode`
- Cap: max 5 unexpired codes per UID
- Generate 32-char Crockford base32 random code
- Compute sha256(code); write `/migration_codes/{hash}` with 5-min TTL
- Return `{ code }` in JSON body

### 5.11 `exchangeMigrationCode({ code })` → `/api/exchangeMigrationCode`
- App Check ENFORCED
- Compute sha256(code); transaction: verify not consumed/expired; mark consumed
- Mint custom Firebase token; return in JSON

## 6. Unified Client Boot Sequence

```
App boot
  │
  ▼
inline <head> script:
  - Read window.location.hash
  - If matches #cdmig= → store in window.__cdmigCode, strip via history.replaceState
  - (legacy) If matches #cdmigrate= → store in window.__initial_auth_token (backward compat)
  ▼
Firebase Auth init (existing onAuthStateChanged listener)
  ▼
┌─────────────────────────────────────────────────────────────────┐
│ State check:                                                    │
│                                                                 │
│ A. window.__cdmigCode present?                                 │
│      YES → POST /api/exchangeMigrationCode                     │
│          → signInWithCustomToken                                │
│          → continue to D                                        │
│                                                                 │
│ B. Firebase Auth has restored user from IndexedDB?              │
│      YES → continue to D                                        │
│                                                                 │
│ C. No auth state (likely ITP wiped OR fresh visitor)            │
│      → POST /api/restoreFromDeviceToken (cookie auto-sent)     │
│      → If 200 OK:                                               │
│           signInWithCustomToken (restored)                      │
│           continue to D                                         │
│      → If 401:                                                  │
│           signInAnonymously (NEW UID)                           │
│           POST /api/issueDeviceToken (set cookie)               │
│           continue to D                                         │
└─────────────────────────────────────────────────────────────────┘
  ▼
D. onAuthStateChanged fires with user
   - setUserId(user.uid)
   - check custom claims (`passwordVerified`, `migrated`, `mustReset`)
   - attach onSnapshot(/game_progress) for live sync
   - load player_data
   ▼
E. Display State Resolver
   - playerData.playerName missing? → onboarding
   - else → menu (with sync indicator)
```

This sequence (Gemini Pass 8) eliminates the orphan-UID race condition where signInAnonymously creates a UID that immediately gets overwritten.

## 7. Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAuthenticated() { return request.auth != null; }
    function isOwner(uid) { return isAuthenticated() && request.auth.uid == uid; }

    // Token freshness: auth_time must be newer than passwordChangedAt
    function tokenFresh(uid) {
      let credPath = /databases/$(database)/documents/user_credentials/$(uid);
      return !exists(credPath)
          || request.auth.token.auth_time * 1000
             >= get(credPath).data.passwordChangedAt.toMillis();
    }

    // Per-user game data with anti-cheat
    match /artifacts/{appId}/users/{userId}/game_progress/main {
      allow read: if isOwner(userId) && tokenFresh(userId);
      allow create: if isOwner(userId);
      allow update: if isOwner(userId)
        && tokenFresh(userId)
        && (request.resource.data.coins == null || request.resource.data.coins >= 0)
        && (request.resource.data.totalScore == null
            || resource.data.totalScore == null
            || request.resource.data.totalScore >= resource.data.totalScore)
        && (request.resource.data.maxUnlockedLevel == null
            || resource.data.maxUnlockedLevel == null
            || request.resource.data.maxUnlockedLevel >= resource.data.maxUnlockedLevel)
        && (request.resource.data.coins == null
            || resource.data.coins == null
            || request.resource.data.coins - resource.data.coins <= 5000);
      allow delete: if false;
    }

    match /artifacts/{appId}/users/{userId}/{document=**} {
      allow read, write: if isOwner(userId) && tokenFresh(userId);
      allow delete: if false;
    }

    // Public (read-only for clients)
    match /artifacts/{appId}/public/data/leaderboard_weekly/{weekId}/entries/{entryUid} {
      allow read: if true;
      allow create, update: if isOwner(entryUid) && tokenFresh(entryUid)
                              && isValidLeaderboardEntry();
      allow delete: if false;
    }
    match /artifacts/{appId}/public/data/leaderboard_alltime/{entryUid} {
      allow read: if true;
      allow create, update: if isOwner(entryUid) && tokenFresh(entryUid)
                              && isValidLeaderboardEntry();
      allow delete: if false;
    }
    match /artifacts/{appId}/public/data/player_trophies/{trophyUid} {
      allow read: if true;
      allow create, update: if isAuthenticated() && isValidTrophyData();
      allow delete: if false;
    }
    match /artifacts/{appId}/public/data/weekly_champions/{weekId} {
      allow read: if true;
      allow create, update: if isAuthenticated();
      allow delete: if false;
    }
    match /artifacts/{appId}/public/data/system_state/{stateDoc} {
      allow read: if true;
      allow create, update: if isAuthenticated();
      allow delete: if false;
    }
    match /artifacts/{appId}/public/data/app_config/{configDoc} {
      allow read: if true;
      allow create, update: if isAuthenticated();
      allow delete: if false;
    }

    // Name registry — CF only writes
    match /artifacts/{appId}/public/data/global_name_registry/{name} {
      allow read: if true;
      allow write: if false;
    }

    // Admin-only collections
    match /user_credentials/{uid}   { allow read, write: if false; }
    match /device_tokens/{hash}     { allow read, write: if false; }
    match /login_throttle/{key}     { allow read, write: if false; }
    match /audit_log/{eventId}      { allow read, write: if false; }
    match /migration_codes/{code}   { allow read, write: if false; }

    match /{document=**} { allow read, write: if false; }

    function isValidLeaderboardEntry() {
      let d = request.resource.data;
      return d.totalScore is number && d.totalScore >= 0 && d.totalScore <= 999999999
          && (!('name' in d) || d.name is string);
    }
    function isValidTrophyData() {
      let d = request.resource.data;
      return (!('trophies' in d) || d.trophies is number)
          && (!('name' in d) || d.name is string);
    }
  }
}
```

## 8. Firebase Hosting Configuration (firebase.json additions)

```json
{
  "hosting": {
    "site": "cardestroyer-a61d1",
    "public": "dist",
    "rewrites": [
      { "source": "/api/setPassword",            "function": { "functionId": "setPassword",            "region": "europe-west3" } },
      { "source": "/api/restoreByPassword",       "function": { "functionId": "restoreByPassword",       "region": "europe-west3" } },
      { "source": "/api/changePassword",          "function": { "functionId": "changePassword",          "region": "europe-west3" } },
      { "source": "/api/regenerateRecoveryCode",  "function": { "functionId": "regenerateRecoveryCode",  "region": "europe-west3" } },
      { "source": "/api/renamePlayer",            "function": { "functionId": "renamePlayer",            "region": "europe-west3" } },
      { "source": "/api/deleteAccount",           "function": { "functionId": "deleteAccount",           "region": "europe-west3" } },
      { "source": "/api/recoverByCode",           "function": { "functionId": "recoverByCode",           "region": "europe-west3" } },
      { "source": "/api/issueDeviceToken",        "function": { "functionId": "issueDeviceToken",        "region": "europe-west3" } },
      { "source": "/api/restoreFromDeviceToken",  "function": { "functionId": "restoreFromDeviceToken",  "region": "europe-west3" } },
      { "source": "/api/mintMigrationCode",       "function": { "functionId": "mintMigrationCode",       "region": "europe-west3" } },
      { "source": "/api/exchangeMigrationCode",   "function": { "functionId": "exchangeMigrationCode",   "region": "europe-west3" } },
      { "source": "**", "destination": "/index.html" }
    ]
  }
}
```

## 9. 2026 Best Practices Validated

| Area | 2026 finding | Our design |
|------|--------------|------------|
| Argon2id | OWASP minimum m=19MB t=2 p=1; high security m=128MB t=3-5 | m=64MB t=3 p=1 (above minimum, below max) ✅ |
| Argon2 library | `@node-rs/argon2` 1.47× faster than `argon2` npm, smaller, M1 native | Using `@node-rs/argon2` ✅ |
| iOS Safari ITP | 7-day cap unchanged; HTTP-set cookies survive if IP matches website | Using Firebase Hosting rewrites for IP matching ✅ |
| `__session` cookie | Firebase Hosting strips all cookies on rewrite EXCEPT `__session` | Using `__session` name ✅ |
| App Check | reCAPTCHA Enterprise v3 with 0.5 threshold; 2× hourly refresh | Default settings ✅ |
| Firestore PiTR | 7-day max retention (no 2026 change) | Default 7d + weekly GCS export ✅ |
| Firebase Anonymous Auth | Not deprecated; optional 30-day auto-cleanup | Auto-cleanup DISABLED ✅ |
| Passkeys/WebAuthn | Firebase has no native support yet; community extensions only | Schema includes `authMethods[]` for v2 ✅ |
| Anonymous Auth migration risk | 8-14 week migration if ever leaving Firebase | Decoupled UID = data; UID is portable ✅ |

## 10. UX Flows (key ones — final)

### 10.1 Set Password (the "Save & Play Anywhere" hook)

```
Settings → 🎁 "Save & Play Anywhere — earn 500 coins!"
   ▼
┌──────────────────────────────────────────────────────┐
│ Save your progress                                   │
│                                                      │
│ 🏎️ Saving for: Apple Neo                            │
│                                                      │
│ <form>                                               │
│ Password [●●●●●●●●           ] 👁                    │
│ </form>                                              │
│                                                      │
│ Don't lose your cars! If you forget your password,   │
│ you'll need your recovery code.                      │
│                                                      │
│ [Cancel]                       [Got it, finish]      │
└──────────────────────────────────────────────────────┘
   ▼ (optimistic close + toast "Saving...")
┌──────────────────────────────────────────────────────┐
│ ✓ Saved! +500 coins                                  │
│ 🔐 Your Recovery Code                                │
│                                                      │
│      A B 3 F · 9 C K 1                               │
│                                                      │
│ Without your password or this code, your progress    │
│ cannot be recovered.                                 │
│                                                      │
│ [📋 Copy code]   [📸 Save to Photos]                 │
│                                                      │
│ [Continue] (enabled only after Copy or Save tapped)  │
└──────────────────────────────────────────────────────┘
```

Mobile-specific:
- `<form>` with `autocomplete="username"` hidden input + `autocomplete="new-password"` on password field → OS Keychain offers to save
- Single password field with show/hide
- "Save to Photos" generates branded image via Canvas (logo + username + code)

### 10.2 Restore on New Device

```
Menu → "Restore my progress"
   ▼ (if local progress exists)
┌──────────────────────────────────────────────────────┐
│ Wait! Which save do you want to keep?                │
│                                                      │
│  ┌────────────────┐    ┌────────────────┐            │
│  │ THIS DEVICE    │    │ YOUR ACCOUNT   │            │
│  │ Guest_72fb19   │    │ Apple Neo      │            │
│  │ Level 3        │    │ Level 45       │            │
│  │ 245 coins      │    │ 12,800 coins   │            │
│  │                │    │                │            │
│  │ [Keep this]    │    │ [Load account] │            │
│  └────────────────┘    └────────────────┘            │
└──────────────────────────────────────────────────────┘
```

### 10.3 ITP-Wipe Recovery (transparent to user)

```
User opens game after 8 days (Safari ITP wiped IndexedDB)
   ▼
Firebase Auth has no state → boot sequence step C
   ▼
Client → POST /api/restoreFromDeviceToken
   __session cookie auto-attached
   ▼
CF reads cookie, looks up uid in /device_tokens
   ▼
Mints custom token, rotates device token, sets new cookie
   ▼
Client → signInWithCustomToken
   ▼
User sees their game restored — NEVER saw a login screen
```

### 10.4 Value-Triggered Prompts

```
After unlocking new zone OR hitting coin milestone:

┌──────────────────────────────────────────────────────┐
│ 🎉 New zone unlocked!                                │
│                                                      │
│ Save your progress and earn +500 coins.              │
│ Play on your phone, tablet, or any device.           │
│                                                      │
│ [Set password — get 500 coins]    [Not now]          │
└──────────────────────────────────────────────────────┘
```

## 11. Implementation Phases

| Phase | Days | Description |
|-------|------|-------------|
| A | 1 | Pre-flight: register reCAPTCHA Enterprise v3, create `cf-auth-worker` SA, generate `IP_HMAC_SECRET` in Secret Manager, enable PiTR, migrate Firestore to europe-west3 |
| B | 1.5 | Firestore rules + schema migration (legacy fields → new) |
| C | 4 | All 11 Cloud Functions (`@node-rs/argon2`, App Check, sharded throttle, dummy verify, fail-CLOSED) |
| D | 0.5 | Firebase Hosting `rewrites` config for `/api/*` |
| E | 1 | Migration token hardening (`mintMigrationCode` + `exchangeMigrationCode` + `#cdmig=` fragment) |
| F | 3 | Client UI auth flows: Save & Play Anywhere with 500-coin hook, restore with side-by-side diff, recovery code login, delete account |
| G | 2 | Client unified boot sequence + onSnapshot live sync + status indicator |
| H | 1.5 | Device token cookie integration: detect ITP-wipe scenario, call restore/issue endpoints |
| I | 1 | Value-triggered prompts (zone unlock, score milestones) |
| J | 2 | Resilience: export/import save data, iframe detection, PWA banner, dvh viewport, `<meta name="referrer" content="no-referrer">` |
| K | 1.5 | i18n (10 languages) |
| L | 1 | Monitoring + ops (CF logs, Firestore quotas, weekly GCS export job) |
| M | 2 | Cross-browser testing (iOS Safari priority for ITP cookie flow) |
| N | 1.5 | Phased rollout with feature flag |
| | **22.5** | **Total for one developer** |

## 12. Acknowledged Limitations

- **No account recovery without password OR recovery code** (user choice; no email)
- **Single-region failure**: login down during europe-west3 outage; gameplay continues via Firestore cached data
- **iOS Safari ITP**: still possible in rare cases — when user clears ALL site data (cookie + localStorage simultaneously)
- **No 2FA / passkeys yet**: schema is passkey-ready (`authMethods: []`) for v2
- **No social login**: would require PII (email)
- **Customer support**: zero recovery power — FAQ sets expectations

## 13. Pre-flight Checklist Before Implementation

- [ ] reCAPTCHA Enterprise v3 site key registered → Firebase App Check
- [ ] Dedicated SA `cf-auth-worker@cardestroyer-a61d1.iam.gserviceaccount.com` created with `Cloud Datastore User` + `Firebase Auth Admin` only
- [ ] `IP_HMAC_SECRET` (32 random bytes) generated → Google Secret Manager
- [ ] Firestore PiTR enabled (7-day default)
- [ ] Scheduled GCS export config for weekly backup (90-day retention via lifecycle policy)
- [ ] Confirm Firestore is or can migrate to europe-west3 (currently us-central1 → migration window needed)
- [ ] Firebase Hosting rewrites tested for `__session` cookie pass-through on `/api/*` routes
- [ ] `@node-rs/argon2` added to functions/package.json
- [ ] All client password forms use proper `<form>` + `autocomplete` attributes

## 14. Cost Projection

| User scale | Monthly cost |
|------------|--------------|
| 10K DAU | ~$8-12 (minInstances + Firestore + PiTR + GCS export) |
| 50K DAU | ~$18-25 |
| 200K DAU | ~$45-65 |
| 500K+ DAU | Architectural rewrite (WebSocket game server + Redis state) |

## 15. Validation Trail (8 passes)

1. Opus 4.7 draft from 153 edge cases
2. Gemini 3.1 Pro security audit (timing attack, contention bypass)
3. Gemini 3.1 Pro UX audit (recovery code, OS Keychain, lockout)
4. Gemini 3.1 Pro performance audit (OOM cliff, region, write-rate)
5. Opus 4.7 self-review (migration token URL leak)
6. Gemini 3.1 Pro migration-code design audit
7. Gemini 3.1 Pro regression catch (`?cdmig=` → `#cdmig=`)
8. **Gemini 3.1 Pro 2026 web-research validation** (Safari IP-match rule + Firebase `__session` gotcha)

**Total findings addressed: ~120 across 8 passes**.
