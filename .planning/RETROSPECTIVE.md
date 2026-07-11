# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v0.4 — Legacy & Wealth Management

**Shipped:** 2026-07-11
**Phases:** 3 (6-8) | **Plans:** 6 | **Sessions:** 1 (this session, continuing prior Phase 6/7 work)

### What Was Built
- Vault foundation: life insurance policy tracking, secure legacy notes, Asset Directory estate-value rollup
- Emergency delegated access: in-app family member invites, "Viewing As" impersonation, read-only Vault viewing
- Granular per-page permission system (Dashboard/Bills/Portfolio/Transactions), editable before or after invite acceptance
- Server-side field-scoped Firestore rules closing an Elevation-of-Privilege gap
- Defense-in-depth `AccessRestricted` component closing an Information-Disclosure gap (direct URL navigation bypassing nav-hiding)
- Legacy Checkup yearly staleness reminder banner
- Reusable delete-confirmation modal wired into the one remaining unconfirmed destructive action

### What Worked
- Research phase caught real, non-obvious bugs before planning even started (Transactions-isn't-a-route, owner-can't-write-connectionRequests, Firestore Timestamp-vs-Date, BottomNav missing useAuth) — all five pitfalls it flagged turned out to be real and were addressed in the plans.
- Discuss-phase surfaced a genuine product misunderstanding early: the roadmap's literal "cannot view daily transactional data" wasn't actually what the owner wanted. Catching that before planning avoided building the wrong thing.
- Plan-checker + decision-coverage gate (10/10 CONTEXT.md decisions covered) caught nothing wrong here, but gave real confidence before execution — worth the overhead for a phase touching a real security boundary.
- Reusing existing components (`ConfirmModal`, `Switch`, `Sheet`) instead of building new ones kept the diff small and consistent with the rest of the app.

### What Was Inefficient
- Phase 6 and Phase 7 were built before this session's stricter phase-tracking discipline (no PLAN.md for 7, no VERIFICATION.md for either) — this created real friction at milestone close, needing an explicit override decision instead of a clean verified pass.
- A large chunk of session time went to debugging what looked like a persistent CSS bug across multiple rounds, but was actually a stale service worker serving a cached JS bundle in dev mode. The service worker registered unconditionally with no `NODE_ENV` gate — a classic PWA-in-dev footgun that should have been suspected much earlier (first symptom: "I fixed it but it still shows the old behavior after a hard refresh").
- Two scope additions (pending-invite permission editing, invite-time permission picker) came from live user testing after the phase had already shipped, rather than being caught during discuss-phase. Worth probing harder during discussion: "what happens between invite and accept?" is exactly the kind of state-transition question that's easy to skip.

### Patterns Established
- `src/lib/permissions.js` as the single source of truth for a permission-key vocabulary, imported everywhere rather than retyped — worth replicating for any future multi-consumer enum/vocabulary.
- Firestore field-scoped security rules (`diff().affectedKeys().hasOnly([...])`) as this project's pattern for "different roles write different fields on the same document" — first use in this codebase, now precedented for future multi-role documents.
- `AccessRestricted` as a generic, reusable "you don't have permission to see this" component — precedent for future permission-gated UI.

### Key Lessons
1. When a bug seems to survive every fix across many iterations, suspect a caching layer (service worker, CDN, stale build) before suspecting the code is wrong — especially in a PWA project. A visible build marker proved this in under a minute once tried; should have been the second thing tried, not the fifth.
2. Discuss-phase gray-area coverage should include state-transition questions ("what changes between X and Y state?"), not just steady-state questions — the pending-vs-accepted permission-editing gap would likely have surfaced with a more targeted question.
3. When a project's tracked artifacts (PLAN.md, VERIFICATION.md) are inconsistent across phases because tooling discipline improved partway through a milestone, that inconsistency surfaces painfully at milestone close, not during normal work. Retrofitting verification docs for old phases (or explicitly accepting the gap) earlier would have been cheaper than discovering it at close time.

### Cost Observations
- Sessions: 1 (continuing from prior Phase 6/7 work done outside this session)
- Notable: heavy use of specialized subagents (researcher, ui-researcher/checker, pattern-mapper, planner, plan-checker, executor ×5, verifier) kept the orchestrating context lean despite the phase touching 15+ files and a live security boundary.

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v0.2 | — | 2 | Core finance engine baseline |
| v0.3 | — | 3 | Full app + PWA polish |
| v0.4 | 1 | 3 | First milestone with full discuss→research→plan→execute→verify discipline consistently applied (Phase 8); Phases 6-7 predate it |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v0.4 | 56 (13 suites) | not measured | 0 new npm packages across all of Phase 8 |

### Top Lessons (Verified Across Milestones)

1. Suspect caching (service workers especially, in a PWA) before suspecting code correctness when a fix "doesn't show up."
2. Reusing existing UI primitives instead of building new ones keeps scope tight and stays consistent with the rest of the app.
