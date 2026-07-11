# Phase 8: Dependent Read-Only Views & Polish - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-11
**Phase:** 08-dependent-read-only-views-polish-pending
**Areas discussed:** Transactional data lockout, "Unless explicitly permitted" exception, Dependent's Vault view shape, Legacy Checkup banner

---

## Transactional Data Lockout

| Option | Description | Selected |
|--------|-------------|----------|
| Hide nav entirely | Remove Dashboard/Portfolio/Bills/Transactions links for dependents; redirect deep links to /vault | |
| Block routes only | Keep nav visible, redirect on access attempt with a "not permitted" message | |
| Blur/mask the numbers | Keep pages reachable but obscure dollar amounts | |

**User's choice:** Free text — "dependants may see the transactional data and thats totally fine right? So I dont think we have to hide anything other than the create and edit buttons."
**Notes:** This overrides the literal REQUIREMENTS.md phrasing ("cannot view daily transactional data"). Confirmed as the account owner's actual intent: view access is fine, only editing needs blocking. Follow-up confirmed existing `isReadOnly` create/edit hiding is already sufficient — no gaps found.

---

## "Unless Explicitly Permitted" Exception

| Option | Description | Selected |
|--------|-------------|----------|
| No toggle needed | Existing all-or-nothing isReadOnly flag counts as the "explicit permission" (accepting the invite) | |
| Yes, build a granular toggle | Add per-category/per-page visibility controls | ✓ |

**User's choice:** "I like the second option building a granular toggle per page. In that case if the user dont have read access for any page, then we need to hide that menu"
**Notes:** Reverses the initial recommendation. Follow-up questions locked default state and management UI location.

| Option | Description | Selected |
|--------|-------------|----------|
| Full access by default | New connections start with all pages visible; owner restricts afterward | ✓ |
| Vault-only by default | New connections start locked to Vault only | |

**User's choice:** Full access by default

| Option | Description | Selected |
|--------|-------------|----------|
| Inline on Family Access list | Expand each dependent's row in FamilyAccessList.js with per-page toggles | ✓ |
| Dedicated permissions modal | Separate dialog/sheet for managing permissions | |

**User's choice:** Inline on Family Access list

---

## Dependent's Vault View Shape

| Option | Description | Selected |
|--------|-------------|----------|
| Keep the existing tabs | Reuse Vault.js tabbed layout minus Family Access tab | ✓ |
| Build a distinct summary page | New simplified aggregated view for dependents | |

**User's choice:** Keep the existing tabs
**Notes:** No new UI work required for this roadmap bullet — already satisfied by Phase 6/7 work.

---

## Legacy Checkup Banner

| Option | Description | Selected |
|--------|-------------|----------|
| 12 months since last update | Compare most recent updatedAt across policies/notes to now() | ✓ |
| Fixed calendar date | Show once a year on a fixed date | |
| You decide | Planner picks a sensible threshold | |

**User's choice:** 12 months since last update

| Option | Description | Selected |
|--------|-------------|----------|
| Vault page, dismissible per session | Owner-only, top of Vault.js, reappears each session | |
| Dashboard, persistent until resolved | Main Dashboard, no dismiss option | |
| Both Dashboard and Vault | Subtle reminder on Dashboard + detailed banner on Vault | ✓ |

**User's choice:** Both Dashboard and Vault — "only for the owner itself. We dont have to show it for the dependents right?"
**Notes:** Confirmed owner-only visibility; dependents (isReadOnly users) must never see this banner.

---

## Claude's Discretion

- Firestore schema shape for storing per-dependent per-page permissions.
- Exact copy/wording of the Legacy Checkup banner.
- Exact dismiss behavior of the Legacy Checkup banner (not explicitly locked — default to a reasonable non-intrusive behavior).

## Deferred Ideas

None — discussion stayed within phase scope.
