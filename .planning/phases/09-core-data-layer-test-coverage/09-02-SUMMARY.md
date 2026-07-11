---
phase: 09-core-data-layer-test-coverage
plan: 02
subsystem: testing
tags: [jest, date-math, billing-cycle, unit-tests]
dependency_graph:
  requires: []
  provides: [dateUtils-test-coverage]
  affects: [src/lib/dateUtils.js]
tech_stack:
  added: []
  patterns:
    - "Explicit Date injection instead of jest.useFakeTimers()/jest.setSystemTime() — getBillingCycleRange/getPreviousBillingCycleRange/getYearRange all accept currentDate as an injectable parameter"
key_files:
  created:
    - src/lib/dateUtils.test.js
  modified: []
decisions:
  - "Split the file into two atomic commits matching the plan's two tasks: Task 1 committed the getBillingCycleRange describe block alone (11 tests), Task 2 appended the remaining 3 describe blocks (5 more tests, 16 total)"
  - "getPreviousBillingCycleRange's 1-day-relationship assertion compares calendar date components (year/month/date-1) rather than a raw getTime() 24h-ms diff, since startDate is normalized to 00:00:00.000 and endDate to 23:59:59.999 — the true getTime() delta is 1ms, not 86400000ms"
  - "Start-day-30 'caps to last day of February' case (Task 1 sub-case d) uses currentDate in March (not February, since Feb has no 30th day) with currentDay < startDay so cycleStartMonth resolves to February — mirrors the analogous startDay=29 case, and is the only way that scenario is reachable given the function's logic"
metrics:
  duration: 5m
  completed: 2026-07-11
status: complete
---

# Phase 09 Plan 02: dateUtils.js billing-cycle unit test coverage Summary

Added `src/lib/dateUtils.test.js` with 16 passing tests covering all 4 exported functions in `src/lib/dateUtils.js`, with deepest edge-case coverage on `getBillingCycleRange`'s start-day 29/30/31 capping logic across leap and non-leap years, both directions of year rollover, and time-of-day normalization.

## What Was Built

**Task 1 — `getBillingCycleRange` deep edge-case matrix (11 tests):**
- Start day 29: March-2023 (non-leap) caps to Feb 28; March-2024 (leap) lands exactly on Feb 29 (no cap)
- Start day 30: same-month start on April 30 2024; March-2023/March-2024 both cap to the last day of February (28/29)
- Start day 31: May-2023 caps to April 30; Feb-2023 (non-leap) proves `startDate`=Jan 31 (uncapped) and `endDate` caps to Feb 27; Feb-2024 (leap) proves `endDate` caps to Feb 28
- Year rollover in both directions: startDay=15/January-10-2024 wraps `cycleStartMonth` below 0 into December of the *previous* year (2023); startDay=15/December-20-2023 wraps `cycleEndMonth` past 11 into January of the *next* year (2024)
- Time-of-day: a `currentDate` with a 14:30:00 time component still produces `startDate` at 00:00:00.000 and `endDate` at 23:59:59.999

**Task 2 — `getPreviousBillingCycleRange`, `getYearRange`, `getAllTimeRange` (5 tests):**
- `getPreviousBillingCycleRange`: composition test proving the previous cycle's `endDate` calendar date is exactly one day before the current cycle's `startDate` calendar date; a startDay=31/Feb-2023 case reproducing Task 1's capping scenario through the extra date-arithmetic step, proving composition doesn't break the capping logic
- `getYearRange`: two tests (2024, 2023), both passing an explicit `currentDate` (never relying on the default `new Date()` parameter, per RESEARCH.md's resolved Open Question #2) — asserts Jan 1 00:00:00.000 through Dec 31 23:59:59.999
- `getAllTimeRange`: single fixed-value assertion, `{ startDate: new Date(1970,0,1), endDate: new Date(2100,11,31) }`, no input

No `jest.mock()`, `jest.useFakeTimers()`, or `jest.setSystemTime()` anywhere in the file — every test injects an explicit `Date` directly into the function under test, per RESEARCH.md Pattern 3 (already verified execution-safe in this repo prior to planning).

**Zero production code changes.** `src/lib/dateUtils.js` was read but not modified.

## Verification

```
CI=true npx react-scripts test --watchAll=false src/lib/dateUtils.test.js
Test Suites: 1 passed, 1 total
Tests:       16 passed, 16 total
```

Full suite (this plan + Plan 01's `db.test.js`, same wave):
```
CI=true npm test -- --watchAll=false
Test Suites: 15 passed, 15 total
Tests:       109 passed, 109 total
```

15 total test suites (13 pre-existing + `db.test.js` from Plan 01 + `dateUtils.test.js` from this plan), all green — matches the plan's stated verification target exactly.

## Deviations from Plan

None - plan executed exactly as written. Every lettered case (a)-(k) in Task 1's action block and every required assertion in Task 2 is present; all computed expected values were verified against the real, unmodified `src/lib/dateUtils.js` logic before being written into the test file, and the full suite passed on the first run with no debugging needed.

## Known Stubs

None. This is a pure test-file addition; no UI, no data wiring, nothing that could stub.

## Threat Flags

None. Per the plan's `<threat_model>`, this phase adds test files only — zero new production surface.

## Self-Check: PASSED

- FOUND: src/lib/dateUtils.test.js
- FOUND: d0d9a4c (test(09-02): add getBillingCycleRange deep edge-case matrix)
- FOUND: 9cf94cd (test(09-02): add getPreviousBillingCycleRange, getYearRange, getAllTimeRange coverage)
