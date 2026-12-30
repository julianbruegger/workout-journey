# Breach Press decisions

## Compatibility

A radio visit begins when the player enters Night watch. A separate profile counter advances the crew’s story without changing incident generation, reward state or the ledger. On a browser that denies storage, the game cannot retain the radio position. The building uses real buttons over a cutaway so room names and the number of open reports stay accessible.

Training continues in the most recently worked room. Picking from all rooms by total fix count would break the four-case Mail Gateway rotation. Scheduled incidents still use the affected location. Variant counts advance on first reading to avoid cycling unseen evidence when colleagues close a report.

- Keep the existing station cases available on the same page. Their saved IDs, patch progress, repeatable practice and eight-credit opening are covered by existing tests. The management shift needs a separate balance because changing the value of earlier actions would rewrite old progress. Make entry visible from the existing room and remember the player's choice.
- Keep the Journey session and demo storage read-only. The server's recap keys are scoped to a session and change after sign-in. A timestamp is also insufficient to identify an edited workout. The new import needs a stable opaque key confined to SOC, with no raw identifiers, tokens or exercise details in the game save.
- Use the machine's UTC clock for the overnight deadline. Player days use the player's local calendar. Use fixed dates and synthetic data only inside tests.

## Verification environment

Use the same production bundle for play, screenshots and speed. G8 opens five fresh Chromium contexts. Time starts at navigation, with readiness at a painted control room and enabled report. Count at most one room composite per browser frame for three seconds after a half-second warm-up. Click through to all four choices each time. The two medians are independent. This is a local browser measurement, including local HTTP, without a simulated slow network.

The repository had no lint task. Use Oxlint’s default correctness checks on the full project and deny warnings in the game and its new checks. Preserve unrelated findings for the existing maintainers. A verified build belongs to one commit and one digest of all non-Markdown project files. Interrupted verification invalidates an earlier result. Final sign-off requires verifying a clean commit after all written handoffs.

Playwright owns the production server for each run and refuses to reuse a listener on port 3000. The server starts in a temporary directory with a fresh database, the built assets, migrations and Hevy disabled. Prefer the installed Chromium on this Linux host. A different browser or fonts may change pixels.

Cold entry traces showed that game files waited for the account check and the browser could paint an empty canvas before drawing the room. Start module downloads during that check on `/soc` only and paint the room in a layout effect. Read the mode preference early to avoid sending the second game to station players. The extra download can be unused if the player leaves during sign-in. No game save or private workout request can start until the normal account check returns.

## Rules and simulation

Equipment never changes incident prices, response grades, workout credit or escalation timing. Tools add a small health bonus under specific conditions. The case printer awards points only for future best responses, calculated from its place in the ledger. A latched recovery flag records reaching 80 after a comeback so a later dip cannot remove the pin.

- Treat the calendar day as a local date ordinal, independent of how many hours it contained. Close yesterday before processing today's workout. A closed day with an open case incurs damage before escalation. A full queue defers promised consequences but discards excess random arrivals. On a comeback, the crew also closes deferred reports already due. Otherwise a full queue returns the very next day. Future consequences keep their due date. The one survivor keeps its spread history. Leave pauses duty days while the comeback rule counts calendar days. This can make a Low report more expensive, so describe the next price before the workout.
- The comeback regression compares retained IDs and newly opened IDs separately. Seed 1 kept an absence report after 14 days. The first draft of the test incorrectly expected every open report to have a routine origin. Compare retained reports in full and check both count and cause of arrivals against the calendar.
- Each major stage costs 80. A wrong choice costs a quarter of the displayed price, including half credits. Require the whole price before any attempt so the disabled state cannot disclose the result. A best response earns five health, an acceptable response earns none. Colleagues' weekly repairs also earn five each. Without this last effect, the weakest rolling four-week peak for weekly players was 47 in G3.
- G3 uses 500 deterministic seeds per profile over 364 days, with independent random choices on every attempt, including retries. Simulated players visit daily except during the 90-day break. They work on affordable majors first, then the highest affordable severity. They buy the cheapest missing item after reserving 140 credits. This models regular play and does not guarantee the same outcome if the player visits only after training.
- For weekly players, measure the median of player medians and the minimum across all rolling 28-day peaks of daily median health. For twice-weekly players use the average across all player-days and median ownership at week 26. For three workouts use median completion week, counting incomplete sets as infinite. Compare mean earned credits before spending for six versus three. The returning group trains three times per week before and after the break, with a 21-day recovery window starting on day 180.

The first desktop screenshot timed out even in isolation. The journey is interactive during the illustrated fallback long before the WebGL scene that appears in both baselines. G7 now checks the rendered canvas and its 65 km signal before the same exact screenshot assertion. This adds an assertion, leaving the comparison, screenshot timeout and original baselines intact.

The enlarged-text fixture supplied its own launch options, which discarded the configured Chromium path. The CI browser download returned HTTP 403. The fixture now uses the same optional executable while retaining the original 24 px minimum font and all assertions. Run the existing suite on one worker. Use `SOC_SUITE_CHROMIUM` for an available Linux headless shell just for that suite. The local alternate is Chromium 158.0.8127.0 from the npm distribution of `@sparticuz/chromium` 158.0.1, verified to support WebGL 2. G7 still compares with the baseline browser, Chromium 156. No extra runtime dependency is needed for the app.

## Independent evidence

Grade the independent answers only after the checker records them. Use two exports. The first contains only titles, locations, summaries, clues and unmarked choices. The second groups the explanations, lesson and technique by variant without option letters or grades. A per-variant mapping can clear a topic’s default technique when a report is benign. Only display a mapping after completing the response. The check for mail links exposed a verified revision that lacked a benign marker. The corrected case now explicitly records closure with evidence.

Pip reports past changes separately from current purchasing power. Choose one affordable action by severity and age. If nothing is affordable, quote the smallest shortfall. A shelf purchase changes the advice without replaying the workout. Phone selection scrolls only enough to reveal the confirmation when the selected option will stay visible. This avoids covering evidence with a fixed toolbar.

The public ATT&CK HTML page rejected requests from this environment. The checker can instead read the unmodified entries for the five referenced IDs from the [official MITRE Enterprise STIX data](https://github.com/mitre-attack/attack-stix-data/tree/master/enterprise-attack) and the [NIST SP 800-53 Rev. 5.2.0 controls](https://github.com/usnistgov/oscal-content/tree/main/nist.gov/SP800-53/rev5/json). Keep public source downloads outside the repository. Missing or ambiguous evidence stays open.

## Connection and migration

The first successful Night watch connection in this browser defines the award boundary. Pre-existing summaries contribute to career totals and the rolling median. A stable, purpose-specific server-generated code handles edits across sessions. [Storage and privacy](../architecture.md#night-watch) describe the local data boundary and limits. Legacy saves count toward the training record without converting their absolute-weight credit system. The demo makes separate synthetic deposits and cannot fund a linked game. Treat an unreadable event, stage or ledger entry as a failed load. Salvaging only part of a save could grant duplicate credits or discard progress. Keep the original bytes available for recovery and allow temporary play.
