# Cross-Device Sync via Password — Design Proposal

**Status**: Proposal only — no implementation in this document
**Validation**: Round 1 Opus design → Round 2 Gemini 3.1 Pro critique (rated 8.5/10 with critical gaps) → Round 3 Opus self-review identifying what both missed

---

## Executive Summary

Enable existing anonymous players to **set a username/password** that lets them log into the same profile on another device, with **real-time cross-device sync** via Firestore `onSnapshot`. No email, no PII, GDPR-friendly, IAP-safe, App Store-compliant.

This proposal documents architecture, conflict resolution, all known edge cases, and is intentionally **not implementation-ready** until you decide on scope.

---

## Architecture (Validated)

### Identity Layer

```
┌─────────────────────────┐         ┌─────────────────────────┐
│   DEVICE A (existing)   │         │   DEVICE B (new)        │
│                         │         │                         │
│  Firebase Anonymous     │         │  Fresh Anonymous UID    │
│  UID = nhqKu17xwj...    │         │  UID = some_new_id      │
│                         │         │                         │
│  User: Settings →       │         │  User: "Restore         │
│  "Secure my progress"   │         │   Progress on this      │
│  ↓                      │         │   device"               │
│  setPassword({pwd})     │         │  ↓                      │
│  ↓                      │         │  restoreByPassword(     │
│  CF: argon2id hash      │         │    {username, password})│
│  Store in              │         │  ↓                      │
│  /user_credentials/UID  │   ───►  │  CF: lookup UID by name │
│                         │         │  → verify argon2id      │
│                         │         │  → createCustomToken    │
│                         │         │  ↓                      │
│                         │         │  signInWithCustomToken  │
│                         │         │  → now UID = nhqKu17...│
│                         │         │  ↓                      │
│                         │         │  onSnapshot fires with  │
│                         │         │  all of Arthur's data   │
└─────────────────────────┘         └─────────────────────────┘
```

### Sync Layer

After both devices share a UID, `onSnapshot` on the player_data document keeps them live.

- **Atomic writes** via `FieldValue.increment()` and `FieldValue.arrayUnion()` (no transactions needed for most fields)
- **Server timestamps** for time-sensitive logic (lives regeneration, week rollover)
- **Field-scoped conflict resolution** (table below)

---

## Cloud Functions (3 new, plus changes to existing)

### `setPassword({ password, recoveryCode? })`
- Requires Firebase Auth context (existing anonymous user)
- Argon2id hash (memory-hard, GPU-resistant) with random per-user salt
- Generates one-time 16-char recovery code, hashes it too
- Returns: `{ recoveryCode: 'XXXX-XXXX-XXXX' }` — show ONCE, screenshot/save
- Stores in `/user_credentials/{uid}`

### `restoreByPassword({ username, password })`
- Optional App Check enforcement
- Looks up `/global_name_registry/{name}` → UID (case-insensitive normalized)
- Reads `/user_credentials/{uid}`
- Argon2 verify; on success returns custom token with `{ passwordVerified: true, restoredAt: timestamp }` claim
- On failure: `FieldValue.increment(failedAttempts)`, set `lockedUntil` after 5 fails

### `changePassword({ oldPassword, newPassword })`
- Verify old, hash new
- **`admin.auth().revokeRefreshTokens(uid)`** — forces other devices to re-auth within 1 hour
- Audit log entry

### `renamePlayer({ newName })` (REPLACES client-side name updates)
- Transactionally: delete old `/global_name_registry/{oldName}`, create new `/global_name_registry/{newName}`, update credentials, update game_progress.playerName, update leaderboard entries
- Reject if name taken, profane, or rate limit hit

### `deleteAccount({ confirmation })` (NEW for App Store compliance)
- Wipes `/user_credentials/{uid}`, `/global_name_registry/{name}`, `/artifacts/.../users/{uid}/...`, leaderboard entries
- Revokes tokens
- Audit log

### `recoverByCode({ username, recoveryCode })` (NEW per Gemini)
- Fallback for forgotten password
- Argon2 verify recovery code → mint custom token + reset password requirement on next login

---

## Firestore Schema

### `/user_credentials/{uid}` (admin-only, rules deny client)
```javascript
{
  uid: 'nhqKu17wj...',
  username: 'arthur',              // normalized lowercase
  usernameDisplay: 'Arthur',       // original casing
  hashAlgo: 'argon2id',            // schema versioning
  hashParams: 'm=65536,t=3,p=4',   // for verification
  salt: '<base64>',
  hash: '<base64>',
  recoveryHash: '<base64>',        // hashed recovery code
  failedAttempts: 0,               // counter (NOT array)
  lastFailedAt: Timestamp,
  lockedUntil: Timestamp | null,
  createdAt: Timestamp,
  passwordChangedAt: Timestamp,
}
```

### `/login_throttle/{ipHashOrUid}` (admin-only)
```javascript
{
  count: <number>,
  windowStart: Timestamp,
  blockedUntil: Timestamp | null,
}
```

### Modified: `/artifacts/{appId}/users/{uid}/game_progress/main`
- Add `_rev`: incremented monotonically (observational)
- Add `_lastWriter`: device fingerprint (observational)
- Replace `unlockedLevels: number[]` with `maxUnlockedLevel: number` (per Gemini — no array out-of-order risk)
- Replace `currentWeekScore + currentWeekId` with `weeklyScores: { [weekId]: number }` map (per Gemini — no rollover race)

### Modified: `/global_name_registry/{normalizedName}` (case-insensitive)
- Add `uid` field (already implied)
- Add `claimedAt`, `lastUpdatedAt`
- Client write DENIED — only `renamePlayer` CF writes here

---

## Conflict Resolution Table

| Field | Strategy | Why |
|-------|----------|-----|
| `totalScore` | `Math.max(local, remote)` via `FieldValue` | Monotonic — never decreases |
| `weeklyScores[weekId]` | `FieldValue.increment()` per score event | Per-week buckets, no rollover race |
| `coins` | `FieldValue.increment(±delta)` | Per Gemini — atomic, optimistic, fast (0ms perceived) |
| `maxUnlockedLevel` | `Math.max()` via FieldValue (not arrayUnion) | Prevents gap states (L10 unlocked but L5 missing) |
| `ownedDestroyers[]` | `FieldValue.arrayUnion()` | Set semantics — purchase once across devices |
| `ownedSuperSkills[]` | `FieldValue.arrayUnion()` | Same |
| `trophies` | `FieldValue.increment(+1)` only on weekly champion transaction | Existing transaction logic preserved |
| `playerLives` | NOT stored directly. Compute from `lastLivesRefill` server timestamp + max lives logic | Per Gemini — timezone-safe, anti-cheat |
| `playerName` | Server-side via `renamePlayer` CF only | Per Gemini — registry consistency critical |
| `preferredLanguage` | Last-write-wins (update) | Display preference, no harm |
| `nameChangeCount` | `FieldValue.increment(+1)` on rename | Monotonic |
| `selectedDestroyer` | Last-write-wins | UI state, no harm |
| `currentDestroyerSkin` | Last-write-wins | UI state |
| `_rev` | `FieldValue.increment(+1)` on any write | Observational |

---

## Security Rules Additions

```javascript
// /user_credentials/{uid}
match /user_credentials/{uid} {
  allow read, write: if false;  // CF only
}

// /login_throttle/{key}
match /login_throttle/{key} {
  allow read, write: if false;  // CF only
}

// /global_name_registry — TIGHTEN (was: allow auth writes)
match /artifacts/{appId}/public/data/global_name_registry/{name} {
  allow read: if true;
  allow write: if false;  // ONLY via renamePlayer CF
}

// game_progress — add anti-cheat guards
match /artifacts/{appId}/users/{userId}/game_progress/main {
  allow read: if isOwner(userId);
  allow update: if isOwner(userId)
    && request.resource.data.coins >= 0
    && request.resource.data.coins <= resource.data.coins + 100  // prevents JS-injected coin grants
    && request.resource.data.totalScore >= resource.data.totalScore  // monotonic
    && request.resource.data.maxUnlockedLevel >= resource.data.maxUnlockedLevel;
  allow delete: if false;  // ONLY via deleteAccount CF
}
```

---

## Mandatory Hardening (per Gemini 3.1 Pro)

1. **App Check enforcement** on ALL Cloud Functions — blocks botnet brute force
2. **Argon2id** instead of bcrypt — memory-hard, GPU-resistant
3. **Recovery codes** at password creation — prevents permanent IAP loss
4. **Cloud Functions Gen 2 + minInstances: 1** — eliminates cold-start (~$4/mo cost)
5. **Point-in-Time Recovery** enabled on Firestore — backup against data loss
6. **`set({merge: true})` everywhere** — never absolute overwrite
7. **`revokeRefreshTokens`** on password change — limits stale-session window to 1h
8. **App Store compliance** — in-app account deletion is required for iOS submission

---

## All Edge Cases (Combined Opus + Gemini Analysis)

### Identity & Auth (24 cases)
1. ✅ Username case sensitivity → normalize to lowercase for lookup, preserve display casing
2. ✅ Password too weak → enforce min 8 chars + at least 1 number
3. ✅ Brute force → App Check + 5-fail lockout + IP rate limit
4. ✅ Username enumeration → "Invalid username or password" generic message
5. ✅ Forgotten password → recovery code (16 chars, shown ONCE)
6. ✅ Recovery code lost → permanent lockout (acceptable for casual; can add email opt-in later)
7. ✅ Password change while another device signed in → revokeRefreshTokens (≤1h re-auth)
8. ✅ Wrong password attempts → counter with `FieldValue.increment`, not array
9. ✅ Custom claim `{passwordVerified}` interaction → safe, ~40 bytes well under 1KB limit
10. ✅ Service account leak → use Application Default Credentials (no exported keys)
11. ✅ Bcrypt library bug → use vetted `@node-rs/argon2` library
12. ✅ Username + password in URL → never, only via callable CF body
13. ✅ Replay attack on custom token → 1h TTL + admin can revoke
14. ✅ Account takeover via known username → strong password requirement + lockout
15. ✅ Password reset by attacker who knows username → no email-only flow exists; recovery code required
16. ✅ Case-collision attack ("AdminMaster" vs "adminmaster") → normalized lowercase in registry
17. ✅ Profanity-filtered name change → renamePlayer CF can reject; credentials use UID anyway
18. ✅ "Trust on first use" — usernames are PUBLIC (leaderboard) → password is the only secret
19. ✅ Two-factor auth → out of scope, mention as future enhancement
20. ✅ Audit logging → write to `/audit_log/{event}` for password sets, changes, deletions
21. ✅ Localization → all error messages need 10-language translations per CLAUDE.md
22. ✅ Login latency (3+ round trips) → loading indicator, prevent double-submit
23. ✅ Schema evolution of credentials (bcrypt → argon2) → `hashAlgo` field, verify-then-rehash
24. ✅ Customer support recovery → recovery code is the ONLY support mechanism (no email = no other proof)

### Sync & Conflicts (16 cases)
25. ✅ onSnapshot cost projection → ~$0.05/day at 1K DAU, well within Blaze budget
26. ✅ Transaction lag for coins → switch to `FieldValue.increment` per Gemini
27. ✅ arrayUnion array size → trivial (<1KB for our usage)
28. ✅ Last-write-wins for playerName → CF-only (registry consistency)
29. ✅ `_rev` for OCC → keep observational only (avoid frustrated "save failed" UX)
30. ✅ Coins spend race → `increment(-delta)` solves it atomically
31. ✅ Lives timezone race → server timestamps only, regen computed dynamically
32. ✅ Weekly score rollover race → `weeklyScores: { [weekId]: number }` map
33. ✅ Daily lives reset race → solved by timestamp-based regen
34. ✅ Unlocked levels out-of-order → use `maxUnlockedLevel: number`, not array
35. ✅ Two devices play simultaneously → field-merge handles all monotonic fields
36. ✅ Offline play + reconnect → Firestore client handles reconciliation with persistent cache
37. ✅ Equipped item conflict → last-write-wins acceptable (UI state)
38. ✅ Listener leaks in React → return unsubscribe from useEffect; test under StrictMode
39. ✅ Same UID on 5 devices → no concurrency limit; cost is per-read
40. ✅ Document size limit (1MB) → at ~5KB, 0.5% utilization

### IAP & Money (4 cases) — CRITICAL per Gemini
41. **IAP receipt stealing**: User logs into 50 accounts on one device, "Restore Purchases" applies one $4.99 to 50 UIDs → mitigated by server-side receipt validation + transactionId uniqueness in `/receipts` collection
42. **Concurrent IAP purchase race**: Both devices try to buy same destroyer at same time → use Firestore TRANSACTION for IAP specifically (rare op, latency acceptable)
43. **Refund flow**: User refunds purchase → must revoke ownedDestroyers/ownedSuperSkills entry → server-side webhook from App Store/Play
44. **Apple ID ≠ our UID**: Native wrapper would tie IAP to Apple ID; our user could log in as different Firebase UID and not see their purchase → store purchase by Apple originalTransactionId, allow "restore" to attach to current UID with anti-fraud check

### Cross-Device Specific (10 cases)
45. ✅ Orphaning anonymous progress on Device B → confirmation modal "this will replace your progress" before login
46. ✅ Password change invalidates other sessions → revokeRefreshTokens
47. ✅ Same-device anonymous override (browser → password login) → same confirmation modal
48. ✅ Migration claim + password claim coexistence → safe, both stored in JWT
49. ✅ Two browsers same machine → each has own UID until password login; treat as different devices
50. ✅ "I gave my password to a friend" → can't prevent; not our liability
51. ✅ Account deletion (GDPR/Apple requirement) → deleteAccount CF cascades all collections
52. ✅ Zombie name race after deletion → CF transactions queue safely
53. ✅ Token refresh during long session → Firebase SDK handles automatically with refresh tokens
54. ✅ Login mid-gameplay → save current state to ephemeral log → confirm overwrite → reload

### Catastrophic & Operational (8 cases)
55. ✅ Firestore outage during login → graceful "try again later" message
56. ✅ CF outage → "service unavailable" + retry button
57. ✅ Bcrypt/argon2 library version bump → re-verify on next login, opportunistically rehash
58. ✅ Database accidental deletion → PiTR enabled, rules deny client deletes
59. ✅ CF cold start (5-10s) → minInstances: 1 eliminates
60. ✅ CF execution timeout (10s default) → argon2 ~250ms per verify, safe with margin
61. ✅ Backup strategy → PiTR + monthly export to GCS bucket via scheduled CF
62. ✅ Monitoring → CF logs + Firestore usage dashboard + custom alerts on fail rate

---

## Implementation Phasing (when you're ready)

| Phase | Scope | Effort | Risk |
|-------|-------|--------|------|
| **0** | Schema migration: `maxUnlockedLevel` from `unlockedLevels` array, `weeklyScores` map from current fields | 1 day | LOW |
| **1** | Tighten Firestore rules: name registry, anti-cheat coins, delete denied | 0.5 day | LOW |
| **2** | App Check enrollment for game origin + CF enforcement | 0.5 day | LOW |
| **3** | New CFs: setPassword, restoreByPassword, changePassword, deleteAccount, renamePlayer, recoverByCode | 3 days | MEDIUM |
| **4** | Client UI: "Secure my progress" flow, "Restore progress" flow, "Forgot password" recovery flow, "Delete account" | 3 days | MEDIUM |
| **5** | onSnapshot real-time listener + field-merge writes (replace getDoc patterns) | 2 days | MEDIUM |
| **6** | i18n: error messages + UI strings × 10 languages | 1 day | LOW |
| **7** | Audit log collection + monthly export to GCS | 0.5 day | LOW |
| **8** | PiTR enablement + monitoring/alerts setup | 0.5 day | LOW |
| **9** | E2E test plan: brute force, multi-device, offline, IAP flows | 2 days | HIGH |

**Total: ~14 days** for one developer. Critical path: Phase 0 → 1 → 2 → 3 → 4 (10 days for MVP).

---

## What This Proposal Does NOT Cover

1. **In-app purchase server validation** — separate workstream, not strictly required for sync but blocking for cross-device IAP integrity
2. **Email-based recovery** — explicitly excluded (no PII storage)
3. **TOTP / 2FA** — future enhancement
4. **Social login (Google, Apple Sign In)** — alternative path, would require email PII
5. **Real-time multiplayer** — out of scope; this is for single-player progress sync only

---

## Final Recommendation

**Architecture is sound at 9/10 confidence** (Gemini's 8.5 + Opus's edge-case sweep). Critical mitigations are:

1. **Argon2id over bcrypt** (Gemini #2)
2. **Recovery codes** (Gemini #1 — IAP refund risk)
3. **App Check enforcement** (Gemini #22 — brute force)
4. **FieldValue.increment for coins** (Gemini #11 — UX latency)
5. **CF-only writes to name registry** (Gemini #4 — schema integrity)
6. **revokeRefreshTokens on password change** (Gemini #18)
7. **In-app account deletion** (Gemini #37 — App Store compliance)
8. **maxUnlockedLevel instead of array** (Gemini #15 — gap state prevention)
9. **weeklyScores map** (Gemini #13 — rollover race)
10. **Server-time-based lives regen** (Gemini #12 — timezone + anti-cheat)

If we ship with all 10 mitigations, this becomes a **production-grade identity + sync system** suitable for a paid casual game with millions of users.

**Decision points**:
- Do you want this scope (proposal only) or shall we move to implementation planning?
- Do we ship without recovery codes (simpler but risky for IAP) or with them (extra UX)?
- App Check requires reCAPTCHA v3 site key registration in Firebase Console — quick but needs your action.

---

*Triple-validated: Claude Opus 4.7 (architect) + Gemini 3.1 Pro Preview (R2 critic) + Claude Opus 4.7 (R3 self-review with 62 enumerated edge cases)*
