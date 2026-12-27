# Journey engine

## Built

[`simulate`](../src/game/engine.ts) runs the [route](gameplay.md) for all four vehicles and 16 obstacles. It accepts normalized workouts, one vehicle's choices keyed by obstacle kilometre, the vehicle, an optional replay time and an optional map of detour times keyed by obstacle kilometre. Times are milliseconds on the same clock as the workouts. Workouts use nonnegative leg and other volume in kg and eligible working set counts by muscle.

The result separates main-route position, banked distance, outstanding detour, leg fuel and recent sets. It includes the current stop, upcoming obstacle, event log, eight-day inactivity flag and arrival flag. During a stop, `next` points to the blocked obstacle. During a detour, it points past the bypassed obstacle.

`Journey.stops` records the obstacle kilometre and first blocked timestamp once per stop. This includes immediate bypasses. A clear track creates no entry. The [route comparison](route-comparison.md) uses these entries to distinguish a wait that later succeeded from a crossing that never needed a decision.

`readiness` calculates the crossing cost, eligible sets and shortages for the current vehicle. The engine, Journey, workout preview and [obstacle details](obstacle-info.md) use the same calculation. Only the simulation spends fuel or advances the clock. A preview for a later day runs the simulation for that day first so expired sets drop out.

`workoutCount` counts sessions applied after deduplication and time filtering, including any finishing workout. `arrivedAt` is the exact arrival timestamp or `null` while travelling. Zero is a valid timestamp. `detourTravelKm` counts all detour distance paid, including partial progress. Total distance travelled is `km + detourTravelKm`. The remaining detour cost stays in `detourKm`.

`workoutEffects` holds one result per applied workout, in replay order. Each result records the main-line position (`km`), available distance (`savedKm`) and remaining leg fuel (`legKg`) immediately after that session. A finishing session shows zero available distance even if the journey still records unused volume in `bankedKm`.

When a workout clears a signal with zero main-line and detour travel, `clearedInPlace` holds the obstacle name. The simulation checks only events added during this workout's advance, after any automatic or dated departures. Comparing event times alone could give two workouts with the same timestamp credit for one clearance. This field is computed during simulation and adds nothing to stored workouts.

The [single-workout replay](workout-ride.md) uses this same effect. It reconstructs the starting position at the workout timestamp so any intervening detour deadline and expired sets are already reflected. Choosing the workout by index keeps sessions with equal timestamps separate.

Each workout's `travelKm` includes released savings and any detour payments. The effect's `detourKm` measures the portion paid that session. For example, spending 5 km on the Hauenstein bypass after riding 65 km gives 70 km of travel, a marker at km 65 and 40 km still owed. Waiting instead saves 5 km. A later leg workout that clears the climb records 5 km of travel, 160 m of `ascent` and 48,000 kg of fuel in `spentKg` on the rail bike.

[`jumpToDecision`](../src/game/replayJump.ts) takes the selected vehicle, its choices and detour dates, the full chronological history with one entry per workout and the replay end time. It returns the workout count and exact time of the first unanswered stop, first arrival or end of history, whichever comes first. Choosing **Wait** at a stop allows the next jump to continue through later workouts. If the wait never ends, the jump reaches the end of history with the trip still blocked. The helper reads the history without saving choices.

## Decisions

- The engine has no wall clock or storage dependencies. The default clock freezes at the latest workout for a reproducible demo. Live callers must pass the current timestamp. The last supplied version of a repeated workout ID wins before chronological sorting. Entries without IDs remain distinct.
- Travel is accounted for in equivalent volume until display. One kilometre costs four times the vehicle mass in kg. This preserves sub-metre trips on heavy vehicles. Detours spend travel before advancing the main marker, so landmarks keep their original positions.
- The simulator corrects floating-point noise while adding and spending volume. A result returns to the nearest hundredth of a kilogram only if the difference is within `Number.EPSILON` times the largest magnitude of the two inputs and the result. The input scale matters when two large values cancel at a crossing. This keeps decimal demo payments consistent and preserves finer imported values outside that tiny tolerance. Differences within the tolerance are indistinguishable from arithmetic noise.
- Record movement during each workout's own advance. This keeps tied sessions separate in one replay and uses one extra record per applied workout. Detours triggered between sessions can spend savings and clear climbs before a workout at the same instant. These changes only count toward the trip totals, so summing the session results can understate total travel and ascent.
- An explicit Wait keeps earned travel until requirements are met or the choice changes. Only unanswered stops time out. Deadlines run before workouts stamped at exactly the deadline. Working sets expire at age 14 days. All days span 24 hours, independent of local timezone changes.
- The simulator's optional `next-decision` mode checks for unanswered stops after each workout and dated detour. A later workout could otherwise clear the obstacle before the player sees it. A single simulation from Pilatus identifies the next decision. The interface reuses that result until the source, vehicle or choices change. This avoids simulating every possible prefix. Ordinary history simulation still processes automatic detours. Render a jump with both the returned workout count and time. A detour can reach a new stop before a workout with the same timestamp.
- A dated detour holds the bank until the saved time, including gaps between workouts. This lets a later change of mind preserve earlier crossings and set expiry. It represents a single effective decision per stop, so it cannot reproduce repeated edits. Undated detours apply at the first blocked encounter. A workout that clears the obstacle before the detour cancels its cost. An already blocked obstacle processes its detour before a workout at the same timestamp.
- Freeze the journey at the first Narvik crossing. This keeps the arrival, cumulative volume, workout count, working sets and fuel consistent with the final postcard. If a deadline spends enough banked travel to finish, even a workout at that exact time is outside the trip. Distinct workouts sharing a timestamp retain input order. The simulation includes the entire finishing workout and preserves any unused distance. A caller that needs training totals beyond the finish must use the original history. An edit to an earlier workout can still change the finish on recalculation.

## Verification

All 33 synthetic tests passed with `node --test src/game/engine.test.ts src/game/workoutEffects.test.ts src/game/replayJump.test.ts src/game/precision.test.ts` on Node 24. They cover both Hauenstein branches, partial detour payments, dated choices between workouts, tied timestamps, four vehicle distances, handcar fuel thresholds, chained deadlines, working set expiry, workout edits, inactivity, arrival by workout or detour and a 10,000-workout replay.

The [precision checks](../src/game/precision.test.ts) reproduced a detour that stayed active with 0 m displayed. After the first demo workout takes the bypass, 15,826.8 kg and 8,173.2 kg of rolling volume pay the remaining 40 km in either order. The rail bike rejoins at km 65. A further check preserves a real 0.000001 kg shortfall. A separate comparison with integer hundredths of kilograms matched 8,000 synthetic trips across all vehicles at the exact Hauenstein climb or detour cost and 0.01 kg either side.

The regression suite checks 384 payments across all 16 obstacles and four vehicles. For both a dated choice and an automatic detour, the check starts with 5 km saved, splits the remaining payment across two workouts and tests an exact finish and 0.01 kg on either side. A deficit keeps the bypass open. Exact payment rejoins at the junction. A surplus moves the train towards the next stop. No branch adds ascent.

The [stationary workout tests](../src/game/workoutEffects.test.ts) cover a climb with no rolling power left and a set check cleared by one of two tied workouts. A separate run over 600 synthetic histories compared 14,388 workout effects with independent before and after simulations. Savings agreed within 0.0001 kg of rolling power. All 16 stationary clearances matched, including histories with departures between workouts.

A separate comparison against the previous engine matched all existing journey fields across 2,000 synthetic histories, four vehicles and both replay modes. All 17,280 workout effects matched the changes calculated by replaying up to the start and end of each session.

In the sample tour, waiting at Hauenstein and taking each later offered detour produces decisions at workouts 1, 5, 13 and 52, then arrival at workout 64. A separate comparison across 2,000 synthetic histories on all four vehicles matched the first decision, arrival or end frame from stepping through each workout and recorded detour time.

Raw Hevy set normalization, station coordinates, forecasts and account persistence remain outside this module. Real workout parity and adjustment of difficulty still require separate verification.

## Crossing history

The simulation records main-line advances, cumulative lifted kilograms and the workout or deadline time that moved the marker. A station unlocks on the first crossing at or above its kilometre marker. This keeps the engine independent of map data. Route events use the original crossing time and distinguish cleared, chosen bypass, automatic bypass and final arrival. Only unanswered stops expose an automatic deadline. The crossing test checks that spending later leg power does not rewrite an earlier station total and that skipped time preserves the original deadline.

Every crossing records the number of workouts through that movement. Count an in-progress workout only when it caused the movement. A due detour can move the marker immediately before a workout at the same timestamp. This lets the [timetable](interface.md#your-timetable) subtract the current workout count without attributing the saved distance to that next workout.

The [finish replay](workout-ride.md#watch-your-finish) uses only advances beyond the last obstacle. Each ends at a distinct main-line kilometre. The first workout effect at that endpoint earns the movement if it travelled farther than its detour payment. Otherwise a deadline released saved distance between workouts. This distinction survives even if both advances have the same timestamp. Do not extend this shortcut to earlier sections where one workout can cross several obstacles.
