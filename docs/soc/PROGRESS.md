# Breach Press progress

Branch `night/breach-press`. Local clock UTC.

## Current
- Active lesson rules at package 0 start (2026-12-29 21:38 UTC): none.
- Package 1 started 2026-12-29 21:42 UTC. Active lesson rules: none.
- Package 2 started 2026-12-29 21:46 UTC. Active lesson rules: none.

## Done
- Merged the overnight plan.
- Package 0. Audited the existing game and captured both views at both sizes. See [audit](AUDIT.md).
- Package 1. Added the calendar, ledger, incident rules and five-profile simulation. Equipment effects are due in package 6.

- Package 2. Night watch is playable in memory with four Mail Gateway scenarios.

## Next
- Package 3. Add saves, migration, read-only workout import and G4 checks.

## Blocked
- None.

## Last gates
- Package 2 production build, type checks, all nine previous SOC browser checks, three Night watch checks and both G7 comparisons passed. Desktop G7 needed a single-worker rerun.
- Package 1 type check, G2 (12 tests, no skips) and G3 (all five profiles, 500 seeds each) passed.
- Baseline build, type check and 306 Node tests passed. G7 passed both frozen-clock comparisons alongside all nine existing SOC browser tests. No combined gate run yet.
