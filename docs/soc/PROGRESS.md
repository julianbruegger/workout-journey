# Breach Press progress

Branch `night/breach-press`. Local clock UTC.

## Current
- Active lesson rules at package 0 start (2026-12-29 21:38 UTC): none.
- Package 1 started 2026-12-29 21:42 UTC. Active lesson rules: none.
- Package 2 started 2026-12-29 21:46 UTC. Active lesson rules: none.
- Package 3 started 2026-12-29 21:53 UTC. Active lesson rules: none.
- Package 4 started 2026-12-29 22:00 UTC. Active lesson rules: none.
- Package 5 started 2026-12-29 22:08 UTC. Active lesson rules: none.
- Package 6 started 2026-12-29 22:21 UTC. Active lesson rules: none.
- Package 7 and review round 1 started 2026-12-29 22:27 UTC. Active lesson rules: none.
- Review round 2 started 2026-12-29 23:48 UTC. Active lesson rules: none.
- Review round 3 started 2026-12-30 00:31 UTC. Active lesson rules: none.
- Review round 4 started 2026-12-30 01:16 UTC. Active lesson rules: none.
- Review round 5 started 2026-12-30 02:04 UTC. Active lesson rules: none.
- Review round 6 started 2026-12-30 02:59 UTC. Active lesson rules: none.

## Done
- Merged the overnight plan.
- Package 0. Audited the existing game and captured both views at both sizes. See [audit](AUDIT.md).
- Package 1. Added the calendar, ledger, incident rules and five-profile simulation.
- Package 2. Added a playable Night watch loop with four Mail Gateway scenarios.
- Package 3. Added local profile saves, carryover of station repair counts, synthetic demo, leave and authenticated reads of local imports.
- Package 4. Completed the six-room catalog, three staged stories and unmarked export.
- Package 5. Rendered, inspected and corrected the [sprite sheet](sprites.png) before use. Added the lift, room states, weather, 60 radio lines and 12 events.
- Package 6. Added 12 visible upgrades, eight ranks and 20 permanent pins. Rendered, inspected and corrected the equipment sheet before use.
- Package 7. [Round 1](REVIEWS.md#round-1) corrected all six gameplay findings and completed the independent source check. [Round 2](REVIEWS.md#round-2) corrected the skip, pay and pet feedback, improved equipment visibility and protected damaged saves. [Round 3](REVIEWS.md#round-3) improved cold entry and corrected the comeback queue, price notice and lift caption. [Round 4](REVIEWS.md#round-4) corrected payment visibility, monitor prices and purchase focus, and advanced the radio with demo days. [Round 5](REVIEWS.md#round-5) qualified at 42/45. Both P3s were addressed, and debriefs show rank gains.

## Next
- Run the combined gates on the repairs, inspect both viewports, get a fresh independent review, continue polish and write the morning report.

## Blocked
- G1. The 1366 px Hauenstein route, mock HTTPS account journey and Beat Berta 3D startup have each missed their existing deadlines at least three times. All have also passed unchanged. Under rule 8 stop separate retries and retain all original checks in the required combined runs.
- Blocked by missing access to RFC 5280 via the RFC Editor and IETF Datatracker. Three attempts returned HTTP 403. Stop those requests. The checker verified certificate dates and names with official OpenSSL documentation and NIST controls. Three candidate vendor documentation paths for mobile device locking were missing. Stop those lookups too.

## Last gates
- Round 5 polish. Production build, app and support types, scoped lint, 36 focused Node and all 33 watch and import browser checks passed. Inspected the short shelf, tab notice and new debrief.
- Round 5 on `114b748`. G2–G8 passed, including exact Journey comparisons, all 31 watch and import checks and speed medians of 2.479 s and 54.37 fps. All 342 Node tests passed. G1 failed. Of 196 existing Chromium checks, 191 passed. The three blocked checks, the freight race 3D start and the full tour timed out. The latter two passed in isolation with four available CPUs. Inspected all 37 screenshots.
- Round 4 polish. Build, types, scoped lint, 36 Node tests and 30 of 31 focused browser checks passed. The new radio assertion used the wrong broadcast. After correcting that expectation, support types, lint and all four affected browser checks passed.
- Round 4 on `53f146f`. G2–G8 passed together, including exact Journey comparisons and speed medians of 2.223 s and 57.41 fps. All 342 Node tests and 194 of 196 original browser checks passed. G1 failed. The HTTPS mock sign-out timed out at 60 seconds and passed in 41.9 seconds in isolation. The 1366 px route hit its existing deadline again. Inspected all 37 screenshots.
- Round 3 polish. Build, types, scoped lint, 36 focused Node tests, all five G3 profiles and all 26 watch and import browser checks passed. Checked 2,000 returns across 14, 21, 28 and 90 days.
- Round 3 on `1217370`. All 339 Node tests, all 196 existing browser checks, G2–G7 and the frame target passed. Both Hauenstein routes passed without changes. G8 failed at 3.100 s and 55.72 fps, which also failed G1. After overlapping game downloads with the session check, the same five-run G8 passed at 1.859 s and 58.35 fps. One of those five entries took 3.398 s. Build, types, scoped lint, six import checks, both frozen Journey checks, 18 watch and nine station browser checks passed on the repair. Inspected all 37 fresh screenshots. A fresh combined run is still required.
- Round 2 repairs. Types, production build, scoped lint, 32 focused Node tests and all 23 Night watch browser checks passed. No skips.
- Round 2 on `707a7bd`. G2–G8 passed, including the exact G7 pair. G8 medians 2.316 s and 57.68 fps. Beat Berta passed with no changes. G1 failed with both Hauenstein timeouts, 194 of 196 original browser checks and all 334 Node tests passed. Inspected all 37 new play screenshots.
- Round 1 repairs. G5, lint, types, production build, 27 focused Node tests and 26 of 28 browser checks passed. Two accessibility checks flagged the new next-day label. After correcting it, all ten return and investigation checks passed at both sizes.
- G5 passed the revised catalog. The [fresh blind audit](reviews/content-02.md) passed all 66 variants. All 66 choices matched, with 330 statements and 13 technique labels checked.
- Round 1 recheck on `0c24952`. G2 through G8 passed, including exact Journey screenshots and G8 medians of 2.261 s and 57.68 fps. G1 is blocked. The existing suite finished with 195 passing and one failure, Beat Berta. No skips.
- Round 1 repairs. Both G7 images match after verifying scene readiness. A targeted one-worker rerun passed 9 of the 15 remaining tests including reflow. Six legacy tests still timed out. Next attempt uses the Linux headless shell for the existing suite.
- Round 1 first combined run. G1 failed in the existing Chromium suite (181 passed, 12 timeouts and three browser launch failures). G2 to G6 passed. G7 phone passed. Desktop capture timed out before comparing pixels. G8 passed at 2.795 s and 56.35 fps. All 330 Node tests passed. G3 and G5 also passed.
- Package 6 build, type checks, 20 focused Node tests and 14 Chromium tests passed. G3 with equipment passed all five profiles, including completion in week 32 at three workouts per week. One deterministic player also reached all ranks and all pins.
- Package 5 production build, both type checks, 16 focused Node and 21 Chromium tests passed, including G6 at 390 × 844 and 1440 × 900, G4 scenarios and the nine legacy station tests. No skips.
- Package 4 G5 passed (24 routine, three major, 66 variants). Build, type checks, 15 focused Node and six browser tests passed. Independent blind review is due in package 7.
- Package 3 production build, type checks, 230 Node tests including G4 scan and route, four G4 browser checks, two G7 comparisons, two privacy browser checks passed. Only synthetic data used.
- Package 2 production build, type checks, all nine previous SOC browser checks, three Night watch checks and both G7 comparisons passed. Desktop G7 needed a single-worker rerun.
- Package 1 type check, G2 (12 tests, no skips) and G3 (all five profiles, 500 seeds each) passed.
- Baseline build, type check and 306 Node tests passed. G7 passed both frozen-clock comparisons alongside all nine existing SOC browser tests. No combined gate run yet.
