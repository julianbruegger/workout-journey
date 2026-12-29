# Breach Press progress

Branch `night/breach-press`. Local clock UTC.

## Current
- Active lesson rules at package 0 start (2026-12-29 21:38 UTC): none.
- Package 1 started 2026-12-29 21:42 UTC. Active lesson rules: none.
- Package 2 started 2026-12-29 21:46 UTC. Active lesson rules: none.
- Package 3 started 2026-12-29 21:53 UTC. Active lesson rules: none.
- Package 4 started 2026-12-29 22:00 UTC. Active lesson rules: none.
- Package 5 started 2026-12-29 22:08 UTC. Active lesson rules: none.

## Done
- Merged the overnight plan.
- Package 0. Audited the existing game and captured both views at both sizes. See [audit](AUDIT.md).
- Package 1. Added the calendar, ledger, incident rules and five-profile simulation. Equipment effects are due in package 6.

- Package 2. Added a playable Night watch loop with four Mail Gateway scenarios.

- Package 3. Added local profile saves, carryover of station repair counts, synthetic demo, leave and authenticated reads of local imports.

- Package 4. Completed the six-room catalog, three staged stories and unmarked export.

- Package 5. Rendered, inspected and corrected the [sprite sheet](sprites.png) before use. Added the lift, room states, weather, 60 radio lines and 12 events.

## Next
- Package 6. Add equipment, achievements and career ranks, prove reachability and rerun G3 with effects.

## Blocked
- None.

## Last gates
- Package 5 production build, both type checks, 16 focused Node and 21 Chromium tests passed, including G6 at 390 × 844 and 1440 × 900, G4 scenarios and the nine legacy station tests. No skips.
- Package 4 G5 passed (24 routine, three major, 66 variants). Build, type checks, 15 focused Node and six browser tests passed. Independent blind review is due in package 7.
- Package 3 production build, type checks, 230 Node tests including G4 scan and route, four G4 browser checks, two G7 comparisons, two privacy browser checks passed. Only synthetic data used.
- Package 2 production build, type checks, all nine previous SOC browser checks, three Night watch checks and both G7 comparisons passed. Desktop G7 needed a single-worker rerun.
- Package 1 type check, G2 (12 tests, no skips) and G3 (all five profiles, 500 seeds each) passed.
- Baseline build, type check and 306 Node tests passed. G7 passed both frozen-clock comparisons alongside all nine existing SOC browser tests. No combined gate run yet.
