# Phase 8: Dependent Read-Only Views & Polish - Context

**Gathered:** 2026-07-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Finalize the dependent's viewing experience and add long-term retention tools:
- Confirm/polish the read-only Vault view for dependents (Insurance, Notes, Asset Directory).
- Add granular per-page view permissions for dependent access to Dashboard, Bills, Portfolio, and Transactions, with nav items hidden for pages a dependent can't see.
- Implement a "Legacy Checkup" reminder banner for the account owner to review stale Vault info yearly.

</domain>

<decisions>
## Implementation Decisions

### Transactional Data Access
- **D-01:** Dependents in read-only mode MAY view Dashboard, Bills, Portfolio, and Transactions data. Only create/edit actions are blocked. This supersedes REQUIREMENTS.md's literal "cannot view daily transactional data" wording — the account owner confirmed viewing is fine, only editing is not.
- **D-02:** Existing `isReadOnly` handling (hides Add/Edit entry points across Dashboard.js, Bills.js, Portfolio.js, TransactionList.js, and the Vault components) already covers all known edit surfaces. No additional lockdown of create/edit actions is needed in Phase 8.

### Granular Per-Page Permissions
- **D-03:** Build a granular, per-page view-permission toggle for each dependent connection, covering Dashboard, Bills, Portfolio, and Transactions (Vault stays always visible — that's the core purpose of the connection).
- **D-04:** Default for a new connection is **full access** (all pages visible) — matches current behavior. The owner restricts specific pages afterward; this is not an opt-in model.
- **D-05:** When a dependent lacks view permission for a page, hide that page's entry in both `Sidebar.js` and `BottomNav.js` for that dependent's session.
- **D-06:** The owner manages these per-page toggles inline in `FamilyAccessList.js` (Vault → Family Access tab) — expand each dependent's row to show per-page checkboxes/switches. No separate modal.

### Dependent's Vault View
- **D-07:** Reuse the existing tabbed `Vault.js` layout (Life Insurance, Legacy Notes, Asset Directory) as the dependent's read-only Vault view — it already renders correctly for `isReadOnly` users (only the "Family Access" tab is hidden). No new dedicated summary page.

### Legacy Checkup Banner
- **D-08:** Trigger: show the banner when it has been ≥ 12 months since the most recent `updatedAt` across all policies and notes in `VaultContext`.
- **D-09:** Placement: show on **both** the Dashboard and the Vault page.
- **D-10:** Visibility: **owner-only** — never shown to dependents (`isReadOnly` users must not see it).

### Claude's Discretion
- Exact Firestore schema for storing per-dependent per-page permissions (e.g., a `permissions` map on the `connectionRequests`/family-access document).
- Exact copy/wording and dismiss behavior of the Legacy Checkup banner (not discussed in depth — user confirmed placement and owner-only visibility, no explicit dismiss requirement was set).
- Whether the banner is dismissible per-session or persistent — default to a reasonable, non-intrusive dismiss behavior since this wasn't explicitly locked.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Scope
- `.planning/PROJECT.md` — Project definition and core value proposition.
- `.planning/REQUIREMENTS.md` — Complete active requirements (note: D-01 supersedes the literal "cannot view daily transactional data" phrasing there).
- `.planning/ROADMAP.md` — Phase boundaries (Phase 8 bullets).

### Prior Phase Context
- `.planning/phases/07-emergency-delegated-access/07-CONTEXT.md` — Family Access tab location, in-app-only invitations, connection status flags.
- `.planning/phases/07-emergency-delegated-access/07-SUMMARY.md` — What Phase 7 actually shipped (isReadOnly enforcement, Firestore rules, access logging).
- `.planning/phases/06-vault-foundation/06-PLAN.md` and `06-SUMMARY.md` — Vault UI/schema (VaultContext, AssetDirectory dynamically combining FinanceContext + VaultContext).

No external specs/ADRs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/context/AuthContext.js` — `isReadOnly = !!activeUid && activeUid !== currentUser?.uid` (line ~131) and `activeUid`/`switchProfile` already drive the dependent-viewing flow. Per-page permission checks should extend this context.
- `src/components/features/Vault/FamilyAccessList.js` — Existing Family Access management UI; per-page permission toggles get added here (D-06).
- `src/pages/Vault.js` — Already conditionally renders the "Family Access" tab based on `isReadOnly`; same pattern applies to any new Vault-side gating.

### Established Patterns
- `isReadOnly` is consumed directly in each page (`Dashboard.js`, `Bills.js`, `Portfolio.js`, `TransactionList.js`, `Vault.js`) to conditionally hide `{!isReadOnly && (...)}` edit/add UI blocks. New per-page visibility checks should follow the same "read flag from AuthContext, conditionally render" pattern rather than introducing a new state layer.
- `src/components/layout/Sidebar.js` and `src/components/layout/BottomNav.js` both hardcode the same nav item list (Dashboard, Portfolio, Bills, Vault) with no current permission filtering — both need the new per-page permission filter applied identically.
- `VaultContext.js` already stamps `createdAt`/`updatedAt` via `serverTimestamp()` on policies and notes — the Legacy Checkup staleness check (D-08) can read these directly, no schema change needed.

### Integration Points
- Per-page permissions need a home in Firestore — most likely alongside the existing `connectionRequests` collection (referenced in `07-CONTEXT.md`) rather than a new collection, since that's already the source of truth for a dependent's access to a given owner.
- Nav filtering (D-05) touches both `Sidebar.js` and `BottomNav.js` — must stay in sync with whatever permission-check hook/helper is introduced.

</code_context>

<specifics>
## Specific Ideas

- Per-page permission toggles should look/feel like an expandable row per dependent inside the existing Family Access list, not a separate screen.
- "Hide the menu" for a page the dependent can't see means removing it from both the sidebar and bottom nav — not just blocking the route.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 08-dependent-read-only-views-polish-pending*
*Context gathered: 2026-07-11 via discussion*
