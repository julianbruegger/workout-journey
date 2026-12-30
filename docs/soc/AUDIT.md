# Breach Press audit

## Built at the start of the run

At `506821b`, Hono serves the production app on port 3000. React lazy-loads [Soc](../../src/soc/Soc.tsx) on `/soc`. There is no separate SOC service. The [session check](../../src/main.tsx) supplies the demo clock or the signed-in workout history. No Hevy credential is needed for local play.

The [existing game](../gameplay.md#breach-press) derives credit from current volume, pays up to 12 credits per workout and starts at eight. It has 48 three-choice repairs, six station patches, three free standby slots, sample workouts and a UTC clock. An edited workout can reduce the balance. None of this is an append-only record.

| Keep | Change for the new shift | Add |
| --- | --- | --- |
| Existing URL, title, Journey link, session boundary, lazy loading | Give the new shift its own economy and versioned save | A handover showing time, incoming workouts and affordable responses |
| Pip, Cache, canvas drawing and keyboard interactions | Room reactions, portrait composition, local calendar and capped health loss | Six connected rooms, weather, colleagues and visible equipment |
| Playable patch collection, saved repairs and practice | Distinguish permanent training cases from recurring incidents | Evidence variants, four responses, delayed consequences, three-stage incidents |
| Read-only import and synthetic demo | Deduplicate by workout identity instead of recalculating earnings | Replay-safe ledger, leave, recovery, migration, ranks and achievements |
| Node tests, Playwright and production build | Run the browser checks with a disposable database | Gates, performance measurements, review and morning report |

## Decisions

See [decisions](DECISIONS.md) for compatibility and privacy boundaries. The [plan](BREACH_PRESS_PLAN.md) describes the intended game. [Progress](PROGRESS.md) tracks what has actually passed.

## Verification

The starting checkout built and type-checked with Node 24. All 306 existing Node tests passed with no skips. The [Narvik check](../../scripts/soc/narvik.spec.ts) freezes time, supplies a signed-out fixture, makes the same Hauenstein decision at both sizes, opens Breach Press and returns. It compares the saved trip byte for byte, checks the rendered journey against the baseline and verifies the next leg workout reaches 70 km. No API writes are allowed.

| Viewport | Journey after returning | Existing control room |
| --- | --- | --- |
| 390 × 844 | [Narvik](baseline/narvik-390.png) | [SOC](baseline/soc-390.png) |
| 1440 × 900 | [Narvik](baseline/narvik-1440.png) | [SOC](baseline/soc-1440.png) |

Both sizes were captured and inspected in Linux Chromium 156 with reduced motion. Only the Journey images are comparison targets. Rendering can vary with browser and system fonts. Inspect differences before accepting any new baseline. Real accounts and physical devices were not used.
