# Phase 12: Firestore Rules Test Suite - Research

**Researched:** 2026-07-11
**Domain:** Firestore Security Rules testing via `@firebase/rules-unit-testing` against the Firestore Local Emulator Suite, run as a standalone Node-environment Jest suite separate from the existing CRA/jsdom suite
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Coverage breadth: the 3 locked success criteria plus one baseline sanity check (auto).** ROADMAP.md's Phase 12 success criteria bound scope to: (1) rules suite runs against the emulator and passes, (2) `connectionRequests` write-splitting regression coverage, (3) `accessLogs` field-shape rejection. Cover exactly these three, plus one additional baseline test exercising the shared `isOwner`/`isFamilyMember` helper functions against one representative simple collection (`transactions`). Do NOT attempt exhaustive per-collection coverage of all 10 collections in `firestore.rules`.
- **Test runner: separate from the CRA/Jest app suite (auto).** Rules tests run as a separate, standalone Jest suite (own config, plain `jest` binary — not `react-scripts test`), invoked via `firebase emulators:exec --only firestore "jest --config <rules-jest-config>"`. Add a new `npm run test:rules` script. Do NOT fold this into the main `npm test` script. `firebase.json` needs an `emulators.firestore` block added.
- **File location and naming (auto).** New rules test suite lives at `src/__tests__/firestore.rules.test.js` (or `firestore-rules/` at repo root — planner's call on exact path, whichever keeps the standalone Jest config's `testMatch` simplest to isolate from the CRA suite). Must NOT be picked up by `react-scripts test`'s default watch/CI run.

### Claude's Discretion

- Exact rules-test file path and standalone Jest config file name/location.
- Whether to use `firebase-tools`' bundled emulator binary or a project-local `firebase-tools` devDependency (whichever is already resolvable in this environment — research confirms below).
- Exact assertions library/pattern for `assertSucceeds`/`assertFails` per official `@firebase/rules-unit-testing` docs.
- CI-friendliness (this phase does not need to wire rules tests into any CI pipeline — none exists yet; local `npm run test:rules` is sufficient).

### Deferred Ideas (OUT OF SCOPE)

- Exhaustive per-collection rules coverage (all 10 collections in `firestore.rules`, not just the 2 named in SEC-01/SEC-02 plus one baseline) — noted for a future phase/backlog item.
- Wiring `npm run test:rules` into a CI pipeline — no CI pipeline exists yet in this project; out of scope until one does.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SEC-01 | A Firestore rules test suite (`@firebase/rules-unit-testing`) covers the family-access permission model on `connectionRequests` — owner can write `permissions`, dependent can write `status`, and cross-role writes are rejected (regression coverage for the v0.4 Elevation-of-Privilege fix) | `## Rule Behaviors To Test` (exact `connectionRequests` test matrix, including the `diff()`-affected-keys gotcha), `## Code Examples` (working `assertSucceeds`/`assertFails` patterns against this exact rule) |
| SEC-02 | The `accessLogs` collection's `create` rule has field-shape validation (rejects arbitrary/unexpected keys), with a rules test covering it | `## CRITICAL FINDING` section below — confirms the rule currently has NO shape validation and must be changed as part of this phase, not test-only. `## Rule Behaviors To Test` gives the exact `hasOnly()` clause to add and the shape used in production (`AuthContext.js`) |
</phase_requirements>

## Summary

This phase introduces the first Firestore emulator / rules-testing infrastructure in the project. `@firebase/rules-unit-testing@5.0.1`'s peer dependency (`firebase ^12.0.0`) is satisfied by the already-installed `firebase@^12.15.0` — no SDK upgrade needed, only a new devDependency. `firebase-tools@15.23.0` is already resolvable via `npx firebase` in this environment (globally installed via nvm), so `firebase emulators:exec` works out of the box without adding `firebase-tools` as a project devDependency, though adding it locally is also a safe, discretionary option for reproducibility. The Firestore emulator's default port (8080) and the emulator UI's default port (4000) do not conflict with anything currently running in this environment (CRA's dev server occupies 3000, confirmed free of 8080/4000 conflict).

The single most consequential finding of this research is that **`accessLogs`'s `create` rule has zero field-shape validation today** — `allow create: if isFamilyMember(request.resource.data.ownerUid);` has no `.keys().hasOnly([...])` clause. SEC-02 literally cannot be satisfied by writing a test alone: **a test against the current rule would prove the rule is missing (test fails as expected today), and the rule itself must be edited to add a shape-validation clause before that test can pass.** This means Phase 12 is NOT a test-only phase — it requires a `firestore.rules` change AND a redeploy to the live `personal-finance-tool-3f441` Firebase project, which is a bigger blast radius than pure test authoring and should be flagged loudly to the planner (see `## CRITICAL FINDING` below). The exact shape is derivable from production code: `AuthContext.js`'s `switchProfile()` is the only writer of `accessLogs` documents, and it writes exactly `{ ownerUid, dependentEmail, timestamp }` — no more, no less.

The second material finding concerns `connectionRequests`' `update` rule: it uses `request.resource.data.diff(resource.data).affectedKeys()`, which only includes keys whose VALUE actually changed between the pre- and post-write document. Tests that write a field with the SAME value it already has will not appear in `affectedKeys()` and will silently pass through the `hasOnly()` gate regardless of role — this is not a rule bug (Firestore's `diff()` semantics are standard), but it IS a test-authoring pitfall: every cross-role-rejection test case must set the disallowed field to a genuinely different value than what's already in the seeded document, or the test will give a false pass. This is documented in detail in `## Common Pitfalls`.

**Primary recommendation:** Add `@firebase/rules-unit-testing` as a devDependency, add an `emulators.firestore` (and `emulators.ui`) block to `firebase.json`, write a standalone `jest.rules.config.js` (`testEnvironment: 'node'`) pointing only at the new rules test file, wire `npm run test:rules` to `firebase emulators:exec --only firestore "jest --config jest.rules.config.js"`, and — as an explicitly separate, flagged sub-task — add a `.keys().hasOnly(['ownerUid', 'dependentEmail', 'timestamp'])` clause to `accessLogs`'s `create` rule in `firestore.rules`, then redeploy rules to the live project (`firebase deploy --only firestore:rules`) as part of this phase's completion, gated behind human confirmation given the production blast radius.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Security rule enforcement (`connectionRequests`, `accessLogs`, all collections) | Database / Storage (Firestore Security Rules engine) | — | Rules execute entirely inside Firestore's own rules evaluation engine, not in application code; this is the sole architectural boundary these tests exercise |
| Rules test execution/harness | Build/Test Tooling (standalone Node-environment Jest process) | Database / Storage (Firestore emulator, spawned as a child process by `firebase emulators:exec`) | The test *process* is Node-tier tooling; the thing under test (the emulated Firestore instance) is a local stand-in for the Database tier — no network egress to any real backend |
| `accessLogs` document shape (production write path) | API / Backend (`AuthContext.js`'s `switchProfile()`, a client-side Firestore write — this app has no server backend, so "API tier" here is the authenticated client SDK call itself) | — | The only production code path that creates `accessLogs` docs; the shape it writes (`ownerUid`/`dependentEmail`/`timestamp`) is the ground truth the new rule's `hasOnly()` clause must match |
| Firebase project safety / isolation | Local dev tooling (Firestore emulator, offline) | — | The emulator suite launched via `firebase emulators:exec` runs entirely on localhost; it never authenticates against or writes to the real `personal-finance-tool-3f441` project unless a separate, explicit `firebase deploy` command is run |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@firebase/rules-unit-testing` | 5.0.1 (published 2026-06-15) [VERIFIED: `npm view @firebase/rules-unit-testing version` + `time.modified`, this session] | Official Firebase-maintained library for testing Security Rules against the emulator: `initializeTestEnvironment`, `RulesTestEnvironment`, `assertSucceeds`/`assertFails` | The only Google-maintained rules-testing library; no viable alternative exists for this specific job (testing the rules *engine* itself, not app code) |
| `firebase-tools` (CLI) | 15.23.0, already globally resolvable via `npx firebase --version` in this environment [VERIFIED: executed in this session] | Provides the `firebase emulators:exec` command that boots the Firestore emulator, runs a wrapped command against it, then tears it down | Standard way to run rules tests non-interactively (CI-style) per official Firebase docs; not currently a project devDependency — see Claude's Discretion below for whether to pin it locally |
| `firebase` (JS SDK) | ^12.15.0 already installed (12.16.0 latest) [VERIFIED: package.json + `npm view firebase version`] | `firebase/firestore`'s `setDoc`/`getDoc`/`updateDoc`/`deleteDoc`/`collection`/`doc` functions, called against the `RulesTestContext`'s `.firestore()` instance inside test bodies | Already the project's SDK; no version bump needed — `@firebase/rules-unit-testing@5.0.1`'s peerDependency is `firebase: ^12.0.0`, satisfied exactly |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `jest` | 27.5.1 (already bundled via `react-scripts@5.0.1`, resolvable from `node_modules/.bin/jest`) [VERIFIED: same version confirmed in Phase 9's RESEARCH.md via `npm ls jest`] | Test runner for the rules suite too — invoked directly (`node_modules/.bin/jest --config <path>`), NOT via `react-scripts test` | The standalone rules Jest config must set `testEnvironment: 'node'` (rules tests never touch the DOM) — the CRA-bundled Jest binary works fine when invoked directly with a custom config; no separate Jest install needed |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Global/`npx`-resolved `firebase-tools` (already present, 15.23.0) | Add `firebase-tools` as a pinned project devDependency | Pinning locally guarantees version reproducibility across machines/CI and matches the pattern of every other tool in `package.json`; NOT pinning relies on whatever's globally installed (works today, confirmed, but is an implicit environment dependency). **Recommendation: add as devDependency** — cheap, removes an implicit assumption, and this project has zero other tools installed only globally. |
| `@firebase/rules-unit-testing`'s built-in `assertSucceeds`/`assertFails` | Hand-rolled `try/catch` + manual `FirebaseError.code === 'permission-denied'` assertions | `assertSucceeds`/`assertFails` are the official, purpose-built utilities and are what every current official doc/quickstart uses — no reason to hand-roll this |

**Installation:**
```bash
npm install --save-dev @firebase/rules-unit-testing firebase-tools
```

**Version verification:** `npm view @firebase/rules-unit-testing version` → `5.0.1`, published 2026-06-15 [VERIFIED, this session]. `npm view @firebase/rules-unit-testing peerDependencies` → `{ firebase: '^12.0.0' }` [VERIFIED, this session] — satisfied by the installed `firebase@^12.15.0`. `npx firebase --version` → `15.23.0` [VERIFIED, this session, already resolvable without any install].

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `@firebase/rules-unit-testing` | npm | First published 2020-08-19, latest version 2026-06-15 (~6 yrs old package) [VERIFIED: `npm view` `time.created`/`time.modified`] | 388,753/week [VERIFIED: `gsd-tools query package-legitimacy check`] | `github.com/firebase/firebase-js-sdk` [VERIFIED] | OK | Approved |
| `firebase-tools` | npm | Long-established official Firebase CLI (already resolvable in this environment at v15.23.0) [VERIFIED: `npx firebase --version`] | N/A (CLI, not queried via legitimacy check — official Google/Firebase-maintained tool, not a supply-chain risk in this context) | `github.com/firebase/firebase-tools` [ASSUMED — well-known official repo, not independently re-verified this session] | OK | Approved |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** none.

No `postinstall` script present on `@firebase/rules-unit-testing` [VERIFIED: `npm view @firebase/rules-unit-testing scripts.postinstall` → empty]. Both packages are first-party Google/Firebase-maintained tooling already implicitly trusted by this project (it already depends on `firebase` and deploys via `firebase-tools` today, per the v0.4 rules deploy referenced in `.planning/milestones/v0.4-ROADMAP.md`).

## Architecture Patterns

### System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────┐
│  npm run test:rules                                                 │
│    = firebase emulators:exec --only firestore                      │
│        "jest --config jest.rules.config.js"                        │
└───────────────────────────┬──────────────────────────────────────-─┘
                             │ 1. spawns local Firestore emulator (port 8080)
                             │    loading firestore.rules from disk
                             ▼
        ┌────────────────────────────────────────────┐
        │  Firestore Emulator (localhost:8080)        │   ← fully local, offline,
        │  Loaded rules: firestore.rules (as-is on    │     NEVER touches the real
        │  disk at test-run time)                     │     personal-finance-tool-3f441
        └───────────────────┬──────────────────────────┘     project
                             │ 2. once emulator is ready, runs the wrapped command
                             ▼
┌────────────────────────────────────────────────────────────────────┐
│  jest --config jest.rules.config.js (testEnvironment: 'node')       │
│                                                                       │
│  firestore.rules.test.js:                                           │
│   beforeAll: testEnv = initializeTestEnvironment({                  │
│     projectId: 'demo-financeflow-rules-test',                       │
│     firestore: { rules: fs.readFileSync('firestore.rules') }        │
│   })                                                                 │
│                                                                       │
│   testEnv.withSecurityRulesDisabled(async (ctx) => {                │  ← seed fixture docs
│     await ctx.firestore().doc('connectionRequests/inv1').set({...});│    BYPASSING rules
│   })                                                                 │
│                                                                       │
│   const owner   = testEnv.authenticatedContext('owner-uid');        │  ← per-role contexts
│   const dependent = testEnv.authenticatedContext('dep-uid', {       │
│     email: 'dep@example.com' });                                    │
│   const stranger = testEnv.authenticatedContext('stranger-uid');    │
│                                                                       │
│   await assertSucceeds(updateDoc(owner.firestore()...permissions))  │  ← exercises the
│   await assertFails(updateDoc(dependent.firestore()...permissions)) │    ACTUAL rules engine,
│                                                                       │    not a mock
│   afterEach: testEnv.clearFirestore()                               │
│   afterAll:  testEnv.cleanup()                                      │
└────────────────────────────────────────────────────────────────────┘
                             │ 3. exit code propagates; emulator torn down automatically
                             ▼
                     pass/fail reported to shell
```

### Recommended Project Structure

```
firestore-rules/                     # NEW — sibling to src/, outside CRA's default rootDir scope
├── firestore.rules.test.js          # NEW — the rules test suite (SEC-01 + SEC-02 + baseline)
jest.rules.config.js                 # NEW — standalone Jest config, testEnvironment: 'node'
firestore.rules                      # MODIFIED — accessLogs create rule gains hasOnly() clause
firebase.json                        # MODIFIED — new emulators.firestore + emulators.ui blocks
package.json                         # MODIFIED — new devDependencies + "test:rules" script
```

Rationale for `firestore-rules/` at repo root (rather than `src/__tests__/`): CRA's Jest preset only scans `src/` by default (`roots: ['<rootDir>/src']` is baked into `react-scripts`' bundled config), so a rules test file placed **outside `src/`** is automatically invisible to `react-scripts test` with zero `testPathIgnorePatterns` configuration needed on the CRA side — the mutual exclusion CONTEXT.md requires is achieved "for free" by directory placement, which is simpler and more robust than maintaining an ignore-pattern string on both configs. The standalone `jest.rules.config.js`'s own `testMatch` then only needs to point at `<rootDir>/firestore-rules/**/*.test.js`, with `rootDir` set to the repo root (not `src/`).

### Pattern 1: `RulesTestEnvironment` setup/teardown lifecycle

**What:** One `testEnv` created once per file in `beforeAll` (reads `firestore.rules` from disk, boots against the already-running emulator), `testEnv.clearFirestore()` in `afterEach` (wipes all documents between tests so fixture state never leaks across test cases), `testEnv.cleanup()` in `afterAll` (releases the RulesTestEnvironment's contexts/connections).

**When to use:** Every rules test file.

**Example:**
```javascript
// Source: firebase.google.com/docs/rules/unit-tests (official docs, fetched this session)
const fs = require('fs');
const path = require('path');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-financeflow-rules-test', // dummy id — never a real project, see Firebase Project Safety below
    firestore: {
      rules: fs.readFileSync(path.resolve(__dirname, '..', 'firestore.rules'), 'utf8'),
    },
  });
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});
```

### Pattern 2: Seeding fixture documents with rules bypassed

**What:** `testEnv.withSecurityRulesDisabled(async (ctx) => { ... })` gives a Firestore instance that ignores `firestore.rules` entirely, used ONLY to set up preconditions (e.g., an existing `accepted` `connectionRequests` doc so `isFamilyMember()` can later evaluate `true` for a dependent-role test).

**When to use:** Any test where the precondition itself would be blocked by the rules under test (e.g., writing a `connectionRequests` doc with `status: 'accepted'` directly, since in production that transition happens through the app's own accept-invite flow, not a raw write matching this test's assertion target).

**Example:**
```javascript
// Source: firebase.google.com/docs/rules/unit-tests pattern, adapted to this project's
// connectionRequests doc shape (ownerId, dependentEmail, status, permissions — see firestore.rules)
beforeEach(async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc('connectionRequests/owner-uid_dep@example.com').set({
      ownerId: 'owner-uid',
      dependentEmail: 'dep@example.com',
      status: 'accepted',
      permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
    });
  });
});
```

### Pattern 3: Per-role authenticated contexts

**What:** `testEnv.authenticatedContext(uid, { email })` returns a `RulesTestContext` whose `.firestore()` gives a Firestore instance carrying that mock auth token (`request.auth.uid` and `request.auth.token.email` inside rules). `testEnv.unauthenticatedContext()` gives one with `request.auth == null`.

**When to use:** Every test case — role identity (owner / dependent / stranger / unauthenticated) is the entire point of a rules test.

**Example:**
```javascript
// Source: firebase.google.com/docs/rules/unit-tests, adapted for this project's role model
const owner = testEnv.authenticatedContext('owner-uid');
const dependent = testEnv.authenticatedContext('dep-uid', { email: 'dep@example.com' });
const stranger = testEnv.authenticatedContext('stranger-uid');
```

### Anti-Patterns to Avoid

- **Using `setDoc` (full-document replace) for cross-role-rejection update tests instead of `updateDoc` (merge/patch):** `setDoc(ref, {...})` without `{ merge: true }` replaces the ENTIRE document; if the test doesn't re-send every existing field, Firestore's rules-evaluation `diff()` will see every omitted field as "removed," inflating `affectedKeys()` far beyond what the test intends to exercise, producing a false-negative rejection unrelated to the actual permission logic under test. Use `updateDoc` for all `connectionRequests` cross-role write tests.
- **Writing a disallowed field with the SAME value it already has:** Since the rule uses `diff(resource.data).affectedKeys()`, a field only counts as "changed" if its value actually differs. A test asserting "dependent cannot write `permissions`" must set `permissions` to something DIFFERENT from the seeded fixture — otherwise `affectedKeys()` won't include `permissions` at all, and the test will pass for the wrong reason (or worse, silently prove nothing). See `## Common Pitfalls` below.
- **Sharing one `RulesTestEnvironment` uid/context across tests without `clearFirestore()` between them:** Emulator data persists across test cases within a single `emulators:exec` run; skipping `afterEach(() => testEnv.clearFirestore())` lets one test's fixture writes leak into the next test's assertions.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Evaluating whether a Firestore Security Rule allows/denies an operation | A custom rules-language interpreter, or trying to infer rule outcomes by reading `firestore.rules` source and reasoning about it in JS | `@firebase/rules-unit-testing` against the real emulator | Only the actual Firestore emulator's rules engine can authoritatively evaluate `hasOnly()`/`diff()`/`get()`/`exists()` semantics exactly as production Firestore does — any hand-rolled interpretation is guesswork, precisely the gap this phase exists to close |
| Mocking auth tokens for rules tests | Hand-rolled fake `request.auth` objects passed to a custom rules evaluator | `testEnv.authenticatedContext(uid, tokenOptions)` | Purpose-built, matches exactly what real Firebase Auth tokens present to the rules engine (including custom claims if ever needed) |

**Key insight:** Every other GSD phase in this project mocks Firestore (Phase 9's `jest.mock('firebase/firestore')` fake-store pattern) precisely BECAUSE that approach cannot validate rules — this phase is the one place in the codebase where a real (emulated) backend is the only correct tool, not a shortcut or a testing-discipline violation.

## CRITICAL FINDING: SEC-02 requires a `firestore.rules` change, not test-only work

**The `accessLogs` `create` rule currently has NO field-shape validation whatsoever:**

```
// firestore.rules, current state (lines 113-118)
match /accessLogs/{logId} {
  allow create: if isFamilyMember(request.resource.data.ownerUid);
  allow read: if isOwner(resource.data.ownerUid);
  allow update, delete: if false;
}
```

There is no `.keys().hasOnly([...])` clause, no field-count check, no type validation — `isFamilyMember(request.resource.data.ownerUid)` is the *entire* condition. A dependent who is an accepted family member of `ownerUid` can currently `create` an `accessLogs` document containing ANY arbitrary fields beyond `ownerUid`/`dependentEmail`/`timestamp` (extra keys, unexpected types, garbage payloads) and the rule allows it. **[VERIFIED: read directly from `firestore.rules` this session, lines 113-118 — confirmed no shape-validation clause exists in the deployed rule text on disk]**

**This means:** A test asserting "creating an `accessLogs` doc with an unexpected field is rejected" would **fail against the current rule** (the write would succeed, when the test expects `assertFails`). SEC-02 ("the rule rejects arbitrary/unexpected keys") is not achievable by writing a test alone — **the rule itself must be edited as part of this phase**, then the test proves the new rule behaves correctly.

**Required rule change** (derived from the one and only production writer of this collection — `AuthContext.js:121-125`'s `switchProfile()`, which writes exactly `{ ownerUid, dependentEmail, timestamp }`):

```
match /accessLogs/{logId} {
  allow create: if isFamilyMember(request.resource.data.ownerUid) &&
                   request.resource.data.keys().hasOnly(['ownerUid', 'dependentEmail', 'timestamp']);
  allow read: if isOwner(resource.data.ownerUid);
  allow update, delete: if false;
}
```

**[VERIFIED: `AuthContext.js:113-129` read directly this session — `switchProfile()` is the only code path in `src/` that writes to `accessLogs`, confirmed via `grep -rn "accessLogs" src/`]**

**Blast radius — flagged loudly per research instructions:** `firestore.rules` is the SAME file that was deployed to the live `personal-finance-tool-3f441` Firebase project in Phase 8 (v0.4). Editing it and running `firebase deploy --only firestore:rules` is a **production infrastructure change**, distinct in kind from every other action in this phase (which is otherwise pure local test-file/config authoring touching zero production surfaces). The planner should:
1. Scope this as its own clearly-labeled task, separate from the emulator/test-infra setup tasks.
2. Gate the actual `firebase deploy` step behind a `checkpoint:human-verify` — this is exactly the kind of "bigger blast radius than pure test authoring" action that warrants a pause, consistent with how Phase 8's original field-scoped `connectionRequests` rule deploy was gated behind a blocking human-verify checkpoint (per `.planning/milestones/v0.4-ROADMAP.md`).
3. Sequence the emulator test run BEFORE the deploy (prove the new rule passes locally against the emulator first), and re-run the emulator suite one more time against the rules file as the last local check before deploying.

There is no unmigrated existing data risk here — `accessLogs` documents are `create`-only/immutable (`allow update, delete: if false`), append-only audit-log entries, and existing documents already conform to the `{ownerUid, dependentEmail, timestamp}` shape (the only writer has only ever written that shape) — the new rule does not invalidate any existing document, it only tightens future writes. No data migration needed, only a code (rules) change + redeploy.

## Rule Behaviors To Test

### `connectionRequests` update rule (SEC-01)

Current rule (firestore.rules lines 102-111):
```
allow update: if (isOwner(resource.data.ownerId) &&
                   request.resource.data.diff(resource.data).affectedKeys().hasOnly(['permissions', 'updatedAt']) &&
                   request.resource.data.permissions.keys().hasOnly(['dashboard', 'bills', 'portfolio', 'transactions'])) ||
                  (request.auth.token.email == resource.data.dependentEmail &&
                   request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'updatedAt']));
```

| # | Test case | Setup | Action | Expected |
|---|-----------|-------|--------|----------|
| 1 | Owner writes `permissions` | Seed doc with `ownerId: 'owner-uid'`, `permissions: {dashboard:false,...}` | Owner `updateDoc({permissions: {dashboard:true, bills:false, portfolio:true, transactions:false}})` | `assertSucceeds` |
| 2 | Owner writes `status` | Seed doc with `status: 'pending'` | Owner `updateDoc({status: 'accepted'})` (value genuinely changes) | `assertFails` — `status` not in owner's allowed key set `['permissions','updatedAt']` |
| 3 | Dependent writes `status` | Seed doc with `dependentEmail` matching dependent's auth email, `status: 'pending'` | Dependent `updateDoc({status: 'accepted'})` | `assertSucceeds` |
| 4 | Dependent writes `permissions` | Seed doc with existing `permissions` map | Dependent `updateDoc({permissions: {dashboard:true, bills:true, portfolio:true, transactions:true}})` (values genuinely differ from seed) | `assertFails` |
| 5 | Owner writes a field outside `['permissions','updatedAt']` | Seed doc | Owner `updateDoc({ownerId: 'someone-else'})` or any other unrelated field, value differs from seed | `assertFails` |
| 6 | Dependent writes a field outside `['status','updatedAt']` | Seed doc | Dependent `updateDoc({permissions: {...different...}})` (already covered by #4) or `updateDoc({ownerId: 'x'})` | `assertFails` |
| 7 | Owner writes `permissions` with an extra/unexpected key | Seed doc | Owner `updateDoc({permissions: {dashboard:true, bills:true, portfolio:true, transactions:true, vault:true}})` | `assertFails` — `permissions.keys().hasOnly([...4 keys...])` rejects the 5th key `vault` |
| 8 | Stranger (uninvolved authenticated user) attempts any update | Seed doc | Random uid, not owner, email doesn't match `dependentEmail`, attempts `updateDoc({status: 'accepted'})` | `assertFails` — both branches of the `||` fail (`isOwner` false, email doesn't match) |

**Critical test-authoring note (see Common Pitfalls):** for test cases #2, #4, #5, #6 to actually exercise the intended rejection path (as opposed to passing vacuously because `diff()` saw no change), every disallowed-field write MUST set a value genuinely different from what's seeded in the fixture document.

### `accessLogs` create rule (SEC-02) — after the rule is fixed per CRITICAL FINDING above

| # | Test case | Action | Expected |
|---|-----------|--------|----------|
| 1 | Family member creates a doc with exactly `{ownerUid, dependentEmail, timestamp}` | `addDoc`/`setDoc` with only those 3 fields, `isFamilyMember(ownerUid)` true for the caller | `assertSucceeds` |
| 2 | Family member creates a doc with an extra/unexpected field | Same as #1 plus `{extraField: 'malicious'}` | `assertFails` — this is the literal SEC-02 requirement |
| 3 | Non-family-member (stranger, or dependent without an accepted `connectionRequests` doc for that `ownerUid`) attempts create | Valid shape, but caller fails `isFamilyMember(ownerUid)` | `assertFails` |
| 4 | Any authenticated user attempts `update` or `delete` on an existing `accessLogs` doc | `updateDoc`/`deleteDoc` | `assertFails` — `allow update, delete: if false` unconditionally |
| 5 | Owner (not a family member of themselves in the `isFamilyMember` sense) attempts `read` of their own logs | `getDoc`/`getDocs` where `resource.data.ownerUid == caller.uid` | `assertSucceeds` |

### Baseline `isOwner`/`isFamilyMember` sanity check — `transactions` collection

Per CONTEXT.md's locked decision, one representative simple collection using the shared helpers:

| # | Test case | Expected |
|---|-----------|----------|
| 1 | Owner CRUD (create/read/update/delete their own transaction, `uid` field matches caller) | `assertSucceeds` for all 4 operations |
| 2 | Accepted family member reads owner's transaction | `assertSucceeds` (read only — `isFamilyMember(resource.data.uid)` grants read) |
| 3 | Accepted family member attempts to create/update/delete a transaction under the owner's `uid` | `assertFails` for all 3 — `transactions`' write rules only check `isOwner`, never `isFamilyMember` |
| 4 | Stranger (no `connectionRequests` relationship at all) attempts read or any write | `assertFails` for all — fails both `isOwner` and `isFamilyMember` (no matching `connectionRequests` doc exists for `isFamilyMember`'s `exists()` check to find) |

## Common Pitfalls

### Pitfall 1: `diff().affectedKeys()` only reports keys whose VALUE changed — writing an unchanged value produces a false pass

**What goes wrong:** A test intended to prove "dependent cannot write `permissions`" calls `updateDoc(ref, { permissions: <exact same object already in the fixture> })`. Firestore's rules-evaluation `diff()` compares the resulting document state to the prior state; if the value is byte-for-byte identical, that key does NOT appear in `affectedKeys()`. The `hasOnly(['status','updatedAt'])` check then evaluates against a set that doesn't even include `permissions`, so it passes — the test's `assertFails` unexpectedly fails (the write actually succeeded), OR worse, if the test author didn't notice and used `assertSucceeds` by mistake, it "passes" while proving nothing about the rejection logic it claims to test.

**Why it happens:** `diff().affectedKeys()` is a value-diff, not a "which top-level keys were present in the client's write payload" check — this is standard Firestore rules semantics but easy to miss when writing rules tests for the first time in a project.

**How to avoid:** Every rejection test case for `connectionRequests`' cross-role write rule must set the target field to a value that genuinely differs from the seeded fixture (e.g., toggle a boolean, change a string). Structure fixture setup and the write payload as visibly different in the test code so this is obvious on read.

**Warning signs:** A rejection test (`assertFails`) that unexpectedly resolves (test failure), where the seeded fixture value and the test's write payload turn out to be identical.

**Confidence: HIGH** — this is standard, well-documented Firestore Security Rules `diff()`/`affectedKeys()` behavior [CITED: general Firestore Security Rules language semantics, consistent across Firebase's official rules-language reference], directly applicable to this project's exact rule text (verified by reading `firestore.rules` this session).

### Pitfall 2: `setDoc` without `{ merge: true }` replaces the whole document, inflating `affectedKeys()` beyond the field under test

**What goes wrong:** Using `setDoc(ref, {status: 'accepted'})` (full replace, the SDK default) instead of `updateDoc(ref, {status: 'accepted'})` (merge/patch) causes every OTHER field on the existing document to be implicitly removed in the resulting write, which `diff()` reports as changed/removed keys too — a test intending to isolate "only `status` changes" instead triggers `hasOnly()` rejection for unrelated reasons (fields like `ownerId`/`permissions` disappearing), producing a false `assertFails` for the wrong root cause.

**How to avoid:** Use `updateDoc` for all `connectionRequests` update-rule test cases (matches production usage in this codebase too — the app's own write paths use `updateDoc`, not full-document `setDoc`, for this collection).

**Warning signs:** A test that should succeed (e.g., owner writing only `permissions`) unexpectedly fails, and inspecting the emulator's rules debug output shows `affectedKeys()` containing fields the test never intended to touch.

### Pitfall 3: CRA's Jest preset only scans `src/` — placing rules tests inside `src/` requires extra ignore-pattern config that placing them outside `src/` avoids entirely

**What goes wrong:** If the rules test file lives at `src/__tests__/firestore.rules.test.js` (one of CONTEXT.md's two suggested options), `react-scripts test`'s default `roots: ['<rootDir>/src']` WILL discover it too (Jest's default `testMatch` picks up any `*.test.js` under `roots`), and `react-scripts test` will fail immediately trying to run a Node-only rules test in a jsdom environment. This requires adding `testPathIgnorePatterns` to a CRA config that CRA doesn't normally expose without `craco`/ejecting.

**How to avoid:** Place the rules test file OUTSIDE `src/` (e.g., `firestore-rules/firestore.rules.test.js` at repo root, per this research's `## Recommended Project Structure`). CRA's `roots: ['<rootDir>/src']` then simply never sees the file — no ignore-pattern configuration needed on the CRA side at all. This is simpler and more robust than the `testPathIgnorePatterns` approach CONTEXT.md flagged as an option, and should be the planner's default choice unless a stronger reason to nest under `src/` emerges during planning.

**Confidence: MEDIUM** — CRA's default `roots` behavior is well-documented Jest/CRA behavior [CITED: Jest docs `roots`/`testMatch` semantics, general knowledge of `react-scripts`' bundled Jest preset], not independently re-verified by running `react-scripts test` against a real file outside `src/` in this repo this session (unlike Phase 9's `resetMocks: true` finding, which WAS empirically verified by execution).

### Pitfall 4: Emulator data persists across test cases within a single `emulators:exec` run — must call `clearFirestore()`

**What goes wrong:** Unlike Phase 9's per-test in-memory mock (naturally reset every test via `jest.mock` factory + `beforeEach`), the Firestore emulator is a real, stateful process that persists all documents written by ANY test until explicitly cleared or the emulator process exits. Skipping `testEnv.clearFirestore()` in `afterEach` lets one test's seeded/written documents bleed into the next test's assertions, causing flaky or order-dependent test results.

**How to avoid:** Always call `await testEnv.clearFirestore()` in `afterEach` (see Pattern 1).

**Confidence: HIGH** — [CITED: firebase.google.com/docs/rules/unit-tests, official guidance, fetched this session].

## Code Examples

### Full working example: `connectionRequests` owner-writes-permissions test

```javascript
// Source: hand-assembled from firebase.google.com/docs/rules/unit-tests official patterns,
// applied to this project's exact firestore.rules connectionRequests rule
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, updateDoc, setDoc } = require('firebase/firestore');

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-financeflow-rules-test',
    firestore: {
      rules: fs.readFileSync(path.resolve(__dirname, '..', 'firestore.rules'), 'utf8'),
    },
  });
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('connectionRequests update rule', () => {
  const INVITE_ID = 'owner-uid_dep@example.com';

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'connectionRequests', INVITE_ID), {
        ownerId: 'owner-uid',
        dependentEmail: 'dep@example.com',
        status: 'pending',
        permissions: { dashboard: false, bills: false, portfolio: false, transactions: false },
      });
    });
  });

  test('owner can write permissions', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertSucceeds(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        permissions: { dashboard: true, bills: false, portfolio: true, transactions: false },
      })
    );
  });

  test('owner CANNOT write status (value genuinely changes: pending -> accepted)', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertFails(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        status: 'accepted',
      })
    );
  });

  test('dependent can write status', async () => {
    const dependent = testEnv.authenticatedContext('dep-uid', { email: 'dep@example.com' });
    await assertSucceeds(
      updateDoc(doc(dependent.firestore(), 'connectionRequests', INVITE_ID), {
        status: 'accepted',
      })
    );
  });

  test('dependent CANNOT write permissions', async () => {
    const dependent = testEnv.authenticatedContext('dep-uid', { email: 'dep@example.com' });
    await assertFails(
      updateDoc(doc(dependent.firestore(), 'connectionRequests', INVITE_ID), {
        permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
      })
    );
  });

  test('owner writing an unexpected extra permissions key is rejected', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertFails(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        permissions: { dashboard: true, bills: true, portfolio: true, transactions: true, vault: true },
      })
    );
  });
});
```

### `firebase.json` emulator config addition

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
[VERIFIED: 8080/4000 confirmed free of conflict in this environment this session — `lsof -i :8080`/`:4000` returned no listeners; CRA's dev server occupies port 3000, unaffected]

### Standalone `jest.rules.config.js`

```javascript
// Source: pattern per official Jest multi-config guidance (jestjs.io/docs/configuration),
// adapted so this config's testMatch only ever sees the new rules-test directory
module.exports = {
  rootDir: __dirname,
  testEnvironment: 'node',
  testMatch: ['<rootDir>/firestore-rules/**/*.test.js'],
  testTimeout: 15000, // rules-engine round trips are slower than pure JS assertions
};
```

### `package.json` script addition

```json
{
  "scripts": {
    "test:rules": "firebase emulators:exec --only firestore \"node_modules/.bin/jest --config jest.rules.config.js\""
  }
}
```
[CITED: firebase-tools `emulators:exec` invocation pattern, official Firebase docs + GitHub issue thread confirming the wrapped-command quoting convention, fetched this session]

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| `@firebase/testing` (deprecated package) | `@firebase/rules-unit-testing` (current package, this research's recommendation) | `@firebase/testing` deprecated years ago in favor of `@firebase/rules-unit-testing`, which itself moved from a `firebase.initializeTestApp()`-style API to the current `initializeTestEnvironment()`/`RulesTestEnvironment` API around the v9 modular SDK transition | Any tutorial/StackOverflow answer referencing `@firebase/testing` or `firebase.initializeTestApp` is stale — the code examples in this research use only the current `initializeTestEnvironment` API, confirmed current via the official docs fetch this session |

**Deprecated/outdated:** `@firebase/testing` — do not install; superseded entirely by `@firebase/rules-unit-testing`.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `firebase-tools`' GitHub source repo is `github.com/firebase/firebase-tools` | Package Legitimacy Audit | Negligible — well-known official Google/Firebase tooling, already implicitly trusted by this project's existing deploy workflow (v0.4 rules deploy) |
| A2 | CRA's bundled Jest preset's default `roots: ['<rootDir>/src']` will NOT discover a test file placed outside `src/`, requiring zero `testPathIgnorePatterns` config | Common Pitfalls (Pitfall 3), Recommended Project Structure | If wrong, `react-scripts test` could still pick up the rules test file and fail trying to run it in jsdom without `@firebase/rules-unit-testing`'s Node-only APIs available — mitigated cheaply: the planner should add an explicit `testPathIgnorePatterns` entry to a `jest` block in `package.json` as defense-in-depth even with the outside-`src/` placement, and the phase's own verification step (running `CI=true npm test` per Sampling Rate below) will surface this immediately if wrong |
| A3 | The "demo-" style dummy `projectId` convention (e.g., `demo-financeflow-rules-test`) used in this research's examples carries no special enforced behavior beyond being an arbitrary string that doesn't need to correspond to a real Firebase project | Code Examples, Architectural Responsibility Map (Firebase Project Safety) | Low — official docs confirm the emulator "is always aware of the emulators and never touches your production resources" regardless of the literal projectId string used; the exact behavioral distinction (if any) of a `demo-`-prefixed ID specifically was not independently re-confirmed this session beyond general "dummy project ID" guidance found via search |

## Open Questions

1. **Should `firebase-tools` be pinned as a project devDependency, or left as an implicit environment dependency (already globally resolvable at 15.23.0)?**
   - What we know: `npx firebase --version` resolves successfully today without any project-local install.
   - What's unclear: Whether this project's environment (or CI, if one is added later) can always guarantee a globally-installed `firebase-tools`.
   - Recommendation: Pin it as a devDependency for reproducibility (per Alternatives Considered) — low cost, removes an implicit assumption. Left as the planner's discretion call per CONTEXT.md.

2. **Exact file/directory name for the rules test suite** — `firestore-rules/firestore.rules.test.js` (this research's recommendation, chosen for the CRA-exclusion-by-placement reason in Pitfall 3) vs. CONTEXT.md's alternative `src/__tests__/firestore.rules.test.js`.
   - Recommendation: Use `firestore-rules/` at repo root — simpler mutual-exclusion story, per Pitfall 3. Planner's final call, per CONTEXT.md's explicit discretion grant.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `firebase-tools` CLI | `firebase emulators:exec` | Yes [VERIFIED: `npx firebase --version` this session] | 15.23.0, globally resolvable via nvm-managed Node | Add as project devDependency (recommended, see Alternatives Considered) — no functional fallback needed, already works |
| `@firebase/rules-unit-testing` | Test API surface | Not yet installed — net-new devDependency this phase | 5.0.1 latest [VERIFIED: `npm view`] | None needed — trivial `npm install --save-dev` |
| Firestore emulator (bundled with `firebase-tools`, downloaded on first `emulators:exec` run) | Running the rules suite at all | Not yet downloaded in this environment (first invocation will trigger a one-time JAR download by `firebase-tools`) | — | None — standard first-run behavior of `firebase-tools`, requires network access once during the phase's first `npm run test:rules` invocation |
| Port 8080 (Firestore emulator default) | Emulator listener | Free [VERIFIED: `lsof -i :8080` returned no listener, this session] | — | — |
| Port 4000 (Emulator UI default) | Emulator UI (optional, dev convenience) | Free [VERIFIED: `lsof -i :4000` returned no listener, this session] | — | — |

**Missing dependencies with no fallback:** None — the one missing piece (`@firebase/rules-unit-testing`) is a trivial npm install with no environmental blockers.
**Missing dependencies with fallback:** `firebase-tools` as a pinned devDependency (currently relies on global resolution, which works today).

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest (bundled binary from `react-scripts@5.0.1`'s `node_modules/.bin/jest`, invoked directly with a standalone config — NOT via `react-scripts test`), `testEnvironment: 'node'` |
| Config file | `jest.rules.config.js` (NEW, this phase) |
| Quick run command | `firebase emulators:exec --only firestore "node_modules/.bin/jest --config jest.rules.config.js"` (i.e., `npm run test:rules`) |
| Full suite command | Same command — this is the entire rules suite, no further splitting needed for this phase's scope |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SEC-01 | `connectionRequests` field-scoped update rule (owner writes `permissions`, dependent writes `status`, cross-role rejection, extra-key rejection) | integration (rules-engine) | `npm run test:rules` | ❌ Wave 0 — this phase creates it |
| SEC-02 | `accessLogs` create rule rejects unexpected fields (requires the rule fix from `## CRITICAL FINDING` first) | integration (rules-engine) | `npm run test:rules` | ❌ Wave 0 — this phase creates it, AND requires a `firestore.rules` edit before the test can pass |

### Sampling Rate

- **Per task commit:** `npm run test:rules` (only meaningful command for this phase — there's no faster subset; the whole suite boots one emulator instance per run)
- **Per wave merge:** `npm run test:rules` AND `CI=true npm test` (the existing 24-suite/168-test CRA suite must remain green — confirms the new `firestore-rules/` directory placement did not get picked up by `react-scripts test` and cause a false failure, per Pitfall 3)
- **Phase gate:** Both `npm run test:rules` and `CI=true npm test` green before `/gsd-verify-work`, plus the `firestore.rules` deploy step (if performed) confirmed via the live Firebase console or a post-deploy manual spot-check

### Wave 0 Gaps

- [ ] `firestore-rules/firestore.rules.test.js` — covers SEC-01 + SEC-02 + baseline (does not exist yet)
- [ ] `jest.rules.config.js` — standalone Node-environment Jest config (does not exist yet)
- [ ] `firebase.json`'s `emulators` block — does not exist yet
- [ ] `package.json`'s `test:rules` script + new devDependencies — does not exist yet
- [ ] `firestore.rules`'s `accessLogs` `create` rule shape-validation clause — does not exist yet (required before the SEC-02 test can pass, per CRITICAL FINDING)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V4 Access Control | yes | This entire phase — Firestore Security Rules ARE the access-control enforcement layer; `@firebase/rules-unit-testing` is the standard tool for verifying access-control logic server-side (rules-engine-side), not just in UI |
| V5 Input Validation | yes | The `accessLogs` fix (`.keys().hasOnly([...])`) is input/shape validation at the data-persistence boundary — the standard Firestore-rules mechanism for this is `hasOnly()`/explicit field enumeration, exactly what's being added |
| V2 Authentication | no (indirectly exercised) | Rules tests use `authenticatedContext`/`unauthenticatedContext` to simulate auth states, but this phase does not touch authentication itself (Firebase Auth, already implemented) |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation | Status in this phase |
|---------|--------|---------------------|----------------------|
| Elevation of Privilege via direct SDK write bypassing UI (dependent self-granting `permissions`) | Elevation of Privilege | Field-scoped `diff().affectedKeys().hasOnly([...])` on `connectionRequests` (already deployed in Phase 8/v0.4) | This phase adds REGRESSION test coverage for the existing fix — does not introduce a new mitigation, verifies the existing one holds |
| Information Disclosure / data pollution via arbitrary extra fields on `create` (`accessLogs`) | Tampering / Information Disclosure | `hasOnly([...])` shape validation on `create` rules | Currently MISSING on `accessLogs` — this phase must ADD the mitigation (see CRITICAL FINDING), not just test it |
| `hasOnly()` bypass via dot-notation nested-field writes targeting an unlisted top-level key | Tampering | N/A — reasoned through, no bypass found | **Analyzed, not exploitable**: a dot-notation update like `updateDoc(ref, {'someOtherKey.foo': 'bar'})` still surfaces `someOtherKey` as a top-level affected key in `diff().affectedKeys()`, so it is still caught by the existing `hasOnly(['permissions','updatedAt'])`/`hasOnly(['status','updatedAt'])` checks. Similarly, writing extra keys nested inside `permissions` (e.g., `permissions.vault`) is still caught by the second `hasOnly()` clause on `permissions.keys()`, since that clause evaluates the FULL resulting `permissions` map, not just the changed sub-path. **[ASSUMED — reasoned from Firestore rules-language `diff()`/dot-notation semantics, not empirically re-verified against a running emulator this session; recommend the planner add one explicit test case exercising a dot-notation write as cheap confirmation, given the low marginal cost]** |
| `inviteId = uid + "_" + request.auth.token.email` construction — potential ID collision/confusion if a crafted email or uid contains an underscore | Spoofing / Tampering | None currently — string concatenation with no delimiter escaping | **Flagged, out of scope for this phase.** Firebase Auth-issued UIDs (the `uid` half of the concatenation) do not contain underscores in their generated character set under normal email/password or OAuth sign-up flows used by this app, which makes a practical collision unlikely today. However, the email half is attacker-influenced at registration time (a user chooses their own email, which CAN contain characters that, combined with a differently-boundaried uid, could theoretically produce an ambiguous combined string vs. a different (uid, email) pair). This is a **pre-existing property of `firestore.rules` predating this phase**, not something SEC-01/SEC-02 asks this phase to fix, and no evidence was found of an exploitable collision in practice (would require an attacker to control or predict another user's exact uid, which Firebase does not expose). **Recommendation: note as a backlog/future-hardening item — consider a non-ambiguous delimiter or a dedicated lookup field instead of string concatenation — but do NOT expand this phase's scope to fix it**, per CONTEXT.md's explicit scope boundary (3 success criteria + 1 baseline only). [ASSUMED — reasoned analysis, not verified against real Firebase Auth UID generation source] |

## Firebase Project Safety

**Confirmed: the emulator suite runs entirely locally/offline and does NOT touch the real `personal-finance-tool-3f441` Firebase project**, based on:

1. `initializeTestEnvironment({ projectId: 'demo-financeflow-rules-test', ... })` uses an arbitrary dummy `projectId` string, NOT the real project's ID (`personal-finance-tool-3f441` from `.firebaserc`/`src/lib/firebase.js`) — the test file never imports or references `src/lib/firebase.js`'s real `firebaseConfig` at all. **[VERIFIED: `src/lib/firebase.js` read this session — confirms the real config lives only there, and the rules-test pattern in this research's Code Examples never imports it]**
2. `firebase emulators:exec` spawns local emulator processes bound to `localhost` ports (8080 for Firestore, 4000 for the optional UI) — [CITED: official Firebase Local Emulator Suite docs, "always aware of the emulators and never touches your production resources," fetched this session].
3. The ONLY command in this phase's scope that touches the real project is the explicit, separately-gated `firebase deploy --only firestore:rules` step required to close SEC-02 (see CRITICAL FINDING) — everything else (`npm run test:rules`, all test authoring, `firebase.json`/Jest config changes) is 100% local and reversible with zero production interaction.
4. `.firebaserc`'s `"default": "personal-finance-tool-3f441"` is only consulted by `firebase` CLI commands that target a real project (e.g., `firebase deploy`); `emulators:exec` does read `firebase.json` for emulator port config but does not deploy or push any data to the configured default project during a rules-test run.

## Sources

### Primary (HIGH confidence)
- `firestore.rules` (this repo) — read in full this session; every rule cited above traces to a specific line range confirmed present on disk
- `src/context/AuthContext.js:113-129` — read this session; confirms exact `accessLogs` write shape
- `src/pages/Settings.js:39-62` — read this session; confirms `accessLogs` read-path query shape
- `package.json`, `.firebaserc`, `firebase.json`, `src/lib/firebase.js` — read in full this session
- `npm view @firebase/rules-unit-testing version` / `peerDependencies` / `time.created` / `time.modified` / `scripts.postinstall` — executed this session
- `npm view firebase version` — executed this session
- `npx firebase --version` — executed this session, confirms 15.23.0 globally resolvable
- `lsof -i :8080`, `lsof -i :4000`, `lsof -i :3000` — executed this session, confirms no port conflicts
- `gsd-tools query package-legitimacy check --ecosystem npm @firebase/rules-unit-testing` — executed this session, verdict OK

### Secondary (MEDIUM confidence)
- firebase.google.com/docs/rules/unit-tests — fetched via WebFetch this session; `initializeTestEnvironment`/`RulesTestEnvironment` API surface, `assertSucceeds`/`assertFails` patterns, `withSecurityRulesDisabled`/`clearFirestore`/`cleanup` lifecycle methods

### Tertiary (LOW confidence)
- WebSearch: `firebase.json` emulators config + `emulators:exec` jest invocation pattern (GitHub issue firebase/firebase-tools#1868, Medium/dev.to tutorials) — general pattern confirmation, cross-checked against official docs where possible
- WebSearch: Jest multi-project/`testEnvironment: 'node'` config guidance (jestjs.io official docs page appeared in results but full content not independently fetched this session) — standard, well-known Jest behavior, low risk if imprecise in a minor way
- WebSearch: "demo-" project ID convention for rules-unit-testing — general "dummy projectId" guidance found, not a specific documented behavioral guarantee re-verified this session (see Assumptions Log A3)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — `@firebase/rules-unit-testing` version, peerDependency compatibility with installed `firebase`, and `firebase-tools` availability all verified directly via `npm view`/`npx` execution in this environment this session
- Architecture (rules test patterns): MEDIUM-HIGH — core API patterns (`initializeTestEnvironment`, `assertSucceeds`/`assertFails`, context creation) confirmed against official Firebase docs fetched this session; the exact test-case matrix for this project's specific rules was derived by direct, careful reading of `firestore.rules`'s actual rule text (not assumed), though not executed against a live emulator this session (no time/scope to actually run `firebase emulators:exec` and confirm pass/fail — this is standard for a research phase, execution verification belongs to the plan/execute phases)
- Pitfalls: HIGH for the `diff()`/`affectedKeys()` and CRA-`src/`-scoping findings (both derived from precise reading of this project's actual rule text and CRA's well-documented default Jest `roots` behavior); MEDIUM for anything not independently re-verified by execution
- CRITICAL FINDING (accessLogs shape validation gap): HIGH — directly read from `firestore.rules` on disk this session, cross-referenced against the one and only production writer (`AuthContext.js`) to derive the exact required fix

**Research date:** 2026-07-11
**Valid until:** 2026-08-10 (30 days — Firebase JS SDK and `@firebase/rules-unit-testing` are moderately fast-moving; re-verify package versions if this phase's execution is delayed materially past that window)
