# Migrating cardestroyer.de → primary domain

**Goal**: Users visit `https://cardestroyer.de` and stay there. No more 301 to `cardestroyer-a61d1.web.app`. SSL, PWA, share-link UX all behave properly under the German domain.

**State today (2026-05-25)**:
- Firebase Hosting site `cardestroyer-a61d1` serves the app at `https://cardestroyer-a61d1.web.app`
- DNS for `cardestroyer.de` + `car-destroyer.de` at your registrar 301-redirects to the web.app URL
- App code is mostly domain-agnostic; `og:url`/`og:image`/twitter cards already point to `cardestroyer.de`; v2.0.3 adds `<link rel="canonical" href="https://cardestroyer.de/">`

**End state**:
- `https://cardestroyer.de` serves the app directly (no redirect, Firebase-issued SSL cert)
- `https://cardestroyer-a61d1.web.app` 301-redirects to `https://cardestroyer.de/` (Firebase handles this automatically once a default domain is set)
- `https://car-destroyer.de` 301-redirects to `https://cardestroyer.de/` (registrar-level URL forwarding, OR added as a second custom domain — your choice)
- All search engines + social previews + PWA install treat `cardestroyer.de` as canonical

---

## Step 1 — Add cardestroyer.de as a custom domain in Firebase Hosting

1. Open https://console.firebase.google.com/project/cardestroyer-a61d1/hosting/sites/cardestroyer-a61d1
2. Click **Add custom domain**
3. Enter `cardestroyer.de`
4. Choose **Quick setup** (Firebase manages the apex domain)
5. Firebase shows two DNS records to add. They look like:
   - Type `A` · Name `@` · Value `199.36.158.100` (and a second similar IP)
   - OR a single `TXT` record for ownership verification first

   _Take screenshots of these exact values — they're project-specific._

6. Click **Verify** (Firebase will check periodically, can take 5min–24h)

## Step 2 — Update DNS at your registrar

Where you currently have a 301 redirect for `cardestroyer.de`, replace it with:

| Type | Host | Value |
|---|---|---|
| `A` | `@` (or blank) | the first IP Firebase showed you |
| `A` | `@` (or blank) | the second IP Firebase showed you |
| `AAAA` (optional) | `@` | the IPv6 address Firebase shows |
| `CNAME` (optional) | `www` | `cardestroyer-a61d1.web.app` |

**Critical**: remove any existing `301 redirect`, `URL forwarding`, or `frame redirect` for `cardestroyer.de` — those break Firebase's verification.

DNS propagation usually completes within an hour but can take up to 48h. Test with `dig +short cardestroyer.de A` — the IPs returned should match what Firebase asked for.

## Step 3 — Wait for Firebase to provision SSL

Once DNS verifies:
- Firebase issues a Let's Encrypt cert automatically (no action needed)
- This typically completes within 15 minutes after DNS verification
- The Firebase Console row for `cardestroyer.de` flips from "Needs setup" → "Connected"

Test: `curl -sI https://cardestroyer.de/ | head -3` should return `HTTP/2 200` (not 301).

## Step 4 — Set cardestroyer.de as the DEFAULT domain

Once Firebase shows `cardestroyer.de` as Connected:

1. In the Firebase Console hosting page, click the **⋮** next to `cardestroyer.de`
2. Choose **Set as default**
3. Confirm

After this, Firebase automatically 301-redirects `cardestroyer-a61d1.web.app` → `https://cardestroyer.de/`. Done at the edge, no app changes.

## Step 5 — Handle car-destroyer.de

You have two options. Pick one:

**Option A (recommended for SEO consolidation): registrar-level 301 redirect**
- Keep `car-destroyer.de` at your registrar as a URL-forwarding/301 redirect to `https://cardestroyer.de/`
- This is the simplest and tells search engines "car-destroyer.de is an alias of cardestroyer.de"
- You're already doing this — just update the redirect target from `cardestroyer-a61d1.web.app` to `cardestroyer.de`

**Option B: add as a second custom domain**
- Add `car-destroyer.de` in Firebase Hosting too (same steps as Step 1–3)
- Both domains will serve the app directly
- You'd need a manual redirect rule in `firebase.json` to canonicalize one to the other — easier to skip

## Step 6 — Add cardestroyer.de to Firebase Auth Authorized Domains

This is the gotcha most people miss. Without this, `signInAnonymously` from `cardestroyer.de` will fail with "auth/unauthorized-domain".

1. Open https://console.firebase.google.com/project/cardestroyer-a61d1/authentication/settings
2. Scroll to **Authorized domains**
3. Click **Add domain**
4. Add `cardestroyer.de`
5. (Optional) also add `car-destroyer.de` if using Option B above

Firebase Auth ships with `localhost` + `<project>.firebaseapp.com` + `<project>.web.app` pre-authorized. The custom domain must be added explicitly.

## Step 7 — Update Firestore rules check (optional, for tightness)

The current rules don't restrict by domain. Nothing to change. But if you want belt-and-suspenders, you could add origin-based checks — generally not recommended (breaks emulator/dev).

## Step 8 — Update Google Analytics referrer exclusion list

Your gtag is `G-B5WSPEV9BD`. To stop self-referrals showing up as "cardestroyer-a61d1.web.app":

1. Open https://analytics.google.com → Admin → Data Streams → your stream
2. Tag settings → Configure your domains → **List unwanted referrals**
3. Add: `cardestroyer-a61d1.web.app`, `car-destroyer.de`

## Step 9 — Verify everything end-to-end

After DNS + SSL + default domain are all green:

```bash
# All three should return 200 OR 301 to cardestroyer.de:
curl -sI https://cardestroyer.de/
curl -sI https://www.cardestroyer.de/
curl -sI https://car-destroyer.de/
curl -sI https://cardestroyer-a61d1.web.app/

# Look for: Location: https://cardestroyer.de/  on the last three
```

In a real browser:
- Open https://cardestroyer.de — should serve the app, URL bar stays as cardestroyer.de
- Open https://cardestroyer-a61d1.web.app — should 301 to https://cardestroyer.de/
- Open https://car-destroyer.de — should 301 to https://cardestroyer.de/
- Web Inspector → Application → Manifest → `start_url` resolves to `https://cardestroyer.de/`
- Auth: try the name-entry flow → should NOT error with `auth/unauthorized-domain`
- Firestore: complete a level → cloud save persists

## Rollback plan

If something breaks after DNS cutover:
- DNS: at registrar, point `cardestroyer.de` back to the previous 301-redirect setup. Propagation 1–48h.
- Firebase: in the Hosting console, set `cardestroyer-a61d1.web.app` as default again. Removes the inverse redirect immediately.

## Timeline expectations

- **Step 1–2 (Firebase + DNS)**: 5 min of clicks + waiting for propagation. Most people are live within 1h.
- **Step 3 (SSL)**: another 15 min after DNS verifies.
- **Step 4–6 (defaults + auth domains)**: 2 min of clicks.
- **Total**: realistically 1–2h elapsed, ~10 min of actual work.

---

## What I already shipped in v2.0.3 to support this

- Added `<link rel="canonical" href="https://cardestroyer.de/">` in `index.html` so search engines treat the German domain as canonical even before Step 4.
- All other meta tags (og:url, og:image, twitter:image, twitter:title) were already on cardestroyer.de — no change needed.

No code changes are required at the app level for the migration itself. The PWA manifest uses relative paths (`start_url: /`, `scope: /`) which work on any domain.

## Open question

Do you want me to keep the redirect from `cardestroyer-a61d1.web.app` → `cardestroyer.de` enabled in Firebase, OR also serve at the web.app URL? Default-domain mode (Step 4) gives you the redirect for free. If you want both URLs to serve the same content without redirect, skip Step 4.

I recommend the redirect — it consolidates SEO and stops people sharing the ugly Firebase URL.
