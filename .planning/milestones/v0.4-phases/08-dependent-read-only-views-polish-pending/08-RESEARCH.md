# Phase 8: Dependent Read-Only Views & Polish - Research

**Researched:** 2026-07-11
**Domain:** React (CRA) + Firebase/Firestore permission modeling, nav filtering, staleness-banner UX
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Transactional Data Access**
- **D-01:** Dependents in read-only mode MAY view Dashboard, Bills, Portfolio, and Transactions data. Only create/edit actions are blocked. This supersedes REQUIREMENTS.md's literal "cannot view daily transactional data" wording — the account owner confirmed viewing is fine, only editing is not.
- **D-02:** Existing `isReadOnly` handling (hides Add/Edit entry points across Dashboard.js, Bills.js, Portfolio.js, TransactionList.js, and the Vault components) already covers all known edit surfaces. No additional lockdown of create/edit actions is needed in Phase 8.

**Granular Per-Page Permissions**
- **D-03:** Build a granular, per-page view-permission toggle for each dependent connection, covering Dashboard, Bills, Portfolio, and Transactions (Vault stays always visible — that's the core purpose of the connection).
- **D-04:** Default for a new connection is **full access** (all pages visible) — matches current behavior. The owner restricts specific pages afterward; this is not an opt-in model.
- **D-05:** When a dependent lacks view permission for a page, hide that page's entry in both `Sidebar.js` and `BottomNav.js` for that dependent's session.
- **D-06:** The owner manages these per-page toggles inline in `FamilyAccessList.js` (Vault → Family Access tab) — expand each dependent's row to show per-page checkboxes/switches. No separate modal.

**Dependent's Vault View**
- **D-07:** Reuse the existing tabbed `Vault.js` layout (Life Insurance, Legacy Notes, Asset Directory) as the dependent's read-only Vault view — it already renders correctly for `isReadOnly` users (only the "Family Access" tab is hidden). No new dedicated summary page.

**Legacy Checkup Banner**
- **D-08:** Trigger: show the banner when it has been ≥ 12 months since the most recent `updatedAt` across all policies and notes in `VaultContext`.
- **D-09:** Placement: show on **both** the Dashboard and the Vault page.
- **D-10:** Visibility: **owner-only** — never shown to dependents (`isReadOnly` users must not see it).

### Claude's Discretion
- Exact Firestore schema for storing per-dependent per-page permissions (e.g., a `permissions` map on the `connectionRequests`/family-access document).
- Exact copy/wording and dismiss behavior of the Legacy Checkup banner (not discussed in depth — user confirmed placement and owner-only visibility, no explicit dismiss requirement was set).
- Whether the banner is dismissible per-session or persistent — default to a reasonable, non-intrusive dismiss behavior since this wasn't explicitly locked.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

## Summary

This phase is almost entirely a codebase-extension exercise, not a new-technology adoption. No new npm packages, no new UI primitives, and no new architectural layer are required — every building block already exists in the codebase from Phase 6/7 work. The two real deliverables are:

1. **Granular per-page view permissions.** Extend the existing `connectionRequests` Firestore document (already the source of truth for a dependent's access to an owner, per `AuthContext.js`/`VaultContext.js`) with a `permissions` map (`{ dashboard, bills, portfolio, transactions }`, all `true` by default per D-04). Surface per-page toggles inline in `FamilyAccessList.js` (D-06), read them in `AuthContext` alongside the existing `isReadOnly` flag, and use them to filter the hardcoded `NAV_ITEMS` arrays duplicated in `Sidebar.js` and `BottomNav.js` (D-05). Update `firestore.rules` so the **owner** (not just the dependent) can write the `permissions` field on `connectionRequests` — currently only the dependent can update that document at all (`allow update: if request.auth.token.email == resource.data.dependentEmail`), which is a blocking gap for D-06.

2. **Legacy Checkup banner.** A pure client-side derived-state banner: compute the most recent `updatedAt` across `VaultContext`'s `policies` and `legacyNotes` arrays (already stamped via `serverTimestamp()` — no schema change needed per code_context), compare against a 12-month threshold (D-08), and render on Dashboard and Vault (D-09) only when `!isReadOnly` (D-10). This can reuse the existing amber "Upcoming Bills" banner pattern already present in `Dashboard.js` (lines 244-259) for visual/structural consistency.

**Critical codebase finding not captured in CONTEXT.md:** There is no dedicated "Transactions" page/route/nav-item in this app. `TransactionList` is a component embedded inside `Dashboard.js` (the only place it's rendered as a page section; App.js has a stray unused top-level import). D-03/D-05's "Transactions" permission therefore cannot hide a nav item — it must conditionally hide the "Transaction List" section *within* `Dashboard.js`, using the same in-component conditional-render pattern already used for `isReadOnly` (`{!isReadOnly && (...)}`), not a nav-array entry. The planner must treat "Transactions" as a section-level gate distinct from the three page-level gates (Dashboard, Bills, Portfolio).

**Primary recommendation:** Add a `permissions` map field to the `connectionRequests` document (default all-`true`), read it into `AuthContext` as a derived `permissions` object alongside `isReadOnly`, and consume that single object from three places — `Sidebar.js`/`BottomNav.js` (nav filtering) and `Dashboard.js` (TransactionList section gating) — plus expand `firestore.rules` to allow owner-initiated, field-scoped updates to `connectionRequests` using `diff().affectedKeys().hasOnly([...])`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Per-page permission storage | Database (Firestore `connectionRequests`) | — | Already the source of truth for connection state; permissions are a property of the connection, not the owner or dependent individually |
| Per-page permission enforcement (read gating) | Frontend Server/Client (React) | Database (Firestore rules, defense-in-depth) | UI-level hide is the explicit spec (D-05); Firestore rules should still cap what a dependent can read as belt-and-braces since the underlying collections (`transactions`, `accounts`, etc.) already grant `isFamilyMember` broad read access regardless of per-page toggles |
| Permission editing UI | Browser / Client | — | Inline expandable row in `FamilyAccessList.js`, client-rendered React |
| Nav item visibility | Browser / Client | — | `Sidebar.js` / `BottomNav.js` are pure client components reading `AuthContext` |
| Legacy Checkup staleness computation | Browser / Client | — | Derived from already-loaded `VaultContext` state (`policies`, `legacyNotes`); no new backend query needed |
| Legacy Checkup banner rendering | Browser / Client | — | Dashboard + Vault page components |

## Standard Stack

No new libraries are needed for this phase. All required primitives already exist in the codebase.

### Core (existing, reused)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| firebase (JS SDK) | ^12.15.0 [VERIFIED: package.json] | Firestore reads/writes for `connectionRequests.permissions`, `policies`/`legacyNotes` staleness reads | Already the project's only backend integration |
| react-router-dom | (existing, used by Sidebar/BottomNav) [ASSUMED — version not directly checked] | `Link`/`useLocation` for nav filtering | Already used for all routing/nav |
| Radix `Switch` (`src/components/ui/switch.js`) | existing | Per-page toggle UI in `FamilyAccessList.js` | Already used identically for bill auto-pay toggles in `Bills.js` — proven pattern, zero new dependency |
| lucide-react icons | existing | Icons for permission rows / banner | Already the project's icon library |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| date-fns | existing (used in `Dashboard.js` via `parseISO`, `differenceInDays`) [VERIFIED: import in Dashboard.js] | Compute "months since last update" for Legacy Checkup staleness | Prefer `differenceInCalendarMonths` or manual `Date` math over hand-rolled date diffing |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `permissions` map on `connectionRequests` doc | Separate `permissions` sub-collection per connection | Sub-collection adds a second listener/round-trip for no benefit at this scale (4 boolean flags); a map field is simpler and matches the existing `availableProfiles` shape already returned by the Phase 7 `onSnapshot` query in `AuthContext.js` |
| Client-only nav hiding | Route-level guard component (e.g., `PermissionGuard` wrapping each `<Route>`) | D-05 only locks nav hiding, but see Common Pitfalls — recommend adding a lightweight route-level check too since nav-hiding alone doesn't stop direct URL navigation |

**Installation:** None required — no `npm install` needed for this phase.

## Package Legitimacy Audit

Not applicable — this phase introduces zero new external packages. All UI primitives (`Switch`, `Card`, `Button`, icons) and libraries (`firebase`, `date-fns`) are already installed and used elsewhere in the codebase.

## Architecture Patterns

### System Architecture Diagram

```
Owner session                                    Dependent session
─────────────                                    ─────────────────
FamilyAccessList.js                               AuthContext.js
  (expand row, toggle                               ├─ availableProfiles (onSnapshot:
  Switch per page)                                  │    connectionRequests WHERE
        │                                           │    dependentEmail==email AND
        ▼                                           │    status=='accepted')
  updatePermissions(connId, {                       ├─ activeUid = switchProfile(ownerUid)
    dashboard, bills,                                ├─ isReadOnly = activeUid !== uid
    portfolio, transactions })                       └─ permissions = availableProfiles
        │                                                 .find(p => p.ownerId===activeUid)
        ▼                                                 ?.permissions ?? ALL_TRUE_DEFAULT
  Firestore: connectionRequests/{ownerUid}_{email}              │
    .permissions = {...}                                        ▼
        │                                          ┌─────────────────────────────┐
        ▼ (rules: owner can update                 │  Sidebar.js / BottomNav.js  │
        │  only `permissions` field via             │  filter NAV_ITEMS by         │
        │  diff().affectedKeys().hasOnly)            │  permissions[item.key]      │
        │                                          └─────────────────────────────┘
        ▼                                                        │
  onSnapshot fires on dependent's                                ▼
  AuthContext (same doc, live)                     Dashboard.js: TransactionList
                                                     section gated by
                                                     permissions.transactions
                                                     (NOT a nav item — see Pitfall 1)

VaultContext.js (policies, legacyNotes)
        │
        ▼
Legacy Checkup staleness check (Dashboard.js + Vault.js):
  latestUpdatedAt = max(policies.updatedAt, legacyNotes.updatedAt)
  show banner if (now - latestUpdatedAt) >= 12 months AND !isReadOnly
```

### Recommended Project Structure

No new files/folders are strictly required; extend existing files. Optional new files if the planner prefers isolating logic:

```
src/
├── context/
│   ├── AuthContext.js       # add `permissions` derived value alongside isReadOnly
│   └── VaultContext.js      # add updatePermissions(connectionId, permsPatch) action
├── components/
│   ├── layout/
│   │   ├── Sidebar.js       # filter NAV_ITEMS using permissions
│   │   └── BottomNav.js     # filter NAV_ITEMS using permissions (currently has NO useAuth import — must add)
│   └── features/
│       ├── Vault/
│       │   └── FamilyAccessList.js   # expandable row with per-page Switch toggles (D-06)
│       └── LegacyCheckupBanner.js    # NEW (optional) — shared banner component used by Dashboard.js + Vault.js
├── pages/
│   ├── Dashboard.js         # gate TransactionList section by permissions.transactions; render LegacyCheckupBanner
│   └── Vault.js             # render LegacyCheckupBanner
firestore.rules              # allow owner to update `permissions` field on connectionRequests
```

### Pattern 1: Deriving `permissions` in AuthContext (extends existing pattern)
**What:** Compute a `permissions` object the same way `isReadOnly` is already computed — derived, not stored in local state — from `availableProfiles` (which is already an `onSnapshot` of `connectionRequests`).
**When to use:** Any component that needs to know per-page visibility for the active session.
**Example:**
```javascript
// Source: extends src/context/AuthContext.js pattern (existing isReadOnly derivation, line ~131)
const DEFAULT_PERMISSIONS = { dashboard: true, bills: true, portfolio: true, transactions: true };

const currentActiveUid = activeUid || currentUser?.uid;
const isReadOnly = !!activeUid && activeUid !== currentUser?.uid;

const permissions = isReadOnly
  ? { ...DEFAULT_PERMISSIONS, ...(availableProfiles.find(p => p.ownerId === activeUid)?.permissions || {}) }
  : DEFAULT_PERMISSIONS; // owner viewing their own data always has full access

const value = {
  // ...existing fields
  permissions,
};
```
Note the `{ ...DEFAULT_PERMISSIONS, ...doc.permissions }` merge: this guarantees D-04's "default is full access" behavior even for connections created *before* this phase shipped (their `connectionRequests` docs won't have a `permissions` field at all — `undefined` fields spread as nothing, defaults win).

### Pattern 2: Nav filtering (Sidebar.js / BottomNav.js)
**What:** Filter the existing hardcoded `NAV_ITEMS` array by a `permissionKey` before mapping.
**When to use:** Both `Sidebar.js` and `BottomNav.js` — they must be kept in sync per D-05/code_context.
**Example:**
```javascript
// Source: extends existing NAV_ITEMS pattern in src/components/layout/Sidebar.js
const NAV_ITEMS = [
  { name: 'Dashboard', icon: Home, href: '/dashboard', permissionKey: 'dashboard' },
  { name: 'Portfolio', icon: Briefcase, href: '/portfolio', permissionKey: 'portfolio' },
  { name: 'Reports', icon: FileText, href: '/reports' },        // not gated — out of D-03 scope
  { name: 'Bills', icon: Calendar, href: '/bills', permissionKey: 'bills' },
  { name: 'Vault', icon: Shield, href: '/vault' },                // always visible per D-03
  { name: 'Settings', icon: Settings, href: '/settings' },       // not gated
];

const { isReadOnly, permissions } = useAuth();
const visibleNavItems = NAV_ITEMS.filter(
  item => !isReadOnly || !item.permissionKey || permissions[item.permissionKey]
);
```
**Important:** `BottomNav.js` currently does NOT import `useAuth` at all (confirmed by reading the file — it only imports `useTheme`). This import must be added; it is not incremental, it's new wiring.

### Pattern 3: Legacy Checkup staleness (reuses Dashboard.js's existing banner idiom)
**What:** Client-derived boolean based on `Math.max` of Firestore timestamps already in `VaultContext`.
**When to use:** Dashboard.js and Vault.js, gated by `!isReadOnly`.
**Example:**
```javascript
// Source: derived pattern, modeled on existing "Upcoming Bills" banner in src/pages/Dashboard.js (lines 244-259)
import { differenceInMonths } from 'date-fns';

function getLatestVaultUpdate(policies, legacyNotes) {
  const all = [...policies, ...legacyNotes];
  if (all.length === 0) return null; // no vault data yet — treat as N/A, don't show banner (nothing to check up on)
  return all.reduce((latest, item) => {
    const ts = item.updatedAt?.toDate ? item.updatedAt.toDate() : null; // Firestore Timestamp -> Date
    if (!ts) return latest;
    return !latest || ts > latest ? ts : latest;
  }, null);
}

const { policies, legacyNotes } = useVault();
const { isReadOnly } = useAuth();
const latestUpdate = getLatestVaultUpdate(policies, legacyNotes);
const showLegacyCheckup =
  !isReadOnly &&
  latestUpdate &&
  differenceInMonths(new Date(), latestUpdate) >= 12;
```
**Firestore Timestamp caveat:** `updatedAt` from `serverTimestamp()` arrives as a Firestore `Timestamp` object on the client, not a JS `Date` — it must be converted with `.toDate()` before date-math. This is a real gotcha the existing codebase hasn't needed to handle yet (all prior `date-fns` usage in `Dashboard.js` operates on plain ISO strings like `tx.date`, not Firestore `Timestamp` objects).

### Anti-Patterns to Avoid
- **Storing `permissions` as a separate top-level Firestore collection:** Adds an extra listener and cross-collection join for 4 booleans that belong to the connection lifecycle. Keep it on `connectionRequests`.
- **Introducing a new "PermissionsContext":** The codebase's established pattern (per code_context) is "read flag from AuthContext, conditionally render." Adding a second context for a derived, always-available value fragments the pattern for no gain — `permissions` belongs in `AuthContext` next to `isReadOnly`.
- **Hardcoding `'/dashboard'`, `'/bills'`, `'/portfolio'` route-key strings independently in three files:** `Sidebar.js`, `BottomNav.js`, and any route guard must use the same `permissionKey` vocabulary (`dashboard`/`bills`/`portfolio`/`transactions`) — define it once (e.g., co-located constant) and import, don't retype.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Toggle UI for permissions | Custom checkbox/switch component | Existing `src/components/ui/switch.js` (Radix) | Already styled, already used for boolean toggles in `Bills.js` (auto-pay) |
| "Time since last update" math | Manual millisecond math | `date-fns` `differenceInMonths` / `differenceInCalendarMonths` | Already a project dependency; avoids leap-year/DST edge-case bugs |
| Field-scoped Firestore write permission | Broad `allow update: if isOwner(...)` on the whole `connectionRequests` doc | `request.resource.data.diff(resource.data).affectedKeys().hasOnly([...])` scoped per role | Prevents the owner-permission-edit path from accidentally also granting the owner (or a compromised owner-write) the ability to rewrite `status`/`dependentEmail`, and vice versa for the dependent's existing `status`-only update path |

**Key insight:** Every piece of UI and state-derivation infrastructure this phase needs already exists in the codebase in near-identical form (`isReadOnly` boolean flag, `Switch` toggle, banner card pattern, `serverTimestamp()` staleness data). The work is wiring, not invention — resist the urge to introduce new abstractions (contexts, hooks libraries, permission frameworks) for what is fundamentally 4 booleans and a date comparison.

## Common Pitfalls

### Pitfall 1: Treating "Transactions" as a nav item that can be hidden
**What goes wrong:** The planner writes a task like "add Transactions to NAV_ITEMS and filter it" — but there is no `/transactions` route or nav entry in this app (confirmed via `App.js` routes and `Sidebar.js`/`BottomNav.js` `NAV_ITEMS`). `TransactionList` is a section embedded in `Dashboard.js`.
**Why it happens:** CONTEXT.md's D-03/D-05 list "Transactions" alongside three real pages without noting it isn't a page.
**How to avoid:** Gate the `<TransactionList transactionsOverride={listTransactions} />` render block in `Dashboard.js` (line ~334) behind `permissions.transactions`, using the same `{!isReadOnly && (...)}` conditional-render idiom already in that file — not a nav-array change.
**Warning signs:** A plan task that says "hide Transactions nav item" or references a `/transactions` route that doesn't exist.

### Pitfall 2: Owner cannot currently write to `connectionRequests` at all
**What goes wrong:** D-06 requires the owner to toggle per-page permissions inline, which means writing to the `connectionRequests` document. But the current rule is `allow update: if request.auth.token.email == resource.data.dependentEmail;` — the owner has **no update permission** on this collection today (only `create`, `read`, `delete`). Any plan that adds an owner-facing "Save permissions" button without also updating `firestore.rules` will fail silently in production (permission-denied) while working in local dev only if rules aren't enforced there.
**Why it happens:** Phase 7 only needed the dependent to update `status` (accept invite); the owner never needed write access to an existing connection doc before.
**How to avoid:** Add an owner update rule scoped to the `permissions` field only:
```javascript
// Source: https://firebase.google.com/docs/firestore/security/rules-fields (Control access to specific fields)
allow update: if (isOwner(resource.data.ownerId) &&
                   request.resource.data.diff(resource.data).affectedKeys().hasOnly(['permissions', 'updatedAt'])) ||
                  (request.auth.token.email == resource.data.dependentEmail &&
                   request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'updatedAt']));
```
**Warning signs:** UAT step "owner toggles a permission, dependent's nav doesn't change" — if this fails with no console error on the owner side but the Firestore write silently didn't persist, check for a `FirebaseError: Missing or insufficient permissions` in the browser console.

### Pitfall 3: Nav-hiding is cosmetic, not access control — direct URL navigation still works
**What goes wrong:** D-05 says hide the nav item; it does not say block the route. `AuthGuard.js` only checks `currentUser` (is anyone logged in), never per-page permissions. A dependent whose "Portfolio" access was revoked can still type `/portfolio` in the address bar and see full data, because `firestore.rules` for `accounts`/`assets`/`transactions` grant `isFamilyMember(uid)` blanket read access regardless of the new `permissions` map — the per-page toggle is purely a UI convenience layer, not a security boundary, unless the planner explicitly adds one.
**Why it happens:** CONTEXT.md's decisions only lock nav-hiding (D-05); route-level or Firestore-rule-level enforcement of the granular per-page permission was not discussed and is listed only implicitly.
**How to avoid:** Flag this explicitly to the user/planner as a scope decision: either (a) accept nav-hiding as sufficient (matches the literal D-05 wording, cheapest to build, consistent with "the account owner controls what's *shown*, not a hard security boundary" reading of D-01–D-02 which already established viewing is generally fine), or (b) additionally guard the page component itself (e.g., an early-return "Access restricted by owner" state in `Dashboard.js`'s TransactionList section, `Bills.js`, `Portfolio.js`) for defense-in-depth without touching Firestore rules (since D-01 already established the underlying data access model doesn't need DB-level lockout). Given D-01/D-02 explicitly rejected DB-level transactional lockout, **recommend (b) at the component level only** — cheap, consistent with existing `isReadOnly` idiom, and closes the "guessable URL" gap without contradicting D-01/D-02's "no additional lockdown of create/edit actions is needed" (this is about *view* gating, a different axis).
**Warning signs:** UAT test where a dependent with "Bills" access revoked can still reach the Bills page and see data via direct URL entry or browser back-button.

### Pitfall 4: `BottomNav.js` has no `useAuth` import today
**What goes wrong:** Assuming both nav components already read `AuthContext` (since `Sidebar.js` does) and only need a filter added. `BottomNav.js` currently imports only `useTheme` — no `useAuth`, no `isReadOnly`, no permission awareness at all.
**Why it happens:** `Sidebar.js` grew "Viewing As" profile-switcher UI in Phase 7; `BottomNav.js` was never touched.
**How to avoid:** Explicitly plan a task to add `import { useAuth } from '../../context/AuthContext';` and destructure `{ isReadOnly, permissions }` in `BottomNav.js` before filtering `NAV_ITEMS`.
**Warning signs:** `permissions is not defined` runtime error, or nav filtering only works on desktop (Sidebar) but not mobile (BottomNav).

### Pitfall 5: Firestore `Timestamp` vs `Date` in the Legacy Checkup calculation
**What goes wrong:** `policy.updatedAt` and `note.updatedAt` are Firestore `Timestamp` objects (from `serverTimestamp()`), not JS `Date` or ISO strings. Passing them directly into `date-fns` functions or `new Date(updatedAt)` produces `Invalid Date` or silently wrong comparisons.
**Why it happens:** The rest of the app's date-fns usage (`Dashboard.js`, `Bills.js`) operates on `tx.date`/`bill.dueDate`, which are stored as plain strings/numbers, not `serverTimestamp()` fields — this is the first phase to need date-math on a Firestore `Timestamp` field.
**How to avoid:** Always call `.toDate()` on the Firestore `Timestamp` before any `date-fns` operation (see Pattern 3 example). Also handle the case where `updatedAt` is still `null`/pending immediately after a local optimistic write (Firestore SDK can return `null` for server-generated timestamp fields until the write round-trips) — guard with `?.toDate ? ... : null`.
**Warning signs:** Legacy Checkup banner flickers on/off right after adding/editing a policy, or throws `TypeError: item.updatedAt.toDate is not a function`.

## Code Examples

### Deriving `permissions` alongside `isReadOnly` (AuthContext.js)
```javascript
// Source: pattern extension of existing src/context/AuthContext.js
const DEFAULT_PERMISSIONS = { dashboard: true, bills: true, portfolio: true, transactions: true };

const currentActiveUid = activeUid || currentUser?.uid;
const isReadOnly = !!activeUid && activeUid !== currentUser?.uid;
const activeConnection = isReadOnly
  ? availableProfiles.find(p => p.ownerId === activeUid)
  : null;
const permissions = { ...DEFAULT_PERMISSIONS, ...(activeConnection?.permissions || {}) };
```

### Owner writing permissions from FamilyAccessList.js (via VaultContext action)
```javascript
// Source: extends src/context/VaultContext.js inviteDependent/removeDependent pattern
const updatePermissions = async (connectionId, permsPatch) => {
  const connRef = doc(db, 'connectionRequests', connectionId);
  return await updateDoc(connRef, {
    permissions: permsPatch,       // full replacement map, e.g. { dashboard: true, bills: false, portfolio: true, transactions: true }
    updatedAt: serverTimestamp()
  });
};
```

### firestore.rules addition (field-scoped owner update)
```javascript
// Source: https://firebase.google.com/docs/firestore/security/rules-fields
match /connectionRequests/{requestId} {
  allow create: if isOwner(request.resource.data.ownerId);
  allow read: if isOwner(resource.data.ownerId) || request.auth.token.email == resource.data.dependentEmail;
  allow update: if (isOwner(resource.data.ownerId) &&
                     request.resource.data.diff(resource.data).affectedKeys().hasOnly(['permissions', 'updatedAt'])) ||
                    (request.auth.token.email == resource.data.dependentEmail &&
                     request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'updatedAt']));
  allow delete: if isOwner(resource.data.ownerId);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| `connectionRequests` doc only tracks `status` (pending/accepted) | Add `permissions` map to same doc | This phase | Requires the firestore.rules field-scoped update rule above; `AuthContext`'s existing `availableProfiles` listener already picks up the new field automatically (no new listener needed) |

**Deprecated/outdated:** None — this is additive to a young (Phase 7, previous session) feature, not a replacement.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|----------------|
| A1 | react-router-dom is on a version compatible with the existing `Link`/`useLocation` usage (not independently version-checked this session) | Standard Stack | Low — no version-specific API is being newly introduced, existing usage already works |
| A2 | Nav-hiding-only (not route/component-level gating) may be insufficient given D-01/D-02's "viewing is fine" stance conflicts with the intent of D-03's owner-controlled restriction | Common Pitfalls #3 | Medium — if the user intends nav-hiding as purely cosmetic, adding component-level gating is extra unrequested work; if the user intends real access control, omitting it leaves a security gap. Recommend confirming with user during planning/discuss, defaulting to component-level gating (cheap, consistent with `isReadOnly` idiom) if not re-confirmed |
| A3 | "Vault stays always visible" (D-03) means the Vault *nav item* is never gated by these new per-page permissions, not that Vault sub-tabs need permission granularity too | Pattern 2 | Low — directly stated in CONTEXT.md D-03, low ambiguity |

**Risk note:** A2 is the only assumption with real product-decision weight — flag it back to the user/discuss-phase if the planner wants firmer footing before writing tasks that add component-level "Access restricted" gating beyond nav-hiding.

## Open Questions (RESOLVED)

1. **Should the Legacy Checkup banner be dismissible, and if so per-session or persistent?** — **RESOLVED:** session-only dismiss, per this section's own recommendation. Implemented in plan `08-03` Task 2 (local component state, no new Firestore field).
   - What we know: D-10 says owner-only visibility; CONTEXT.md explicitly defers exact dismiss behavior to Claude's discretion ("default to a reasonable, non-intrusive dismiss behavior").
   - What's unclear: Whether dismissal should persist across sessions (would need a new Firestore field like `legacyCheckupDismissedAt` on the `users` doc) or reset each session (simplest — local component state only, no backend write).
   - Recommendation: Default to session-only dismiss (local `useState`, resets on reload/new session) to avoid a new Firestore write path for a "yearly reminder" — a banner that reappears on next login is acceptable and simpler. If the user wants "dismiss for 30 days" style persistence, that requires a `lastDismissedAt` field on the `users` doc (already has a `settings` map per `initializeUserDoc` — could nest there) and is a bigger scope increase the planner should surface as a discretionary call, not assume.

2. **Should component-level "Access restricted" gating be added alongside nav-hiding (Pitfall 3 / A2)?** — **RESOLVED:** yes, add it. Implemented via the new `AccessRestricted` component in plans `08-03` (Dashboard/TransactionList) and `08-05` (Bills/Portfolio).
   - What we know: D-05 only locks nav hiding; D-01/D-02 established dependents CAN view transactional data by default and no additional DB-level lockdown is needed for that baseline case.
   - What's unclear: Whether the *restricted* case (owner has explicitly toggled a page off for a specific dependent) should be enforced beyond nav-hiding, given a dependent could still navigate directly to a hidden page's URL.
   - Recommendation: Add lightweight component-level gating (cheap, reuses existing `isReadOnly` conditional-render idiom) as defense-in-depth. This is a component-level UI change only — no Firestore rules changes needed for the restricted pages themselves, since D-01/D-02 already established the underlying data access model doesn't need DB-level lockout.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| Firebase CLI (`firebase` command) | Deploying updated `firestore.rules` | ✗ (not found on PATH in this session) [VERIFIED: `command -v firebase` returned nothing] | — | Deploy rules manually via Firebase Console (Firestore > Rules tab, paste updated rules), or install `firebase-tools` (`npm install -g firebase-tools`) before shipping this phase |
| Firebase project/emulator for rules testing | Verifying the new field-scoped update rule works as intended | ✗ (no `firebase.json` emulators block, no `firebase-tools` devDependency) | — | Manual UAT only: log in as owner, toggle a permission, confirm write succeeds; log in as dependent, confirm nav updates and (if implemented) restricted page shows the "Access restricted" state. No automated rules-unit-test coverage exists or is being added this phase |
| Node.js / npm (for `react-scripts test`) | Running any new Jest/RTL component tests | ✓ [VERIFIED: `node --version` = v24.18.0, `npm --version` = 11.16.0] | Node 24.18.0 | — |

**Missing dependencies with no fallback:**
- None — both gaps above have documented manual fallbacks.

**Missing dependencies with fallback:**
- Firebase CLI (manual console deploy) and rules emulator testing (manual UAT) — both acceptable fallbacks for a phase of this size, but the planner should include an explicit manual-verification task for the `firestore.rules` change since it cannot be automatically tested in this environment.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest + React Testing Library, via Create React App's `react-scripts test` [VERIFIED: package.json scripts + `@testing-library/react` ^16.3.2, `@testing-library/jest-dom` ^6.9.1] |
| Config file | none — CRA built-in Jest config (no `jest.config.js` in repo) |
| Quick run command | `npm test -- --watchAll=false --testPathPattern=<file>` |
| Full suite command | `CI=true npm test -- --watchAll=false` |
| Existing coverage | `src/App.test.js` — a single stale CRA boilerplate test ("renders learn react link") that does not reflect this app's actual UI and will currently fail if run (no "learn react" text exists in `App.js`). Treat as Wave 0 cleanup, not a baseline to build on |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|---------------------|--------------|
| D-03/D-05 | Dependent with `permissions.bills=false` does not see Bills in Sidebar/BottomNav | unit (RTL, mocked AuthContext) | `npm test -- --watchAll=false --testPathPattern=Sidebar` | ❌ Wave 0 |
| D-03/D-05 | Dependent with `permissions.transactions=false` does not see TransactionList section on Dashboard | unit (RTL, mocked AuthContext + VaultContext) | `npm test -- --watchAll=false --testPathPattern=Dashboard` | ❌ Wave 0 |
| D-04 | New connection defaults to all-`true` permissions (no `permissions` field on doc) | unit (pure function test on the merge-default logic in AuthContext) | `npm test -- --watchAll=false --testPathPattern=AuthContext` | ❌ Wave 0 |
| D-06 | Owner can toggle a permission and it persists (write path) | manual UAT (requires live Firestore; no emulator configured) | — manual only — | n/a |
| Pitfall 2 (rules) | Owner can update `permissions`; owner cannot update `status`; dependent can update `status`; dependent cannot update `permissions` | manual UAT via Firebase Console rules playground, or manual live-app test | — manual only — | n/a |
| D-08/D-09/D-10 | Banner shows on Dashboard+Vault when stale AND owner; hidden when fresh OR dependent | unit (RTL, mocked VaultContext with controlled `updatedAt` timestamps) | `npm test -- --watchAll=false --testPathPattern=LegacyCheckup` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** targeted `npm test -- --watchAll=false --testPathPattern=<changed-file>`
- **Per wave merge:** `CI=true npm test -- --watchAll=false` (full suite)
- **Phase gate:** Full suite green before `/gsd-verify-work`, plus the manual UAT items above (Firestore rules cannot be automated in this environment — see Environment Availability)

### Wave 0 Gaps
- [ ] No existing test file for `Sidebar.js`, `BottomNav.js`, `Dashboard.js`, `AuthContext.js`, or any new banner component — all new test files needed
- [ ] No mock/fixture helpers for `AuthContext`/`VaultContext` exist in the repo yet (no `test-utils.js` or similar) — first task of this kind should establish a minimal provider-mocking pattern (e.g., wrap RTL `render` with mock context providers) since none exists
- [ ] `src/App.test.js` is stale boilerplate and will fail as-is — recommend either fixing or removing it in Wave 0 so `CI=true npm test` is a meaningful gate
- [ ] No firestore.rules unit-test harness (`@firebase/rules-unit-testing`) is installed — automated rules testing is out of scope for this phase; rely on manual UAT per Environment Availability

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|----------------|---------|-------------------|
| V4 Access Control | yes | Firestore Security Rules — field-scoped `diff().affectedKeys().hasOnly([...])` pattern (see Pitfall 2 / Code Examples) to prevent the owner-permission-write path from also granting owner write to `status`/`dependentEmail`, and to prevent the dependent's existing `status`-update path from being (ab)used to also write `permissions` (self-granting access) |
| V5 Input Validation | yes | `permissions` map values must be validated as booleans client-side before write (e.g., `Boolean(checked)`); consider also constraining allowed keys server-side via rules (`request.resource.data.permissions.keys().hasOnly(['dashboard','bills','portfolio','transactions'])`) to prevent a compromised/malicious owner client from writing arbitrary extra keys that a future feature might misinterpret |
| V2 Authentication | no | Not touched by this phase — uses existing Firebase Auth session |
| V3 Session Management | no | Not touched — `activeUid`/`switchProfile` impersonation flow already shipped in Phase 7 |
| V6 Cryptography | no | No new secrets/crypto surface introduced |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|----------------------|
| Dependent self-escalates permissions by crafting a client-side write to `connectionRequests.permissions` (bypassing the FamilyAccessList UI entirely, e.g. via browser devtools/direct SDK call) | Elevation of Privilege | Firestore rules must enforce that only `isOwner(resource.data.ownerId)` can write the `permissions` field — the dependent's own update grant must be scoped to `hasOnly(['status', 'updatedAt'])` only (see Pitfall 2 rule) |
| Direct URL navigation bypasses UI-only nav-hiding to reach a "restricted" page's data (data itself is still readable per existing broad `isFamilyMember` rules on `transactions`/`accounts`/etc.) | Information Disclosure | See Open Question 2 / Pitfall 3 — recommend component-level "Access restricted" gating in addition to nav-hiding, since the underlying Firestore collections are not being re-scoped this phase (consistent with D-01/D-02) |
| Stale/missing `permissions` field on pre-Phase-8 connection docs causes an `undefined` permission check to evaluate falsy, silently hiding pages for existing dependents who should retain full access per D-04 | Tampering (unintended) / availability regression | The `{ ...DEFAULT_PERMISSIONS, ...doc.permissions }` merge pattern (Pattern 1) is required, not optional — a naive `doc.permissions?.dashboard` check without the default-merge would silently break existing connections |

## Sources

### Primary (HIGH confidence)
- Direct codebase inspection: `src/context/AuthContext.js`, `src/context/VaultContext.js`, `src/components/features/Vault/FamilyAccessList.js`, `src/components/layout/Sidebar.js`, `src/components/layout/BottomNav.js`, `src/components/layout/AppLayout.js`, `src/components/layout/AuthGuard.js`, `src/pages/Dashboard.js`, `src/pages/Vault.js`, `src/pages/Portfolio.js`, `src/pages/Bills.js`, `src/App.js`, `firestore.rules`, `firebase.json`, `package.json`
- [Control access to specific fields | Firestore - Firebase](https://firebase.google.com/docs/firestore/security/rules-fields) — official docs for `diff().affectedKeys().hasOnly()` field-scoped rules pattern used in Pitfall 2 / Code Examples

### Secondary (MEDIUM confidence)
- None used — all findings this session were either direct codebase verification (HIGH) or official Firebase docs (HIGH/CITED)

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new libraries, all existing usage directly verified by reading source files
- Architecture: HIGH — permission-flow diagram and file touch-points derived directly from reading `AuthContext.js`, `VaultContext.js`, `Sidebar.js`, `BottomNav.js`, `Dashboard.js`, and `firestore.rules`
- Pitfalls: HIGH — all five pitfalls (Transactions-isn't-a-page, owner-can't-write-connectionRequests, nav-hiding-isn't-access-control, BottomNav-has-no-useAuth, Timestamp-vs-Date) were confirmed by direct code/rules inspection, not inference

**Research date:** 2026-07-11
**Valid until:** 2026-08-11 (30 days — stable internal codebase, no fast-moving external dependency)
