# Phase 7: Emergency Delegated Access - Context

**Gathered:** 2026-06-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Implementing the connection request system for dependents.
- Create `connectionRequests` Firestore collection.
- Build UI for parents to invite a child via email address.
- Build UI for dependents to view and accept pending connection requests upon login.
- Update Firebase Security Rules to allow read-access to linked accounts.
</domain>

<decisions>
## Implementation Decisions

### Invitation Delivery
- **In-App Only**: No external emails will be sent. The child will create an account using the invited email and see the pending request upon login.

### Management UI Location
- **Vault Dashboard**: The management section for family access will be integrated directly into the Vault page (e.g., as a new "Family Access" tab) rather than being hidden in the app settings.

### Status Feedback
- **In-List Status Flag**: A status flag (e.g., "Pending" or "Accepted") will be shown next to the member's name in the Family Access list. This ensures visibility of exactly who has access to the Vault.

### the agent's Discretion
- Exact layout of the Family Access tab.
- Form fields for the in-app invite (likely just email).
- Security rule structure to map `connectionRequests` to Vault read access.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Scope
- `.planning/PROJECT.md` — Project definition and core value proposition.
- `.planning/REQUIREMENTS.md` — Complete active requirements.
- `.planning/ROADMAP.md` — Phase boundaries.

No external specs — requirements fully captured in decisions above.
</canonical_refs>

<code_context>
## Codebase Context

- `src/components/features/Vault/` — Existing vault components that will house the new Family Access tab.
- `src/context/VaultContext.js` — The context that will likely be extended or adapted for read-only delegated viewing in Phase 8, but we will lay groundwork here.
- `firestore.rules` — Where the new security rules for `connectionRequests` will be placed.
</code_context>

<specifics>
## Specific Ideas
- Use a new tab inside the Vault dashboard to manage dependents.
- The invite process relies purely on matching the dependent's registration email with the email in the `connectionRequests` collection.
</specifics>

<deferred>
## Deferred Ideas
None — PRD covers phase scope.
</deferred>

---

*Phase: 07-emergency-delegated-access*
*Context gathered: 2026-06-29 via discussion*
