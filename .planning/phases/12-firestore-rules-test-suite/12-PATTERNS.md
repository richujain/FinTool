# Phase 12: Firestore Rules Test Suite - Pattern Map

**Mapped:** 2026-07-11
**Files analyzed:** 5 (2 new, 3 modified)
**Analogs found:** 3 partial / 5 (no direct analog exists for rules-testing itself — first of its kind in this project; RESEARCH.md's Code Examples are the primary source of truth for the two brand-new files)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|--------------------|------|-----------|-----------------|----------------|
| `firestore-rules/firestore.rules.test.js` (NEW) | test | request-response (rules-engine eval) | `src/lib/db.test.js` | weak (same "test file" role, wrong data flow — mocked vs. real emulator) |
| `jest.rules.config.js` (NEW) | config | — | none (CRA's Jest config is implicit/bundled, not a standalone file) | none |
| `firebase.json` (MODIFIED — add `emulators` block) | config | — | itself (existing `firestore` block is the only precedent in the file) | exact (same file, additive block) |
| `package.json` (MODIFIED — add `test:rules` script + devDependencies) | config | — | itself (existing `scripts`/`devDependencies` blocks) | exact (same file, additive) |
| `firestore.rules` (MODIFIED — add `accessLogs` shape validation) | config (security rules) | request-response | itself (`connectionRequests` `update` rule, lines 105-109, already does `hasOnly()`-based shape validation) | exact (same file, same rules-language idiom, different collection) |

## Pattern Assignments

### `firestore-rules/firestore.rules.test.js` (test, request-response against real emulator)

**No local codebase analog exists for this file's core pattern.** This project's only prior test-writing pattern (`src/lib/db.test.js`, `src/lib/permissions.test.js`, `src/pages/*.test.js`) is CRA/jsdom Jest with `jest.mock('firebase/firestore')` — a JS-level fake store, NOT a real rules-engine evaluation. That pattern is explicitly inapplicable here (RESEARCH.md `## Don't Hand-Roll` / `## Established Patterns`) because rules tests must exercise the actual Firestore emulator's rules engine, not a mock.

**Use RESEARCH.md's `## Code Examples` section verbatim as the primary source** (the `connectionRequests` owner-writes-permissions full worked example, lines 375-461 of RESEARCH.md) — it is already adapted to this project's exact `firestore.rules` shape and is more authoritative than any partial local analog.

**What IS reusable from the local analog** (`src/lib/db.test.js`, read in full):
- Local convention: `describe()` blocks group by collection/rule area, with plain `test()` (not `it()`) — every existing test file in this project uses `test('description', async () => {...})`, e.g.:
  ```javascript
  // src/lib/db.test.js — style convention only, not a rules-testing pattern
  describe('addTransaction', () => {
    test('creates a transaction and adjusts account balance atomically', async () => {
      ...
    });
  });
  ```
  Apply this same `describe`/`test` naming convention (not `it`) in `firestore.rules.test.js` for consistency with the rest of the project's test suite, even though the underlying mechanics (real emulator vs. mock) are entirely different.
- Local convention: `beforeEach` used for per-test fixture setup/reset (`src/lib/db.test.js` lines ~52-56 reset `fakeStore`/`autoIdCounter` in `beforeEach`). The rules-test equivalent is `afterEach(() => testEnv.clearFirestore())` plus a `beforeEach` that reseeds fixture docs via `testEnv.withSecurityRulesDisabled(...)` — same lifecycle shape (reset-before/after each test), different implementation, per RESEARCH.md Pattern 1/Pattern 2 (RESEARCH.md lines 161-218).

**Core pattern to copy (from RESEARCH.md, not local codebase):** RESEARCH.md `## Code Examples` → "Full working example: `connectionRequests` owner-writes-permissions test" (RESEARCH.md lines 375-461) — `beforeAll`/`afterEach`/`afterAll` lifecycle, `testEnv.withSecurityRulesDisabled` fixture seeding, `testEnv.authenticatedContext(uid, {email})` per-role contexts, `assertSucceeds`/`assertFails` assertions. Extend this exact structure for the `accessLogs` (RESEARCH.md `## Rule Behaviors To Test` table, lines 312-320) and `transactions` baseline (lines 322-331) test groups.

**Critical test-authoring pitfalls to encode directly in the test file** (RESEARCH.md `## Common Pitfalls`, lines 333-370):
1. Cross-role rejection tests on `connectionRequests` MUST write a genuinely different value than the seeded fixture (not the same value) — `diff().affectedKeys()` only reports keys whose value changed.
2. Use `updateDoc` (never bare `setDoc`) for all `connectionRequests` update-rule test cases — full-document `setDoc` inflates `affectedKeys()`.
3. `afterEach(() => testEnv.clearFirestore())` is mandatory — emulator data persists across test cases within one `emulators:exec` run.

---

### `jest.rules.config.js` (config, standalone Node-environment Jest config)

**No local analog exists** — this project has no standalone Jest config file today; CRA's Jest setup is entirely implicit/bundled inside `react-scripts test` (confirmed: no `jest` key in `package.json`, no `jest.config.js` anywhere in the repo).

**Use RESEARCH.md verbatim** (RESEARCH.md `## Code Examples` → "Standalone `jest.rules.config.js`", lines 486-497):
```javascript
module.exports = {
  rootDir: __dirname,
  testEnvironment: 'node',
  testMatch: ['<rootDir>/firestore-rules/**/*.test.js'],
  testTimeout: 15000,
};
```

---

### `firebase.json` (config, additive block)

**Analog:** itself — current file (read in full, 9 lines):
```json
{
  "firestore": {
    "database": "(default)",
    "location": "nam5",
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  }
}
```

**Pattern:** Add a sibling top-level `emulators` key at the same nesting level as `firestore`, following the existing 2-space-indent JSON style used throughout the file. Use RESEARCH.md's exact block (RESEARCH.md lines 463-483):
```json
{
  "firestore": {
    "database": "(default)",
    "location": "nam5",
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "emulators": {
    "firestore": {
      "port": 8080
    },
    "ui": {
      "enabled": true,
      "port": 4000
    }
  }
}
```

---

### `package.json` (config, additive)

**Analog:** itself — current `scripts` block (lines 34-39):
```json
"scripts": {
  "start": "react-scripts start",
  "build": "react-scripts build",
  "test": "react-scripts test",
  "eject": "react-scripts eject"
},
```

**Pattern:** Add `test:rules` as a new key in the same `scripts` object, following the existing flat key:value string style (no nested config, no separate `pretest` hooks anywhere in this file to mimic — keep it a single command string per RESEARCH.md):
```json
"scripts": {
  "start": "react-scripts start",
  "build": "react-scripts build",
  "test": "react-scripts test",
  "test:rules": "firebase emulators:exec --only firestore \"node_modules/.bin/jest --config jest.rules.config.js\"",
  "eject": "react-scripts eject"
}
```

**devDependencies pattern** — current block (lines 29-33) is flat alphabetically-loose key:version pairs:
```json
"devDependencies": {
  "autoprefixer": "^10.4.19",
  "postcss": "^8.4.39",
  "tailwindcss": "^3.4.4"
}
```
Add `@firebase/rules-unit-testing` (and optionally `firebase-tools`, per RESEARCH.md's discretionary recommendation) as new entries in this same object, matching the existing `^x.y.z` caret-range version-pinning convention used by every other dependency in this file (see `dependencies` block too — e.g. `"firebase": "^12.15.0"`).

**Note:** This project has no `jest` config key in `package.json` today (CRA's preset is fully implicit) — do NOT add one; the new standalone config lives entirely in `jest.rules.config.js`, invoked directly, never merged into CRA's config.

---

### `firestore.rules` (MODIFIED — add `accessLogs` shape validation)

**Analog:** itself — the `connectionRequests` `update` rule (lines 105-109) already establishes this exact codebase's idiom for `hasOnly()`-based shape/key validation:
```
allow update: if (isOwner(resource.data.ownerId) &&
                   request.resource.data.diff(resource.data).affectedKeys().hasOnly(['permissions', 'updatedAt']) &&
                   request.resource.data.permissions.keys().hasOnly(['dashboard', 'bills', 'portfolio', 'transactions'])) ||
                  (request.auth.token.email == resource.data.dependentEmail &&
                   request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'updatedAt']));
```

**Pattern to copy for `accessLogs`:** Same `request.resource.data.keys().hasOnly([...])` idiom, applied to the full document (not a `diff()`, since this is a `create` rule, not `update` — `create` has no prior document to diff against, so the whole-document `.keys().hasOnly([...])` form is correct here, matching the `permissions.keys().hasOnly([...])` sub-clause style on line 107).

**Required change** (current state, lines 113-118):
```
match /accessLogs/{logId} {
  allow create: if isFamilyMember(request.resource.data.ownerUid);
  allow read: if isOwner(resource.data.ownerUid);
  allow update, delete: if false;
}
```
becomes (per RESEARCH.md `## CRITICAL FINDING`, lines 249-284, derived from `AuthContext.js`'s `switchProfile()` — the sole production writer):
```
match /accessLogs/{logId} {
  allow create: if isFamilyMember(request.resource.data.ownerUid) &&
                   request.resource.data.keys().hasOnly(['ownerUid', 'dependentEmail', 'timestamp']);
  allow read: if isOwner(resource.data.ownerUid);
  allow update, delete: if false;
}
```

**IMPORTANT — flagged per RESEARCH.md:** This is a production security-rules change to the same file already deployed to the live `personal-finance-tool-3f441` project (`.firebaserc`, confirmed). It requires `firebase deploy --only firestore:rules` after local emulator verification passes — distinct in blast radius from every other file in this phase (all pure local test/config authoring). Planner should scope the rule edit + redeploy as its own task, gated behind a human-verify checkpoint, sequenced AFTER the local `npm run test:rules` run proves the new rule passes.

---

## Shared Patterns

### Test naming convention (project-wide, all `*.test.js` files)
**Source:** every existing test file in `src/` (e.g. `src/lib/db.test.js`, `src/lib/permissions.test.js`)
**Apply to:** `firestore-rules/firestore.rules.test.js`
Use `describe('<collection/rule area>', () => { test('<specific behavior>', async () => { ... }); });` — this project uses `test(...)`, not `it(...)`, consistently across every existing suite.

### Rules-engine test lifecycle (no local precedent — use RESEARCH.md verbatim)
**Source:** RESEARCH.md `## Code Examples` (lines 375-461), `## Architecture Patterns` Patterns 1-3 (lines 161-232)
**Apply to:** `firestore-rules/firestore.rules.test.js` (the only file needing this)
`beforeAll` → `initializeTestEnvironment` (reads `firestore.rules` from disk); `afterEach` → `testEnv.clearFirestore()`; `afterAll` → `testEnv.cleanup()`; per-test fixture seeding via `testEnv.withSecurityRulesDisabled(...)`; per-role assertions via `testEnv.authenticatedContext(uid, {email})` + `assertSucceeds`/`assertFails`.

### JSON config additive-edit style (project-wide)
**Source:** `firebase.json`, `package.json` (both read in full)
**Apply to:** both files' modifications in this phase
2-space indentation, no trailing commas, flat top-level keys — add new blocks/keys following the exact existing formatting rather than introducing a new style.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `firestore-rules/firestore.rules.test.js` | test | request-response (real emulator) | First rules-testing file in the project; the only existing test pattern (`src/lib/db.test.js`'s `jest.mock('firebase/firestore')` fake-store) is explicitly the wrong approach for this job (RESEARCH.md `## Don't Hand-Roll`). Use RESEARCH.md's `## Code Examples` as the authoritative source instead. |
| `jest.rules.config.js` | config | — | No standalone Jest config file exists anywhere in this repo today (CRA's preset is fully implicit, no `jest` key in `package.json`). Use RESEARCH.md's example verbatim. |

## Metadata

**Analog search scope:** repo root (`firebase.json`, `package.json`, `.firebaserc`), `firestore.rules`, `src/lib/db.test.js`, `src/lib/permissions.test.js`, `src/context/AuthContext.js`, and a full directory listing of all existing `*.test.js` files under `src/`
**Files scanned:** 5 config/rules files read in full + 1 test file read in part (`src/lib/db.test.js`, first 60 lines) + directory listing of 20 existing test files (names only, for naming-convention confirmation)
**Pattern extraction date:** 2026-07-11
</content>
</invoke>
