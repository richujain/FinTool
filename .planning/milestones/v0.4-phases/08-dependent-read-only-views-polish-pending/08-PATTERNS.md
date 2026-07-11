# Phase 8: Dependent Read-Only Views & Polish - Pattern Map

**Mapped:** 2026-07-11
**Files analyzed:** 9
**Analogs found:** 9 / 9 (all modify-in-place existing files except one new component)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|--------------------|------|-----------|-----------------|----------------|
| `src/context/AuthContext.js` (add `permissions` derivation) | provider/context | CRUD (derived read) | itself — extends existing `isReadOnly` derivation (lines 130-131) | exact (self-extension) |
| `src/context/VaultContext.js` (add `updatePermissions` action) | provider/context | CRUD (write) | itself — extends existing `inviteDependent`/`removeDependent` actions (lines 102-117) | exact (self-extension) |
| `src/components/features/Vault/FamilyAccessList.js` (expandable permission row) | component | CRUD (toggle UI + write) | itself — extends existing member `Card` (lines 82-109) + `Switch` pattern from `src/pages/Bills.js` (lines 378-388) | exact (self-extension) + component reuse |
| `src/components/layout/Sidebar.js` (nav filter) | component/provider consumer | request-response (conditional render) | itself — extends existing `NAV_ITEMS.map` (lines 8-15, 41-57) | exact (self-extension) |
| `src/components/layout/BottomNav.js` (nav filter + new `useAuth` wiring) | component | request-response (conditional render) | `src/components/layout/Sidebar.js` (has the `useAuth` + `NAV_ITEMS` pattern BottomNav lacks) | role-match (cross-file, since BottomNav has no auth wiring yet) |
| `src/components/features/LegacyCheckupBanner.js` (NEW) | component | transform (derived staleness check) + request-response (render) | "Upcoming Bills" banner block in `src/pages/Dashboard.js` (lines 244-259) | exact (visual/structural clone) |
| `src/pages/Dashboard.js` (gate TransactionList, render banner) | route/page | request-response (conditional render) | itself — extends existing `{!isReadOnly && (...)}` idiom (line 185) and banner-stack pattern (lines 222-259) | exact (self-extension) |
| `src/pages/Vault.js` (render banner) | route/page | request-response (conditional render) | itself — extends existing `!isReadOnly` tab-gating idiom (lines 20-23) | exact (self-extension) |
| `firestore.rules` (`connectionRequests` field-scoped update rule) | config | CRUD (access control) | itself — extends existing `connectionRequests` match block (lines 101-107) | exact (self-extension) |

## Pattern Assignments

### `src/context/AuthContext.js` (provider, derived-read)

**Analog:** itself, lines 130-146 (existing `isReadOnly`/`value` derivation)

**Imports pattern** (lines 1-14): no new imports needed — `doc`, `collection`, `query`, `where`, `onSnapshot` already imported from `firebase/firestore`.

**Core derivation pattern** (lines 130-146, to extend):
```javascript
const currentActiveUid = activeUid || currentUser?.uid;
const isReadOnly = !!activeUid && activeUid !== currentUser?.uid;

const value = {
  currentUser,
  login, register, googleSignIn, logout,
  updateUserProfile, updateUserPassword, deleteUserAccount,
  activeUid: currentActiveUid,
  isReadOnly,
  availableProfiles,
  switchProfile
};
```
Add a `permissions` derivation right after `isReadOnly` (per RESEARCH.md Pattern 1), sourced from the already-live `availableProfiles` state (populated via the existing `onSnapshot` listener at lines 98-110 — no new listener needed):
```javascript
const DEFAULT_PERMISSIONS = { dashboard: true, bills: true, portfolio: true, transactions: true };
const activeConnection = isReadOnly
  ? availableProfiles.find(p => p.ownerId === activeUid)
  : null;
const permissions = { ...DEFAULT_PERMISSIONS, ...(activeConnection?.permissions || {}) };
```
Then add `permissions` to the exported `value` object (same flat-object-spread style already used for `isReadOnly`/`availableProfiles`).

**Error handling:** none needed — pure derived value, no async/await, mirrors `isReadOnly`'s zero-error-handling style exactly.

---

### `src/context/VaultContext.js` (provider, CRUD write action)

**Analog:** itself, lines 102-117 (`inviteDependent`/`removeDependent` — same "Family Access Actions" section)

**Imports pattern** (lines 1-4): `updateDoc`, `doc`, `serverTimestamp` already imported from `firebase/firestore` — no new imports.

**Core CRUD write pattern** (lines 114-117, to extend directly below `removeDependent`):
```javascript
const removeDependent = async (email) => {
  const inviteId = `${user.uid}_${email}`;
  return await deleteDoc(doc(db, 'connectionRequests', inviteId));
};
```
New action to add, following the exact same `doc(db, 'connectionRequests', id)` + `updateDoc` shape already used elsewhere in this file (e.g. `updatePolicy`, lines 67-73):
```javascript
const updatePermissions = async (connectionId, permsPatch) => {
  const connRef = doc(db, 'connectionRequests', connectionId);
  return await updateDoc(connRef, {
    permissions: permsPatch,
    updatedAt: serverTimestamp()
  });
};
```
Add `updatePermissions` to the exported `value` object (lines 119-132), alongside `inviteDependent`/`removeDependent`.

**Error handling:** none — this file has zero try/catch anywhere; all actions are bare `async` functions returning the Firestore promise directly, callers handle errors (matches `ToastContext` error-surfacing pattern noted in UI-SPEC).

---

### `src/components/features/Vault/FamilyAccessList.js` (component, expandable permission toggles — D-06)

**Analog:** itself (member `Card` block, lines 81-110) + `Switch` toggle pattern from `src/pages/Bills.js` (lines 378-388)

**Imports pattern** (lines 1-9, to extend):
```javascript
import React, { useState } from 'react';
import { useVault } from '../../../context/VaultContext';
import { useAuth } from '../../../context/AuthContext';
import { Card, CardContent } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../../ui/sheet';
import { Users, Plus, Trash2, Mail, Clock, CheckCircle2 } from 'lucide-react';
```
Add: `import { Switch } from '../../ui/switch';`, `ChevronDown`/`ChevronUp` to the lucide-react import, and `motion, AnimatePresence` from `framer-motion` (already used elsewhere in the app, e.g. `Bills.js` line 15) for the expand/collapse animation per UI-SPEC.

**Auth/guard pattern** (lines 13, 36, 102 — existing `!isReadOnly` gate reused verbatim):
```javascript
const { isReadOnly } = useAuth();
...
{!isReadOnly && (
  <Button variant="ghost" size="icon" onClick={...}>
    <Trash2 size={16} className="text-red-500" />
  </Button>
)}
```
The new chevron disclosure button follows this exact same `!isReadOnly` guard, additionally scoped to `member.status === 'accepted'` per UI-SPEC.

**Toggle UI pattern** (from `src/pages/Bills.js` lines 378-388 — copy this shape for each of the 4 permission rows):
```javascript
<Switch
  id="auto-log"
  checked={formData.autoLogTransaction}
  onCheckedChange={(val) => setFormData({...formData, autoLogTransaction: val})}
/>
```
Adapted for permissions (auto-saves on flip, per UI-SPEC "no Save button" contract):
```javascript
<Switch
  checked={permissions[key]}
  onCheckedChange={(checked) => updatePermissions(member.id, { ...currentPerms, [key]: checked })}
/>
```

**Core CRUD pattern:** call `updatePermissions` from `useVault()` (new action added above) inside `onCheckedChange`.

**Error handling:** none in this file currently (no try/catch anywhere) — if adding error surfacing for a failed permission write, follow `ToastContext` usage pattern referenced in UI-SPEC (`useToast()` imported the way `Bills.js` line 14 does: `import { useToast } from '../context/ToastContext';`).

---

### `src/components/layout/Sidebar.js` (component, nav filtering — D-05)

**Analog:** itself, lines 8-15 (`NAV_ITEMS` array) + lines 41-57 (`.map` render)

**Imports pattern** (lines 1-6): already imports `useAuth` — just destructure additional fields:
```javascript
const { logout, currentUser, activeUid, switchProfile, availableProfiles } = useAuth();
```
Extend to: `const { logout, currentUser, activeUid, switchProfile, availableProfiles, isReadOnly, permissions } = useAuth();`

**Core filter pattern** (lines 8-15 + 41-57, to extend):
```javascript
const NAV_ITEMS = [
  { name: 'Dashboard', icon: Home, href: '/dashboard' },
  { name: 'Portfolio', icon: Briefcase, href: '/portfolio' },
  { name: 'Reports', icon: FileText, href: '/reports' },
  { name: 'Bills', icon: Calendar, href: '/bills' },
  { name: 'Vault', icon: Shield, href: '/vault' },
  { name: 'Settings', icon: Settings, href: '/settings' },
];
```
Add `permissionKey` per RESEARCH.md Pattern 2, then filter before `.map`:
```javascript
const visibleNavItems = NAV_ITEMS.filter(
  item => !isReadOnly || !item.permissionKey || permissions[item.permissionKey]
);
```
Replace `NAV_ITEMS.map(...)` (line 42) with `visibleNavItems.map(...)` — rest of the render block (lines 43-56) is unchanged.

---

### `src/components/layout/BottomNav.js` (component, nav filtering — D-05, needs new auth wiring)

**Analog:** `src/components/layout/Sidebar.js` (has the `useAuth` + filtered-`NAV_ITEMS` pattern this file currently lacks entirely)

**Imports pattern** (lines 1-5, current — missing `useAuth`):
```javascript
import React from 'react';
import { Home, PieChart, Briefcase, FileText, Settings, Moon, Sun, Calendar, Shield } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';
```
Must add: `import { useAuth } from '../../context/AuthContext';` (confirmed absent — RESEARCH.md Pitfall 4).

**Core filter pattern:** identical shape to Sidebar.js above —
```javascript
const { isReadOnly, permissions } = useAuth();
const visibleNavItems = NAV_ITEMS.filter(
  item => !isReadOnly || !item.permissionKey || permissions[item.permissionKey]
);
```
Apply the same `permissionKey` additions to this file's separate `NAV_ITEMS` array (lines 7-13 — duplicated list, must stay in sync with Sidebar's per RESEARCH.md code_context) and swap `NAV_ITEMS.map` (line 21) for `visibleNavItems.map`.

---

### `src/components/features/LegacyCheckupBanner.js` (NEW component, D-08/D-09/D-10)

**Analog:** "Upcoming Bills" banner block, `src/pages/Dashboard.js` lines 244-259 (exact structural/visual clone per UI-SPEC)

**Imports pattern** (to construct, based on Dashboard.js lines 1-20 + Bills.js Switch/motion usage):
```javascript
import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ChevronRight, X } from 'lucide-react';
import { differenceInMonths } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import { useVault } from '../../context/VaultContext';
```

**Core banner pattern** (source: `Dashboard.js` lines 244-259, clone exactly per UI-SPEC "Component Specifications #2"):
```jsx
<div className="mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
  <div className="flex items-center space-x-3">
    <div className="p-2 bg-yellow-100 dark:bg-yellow-900/50 text-yellow-600 dark:text-yellow-500 rounded-full">
      <CalendarClock size={20} />
    </div>
    <div>
      <h3 className="font-semibold text-yellow-800 dark:text-yellow-500">Time for a Legacy Checkup</h3>
      <p className="text-sm text-yellow-700 dark:text-yellow-600/80">Your Vault hasn't been updated in over a year. Review your policies and notes to keep them accurate.</p>
    </div>
  </div>
  <Link to="/vault" className="flex items-center text-sm font-medium text-yellow-700 dark:text-yellow-500 hover:text-yellow-800 dark:hover:text-yellow-400 bg-white/50 dark:bg-black/20 px-4 py-2 rounded-lg transition-colors">
    Review Vault <ChevronRight size={16} className="ml-1" />
  </Link>
</div>
```

**Staleness computation pattern** (source: RESEARCH.md Pattern 3, built from `VaultContext.js` policies/legacyNotes state, lines 15-16, 32-41):
```javascript
function getLatestVaultUpdate(policies, legacyNotes) {
  const all = [...policies, ...legacyNotes];
  if (all.length === 0) return null;
  return all.reduce((latest, item) => {
    const ts = item.updatedAt?.toDate ? item.updatedAt.toDate() : null;
    if (!ts) return latest;
    return !latest || ts > latest ? ts : latest;
  }, null);
}
```

**Visibility guard pattern** (source: `Dashboard.js` line 185 `{!isReadOnly && (...)}` idiom, and `Vault.js` line 21 `if (!isReadOnly)`):
```javascript
const { isReadOnly } = useAuth();
const { policies, legacyNotes } = useVault();
const latestUpdate = getLatestVaultUpdate(policies, legacyNotes);
const showLegacyCheckup = !isReadOnly && latestUpdate && differenceInMonths(new Date(), latestUpdate) >= 12;
if (!showLegacyCheckup) return null;
```

**Dismiss pattern (session-only, local state):** plain `useState(false)` + `X` icon-button, no Firestore write — no existing analog for dismiss-state in this codebase (first such banner); implement as local component state per UI-SPEC "discretionary, session-only".

---

### `src/pages/Dashboard.js` (page, gate TransactionList + render banner)

**Analog:** itself — existing `{!isReadOnly && (...)}` idiom (line 185) for gating, and banner-stack render order (lines 222-259)

**Imports pattern** (lines 1-20, to extend): add `import LegacyCheckupBanner from '../components/features/LegacyCheckupBanner';` and `import { Lock } from 'lucide-react';` (for "Access Restricted" empty state, if adding component-level gating per RESEARCH.md Pitfall 3/Open Question 2).

**Auth/permission gate pattern** (line 30, extend destructure):
```javascript
const { currentUser, isReadOnly } = useAuth();
```
→
```javascript
const { currentUser, isReadOnly, permissions } = useAuth();
```

**TransactionList gating pattern** (RESEARCH.md Pitfall 1 — line 334, replace with conditional render using the same `{!isReadOnly && (...)}` idiom already at line 185, but gated on `permissions.transactions` instead):
```jsx
{/* current: */}
<TransactionList transactionsOverride={listTransactions} />

{/* new: */}
{(!isReadOnly || permissions.transactions) ? (
  <TransactionList transactionsOverride={listTransactions} />
) : (
  <Card className="bg-slate-50/50 dark:bg-slate-800/50 border-dashed">
    <CardContent className="flex flex-col items-center justify-center py-10 text-center">
      <Lock className="text-slate-400 mb-2" size={32} />
      <p className="text-slate-700 dark:text-slate-200 text-base font-semibold mb-1">Access Restricted</p>
      <p className="text-slate-500 dark:text-slate-400 text-sm font-medium max-w-xs">
        The account owner hasn't shared this page with you. Ask them to update your access in Family Access.
      </p>
    </CardContent>
  </Card>
)}
```
(`Card`/`CardContent` need importing from `../components/ui/card` if not already present in this file — confirmed not currently imported in Dashboard.js.)

**Banner placement pattern** (lines 222-259 — insert `<LegacyCheckupBanner />` after "Pending Invites" block, before "Upcoming Reminders Widget", per UI-SPEC placement instruction):
```jsx
{/* Pending Invites Banner */}
{pendingInvites.map(invite => (...))}

<LegacyCheckupBanner />

{/* Upcoming Reminders Widget */}
{upcomingBills.length > 0 && (...)}
```

---

### `src/pages/Vault.js` (page, render banner)

**Analog:** itself — existing `!isReadOnly` tab-gating idiom (lines 20-23)

**Imports pattern** (lines 1-8, extend): add `import LegacyCheckupBanner from '../components/features/LegacyCheckupBanner';`

**Placement pattern** (per UI-SPEC: "top of page content, above tab list" — insert between the header block, lines 26-36, and the tab-list block, line 38):
```jsx
<div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
  ... {/* existing header, unchanged */}
</div>

<LegacyCheckupBanner />

<div className="flex space-x-1 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl overflow-x-auto">
  ... {/* existing tabs, unchanged */}
</div>
```
`LegacyCheckupBanner` self-guards on `!isReadOnly` internally (per D-10) — no extra wrapper needed here, consistent with how `Vault.js` already self-guards the "Family Access" tab (`if (!isReadOnly) { tabs.push(...) }`, lines 21-23) rather than wrapping at the call site.

---

### `firestore.rules` (config, field-scoped access control — Pitfall 2)

**Analog:** itself, lines 101-107 (existing `connectionRequests` match block — only the `update` rule needs to change)

**Current rule (line 105):**
```javascript
allow update: if request.auth.token.email == resource.data.dependentEmail;
```

**New field-scoped rule** (source: RESEARCH.md Code Examples / Firebase official docs on field-scoped rules):
```javascript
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
`isOwner(uid)` helper already exists at lines 10-13 — no new helper functions needed.

---

## Shared Patterns

### `isReadOnly`/permission-gated conditional render
**Source:** `src/context/AuthContext.js` line 131 (`isReadOnly` derivation), consumed via `{!isReadOnly && (...)}` at `src/pages/Dashboard.js` line 185, `src/components/features/Vault/FamilyAccessList.js` lines 36/102, `src/pages/Vault.js` lines 20-23.
**Apply to:** All files gating UI on read-only/permission state — `Sidebar.js`, `BottomNav.js`, `Dashboard.js`, `FamilyAccessList.js`. New `permissions` object follows the exact same "derive in AuthContext, read via `useAuth()`, conditionally render" idiom — do not introduce a new context.

### Firestore write action shape
**Source:** `src/context/VaultContext.js` lines 58-117 (`addPolicy`, `updatePolicy`, `inviteDependent`, `removeDependent`) — every write is a bare `async` function calling `doc(db, collection, id)` + `updateDoc`/`setDoc`/`addDoc`/`deleteDoc`, stamping `updatedAt: serverTimestamp()` on updates, no try/catch (caller handles errors via `ToastContext`).
**Apply to:** New `updatePermissions` action in `VaultContext.js`.

### `Switch` toggle UI
**Source:** `src/pages/Bills.js` lines 378-388 (`autoLogTransaction` toggle) — `Switch` from `src/components/ui/switch.js`, `checked`/`onCheckedChange` controlled pattern, wrapped in a `p-3 rounded-lg border` row with `Label` + helper `<p className="text-xs text-slate-500">`.
**Apply to:** Per-page permission toggles in `FamilyAccessList.js`.

### Amber banner card
**Source:** `src/pages/Dashboard.js` lines 244-259 ("Upcoming Bills" banner) — `bg-yellow-50`/`border-yellow-200` card, icon-in-circle + heading + body, right-aligned `Link` CTA with `ChevronRight`.
**Apply to:** `LegacyCheckupBanner.js` (new component, clone exactly per UI-SPEC).

### Dashed-border empty-state card
**Source:** `src/components/features/Vault/FamilyAccessList.js` lines 72-78 (no-members empty state) — `Card` with `border-dashed`, `bg-slate-50/50 dark:bg-slate-800/50`, centered icon + message in `CardContent`.
**Apply to:** New "Access Restricted" empty state used in `Dashboard.js` (and optionally `Bills.js`/`Portfolio.js` if component-level gating is added there too).

### Firestore field-scoped update rule (`diff().affectedKeys().hasOnly([...])`)
**Source:** RESEARCH.md Code Examples, official Firebase docs (https://firebase.google.com/docs/firestore/security/rules-fields) — no prior in-repo example of this pattern (all existing `allow update` rules in `firestore.rules` are whole-document owner checks, e.g. lines 34, 42, 50).
**Apply to:** `firestore.rules` `connectionRequests` match block only.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/components/features/LegacyCheckupBanner.js` | component | transform + request-response | Genuinely new file — no prior "staleness banner" component exists; closest precedent is the visually-cloned but functionally-distinct "Upcoming Bills" inline JSX block in `Dashboard.js` (not its own component today) |
| `firestore.rules` field-scoped update rule | config | access-control | No existing field-scoped (`diff().affectedKeys()`) rule anywhere in this `firestore.rules` file — all current `allow update` rules are simple whole-document owner checks; this is the first field-scoped rule in the codebase |

## Metadata

**Analog search scope:** `src/context/`, `src/components/layout/`, `src/components/features/Vault/`, `src/pages/`, `firestore.rules`
**Files scanned:** 9 (all read in full — each under 510 lines, no large-file/offset strategy needed)
**Pattern extraction date:** 2026-07-11
