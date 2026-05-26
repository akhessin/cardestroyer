# Cross-Device Sync — Session Handoff Document

**Created**: 2026-05-26 (before conversation compression)
**Purpose**: complete context for a future Claude session to pick up exactly where we left off
**Status**: design v4 approved, spike empirically validated in production, ready for full implementation

---

## 1. TL;DR — Where we are

The user (Arthur Khessin, cardestroyer.de owner) requested a cross-device sync system for their Firebase-based web game. We:

1. Designed a username/password auth layer over Firebase Anonymous Auth via Cloud Functions (no email, no PII)
2. Validated it through **8 multi-LLM passes** (Opus + Gemini 3.1 Pro)
3. Researched 2026-current best practices via web search
4. Built and **deployed a 1-day spike** to empirically test the 5 riskiest assumptions
5. **ALL 5 SPIKE TESTS PASSED** in production

**Next step**: user decides when to commit to the full 22-day implementation. Design is implementation-ready.

---

## 2. The Final Design (v4) — Architecture in 1 Page

### Identity model
- Existing Firebase Anonymous UID stays the **canonical identity key** for all player data
- Password is an OPT-IN layer that lets users access the same UID on another device
- Recovery code (8-char Crockford base32) is a backup for forgotten passwords
- Device-token `__session` cookie provides ITP-resistant auto-restore for users WITHOUT passwords

### Tech stack
- Cloud Functions Gen 2 in `europe-west3` (Frankfurt — single region, user-confirmed)
- `concurrency: 1`, `memory: 512MiB`, `minInstances: 1`
- Service account: dedicated `cf-auth-worker@cardestroyer-a61d1.iam.gserviceaccount.com` (Datastore User + Firebase Auth Admin only)
- All endpoints behind Firebase Hosting rewrites at `/api/*` (REQUIRED for cookie IP-matching)
- App Check enforced on every endpoint (including unauthenticated ones)
- `@node-rs/argon2` (Rust binding, 1.47× faster than `argon2` npm)
- Argon2id params: `m=65536` (64MB), `t=3`, `p=1` (OWASP 2026 between baseline and high-security)
- HMAC-SHA256 of IP (with project secret) — never plain sha256

### Cloud Functions (11 total, all `onRequest` for cookie support)
- `setPassword` — initial password setup, grants 500-coin bonus
- `restoreByPassword` — login from another device
- `changePassword` — verify old, rotate refresh tokens
- `regenerateRecoveryCode` — password challenge → new code
- `renamePlayer` — transactional registry swap, 1/week limit
- `deleteAccount` — verify typed username, cascade delete
- `recoverByCode` — backup for forgotten password
- `issueDeviceToken` — sets `__session` cookie (ITP resilience)
- `restoreFromDeviceToken` — reads `__session` cookie, mints custom Firebase token
- `mintMigrationCode` + `exchangeMigrationCode` — cross-domain migration (replaces leaky `mintMigrationToken`)

### Firestore collections
| Path | Access | Purpose |
|------|--------|---------|
| `/user_credentials/{uid}` | admin only (CF) | Argon2id hash, recovery hash, lockout state, `authMethods: ['password']` (passkey-ready) |
| `/device_tokens/{tokenHash}` | admin only (CF) | Cookie token → UID mapping for ITP recovery |
| `/login_throttle/{key}_shard{0-9}` | admin only (CF) | Sharded rate-limit counters per username/IP |
| `/audit_log/{eventId}` | admin only (CF) | 90-day TTL, GDPR-redactable, ipHmac never raw IP |
| `/migration_codes/{codeHash}` | admin only (CF) | 5-min TTL, single-use cross-domain transfer |
| `/artifacts/{appId}/public/data/global_name_registry/{name}` | client read, CF write only | Username → UID lookup |
| `/artifacts/{appId}/users/{uid}/game_progress/main` | owner read+write w/ anti-cheat | Existing player data (schema updated for sync) |

### Key schema changes from current game_progress
| Old | New | Reason |
|-----|-----|--------|
| `unlockedLevels: number[]` | `maxUnlockedLevel: number` | Prevents gap states |
| `currentWeekScore + currentWeekId` | `weeklyScores: { [weekId]: number }` | Eliminates rollover race |
| `playerLives + nextLivesResetTime` | `livesRefillBaseAt + livesRefillBaseValue` (server timestamps) | Timezone-safe + anti-cheat |
| `coins` direct writes | `FieldValue.increment(±delta)` only | Atomic, no race conditions |

### Security rules — the critical new helper
```javascript
// Token freshness — closes the 1h compromise window after password change
function tokenFresh(uid) {
  let credPath = /databases/$(database)/documents/user_credentials/$(uid);
  return !exists(credPath)
      || request.auth.token.auth_time * 1000
         >= get(credPath).data.passwordChangedAt.toMillis();
}

// Applied to all per-user reads/writes
match /artifacts/{appId}/users/{userId}/game_progress/main {
  allow update: if isOwner(userId)
    && tokenFresh(userId)
    && (request.resource.data.coins >= 0)
    && (request.resource.data.totalScore >= resource.data.totalScore)
    && (request.resource.data.maxUnlockedLevel >= resource.data.maxUnlockedLevel)
    && (request.resource.data.coins - resource.data.coins <= 5000);
}
```

---

## 3. Critical Findings — what would have killed the design without research

### Finding 1: Firebase Hosting `__session` cookie behavior (UNDOCUMENTED)
Firebase Hosting strips **all** cookies on requests routed to Cloud Functions via rewrites, EXCEPT for one literally named `__session`. This is hardcoded in Hosting for CDN cache integrity.

**Impact if missed**: any other cookie name (`cd_device`, `auth_cookie`, etc.) would silently fail. The CF would receive no cookie at all. The entire ITP-resilience strategy would be dead.

**Empirically validated** by Test 2 of the spike: sent 4 cookies (`__session`, `spike_other`, `foo`, `csrf_token`) → CF received only `__session`.

### Finding 2: Safari ITP 16.4+ IP-matching for cookies
Safari 16.4+ caps HTTP `Set-Cookie` to 7 days unless the cookie-setting server IP matches the website's hosting IP. Cloud Functions endpoints (`us-central1-project.cloudfunctions.net`) are on different Google IPs than Firebase Hosting (Fastly CDN).

**Solution**: route all cookie-setting CFs through Firebase Hosting rewrites (`/api/*`). Browser sees the cookie response coming from the same CDN IP as the website → cookie persists up to 400 days.

### Finding 3: Migration token URL fragment vs query string
The deployed migration system (v2.1.x) puts a Firebase custom token in URL hash (`#cdmigrate=...`). Original v3 of the redesign had me move this to query string (`?cdmig=...`) — which is server-logged everywhere. Gemini Pass 7 caught this regression. **Must use URL fragment (`#cdmig=`)**. Fragments are never sent to the server.

### Finding 4: Argon2id parameters for serverless
OWASP 2026 recommends `m=19MB, t=2, p=1` as minimum. Initial design used `p=4` which causes serverless CPU thrashing. Corrected to `p=1`. Memory `m=65536` (64MB) is comfortable above baseline.

**Empirically validated** by Test 3: p95 = 271ms in real CF Gen 2 europe-west3 (concurrency:1, 512MB).

### Finding 5: CF default service account lacks signBlob
Cloud Functions Gen 2 default SA (`PROJECT_NUMBER-compute@developer.gserviceaccount.com`) lacks `iam.serviceAccounts.signBlob` permission required for `createCustomToken()`. Already discovered when fixing v2.1.6 — must use App Engine default SA (`cardestroyer-a61d1@appspot.gserviceaccount.com`).

---

## 4. The Spike — Empirical Validation

### What we deployed
A self-contained spike that does NOT touch production data:

```
functions/spike.js              ← 7 CFs for testing
functions/index.js              ← added: Object.assign(exports, require('./spike'))
functions/package.json          ← added: "@node-rs/argon2": "^2.0.0"
firebase.json                   ← added 7 rewrites under /spike-api/*
public/spike.html               ← interactive test UI at cardestroyer.de/spike.html
SPIKE-README.md                 ← run instructions
```

All spike functions in `europe-west3`, prefixed `spike*`, isolated to `/spike_device_tokens/` Firestore collection.

### Spike deploy status: LIVE in production

Currently deployed Cloud Functions:
- `spikeSetSessionCookie` (europe-west3)
- `spikeReadSessionCookie` (europe-west3)
- `spikeSetWrongCookie` (europe-west3)
- `spikeArgon2Bench` (europe-west3)
- `spikeIssueDeviceToken` (europe-west3)
- `spikeRestoreFromCookie` (europe-west3)
- `spikeCleanup` (europe-west3)
- `mintmigrationtoken` (us-central1, existing prod migration)

All accessible via Firebase Hosting rewrites at `https://cardestroyer.de/spike-api/*`.

### Test results — ALL 5 PASSED

#### Test 1: `__session` cookie pass-through ✅
```
Sent cookie: __session=foo123
CF received: __session=foo123
VERDICT: PASS — Firebase Hosting preserves __session cookies
```

#### Test 2: Strip control (the smoking gun) ✅
```
Sent: __session=a1; spike_other=b2; foo=c3; csrf_token=d4
CF received: __session=a1 ONLY
VERDICT: PASS — Firebase Hosting strips all cookies except __session
```

#### Test 3: Argon2id timing ✅
```
10 iterations of argon2id m=64MB t=3 p=1:
  timings (ms): 130, 148, 153, 221, 233, 237, 238, 240, 265, 271
  min: 130, p50: 237, p95: 271, max: 271
VERDICT: PASS — p95 (271ms) under 300ms target
```

#### Test 4: Device token + custom Firebase token ✅
```
Created Firebase user: VlTLdPzCjbh7lxvNyemOvQFzdYk1
Issued __session cookie: Z3tPaqLBEK3NDv3wlITG0nWpMciPcEzd
Returned 819-char custom JWT for client signInWithCustomToken()
VERDICT: PASS — full identity round-trip works
```

#### Test 5: ITP-wipe recovery (the big one) ✅
```
Before wipe: UID = VlTLdPzCjbh7lxvNyemOvQFzdYk1
After "wipe" (just cookie remaining):
  Call /spike-api/restoreFromCookie
  Recovered UID = VlTLdPzCjbh7lxvNyemOvQFzdYk1  (MATCH)
  New cookie token: 7hnHCFfgC5WST9vGeWBVw1zOU7wAiUf9 (rotated)
  rotation count: 0 → 1
VERDICT: PASS — same UID recovered from cookie after simulated localStorage wipe
```

Cleanup ran successfully: 1 Firestore doc + 1 Firebase Auth user deleted.

### What the spike does NOT prove
- **REAL iOS Safari 7-day ITP timer**: requires actual 7+ days of elapsed time on a real iOS device. To do this: deploy game, play on iPhone, leave for 7+ days, return. Spike validates the mechanism but not the timer survival.
- **Production-scale concurrent argon2**: 100+ simultaneous logins. The spike runs serial timings — concurrency:1 should serialize but spinning up new instances has latency.
- **App Check enforcement under load**: spike functions skip App Check; real ones will enforce.

---

## 5. Open Decisions — User Confirmed

| Question | Answer |
|----------|--------|
| 500-coin hook acceptable | ✅ YES |
| Region migration → europe-west3 | ✅ YES |
| Reserved word list `[admin, root, system, mod, null, undefined, anonymous, guest, support, help, official]` | ✅ YES |
| Username regex `/^[a-zA-Z0-9_-]{3,24}$/` ASCII-only | ✅ YES |
| Rate limit thresholds 30s/1m/3m exponential backoff | ✅ YES |
| Single-region failure trade-off (login down, gameplay continues) | ✅ ACCEPTED — Europe-only audience, dual-region unnecessary |
| iOS Safari ITP fallback strategy | ✅ Device-token `__session` cookie + aggressive password prompts |
| PiTR retention | 7-day default (max Firestore allows) + weekly GCS export for 90-day history |

---

## 6. Repo State

### Files created during this design + validation work

| File | Purpose | Keep / Delete |
|------|---------|---------------|
| `CROSS-DEVICE-SYNC-PROPOSAL.md` | Original architecture proposal | Keep — context |
| `CROSS-DEVICE-SYNC-EDGE-CASES.md` | 153 enumerated edge cases | Keep — reference |
| `CROSS-DEVICE-SYNC-FINAL-DESIGN.md` | v4 final design — IMPLEMENTATION SOURCE OF TRUTH | Keep |
| `CROSS-DEVICE-SYNC-SESSION-HANDOFF.md` | This file | Keep until implementation begins |
| `SPIKE-README.md` | Spike test instructions | Delete after spike teardown |
| `functions/spike.js` | Spike CFs | Delete after teardown |
| `public/spike.html` | Spike test UI | Delete after teardown |
| `functions/package.json` | Added `@node-rs/argon2` | **KEEP** — needed for full implementation |
| `functions/index.js` | Added `require('./spike')` line | Remove the line on teardown |
| `firebase.json` | Added 7 `/spike-api/*` rewrites | Remove rewrites on teardown |

### Spike teardown command sequence
```bash
cd /Users/arthur/_repo_analysis/cardestroyer

# 1. Remove the spike code
rm functions/spike.js public/spike.html SPIKE-README.md

# 2. Edit functions/index.js: remove the line:
#    Object.assign(exports, require('./spike'));

# 3. Edit firebase.json: remove all 7 lines containing "/spike-api/"

# 4. Delete the deployed spike functions
firebase functions:delete spikeSetSessionCookie spikeReadSessionCookie spikeSetWrongCookie spikeArgon2Bench spikeIssueDeviceToken spikeRestoreFromCookie spikeCleanup --region europe-west3 --force

# 5. Redeploy hosting to remove the rewrites
firebase deploy --only hosting

# DO NOT remove @node-rs/argon2 — it's needed for the full implementation
```

---

## 7. Implementation Roadmap (22.5 days, single dev)

| Phase | Days | What |
|-------|------|------|
| A | 1 | Pre-flight: reCAPTCHA Enterprise v3 site key, dedicated `cf-auth-worker` SA, `IP_HMAC_SECRET` in Secret Manager, PiTR enable, Firestore migration to europe-west3 (currently us-central1) |
| B | 1.5 | Firestore rules + schema migration (legacy fields → new) |
| C | 4 | All 11 Cloud Functions (`@node-rs/argon2`, App Check, sharded throttle, dummy verify, fail-CLOSED) |
| D | 0.5 | Firebase Hosting `rewrites` config for `/api/*` |
| E | 1 | Migration token hardening (replace `#cdmigrate=` with `#cdmig=` + exchange flow) |
| F | 3 | Client UI auth flows: Save & Play Anywhere, restore with side-by-side diff, recovery code login, delete account |
| G | 2 | Client unified boot sequence + onSnapshot live sync + status indicator |
| H | 1.5 | Device token cookie integration: detect ITP wipe, call restore/issue endpoints |
| I | 1 | Value-triggered prompts (zone unlock, milestones) |
| J | 2 | Resilience: export/import save data, iframe detection, PWA banner, dvh viewport |
| K | 1.5 | i18n (10 languages — per CLAUDE.md policy) |
| L | 1 | Monitoring (CF logs, Firestore quotas, weekly GCS export job) |
| M | 2 | Cross-browser testing (iOS Safari priority) |
| N | 1.5 | Phased rollout with feature flag |

**Critical path**: A → C → D → F → G (~10 days for MVP).

### Pre-flight checklist
- [ ] reCAPTCHA Enterprise v3 site key registered in Firebase Console → App Check
- [ ] Dedicated SA `cf-auth-worker@cardestroyer-a61d1.iam.gserviceaccount.com` created with `Cloud Datastore User` + `Firebase Auth Admin` only
- [ ] `IP_HMAC_SECRET` (32 random bytes from `openssl rand -hex 32`) generated → Google Secret Manager
- [ ] Firestore PiTR enabled (7-day default)
- [ ] Scheduled weekly GCS export configured (90-day retention via bucket lifecycle policy)
- [ ] Firestore location: currently us-central1 — needs to migrate to europe-west3
- [ ] `@node-rs/argon2` already in `functions/package.json` ✅ (from spike)
- [ ] Client password forms use proper `<form>` + `autocomplete` attributes

---

## 8. Cost Projection

| Scale | Monthly |
|-------|---------|
| 10K DAU | ~$8-12 |
| 50K DAU | ~$18-25 |
| 200K DAU | ~$45-65 |
| 500K+ DAU | Architectural rewrite (WebSocket game server + Redis state) |

Cost drivers: minInstances:1 (~$5), Firestore reads from tokenFresh rule (~$0.18/day at 10K DAU), PiTR (~$0.10/mo), GCS export (~$0.05/mo).

---

## 9. Production Context (for future sessions)

### Firebase project
- **Project ID**: `cardestroyer-a61d1`
- **App ID**: `1:697751104520:web:ad679042e60851f21175bd`
- **Owner**: arthur@khessin.de (via firebase CLI)
- **Plan**: Blaze (pay-as-you-go) — confirmed during v2.1 work
- **Currently deployed CFs (production)**:
  - `mintmigrationtoken` (us-central1) — cross-domain migration, deployed v2.1.x
  - 7× `spike*` (europe-west3) — temporary, ready to delete

### Domains
- `cardestroyer.de` — production canonical (Firebase Hosting custom domain)
- `cardestroyer-a61d1.web.app` — auto-redirects to .de via v2.1.x migration system
- `cardestroyer-a61d1.firebaseapp.com` — Firebase Auth default authDomain
- `car-destroyer.de` — alternate (per CLAUDE.md, status unclear)

### Current versions
- App version: v2.1.7 (last verified deploy)
- Firebase SDK: v12.6.0
- Node.js runtime: 20 (deprecation date 2026-10-30, needs upgrade soon)
- React: 19
- Vite + Tailwind v4

### Existing protections (already in production)
- Custom-domain migration: v2.1.x with `mintmigrationtoken` CF
- Anti-cheat Firestore rules: NOT YET ENFORCED (will be added in this implementation)
- App Check: NOT YET ENABLED
- PiTR: NOT YET ENABLED
- Audit logging: NOT YET ENABLED

### User policies (from CLAUDE.md)
1. "i need you to bump every deployed update to a new version!" — every deploy gets SemVer + VERSION_HISTORY entry
2. "from now on i always want to preview things before you push them live" — preview before prod
3. Critical Performance Requirement: Game MUST maintain 60fps during gameplay
4. All UI text needs translation to 10 languages (en, de, es, fr, it, pt, el, ro, zh, ja)

---

## 10. The Validation Trail — 8 LLM Passes Summary

| Pass | Validator | Key catch |
|------|-----------|-----------|
| 1 | Opus 4.7 | Initial draft from 153 edge cases |
| 2 | Gemini 3.1 Pro (security) | Timing attack, rate-limit contention bypass, SA scope, IP hash reversibility, path injection |
| 3 | Gemini 3.1 Pro (UX) | Recovery code intimidation, lockout punishment, generic errors hostile, OS Keychain autofill, `__session` form attribute |
| 4 | Gemini 3.1 Pro (perf) | CF concurrency OOM cliff, region latency for German users, 1-write/sec/doc cliff Day 1 |
| 5 | Opus 4.7 (self-review) | Migration token URL leak, family device, customer support FAQ |
| 6 | Gemini 3.1 Pro (migration code design) | OAuth Code Flow architecture validated |
| 7 | Gemini 3.1 Pro (regression) | CRITICAL: `?cdmig=` (query string) regression → must be `#cdmig=` (URL fragment) |
| 8 | Gemini 3.1 Pro (2026 web research) | Safari IP-match rule + `__session` Firebase Hosting gotcha — both empirically confirmed by spike |
| 9 | **EMPIRICAL** | All 5 spike tests in production PASSED |

Total findings addressed: ~120.

---

## 11. Acknowledged Limitations (user-accepted)

- **No account recovery without password OR recovery code** — user choice, no email
- **Single-region failure**: login down during europe-west3 outage; gameplay continues
- **iOS Safari ITP**: still possible in rare edge cases (user clears ALL site data including cookies)
- **No 2FA / passkeys yet**: schema includes `authMethods: []` for v2 migration
- **No social login**: would require PII
- **Customer support has ZERO recovery power**: FAQ sets expectations honestly
- **Username squatting**: first-come-first-served, CF rate-limited
- **Account sharing**: cannot detect/prevent without privacy trade-off

---

## 12. Web Research Findings (2026)

| Topic | 2026 status | Impact on design |
|-------|-------------|------------------|
| Firebase WebAuthn/passkeys | No native SDK; community extensions only. 53% adoption in EU/US/UK | Schema `authMethods` field reserves room for v2 |
| iOS Safari ITP | 7-day cap unchanged; HTTP-set cookies persist 400 days if IP-matched | Use Firebase Hosting rewrites |
| OWASP Argon2id 2026 | Baseline `m=19MB, t=2, p=1`; high security `m=128MB, t=3-5` | Our `m=64MB, t=3, p=1` is between (above baseline) |
| `@node-rs/argon2` | 1.47× faster than `argon2` npm, M1 native | Using this library |
| Firebase App Check reCAPTCHA Enterprise v3 | Default 0.5 threshold | Using default |
| Firestore PiTR | Still 7-day max | Augment with GCS export |
| Firebase Anonymous Auth | NOT deprecated; optional 30-day cleanup via Identity Platform | We DO NOT enable auto-cleanup |

---

## 13. Verbatim User Quotes (intent signals)

> "I dont plan to do any appstores as it is a web game. it is fine without email right now, if you loose username and password, sorry."

> "single region is enough."

> "europe is more than sufficient"

> Q: "what is PiTR?" → confirmed they want 7-day default

> "i can't access the final design, redo and make sure to validate it thoroughly, consider also addressing 'The existing migration token URL-hash leak vector — tracked for separate hardening'"

> "is there a way to test it if it works, some sort of a dry run?" → "yes"
> "test it yourself"

> "document the plan, the findings, the details - as the conversation will compress soon"

---

## 14. What to Do When This Session Resumes

If you're a future Claude session reading this:

1. **Read this document fully** before doing anything else
2. **Read `CROSS-DEVICE-SYNC-FINAL-DESIGN.md`** for the actual technical design (single source of truth)
3. **Check spike teardown status**: are the 7 `spike*` functions still deployed?
4. **Ask the user** what they want to do next:
   - Implement the full design (Phases A-N)?
   - Tear down the spike?
   - Refine the design further?
   - Move on to something else?

### If implementing, the order is:
1. Pre-flight (Phase A)
2. Database + Rules (Phase B)
3. Cloud Functions (Phase C) — biggest chunk
4. Hosting rewrites (Phase D)
5. Client UI flows (Phase F)
6. Continue per the roadmap in Section 7

### If tearing down spike, see Section 6 for exact commands

### Critical context to NOT lose
- The `__session` cookie name is HARDCODED in Firebase Hosting — DO NOT rename
- Migration codes go in URL **fragment** (`#cdmig=`), NEVER query string
- Argon2id `p=1` for serverless (NOT `p=4`)
- Service account must be `cardestroyer-a61d1@appspot.gserviceaccount.com` for signBlob OR create dedicated `cf-auth-worker` with right grants
- Use `@node-rs/argon2` with lazy-load pattern to avoid Firebase CLI pre-deploy issues
- Cloud Functions must be in `europe-west3` for low latency to German .de users
- Game uses Firebase Anonymous Auth; password is OPT-IN layer that PRESERVES UID

---

## 15. Cleanup Checklist (when ready)

Before declaring this work complete:

- [ ] Spike data deleted (already done by cleanup endpoint at end of testing)
- [ ] Spike CFs deleted from Firebase
- [ ] Spike code removed from repo
- [ ] Decide: commit spike to git for posterity OR delete entirely
- [ ] If implementing full design: bump version, follow CLAUDE.md deployment policy
- [ ] If deferring: leave docs intact, archive as reference

---

*Generated by Claude Opus 4.7. Final canonical reference. Update only after deliberate verification.*
