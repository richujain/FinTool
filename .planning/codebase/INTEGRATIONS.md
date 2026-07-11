# External Integrations

**Analysis Date:** 2026-07-11

## APIs & External Services

**Backend-as-a-Service:**
- Firebase (Google Cloud) - sole backend provider for auth, database, and file storage
  - SDK/Client: `firebase` npm package (modular v9+ API), initialized in `src/lib/firebase.js`
  - Project: `personal-finance-tool-3f441` (`.firebaserc`)
  - Auth: no server-side API key env vars required; client config values (apiKey, appId, etc.) are embedded directly in `src/lib/firebase.js` (standard for Firebase web SDK, not treated as secret)

No third-party REST/GraphQL APIs (payment processors, bank-linking aggregators like Plaid, email/SMS providers, analytics SaaS, etc.) were found in `src/`. This is a self-contained personal finance tracker using only Firebase.

## Data Storage

**Databases:**
- Cloud Firestore (NoSQL document DB) - primary application datastore
  - Client: `firebase/firestore` modular SDK, instance exported as `db` from `src/lib/firebase.js`
  - Rules: `firestore.rules` (5.6KB — collection-level access control, see below)
  - Indexes: `firestore.indexes.json`
  - Database id: `(default)`, location `nam5` (`firebase.json`)
  - Known collections (from code): `users` (per-user profile/settings, `src/context/AuthContext.js:33`), `connectionRequests` (shared/dependent profile access requests, `src/context/AuthContext.js:102`), `accessLogs` (impersonation/access audit trail, `src/context/AuthContext.js:121`), plus finance-domain collections referenced from `src/context/FinanceContext.js` and `src/lib/db.js` (transactions, budgets, accounts — inspect those files for full schema)

**File Storage:**
- Firebase Cloud Storage - user-uploaded files (e.g., receipts)
  - Client: `firebase/storage` modular SDK, instance exported as `storage` from `src/lib/firebase.js`
  - Rules: `storage.rules` — restricts `receipts/{userId}/**` to the authenticated owner (`request.auth.uid == userId`)

**Caching:**
- None (no Redis/memory cache layer detected; Firestore's `onSnapshot` real-time listeners are used for live UI updates instead, e.g. `src/context/AuthContext.js:107`)

## Authentication & Identity

**Auth Provider:**
- Firebase Authentication - `src/context/AuthContext.js`
  - Email/password: `createUserWithEmailAndPassword`, `signInWithEmailAndPassword`
  - Google OAuth: `GoogleAuthProvider` + `signInWithPopup`
  - Session state: `onAuthStateChanged` listener drives `currentUser` in React context
  - Profile management: `updateProfile`, `updatePassword`, `deleteUser`
  - Custom feature: "Impersonation"/multi-profile switching — a signed-in user can view another user's data read-only if a `connectionRequests` doc with `status: accepted` exists between them; access is logged to `accessLogs` (`src/context/AuthContext.js:113-129`); permission derivation logic lives in `src/lib/permissions.js`

## Monitoring & Observability

**Error Tracking:**
- None detected (no Sentry/Bugsnag/etc. in dependencies)

**Logs:**
- Client-side only via `console.error`/`console.log` calls (e.g., `src/context/AuthContext.js:127`); no centralized logging service
- Firestore `accessLogs` collection serves as an in-app audit log for profile-switching/impersonation events (application-level, not infra monitoring)

## CI/CD & Deployment

**Hosting:**
- Firebase (project `personal-finance-tool-3f441`), configuration in `firebase.json` currently only declares the `firestore` section (rules/indexes); no `hosting` block present yet, so hosting deploy target is not fully configured in this file as of this analysis

**CI Pipeline:**
- None detected (no `.github/workflows`, `.gitlab-ci.yml`, or other CI config files found)

## Environment Configuration

**Required env vars:**
- None currently required at runtime — Firebase client config is hardcoded in `src/lib/firebase.js` rather than read from `process.env`
- `.gitignore` reserves `.env.local`, `.env.development.local`, `.env.test.local`, `.env.production.local` for future use, but none exist in the repo today

**Secrets location:**
- No secrets files present. Firestore/Storage security is enforced server-side via `firestore.rules` and `storage.rules` rather than via client secrets.

## Webhooks & Callbacks

**Incoming:**
- None

**Outgoing:**
- None

---

*Integration audit: 2026-07-11*
