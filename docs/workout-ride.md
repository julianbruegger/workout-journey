# Replaying one workout

## Built

Open [**Watch last workout**](screenshots/10-workout-replay.png) on Journey or expand a session under **Trip log → Trip workouts** and select **Watch this workout**. The [controls](interface.md#watching-a-workout) compare the scene before and after the lift. A session that reached a station links to its [postcard](postcards.md). This is a private view in the browser. It cannot add a workout, save a decision or change the selected vehicle.

[`workoutRide`](../src/game/workoutRide.ts) takes the chronological workout history, a zero-based session index, the selected vehicle's choices, the vehicle and optional detour times. It expects one normalized entry per workout, oldest first. [Trip log](interface.md) displays the newest row first, so callers must pass the original history index. The function returns `null` for an invalid index or a session after the first arrival in Narvik. A workout with zero movement still has a replay.

The result contains the [journey](engine.md) immediately before and after the session, its workout effect, the events it triggered and the stations it reached in route order. It separates rolling distance earned (`earnedKm`) from savings spent (`releasedKm`). Actual travel (`effect.travelKm`) includes detour payments. The route marker can stay at the same kilometre throughout a payment.

## Decisions

- Run the simulation twice at the selected workout's timestamp, once through the preceding workout and once through the selection. The index separates sessions that share a timestamp. Set expiry and any detour due at that instant already count in the starting position. This costs two passes over the relevant history when opening a replay and avoids storing extra snapshots for every workout.
- Take the new events from the end of the second event list. Include a station only when its kilometre is above the starting position and at or below the ending position. A bypass that moved the train between workouts receives its own credit in the trip totals.
- The engine pools all rolling power. [Journey, Trip log and replay](../src/game/workoutRide.ts) count the portion of this session's travel above the distance earned by this workout as savings used. Subtracting in kg uses the engine's decimal precision. This measures the net draw on saved distance without needing an extra simulation on the main screen. It also excludes unused power at Narvik, where the effect shows zero spendable distance. For example, a rail bike with 200 km saved at the last pass earns 30 km and clears the climb. It travels 80 km, uses 50 km of savings and finishes with 150 km unused.

## Trip highlights

**Built.** [Open the film](screenshots/15-trip-highlights.png) on Journey or Trip log. It shows two to four workouts from the current vehicle in chronological order. Each scene uses the same [before and after comparison](interface.md#watching-trip-highlights) as that workout in the log. An incomplete replay includes only sessions reached so far. Signing out discards the film. There is no film upload or public link.

**Decisions.** The [selector](../src/game/tripHighlights.ts) considers the arrival workout first, then the most ascent, longest ride, most savings spent and most detour travel in a single workout. If there is space, it considers the first ride, largest leg fuel contribution and most recent ride. It keeps the earliest exact tie for a record. When one workout qualifies twice, keep the first label and skip the duplicate. Stop at four distinct sessions. A single standout is available through the normal workout viewer.

Use recorded movement including bypass payments for distance. For savings, subtract the session’s rolling power from the distance it actually travelled. Ignore differences of a micrometre or less. A bypass that pays itself from the bank between sessions can finish a trip. Only a workout whose own effect reaches km 3,600 earns the final chapter. Later entries in Stats have no effect on selection.

The [sample trip](showcase.md#see-the-whole-trip) shows the rule in action.

| Workout | Chapter | Result |
| --- | --- | --- |
| 1 | Longest ride | 65 km travelled to Hauenstein and 5 km saved |
| 2 | Savings at work | 48 t of leg power cleared the pass and released those 5 km |
| 58 | Biggest climb | 350 m climbed on the way to Kiruna |
| 64 | Last stop | 8.33 km travelled to Narvik with 56.67 km to spare |

## Watch your finish

**Built.** At Narvik, [Watch your finish](screenshots/19-your-finish.png) follows the train from Riksgränsen to the station under the northern lights. [Choose a ride](interface.md#watching-your-finish) to see when it happened and how far it carried the train on those last 80 km. The pass shows the leg power spent, or the extra distance of a chosen or automatic bypass. The final frame shows the arrival date and total distance including all detours. The [sample film](your-finish.mp4) covers 10 km from workout 62, 61.67 km from workout 63 and 8.33 km from workout 64.

**Decisions.** Use the [existing crossing history](engine.md#crossing-history) to connect the last stretch to the sessions that moved the train. A ride can use power from earlier sessions. A timed detour that releases the bank between workouts gets its own **Saved distance** label. Preserve fractional distances for the ride picker even though the slider steps in whole kilometres. A boundary starts the next ride. The 12-second film compresses time by distance, so a short ride can go by quickly. Picking it pauses on its first frame.

Keep the [daylight preview](map.md#preview-the-last-80-km) open to everyone. Reserve the night scenery and trip details for arrival. The player reads a private snapshot and has no export, public link or independent save. The example film uses the fictional tour.

## Verification

The [finish tests](../src/game/finish.test.ts) cover unfinished trips, arrival at time zero, four vehicle costs, the sample ride, detours between workouts, tied timestamps and selection of very short rides. A separate comparison replayed the prefixes of 500 synthetic journeys before and after each workout. All 3,523 movements agreed with the [finish selector](../src/game/finish.ts), including 105 funded between workouts and 1,020 under a kilometre. The [browser checks](../tests/finish.spec.ts) cover selection, arrival dates, focus, accessibility, illustrated playback after graphics loss, unchanged demo data and sign-out.

The [six selection tests](../src/game/tripHighlights.test.ts) check the sample tour, ties, empty sessions, payments between workouts, a trip completed by a timed detour, short replays and freight. A separate audit reconstructed 12,997 workout effects on 300 synthetic histories across the four vehicles. All 1,199 selected clips matched the corresponding individual replay and their chapter criteria. Of the 300 trips, 137 reached Narvik.

The [film tests](../tests/tripHighlights.spec.ts) cover all four sample chapters, automated playback, a switch to reduced motion, a paused replay and a linked history changing during playback. The open film retains the earlier sessions until closed. Reopening shows the new result. Signing out closes the film. Both player suites and the route comparison passed 54 checks across Chromium, Firefox and WebKit after adding arrow key navigation and the next station.

The [browser tests](../tests/workoutReplay.spec.ts) passed seven scenarios in Chromium, Firefox and WebKit. They cover the 320 × 568 layout and accessibility, linked session changes, an older page of the log, a stationary muscle check, first arrival, detours with graphics disabled and changes to motion settings. After one missed WebKit opening, the seeded tests now wait for the initial landscape and fonts before scrolling to the button. The [screenshot script](../scripts/showcase.mjs) checks the signal, 160 m ascent, 48 t spent and 5 km released in the phone view.

The [six replay tests](../src/game/workoutRide.test.ts) passed alongside the other game tests (`node --test src/game/*.test.ts`). TypeScript passed. Tests cover tied sessions, the 14-day set window, inactivity, clearing an obstacle in place, saved distance, detour deadlines, partial payments, overshoot and a small freight movement.

A separate check across 400 synthetic histories and all four vehicles matched 5,519 session effects to the full simulation. It included 759 workouts with detour payments and 384 finishing workouts. All 6,481 entries outside the trip returned no replay. Selecting the final workout in a 10,000-session history also returned the correct counts. This checks calculation on normalized inputs. Real import parity and device performance still need verification.
