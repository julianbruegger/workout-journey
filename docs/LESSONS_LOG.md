# Lessons log

Newest entry first. Never delete entries.

## L-036 Verify the transition before measuring the next control
- Date, commit: 2026-12-30, Journey browser checks
- Trigger: The application workflow missed Lucerne and found two scenes after closing a workout replay.
- What went wrong: Station 0 was already selected. The test could read Lucerne’s position before the map scrolled. Restored keyboard focus could precede removal of the replay scene.
- Cause (proven or suspected): Proven timing windows in the packaged app. Lucerne moved from y=392 to y=60 on the next frame. Two scenes remained at focus return and only one after dialog removal. The hosted tap coordinates are unknown.
- Fix: Assert the manual selection, visible station note and removed replay dialog before continuing.
- Check: `tests/terrain.spec.ts` and `tests/workoutReplay.spec.ts`.
- Seen: 1

## L-035 Keep browser failures visible on the check
- Date, commit: 2026-12-30, Playwright reporting
- Trigger: GitHub’s application check failed and the cloud environment denied downloads of the job logs.
- What went wrong: The check showed only an exit code for the browser step.
- Cause (proven or suspected): Proven. The progress reporter writes assertions to the log without attaching them to the check. The download returned HTTP 403.
- Fix: Enable Playwright’s GitHub reporter alongside the progress log in Actions.
- Check: `playwright.config.ts` in the application workflow. A synthetic failure emitted its test name, location and assertion.
- Seen: 1

## L-034 Check the packaged app as its runtime user
- Date, commit: 2026-12-30, container startup fix
- Trigger: The local container failed to start despite a successful build and passing tests outside Docker.
- What went wrong: Node could not read the application manifest. The first local install also lacked the environment’s proxy CA.
- Cause (proven or suspected): Proven. The checkout’s 0077 umask left copied files at mode 0600, owned by root in the image. The server runs as node.
- Fix: Keep root ownership and grant the node group read and traversal permissions in the image. Mount the local proxy CA only during the test build’s npm installs.
- Check: `Dockerfile` checks access after switching to node. The packaged app also passed phone, desktop and `scripts/rehearse-recovery.mjs` tests.
- Seen: 1

## L-033 Retire open shifts after save erasure
- Date, commit: 2026-12-30, 499416c
- Trigger: A second browser tab recreated a Night watch save after explicit erasure.
- What went wrong: The storage event treated a missing save as a new shift. Focusing the tab persisted that shift again.
- Cause (proven or suspected): Proven with two tabs. The deleted key was absent immediately after confirmation and returned on focus.
- Fix: Exit to Station cases on removal and when a refresh discovers the previously loaded key is gone.
- Check: `scripts/soc/import.spec.ts` checks two open tabs with a comparison, refocus, reload and the case where focus precedes notification.
- Seen: 1

## L-032 Separate station startup from cross-tab delivery
- Date, commit: 2026-12-30, d7e6f34
- Trigger: G1 lost a previously green station check and several other existing browser checks on the final combined run.
- What went wrong: The second tab never showed its initial eight credits within five seconds. The check did not reach the cross-tab update or blocked-storage assertion.
- Cause (proven or suspected): Suspected slow page readiness. Other controls also missed deadlines, but this does not establish a common cause or exclude a regression.
- Fix: No fix verified before cutoff. Keep the deadlines and identify the exact failing assertion in the handoff.
- Check: `tests/soc.spec.ts:237` and the complete existing suite in `scripts/soc/verify.mjs`.
- Seen: 1

## L-031 Use the civil date for the selected bar
- Date, commit: 2026-12-30, 4d180fb
- Trigger: Scoped lint rejected the unused dayKey import.
- What went wrong: The selected date had only a short, visible label.
- Cause (proven or suspected): Proven. The new view formatted the date but omitted the planned machine-readable value.
- Fix: Add a time element with the local calendar date corresponding to the selection.
- Check: The strict watch lint in `scripts/soc/verify.mjs` rejects unused imports.
- Seen: 1

## L-030 Check the verification record after a runtime restart
- Date, commit: 2026-12-30, 8459414
- Trigger: The shell session disconnected after the existing suite began. The command could not be resumed.
- What went wrong: The last test on disk was number 173 of 196 and the result was incomplete.
- Cause (proven or suspected): Proven host interruption. The cloud runtime switched to starting and came back with a new uptime. The cause of that restart is unknown.
- Fix: Check the working tree and remaining processes, preserve the partial logs and run the whole verification again on the same commit.
- Check: `scripts/soc/done.mjs` rejects incomplete verification at HEAD.
- Seen: 1

## L-029 Keep evidence counters on the monitor
- Date, commit: 2026-12-30, 8459414
- Trigger: P3 R06-F1. The first two-column layout still put the log amount below its label.
- What went wrong: A debit wrapped left while a credit remained on the right. The first layout change pushed both amounts into the wrong column.
- Cause (proven or suspected): Proven. The evidence counter added a generated first child to every log entry. The browser reported a third grid item and a 29.7 px offset between the debit and its description.
- Fix: Scope the evidence counter to the investigation. Reserve a separate amount column and let only descriptions wrap.
- Check: `scripts/soc/play.spec.ts` checks four widths, including the narrowest two-column desk.
- Seen: 1

## L-028 Check the selected terrain and synced distance independently
- Date, commit: 2026-12-30, 3654ed0, d7e6f34
- Trigger: The terrain selection and linked film checks timed out in the sixth combined run. Both failed again in round 8, with zero visible terrain pins instead of 21 and a timeout in the linked film.
- What went wrong: The selected map obstacle and the new 170 km distance each missed a five-second deadline.
- Cause (proven or suspected): Suspected browser timing. The terrain passed separately. The linked film missed the distance again in both smaller test groups.
- Fix: Keep Journey untouched and retain the deadlines. Mark linked highlights blocked after three failures.
- Check: `tests/terrain.spec.ts` and `tests/tripHighlights.spec.ts` stay in the full browser suite. The same checks were retained in round 8, with no separate retries.
- Seen: 2

## L-027 Measure a whole tour under the available CPU quota
- Date, commit: 2026-12-30, 114b748, 3654ed0, 8459414, d7e6f34
- Trigger: The 90-second tour check timed out in round 5. The full tour timed out with four CPUs in round 6. The tour failed during the interrupted round. It passed in 50.7 s in the restored run. In round 8 a five-second predicate failed during the tour.
- What went wrong: A single worker still missed the existing deadline for visiting all landscapes.
- Cause (proven or suspected): Suspected software rendering contention. The host exposes five CPUs but grants four CPUs of time per period.
- Fix: The same test with four CPUs passed in isolation. Keep the original deadline and report the combined run separately. Restore the default CPU set after slower overall execution.
- Check: `tests/replay.spec.ts` still runs as part of G1.
- Seen: 4

## L-026 Check the broadcast index before asserting dialogue
- Date, commit: 2026-12-30, 114b748
- Trigger: The new radio test expected the cake three broadcasts too early.
- What went wrong: The 13th broadcast after twelve demo days featured a duck.
- Cause (proven or suspected): Proven. The authored conversation has the duck at index 12 and cake at 15.
- Fix: Check the sequence against the script and both fixed dialogue milestones through reload and three further day skips.
- Check: `scripts/soc/play.spec.ts` checks 16 distinct broadcasts in order.
- Seen: 1

## L-025 Distinguish a late account assertion from an account failure
- Date, commit: 2026-12-30, 53f146f, 114b748, 3654ed0, 8459414, d7e6f34
- Trigger: The G1 mock HTTPS journey exceeded 60 seconds in round 4 after three passing runs. It hit the same deadline during the second tab interaction in round 5. The sign-out check hit the limit again in round 6. The restored host also timed out during the account check in round 7. In round 8 the first imported stop still showed the initial heading at ten seconds.
- What went wrong: The deadline expired while checking the alert count during sign-out. The test had no time to observe the value.
- Cause (proven or suspected): Suspected slow browser execution. The unchanged test passed alone in 41.9 seconds.
- Fix: Retain the deadline and synthetic provider. Keep the combined run failed until every test passes together. Stop individual retries under rule 8.
- Check: `tests/hevy-flow.spec.ts` remains in the full browser group. Report that heading failure separately from the prior overall timeouts.
- Seen: 5

## L-024 Distinguish survivors from new arrivals in queue tests
- Date, commit: 2026-12-30, 53f146f
- Trigger: The new 14-day regression assumed every report on the next day came from routine arrivals.
- What went wrong: Seed 1 retained a report whose original cause was absence.
- Cause (proven or suspected): Proven. The retained report keeps its ID and cause when its severity changes.
- Fix: Match the retained set exactly by ID and check new IDs against both the scheduled count and the expected cause.
- Check: `src/game/watch.test.ts` checks the next day with and without the survivor.
- Seen: 1

## L-023 Check deferred work after the crew clears a queue
- Date, commit: 2026-12-30, 53f146f
- Trigger: P2 R03-F1
- What went wrong: After a long break, one day turned a clear desk into up to five old reports. The briefing described them as new.
- Cause (proven or suspected): Proven. Overdue spread waited behind the five open slots, outside the comeback cleanup. Resetting the survivor also allowed a second spread.
- Fix: Have the team close overdue work too, keep future follow-ups scheduled, remember prior spread and distinguish pending work from new reports.
- Check: `src/game/watch.test.ts` exercises 2,000 returns. `scripts/soc/watch.spec.ts` checks the pending message after reload.
- Seen: 1

## L-022 Start public downloads while checking the session
- Date, commit: 2026-12-30, 080f57a, 8459414
- Trigger: G8 missed the three-second entry target after two green combined runs. Entry time exceeded three seconds during the run interrupted by the host disconnect.
- What went wrong: The median cold entry took 3.100 seconds with fourfold CPU slowdown.
- Cause (proven or suspected): Tracing confirmed a sequence of account check, station files, then watch files and a later canvas paint. The reason for the run-to-run variation is unproven.
- Fix: Start SOC downloads during the account check, load Night watch early for players entering that room and paint the first frame at layout. Keep account and save selection behind the existing session check. The same production bundle then passed on the restored machine at 1.592 s and 2.092 s. No browser thresholds or deadlines changed.
- Check: `scripts/soc/speed.spec.ts` still uses five cold runs. `scripts/soc/import.spec.ts` delays the account response. `scripts/soc/narvik.spec.ts` verifies that Journey fetches neither game bundle.
- Seen: 2

## L-021 Explain the rolling workout limit at payment
- Date, commit: 2026-12-30, 1217370 and 53f146f and 114b748
- Trigger: P2 R02-F2, P2 R03-F2, P2 R04-F1
- What went wrong: A drop from 140 to 40 credits could look like a penalty for training with lighter weights. An increased repair price on a comeback likewise lacked an explanation. A player reading a report could miss the full explanation.
- Cause (proven or suspected): Proven. The message contained only the amount, and the log mentioned only the daily limit. The message treated the change to Medium as an ordinary escalation. The payment notice was above the visible button.
- Fix: State the four full rewards in seven days and the day when another full reward becomes available. Explain reduced rewards in the log. Explain the comeback rule on payment. Bring the briefing into view while keeping the investigation open.
- Check: `src/game/watchHandover.test.ts` follows the first eight deposits. `scripts/soc/play.spec.ts` verifies the fifth payment and explanation. It checks the explanation for a return both during and after leave. New desktop and phone checks start each deposit with the explanation offscreen.
- Seen: 3

## L-020 Separate leave from workout payments
- Date, commit: 2026-12-30, 1217370
- Trigger: A second distinct workout on a paid day left the room paused.
- What went wrong: A player returning on the same day saw no change after a new workout.
- Cause (proven or suspected): Proven. The daily payment guard ran before the leave check.
- Fix: End leave for an unseen current workout before checking the daily credit limit. Edits and reimports still have no effect.
- Check: `src/game/watchSave.test.ts` verifies the room, ledger, clock and repeat import.
- Seen: 1

## L-019 Validate nested state before advancing the calendar
- Date, commit: 2026-12-30, 1217370
- Trigger: A damaged queue and an invalid major stage passed save validation but threw during sync.
- What went wrong: A calendar change could leave the player with a blank page.
- Cause (proven or suspected): Proven. Validation checked the container but trusted its elements. An array in place of the workout record could also drop matching keys on the next save.
- Fix: Check the queue, stage, reference tables and ledger before use. Keep the original save unchanged on failure.
- Check: `src/game/watchSave.test.ts` checks invalid and valid round trips. `scripts/soc/import.spec.ts` exercises temporary play after a day changes.
- Seen: 1

## L-018 Record the route test deadline separately from pixel comparisons
- Date, commit: 2026-12-30, 707a7bd, 53f146f, 114b748, 3654ed0, d7e6f34
- Trigger: Both original Hauenstein route tests hit the 30-second limit for a third time. The 1366 px route timed out again in round 4. It also timed out in round 5. The same 1366 px route missed the deadline in round 6. The desktop route failed again in round 8.
- What went wrong: The browser did not finish both routes and a trip log visit within the deadline. The same checks passed in round 1 with the same headless shell.
- Cause (proven or suspected): Suspected slow rendering. The desktop timeout occurred after finding the Trip log button. The separate frozen comparisons both passed.
- Fix: Stopped individual retries under rule 8. Both passed in round 3 without changes. Keep the original deadlines and Journey intact. The timeouts may recur. Keep recording combined results without modifying the Journey.
- Check: `tests/journey.spec.ts` runs both widths in every combined verification.
- Seen: 5

## L-017 Keep a control’s description outside its label
- Date, commit: 2026-12-29, 707a7bd. Also 2026-12-30, 4d180fb
- Trigger: Both evidence views failed their previously green accessibility scan after adding the next-day warning. The new CVE plot overrode visible weekdays and failed the same scan.
- What went wrong: The button’s visible text included the warning while its programmatic name omitted it.
- Cause (proven or suspected): Proven. The fixed aria-label overrode the extra visible child text.
- Fix: Place the warning beside the button and reference it with aria-describedby. Use the visible button text as its name. Keep the plot’s count and weekday in the native name. Supply the full date and workout status as additional screen-reader text.
- Check: `scripts/soc/watch.spec.ts` runs Axe at both sizes and `scripts/soc/play.spec.ts` checks the actual description. `scripts/soc/trends.spec.ts` verifies the accessible name and scans the expanded chart.
- Seen: 2

## L-016 Keep action feedback in the viewport
- Date, commit: 2026-12-29, 707a7bd and 2026-12-30, 1217370, 53f146f, 114b748, 3654ed0, d7e6f34
- Trigger: P2 R01-F4, R01-F5 and R02-F1, P3 R03-F3, P2 R04-F1, P3 R05-F1 and R05-F2, P3 R07-F1
- What went wrong: Forced colours hid the selection after Tab. The phone viewport ended just before the action label. After a time skip the changed day and health could both be above the viewport. A quiet floor’s caption was below both viewports. Logging a workout from a report could hide the entire payment message. A short phone clipped purchase terms, and focus skipped over the reason another tab closed a report. The first line of a tall debrief was above the viewport.
- Cause (proven or suspected): Proven. Selection used only colour, and focusing the report positioned the submit action beyond the bottom edge. Skips retained the scroll position beside the bottom controls. Changing floors moved the lift alone. The briefing moved into view only after skips. Three shelf rows left no space for the warning. Tab invalidation focused the returning list. Nearest-edge scrolling preserved the lower edge after the long evidence view disappeared.
- Fix: Show a persistent check mark. On selection, bring the confirmation into view when it fits together with the selected text. A deliberate skip moves focus to the new briefing. Selecting a quiet floor brings its connection into view. For a workout or leave change, reveal a clipped briefing after layout. Use two shelf rows at short heights. When another tab retires a choice, focus the briefing. Start each debrief at the price and verdict.
- Check: `scripts/soc/watch.spec.ts` checks forced colours after Tab and all four touch selections on a 390 × 844 screen. `scripts/soc/play.spec.ts` checks five successive skips at 390 × 844 and 320 × 568. The same test checks the selected floor and caption at both review sizes. A new check logs five workouts while reading a report at both sizes. `scripts/soc/career.spec.ts` checks the price, warning, action and touch sizes at 320 × 568. `scripts/soc/play.spec.ts` checks the second-tab explanation at 390 × 844. `scripts/soc/watch.spec.ts` verifies a tall partial-fix debrief at 320 × 568.
- Seen: 6

## L-015 Explain advancing the demo clock before spending a day
- Date, commit: 2026-12-29, 707a7bd and 2026-12-30, 53f146f
- Trigger: P2 R01-F3 and the related wording in R01-F6, P2 R03-F2
- What went wrong: The second workout advanced time silently. A day's incident damage looked like a penalty for lifting. A return after a long leave also changed the price with no warning.
- Cause (proven or suspected): Proven. The demo reported only the deposit and report count. The displayed price omitted the impending change to Medium.
- Fix: Name the next-day action, the current day and the cause of health loss. Distinguish a single workout in the log. Preview the 14-day rule even while on leave.
- Check: `scripts/soc/play.spec.ts` verifies two deposits with an open report. It also checks the advance notice on leave and after ending it manually.
- Seen: 2

## L-014 Recalculate spending advice after every purchase
- Date, commit: 2026-12-29, 707a7bd and 2026-12-30, 114b748
- Trigger: P1 R01-F1 and P2 R01-F2, P2 R04-F2
- What went wrong: Pip offered a repair at zero balance and implied that all five expensive repairs could be funded at once. In a shared room, the quoted repair could be for a different report.
- Cause (proven or suspected): Proven. The saved announcement included a stale count of individually affordable reports. Priority ignored credit availability. Room names alone did not identify which incident was on the monitor.
- Fix: Keep past changes separate from the current repair advice. Quote the highest-priority affordable price or the smallest shortfall. While reading, quote the selected report. Name the escalated report and identify the desk recommendation when several share a room.
- Check: `src/game/watchHandover.test.ts` covers partial budgets. `scripts/soc/play.spec.ts` spends the entire balance and confirms evidence is still free. It also checks two differently priced reports in one room. `scripts/soc/career.spec.ts` checks the combined price of two reports.
- Seen: 2

## L-013 Match defensive claims to the evidence actually shown
- Date, commit: 2026-12-29, 707a7bd and 2026-12-30, 8459414
- Trigger: P2 C01-F2, C01-F3, C01-F4, C01-F5, C01-F8 and C01-F9. Related details C01-F6, C01-F7 and C01-F10. P3 R06-F2. P3 C03-F1 and two related introductions in the same review. P3 C04-F1.
- What went wrong: Several debriefs implied capabilities, counts, enforcement or causal links beyond the supplied facts. A shared introduction also overstated the outage in one variant. The permission request relied on the summary for its scope. Two other introductions implied a particular delivery status or device count. A debrief put a transfer in two different states.
- Cause (proven or suspected): Proven. The first source audit found gaps even though all blind decisions matched the key. The introduction assumed the broader scope applied to both reports.
- Fix: Align the event counts and effective scope, spell out relevant capabilities and distinguish observed events from inferences. Review technical statements separately from the evidence-only exercise. Keep scope in the evidence when it changes between variants. State the requested scope in the queue and review shared introductions against both sets of evidence. Specify the active job and the measurement time.
- Check: `scripts/soc/content.ts` produces the ungraded claims. `scripts/soc/readiness.mjs` requires current catalog evidence for every variant and checks finding triggers from both reviews. `src/game/watchContent.test.ts` compares the shared introduction with both scopes. The same test file checks delivery, the device count and a comparison of requested and necessary permissions. A transfer-state regression compares the evidence with the debrief.
- Seen: 4

## L-012 Scope technique references to each variant
- Date, commit: 2026-12-29, 707a7bd
- Trigger: P2 C01-F1 and a new check that detected a verified notice missing its benign marker.
- What went wrong: A shared topic-level reference could either omit a technique or assign it to a verified benign event.
- Cause (proven or suspected): Proven. The original structure had a single mapping for two different sets of evidence.
- Fix: Allow an explicit variant mapping, including an empty one. Withhold mappings until after the blind choices.
- Check: `scripts/soc/content.ts` checks benign variants, mail links and the separation of the two exports.
- Seen: 1

## L-011 Verify sources before declaring the content ready
- Date, commit: 2026-12-29, 707a7bd. Also 2026-12-30, 4d180fb
- Trigger: Direct requests for official technique and certificate pages were denied. Three suggested mobile-device documentation paths and a later optional mail reference returned 404. The NVD and CISA web hosts returned 403 to the publication data checks.
- What went wrong: A known publication or product name was insufficient to establish the specific technical claims.
- Cause (proven or suspected): Proven HTTP 403 and 404 responses. The hosts' reasons for denying access are unknown.
- Fix: Use published official structured records or official implementation documentation. Keep unresolved claims open. Use the CVE Program’s official release and verify its digest.
- Check: `scripts/soc/readiness.mjs` requires an independent source verdict for each variant of the current catalog. `scripts/soc/cve-calendar.py` rejects an archive that fails the publisher’s digest.
- Seen: 3

## L-010 A working WebGL context does not guarantee a timely first frame
- Date, commit: 2026-12-29, 0c24952. Also 2026-12-30, 114b748, 3654ed0, 8459414, d7e6f34
- Trigger: G1 missed the same 3D deadline on three attempts. In round 5 both graphics loss tests saw the illustration at the five-second deadline. Both freight races missed the 3D deadline in round 6. The moving freight race missed its deadline a third time in the completed round 7 suite. Round 8 still showed the illustrated track after five seconds on a short screen.
- What went wrong: Beat Berta still displayed the illustrated view when its graphics-loss test required 3D.
- Cause (proven or suspected): Suspected software-rendering latency. The alternate shell supported WebGL 2 but still missed the deadline with one worker.
- Fix: Retain the original assertion and isolate the run to one worker. Beat Berta passed in round 2 without a code change. The deadline remains sensitive to rendering time. The freight race passed alone on four CPUs. Keep Beat Berta blocked under rule 8. The short-screen race hit the same deadline in both focused runs. Stop separate retries.
- Check: `tests/berta.spec.ts` still runs in every `soc:verify`. `tests/race.spec.ts` also checks the 3D view before simulating graphics loss.
- Seen: 5

## L-009 Preserve the browser path in fixture overrides
- Date, commit: 2026-12-29, 0c24952
- Trigger: Three enlarged-text browser launches failed and the official headless shell download was denied.
- What went wrong: The tests looked in an empty default browser cache even though system Chromium was available.
- Cause (proven or suspected): Proven. The fixture replaced the configured launch options, discarding the installed executable path. The download host returned HTTP 403.
- Fix: Forward the configured path in the fixture and keep the original minimum font setting.
- Check: `tests/reflow.spec.ts` verifies the rendered 24 px text and the journey controls.
- Seen: 1

## L-008 Forward every canvas overload in the frame probe
- Date, commit: 2026-12-29, 0c24952
- Trigger: The type check rejected a new measurement wrapper that ran successfully in Chromium.
- What went wrong: The wrapper’s argument tuple required nine parameters even for a three-parameter canvas call.
- Cause (proven or suspected): Proven. TypeScript Parameters picked the last drawImage overload.
- Fix: Use Reflect.apply to forward the variadic call unchanged.
- Check: The support-types phase of `scripts/soc/verify.mjs` checks `scripts/soc/speed.spec.ts`.
- Seen: 1

## L-007 Cache static artwork between character frames
- Date, commit: 2026-12-29, 0c24952 and 2026-12-30, 8459414, d7e6f34
- Trigger: The first production speed measurement returned 41.64 fps. The interrupted round 7 run measured 49.39 fps. Round 8 measured 41.77 fps.
- What went wrong: Stepped character frames repeatedly painted the whole city and desk.
- Cause (proven or suspected): Suspected excessive canvas work. A repeat measurement after caching showed a median of 55.03 fps. The final five runs ranged from 29.18 to 58.68 fps on the same build. The reason for this variation is unconfirmed.
- Fix: Render the city, shelf, lamp and train artwork once per scene. Reuse Pip’s poses and composite the moving train, changing signals and weather. The same build reached 60.00 fps after the host came back and 58.01 fps in the full run. Keep measuring actual paint. The final median still fails. Record the miss without changing the target.
- Check: `scripts/soc/speed.spec.ts` counts painted frames at 4× CPU slowdown. The five-run median and per-run timings remain in the G8 output.
- Seen: 3

## L-006 Verify purchases before testing an equipment bonus
- Date, commit: 2026-12-29, 4c51ff7
- Trigger: Wrong assumption about simulated ownership before the recovery test.
- What went wrong: The test expected 52 health with the rescue kit. The player came back at 50.
- Cause (proven or suspected): Proven. The cheapest-first player owned only items 0–8 at day 180. The kit is item 9.
- Fix: The targeted test saves for the kit first and checks ownership. G3 retains its original purchase order.
- Check: `src/game/watchCareer.test.ts` checks the equipped player. `src/game/watch.test.ts` retains the unequipped return at 50.
- Seen: 1

## L-005 Keep demo report selection local
- Date, commit: 2026-12-29, 476da89
- Trigger: The existing four-report rotation check failed after adding the remaining rooms.
- What went wrong: The fifth practice report switched rooms instead of showing a new variant of the first case.
- Cause (proven or suspected): Proven. Indexing a global catalog by total fixes selected the first case from another room.
- Fix: Select the least-read report from the active room.
- Check: `scripts/soc/watch.spec.ts` plays through the first four investigations and verifies the next evidence.
- Seen: 1

## L-004 Use the installed parser API
- Date, commit: 2026-12-29, 045c5e2
- Trigger: Wrong assumption about the TypeScript tool.
- What went wrong: The source scan could not read the compiler's ScriptTarget.
- Cause (proven or suspected): Proven. The installed TypeScript 7 package default export provides version information, without the previous compiler API.
- Fix: Parse TypeScript and TSX with Vite's existing parseSync export and verify parse results before inspecting calls.
- Check: `scripts/soc/read-only.test.mjs`
- Seen: 1

## L-003 Run frozen Journey comparisons in isolation
- Date, commit: 2026-12-29, 6ef241c and package 7 verification. Also 2026-12-30, d7e6f34
- Trigger: Previously green G7 timed out on desktop in a combined browser run and later on its own. Both sizes timed out during the scene readiness checks in round 8.
- What went wrong: Playwright could not capture the desktop image in five seconds. No pixel comparison completed for that image. Neither comparison reached the pixel assertion in the last run.
- Cause (proven or suspected): Suspected slow WebGL initialization. The first isolated rerun passed but the timeout recurred with only one worker. The interactive controls and fonts can be ready before the 3D scene.
- Fix: Give G7 a dedicated single-worker run. Also require the actual 3D canvas and verify its signal before comparing the unchanged pixels with the same screenshot timeout.
- Check: `scripts/soc/narvik.spec.ts` checks the active 65 km signal with `--workers=1`. Both 30-second deadlines and zero-pixel thresholds remain intact.
- Seen: 3

## L-002 Check the actual width of answer text
- Date, commit: 2026-12-29, 6ef241c
- Trigger: The phone screenshot showed broken answers despite a document with no horizontal overflow.
- What went wrong: The text ran down a 24 px column.
- Cause (proven or suspected): Proven. A station-case selector for a letter badge also matched the entire answer in Night watch.
- Fix: Scope station fieldset styles to the station view and allow answer text to fill the row.
- Check: `scripts/soc/watch.spec.ts` checks the rendered width of every response at both viewports.
- Seen: 1

## L-001 Type the expected location before mutating a major incident
- Date, commit: 2026-12-29, 02cc29d
- Trigger: Type check failed after the new major-stage test passed in Node.
- What went wrong: TypeScript reported TS7022 for the expected target in the stage loop.
- Cause (proven or suspected): Suspected circular inference from the assertion narrowing a property on the same mutable record.
- Fix: Capture the next room as an explicit `Room` before the response.
- Check: `npm run typecheck` covers `src/game/watch.test.ts`.
- Seen: 1

### Entry template

```markdown
## L-001 Short title
- Date, commit:
- Trigger: (gate, review finding, revert, denied command, correction)
- What went wrong:
- Cause (proven or suspected):
- Fix:
- Check: (path of the test or gate, or "none, because ...")
- Seen: 1
```
