# Breach Press decisions

## Compatibility

A radio visit begins when the player enters Night watch. A separate profile counter advances the crew’s story without changing incident generation, reward state or the ledger. On a browser that denies storage, the game cannot retain the radio position. The building uses real buttons over a cutaway so room names and the number of open reports stay accessible.

Training continues in the most recently worked room. Picking from all rooms by total fix count would break the four-case Mail Gateway rotation. Scheduled incidents still use the affected location. Variant counts advance on first reading to avoid cycling unseen evidence when colleagues close a report.

- Keep the existing station cases available on the same page. Their saved IDs, patch progress, repeatable practice and eight-credit opening are covered by existing tests. The management shift needs a separate balance because changing the value of earlier actions would rewrite old progress. Make entry visible from the existing room and remember the player's choice.
- Keep the Journey session and demo storage read-only. The server's recap keys are scoped to a session and change after sign-in. A timestamp is also insufficient to identify an edited workout. The new import needs a stable opaque key confined to SOC, with no raw identifiers, tokens or exercise details in the game save.
- Use the machine's UTC clock for the overnight deadline. Player days use the player's local calendar. Use fixed dates and synthetic data only inside tests.

## Verification environment

Playwright owns the production server for each run and refuses to reuse a listener on port 3000. The server starts in a temporary directory with a fresh database, the built assets, migrations and Hevy disabled. Prefer the installed Chromium on this Linux host. A different browser or fonts may change pixels.

## Rules and simulation

Equipment never changes incident prices, response grades, workout credit or escalation timing. Tools add a small health bonus under specific conditions. The case printer awards points only for future best responses, calculated from its place in the ledger. A latched recovery flag records reaching 80 after a comeback so a later dip cannot remove the pin.

- Treat the calendar day as a local date ordinal, independent of how many hours it contained. Close yesterday before processing today's workout. A closed day with an open case incurs damage before escalation. A full queue defers promised consequences but discards excess random arrivals.
- Each major stage costs 80. A wrong choice costs a quarter of the displayed price, including half credits. Require the whole price before any attempt so the disabled state cannot disclose the result. A best response earns five health, an acceptable response earns none. Colleagues' weekly repairs also earn five each. Without this last effect, the weakest rolling four-week peak for weekly players was 47 in G3.
- G3 uses 500 deterministic seeds per profile over 364 days, with independent random choices on every attempt, including retries. Simulated players visit daily except during the 90-day break. They work on affordable majors first, then the highest affordable severity. They buy the cheapest missing item after reserving 140 credits. This models regular play and does not guarantee the same outcome if the player visits only after training.
- For weekly players, measure the median of player medians and the minimum across all rolling 28-day peaks of daily median health. For twice-weekly players use the average across all player-days and median ownership at week 26. For three workouts use median completion week, counting incomplete sets as infinite. Compare mean earned credits before spending for six versus three. The returning group trains three times per week before and after the break, with a 21-day recovery window starting on day 180.

## Connection and migration

The first successful Night watch connection in this browser defines the award boundary. Pre-existing summaries contribute to career totals and the rolling median. A stable, purpose-specific server-generated code handles edits across sessions. [Storage and privacy](../architecture.md#night-watch) describe the local data boundary and limits. Legacy saves count toward the training record without converting their absolute-weight credit system. The demo makes separate synthetic deposits and cannot fund a linked game.
