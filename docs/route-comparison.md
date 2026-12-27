# What if I took the other track?

## Built

[**Compare routes**](screenshots/12-other-track.png) appears on Journey and in Trip log after the first blocked signal. The menu starts at the latest stop. Choose **Your route** or **What if?** to inspect each result on the miniature. The gold track marks the active view. The two tracks show main-line positions until both trains reach Narvik. Then the dates sit side by side. Different workout counts distinguish arrivals on the same date. **Saved** counts available distance at a signal, **Leg power** is fuel still in the tank and **On detours** totals all bypass kilometres already travelled on the selected track.

The [comparison](../src/game/routeComparison.ts) replays the same training on the same vehicle with one decision changed. It returns the original journey, the alternate journey and the first time the vehicle lacked fuel or working sets at the selected obstacle. The [engine](engine.md) records these moments in `Journey.stops`. An obstacle that was clear on arrival offers no comparison, even if an older version of the trip has a saved choice there.

After two or more stops, **Check all stops** tries changing each one separately. The button includes the number of stops. If a single change helps, it selects that stop, shows **What if?** and reports the improvement. Choose another stop and use **Show best switch** to return. If nothing helps, the selection stays put. Only the trip visible when the comparison opened is used, including in a partial replay.

For example, the first demo workout earns the rail bike 70 km. At Hauenstein both paths initially show km 65. After a second workout of 48 t of leg power, the two routes look different.

| At Hauenstein | Wait for leg day | Take the detour immediately |
| --- | ---: | ---: |
| Position on the main line | 70 km | 65 km |
| Leg power left | 0 kg | 48 t |
| Distance spent on the bypass | 0 km | 5 km |
| Bypass still to ride | 0 km | 40 km |

Both have travelled 70 km. The 5 km lead on the main line tells only part of the story. The detour keeps the fuel for a later climb.

On the [full tour](showcase.md#see-the-whole-trip), wait at Hauenstein and take the other three detours. At the finish, choose [**Check all 4 stops**](screenshots/13-best-switch.png). Waiting instead at Dransfeld cuts 50 km and brings arrival forward from workout 64 on day 262 to workout 63 on day 258. Waiting instead at the fir in the Black Forest leaves the bike at km 240. The back sets never reach the threshold in a single 14-day window.

## Decisions

- Take a snapshot in memory when opening the [comparison window](../src/CompareRoutes.tsx). One miniature switches between the two results. This retains the chosen camera without loading two landscapes at once. Side-by-side distance readings keep the other track visible as a reference. No replay controls or saves run in this window.
- Compare positions along the main line while either train is travelling. At a shared arrival, compare workout counts first and then the finishing time. A detour can put you ahead despite spending more distance. A longer wait can preserve savings for a later release.
- Record each first shortfall in the existing advance loop, including a stop followed immediately by a bypass. This costs at most 16 small entries per trip. Keeping stops separate from crossing events preserves the moment the train first had to wait, even if another workout got it moving.
- Use the observed outcome. A chosen or automatic bypass compares with waiting until the requirement is met, without a timeout. A wait, a later clearance or an unresolved stop compares with bypassing immediately. A scheduled detour is pending until it starts. A workout that clears the track before then counts as a wait.
- Opening the window simulates the selected alternative. The full check runs only on request, using at most 16 single changes. Visit the newest stops first, keeping the saved route on a tie and the latest stop among tied improvements. A change wins by reaching Narvik, finishing with fewer workouts, arriving earlier on the same count or moving farther along the main line while still travelling. The check does not try combinations or optimise fuel. Reuse the currently displayed comparison and retain just the winning stop on completion. On long histories, yield between simulations after about 12 ms. Closing the dialog or switching accounts cancels the remaining work. An individual simulation can still take longer on a slower device.
- Change only one decision per simulation. Drop the date at that stop and keep every other choice and date. A changed arrival time can affect later set eligibility, stored fuel and automatic deadlines. The same rules apply on both paths. No choice is saved.
- Supply one normalized entry per workout in chronological order and the vehicle, choices, detour dates and clock used to produce the trip. Limit the comparison to the original trip's workout count and finish time. This excludes later workouts even if the train arrived just before a workout at the same time. The alternate trip can still finish earlier.

## Verification

The [comparison](../tests/compareRoutes.spec.ts), [full replay](../tests/decisions.spec.ts), [reflow](../tests/reflow.spec.ts) and [touch](../tests/compact.spec.ts) checks passed in Chromium, Firefox and WebKit against the isolated Docker build. They exercised all 16 stops, the 320 × 568 dialog, 24 px text, focus after Escape, a colour contrast scan, an illustrated automatic detour, sign-out and a sample race. The four-stop check found Dransfeld and showed days 262 and 258 side by side. In an unfinished trip, it chose the 50 km gain over 5 km. A linked example with all 16 stops found no earlier arrival and made no writes. The [phone capture](screenshots/12-other-track.png) checks the 5 km lead, fuel balance and bypass. Physical devices and screen readers still need manual checks.

TypeScript and the complete Node suite passed. The [14 comparison tests](../src/game/routeComparison.test.ts) cover each of the 16 detours on all four vehicles, delayed and cancelled detours, downstream dates, partial bypasses, expiring sets, tied workouts, an earlier arrival, the arrival cutoff, stable ties, cancellation and choosing the best stop. Across four vehicles and 400 generated histories, independently ranking 2,688 simulations agreed with every selection. A single change helped in 297 histories. These fictional trips test the algorithm and do not estimate how often real players will benefit.

A separate synthetic comparison against the previous engine matched all existing fields in 2,400 simulations across 300 histories, four vehicles and both replay modes. For each reached obstacle, forcing an immediate bypass with the previous engine independently identified the 7,160 first shortfalls. All 7,160 alternate journeys matched the previous engine with the selected choice changed. These checks use normalized examples. Real Hevy imports still need separate verification.
