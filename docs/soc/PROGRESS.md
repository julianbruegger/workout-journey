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
- Review round 7 started 2026-12-30 04:12 UTC. Active lesson rules: none.
- Gym day and CVE dashboard requested during round 7, 2026-12-30 05:35 UTC. Active lesson rules: none.
- Round 8 combined verification started 2026-12-30 06:05 UTC. Active lesson rules: none.
- Pre-merge investigation started 2026-12-30 21:29 UTC at Julian’s request. Active lesson rules: none.
- Container startup fix started 2026-12-30 21:54 UTC. Active lesson rules: none.
- GitHub browser diagnostics started 2026-12-30 22:10 UTC. Active lesson rules: none.
- Journey test investigation started 2026-12-30 22:19 UTC. Active lesson rules: none.

## Done
- Merged the overnight plan.
- Package 0. Audited the existing game and captured both views at both sizes. See [audit](AUDIT.md).
- Package 1. Added the calendar, ledger, incident rules and five-profile simulation.
- Package 2. Added a playable Night watch loop with four Mail Gateway scenarios.
- Package 3. Added local profile saves, carryover of station repair counts, synthetic demo, leave and authenticated reads of local imports.
- Package 4. Completed the six-room catalog, three staged stories and unmarked export.
- Package 5. Rendered, inspected and corrected the [sprite sheet](sprites.png) before use. Added the lift, room states, weather, 60 radio lines and 12 events.
- Package 6. Added 12 visible upgrades, eight ranks and 20 permanent pins. Rendered, inspected and corrected the equipment sheet before use.
- Package 7. [Rounds 1–4](REVIEWS.md#rounds) corrected repair quotes and visible feedback, explained payments, fixed return queues and improved keyboard use, radio progression and cold entry.
- [Round 5](REVIEWS.md#round-5) qualified at 42/45. Addressed both P3s. Debriefs show rank gains.
- [Round 6](REVIEWS.md#round-6) qualified at 43/45. Addressed both P3s. Shift log amounts line up and shared case summaries now leave scope to the evidence. This completes a pair of independent reviews.
- Added [CVE trends](../architecture.md#gym-days-and-cves) on request. Linked gym days stay local. The sample comparison uses real publication dates and fictional workouts.
- [Round 7](REVIEWS.md#round-7) qualified at 42/45. Both P3 findings addressed. The longer phone debrief opens at the price and verdict. Daily bars share a labelled scale across weeks.
- Pre-merge save fix. Retire other open shifts after erasure, including when a tab regains focus before receiving the storage event.
- The combined pre-merge run passed all eight gates on `499416c`. The [earlier morning report](MORNING_REPORT.md) records the overnight cutoff. See [PR #1](https://github.com/julianbruegger/workout-journey/pull/1) for release checks.
- Fixed runtime file permissions and confirmed the [packaged app](../runtime.md#breach-press-subpage) starts from an owner-only checkout.

## Next
- None.

## Blocked
- Blocked by missing access to RFC 5280 via the RFC Editor and IETF Datatracker. Three attempts returned HTTP 403. Stop those requests. The checker verified certificate dates and names with official OpenSSL documentation and NIST controls. Three candidate vendor documentation paths for mobile device locking were missing. Stop those lookups too.

## Last gates
- GitHub annotations on `35e61a4` identified two timing windows in the existing Journey suite. Both [strengthened tests](DECISIONS.md#verification-environment) passed five times each with two Chromium workers. Type checking and strict lint on the edited tests passed.
- The full `soc:verify` on `2a2858f` passed G1–G8, including all 349 Node and 242 browser tests, with speed medians of 1.387 s and 60 fps. `soc:done` reported `SOC_DONE=YES` at 22:13 UTC.
- GitHub’s browser step failed on `2a2858f` after the image started. Added [check annotations](../runtime.md#verification). Type checking, lint, discovery of the same 196 tests and a synthetic reporter probe passed. See [PR #1](https://github.com/julianbruegger/workout-journey/pull/1) for the latest hosted result.
- Container checks. Portainer Compose validation, runtime permission checks, the isolated health and privacy endpoints, phone and desktop play through the CVE dashboard, save and return to Journey, and recovery across two synthetic volumes all passed. Nine migrations verified.
- Pre-merge `soc:verify` on `499416c` passed G1–G8 together. 349 Node tests, eight import and storage checks, 35 play checks, both exact Journey comparisons and 196 existing Chromium tests passed. No skips. The five-run medians were 1.299 s and 59.34 fps. The earlier browser timeouts and slow frames did not recur. Their cause remains unproven.
- Pre-merge recheck of `90ebaea`. Both exact Journey captures and all nine station tests passed in Chromium. G8 passed at 1.355 s and 60.00 fps. The separate two-tab erasure check failed before the fix. After the fix the production build, types, strict scoped lint, 43 focused Node tests and all eight import and storage browser checks passed.
- Round 8 on `d7e6f34`. G2–G6 passed. Production build, app and support types, lint, 349 Node tests, all five simulation profiles, six import and 35 play checks passed. Inspected the 40 fresh images. G7 timed out at both sizes. G8 failed at 2.657 s and 41.77 fps. G1 failed. The run finished at 07:08 UTC. Of 196 existing browser tests, 173 passed, 23 failed and none were skipped.
- Round 8 G1 failures in `tests/*.spec.ts` by file and line. The original station check at `soc:237` missed the initial eight-credit balance in a second tab before testing any changes. The other eight station checks passed. Journey failures were `finish:99`, `hevy-flow:59`, `journey:21` at 1366 px, `pastRace:92`, `race:26`, `regions:153`, `replay:28,54,108`, `restDay:144`, `sharing:61,140,153,197`, `stats:68`, `terrain:41`, `tripHighlights:130,151`, `vehicleSync:54,88,121` and `workoutReplay:188`. Each missed a test or assertion deadline. The cause is unresolved.
- Round 7 polish. Production build, type checks, scoped lint and all 43 focused Node checks passed. The 14 browser checks covering dashboard, investigations and major stories passed. After fitting the phone links side by side and adding the exact workout reproduction, all 12 investigation and dashboard checks passed. Inspected the revised charts at all three sizes.
- Dashboard. Build, app and test types, scoped lint and 43 focused Node tests passed. In Chromium, 37 of 38 tests passed before repairing the chart labels. Then all five dashboard checks passed including the added download failure check. Inspected all 40 fresh images and the three updated chart captures.
- Round 7 complete rerun on `8459414`. G2–G8 and 345 Node checks passed, including 34 play and import checks, both exact Journey comparisons and medians of 2.092 s and 58.01 fps. G1 failed on the two blocked browser checks, 194 passed. The requested dashboard was added after this run.
- Round 7 on `8459414` was interrupted by a cloud restart during the original browser group. 173/196 finished with 14 failures. G2–G7 and all 345 Node tests passed. G8 missed at 3.220 s and 49.39 fps. On the restored computer, the unchanged speed check passed at 1.592 s and 60.00 fps. A fresh combined run started at 05:11 UTC.
- Round 6 catalog. [Blind check 06](reviews/content-06.md) matched all 66 choices. All 330 statements and 13 ATT&CK labels passed. Build, types, scoped lint, G5, all 39 focused Node checks, all three major stories and the four-width shift log check passed after the final wording change.
- Round 6 polish. The new alignment check detected that evidence counters displaced the debit. After the CSS fix the production build, types, scoped lint, 38 focused Node tests and all 34 import and play checks passed. Inspected four widths. Fresh blind checks 03–05 matched all answers. Check 04 flagged one transfer timeline which passed in check 05. G5, a new transfer check and 38 other Node tests passed after that fix.
- Round 6 on `3654ed0`. All 342 Node tests and G2–G8 passed, including 33 play and import checks, exact Narvik screenshots and speed medians of 2.905 s and 55.36 fps. Two of five loads exceeded three seconds. G1 failed with 189/196 existing browser tests passing. The 1366 px route, mock HTTPS journey, two freight races, tour, terrain and linked highlights timed out. Terrain passed unchanged in isolation. The short-screen race and linked highlights failed both isolated attempts. Inspected all 37 fresh images.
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
