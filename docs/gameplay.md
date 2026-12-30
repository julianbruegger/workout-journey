# Journey rules

Implemented by the [simulation](engine.md). Use English in the app. The route runs roughly 3,600 km from Pilatus Kulm to Narvik with 16 obstacles.

## Movement

Volume in kg equals weight in kg times repetitions. Exclude warm-ups. Assisted and unweighted sets generate no movement. Unweighted working sets can satisfy muscle checks. Assign each set once.

- Distance in metres = non-leg volume in kg × 0.5 / (vehicle mass in kg × 0.002).
- Climb cost in kg of leg volume = 2 × vehicle mass in kg × elevation gain in metres.
- Vehicle masses in kg are 150 for the rail bike, 1,000 for the handcar, 30,000 for the tram and 400,000 for the freight train.

Trip log distinguishes rolling power earned from distance travelled. A rail bike earns 70 km from 42,000 kg of non-leg work. With an empty tank it travels 65 km and saves 5 km. Wait and add 48,000 kg of leg work. That workout earns zero rolling power but climbs 160 m and travels the saved 5 km. Taking the detour immediately instead spends those 5 km on the bypass and leaves the marker at km 65.

[Repeat last workout](interface.md#repeat-last-workout) uses the same counted volume and sets again. Suppose the rail bike reaches Hauenstein on Day 1 with 5 km saved. Leave the choice open. Repeating the 42 t demo workout on Day 2 banks another 70 km, for 75 km saved at km 65. Repeating it on Day 15 instead triggers the automatic bypass first. The 5 km already saved pay for part of the 45 km detour. Of the new 70 km, 40 km finish the detour and 30 km move the train to km 95. Basel is 5 km ahead. Choosing **Wait** earlier cancels that automatic departure.

A further 24,000 kg of non-leg work earns exactly the remaining 40 km. The train rejoins the main line at km 65 after travelling 110 km. The next demo workout offered while the 40 km are outstanding uses 27,000 kg instead. That pays the 40 km and continues 5 km on the main line, reaching km 70 after 115 km travelled. These are alternative examples. The [engine](engine.md) also accepts payments split across workouts.

For a handcar, 10,000 kg of non-leg volume yields 2,500 m. The 160 m Hauenstein climb costs 320,000 kg of leg volume or a 45 km detour. For the rail bike the same climb costs 48,000 kg.

The ascent total adds the heights of climbs cleared on the main line. For example, taking a detour only around the final 180 m pass leaves 1,544 m climbed out of 1,724 m. Taking a detour around a fallen tree costs distance and does not change ascent. The [Journey scene](scenery.md#uphill-motion) exaggerates slopes for readability.

The [climb profile](map.md#climbs-and-crossings) counts a climb as bypassed once the vehicle starts the detour. At Hauenstein that means 0 m climbed, 160 m bypassed and 1,564 m left on the main line, even if there are still 40 km to travel on the detour. Clearing Hauenstein directly gives 160 m climbed and the same 1,564 m remaining. Later detours can reduce the remaining ascent.

The [workout preview](interface.md#demo-controls-and-feedback) counts all exercise rows as one workout. Repeated muscle groups contribute to the same set total. Add the volume in hundredths of a kilogram before converting to kg to avoid rounding each exercise separately. With 42,000 kg of non-leg work and 48,000 kg of leg work in the same synthetic session, the rail bike reaches km 70 with an empty tank in either exercise order.

## The final crossing

[Preview the last 80 km](map.md#preview-the-last-80-km) prices the direct route from km 3,520 with no savings or fuel. The 180 m climb at Riksgränsen costs leg power. The remaining 80 km to Narvik cost rolling power. The player can compare the two amounts for each vehicle.

| Vehicle | Leg power | Rolling power |
| --- | ---: | ---: |
| Rail bike | 54 t | 48 t |
| Handcar | 360 t | 320 t |
| Tram | 10,800 t | 9,600 t |
| Freight train | 144,000 t | 128,000 t |

These are totals for the section. The preview excludes an optional 120 km bypass. In the actual game, fuel and saved travel already on board count toward the crossing.

After arrival, [Watch your finish](workout-ride.md#watch-your-finish) follows the last 80 km of main line. A bypass around Riksgränsen appears separately as 120 km extra. The arrival total includes every paid detour on the trip.

## Breach Press

### Management shift rules

**Progression.** Spend credits on the [12 shelf items](../src/soc/watch/rules.ts) in any order. They cost 150 to 950 credits each, 6,000 in total. A fern improves quiet days. Six tools improve best responses in specific rooms. The radio helps the weekly crew, the kit helps comebacks, the lamp helps urgent repairs and the globe helps every best response. Health still caps at 100.

The [career wall](../src/soc/watch/career.ts) gives two points per resolved incident and one per best response, including individual major stages. A case printer adds another point to each subsequent best decision. The eight rank thresholds are 0, 6, 18, 45, 85, 140, 220 and 320. Training volume has no rank value. The 20 permanent pins include returning after 14 days and reaching 80 health after returning.

**Incident catalog.** The [reports](../src/soc/watch/cases) cover Mail Gateway, Identity Vault, Endpoint Floor, Network Core, Server Room and Cloud Deck. The desk favours unread reports from the affected room. Reading consumes one of two alternating variants. Leaving an unread report for the crew does not use up its evidence. Reopening or retrying keeps the same facts. When the demo queue is clear, **Next report** offers the least-read case in the most recently worked room.

**Major incidents.** Paper Lantern follows an invitation through mail, identity and cloud access. It asks the player to distinguish account recovery from managing an app’s permission. Silent Signal follows a reporting gap from endpoints through the network to server records. Its evidence establishes the scope of the outage. Snowbound starts with a cloud timetable and continues through mail and temporary permissions. Each of three stages costs 80 credits on success. A wrong choice costs 20 and keeps the same stage open.

**Built.** The [engine](../src/soc/watch/engine.ts) and [configuration](../src/soc/watch/rules.ts) run independently of the station game. A connection starts at 200 credits and 80 health. A median-volume lift pays 140. The fifth and later awards in a rolling week pay 40 while four full rewards are still in that window. One reward per local day, with no chargebacks. A new workout ends leave even if another workout already earned the reward that day. Replayed IDs leave the pause intact. The engine accepts historical volume to calculate an eight-week median but stores no weights.

**Decisions.** The [balance model](soc/DECISIONS.md#rules-and-simulation) separates daily play from training frequency. A Low incident costs 30 credits. A wrong attempt costs 7.5 and leaves it open. An acceptable response spends 30 and schedules a related problem. A best response spends 30 and adds five health. The ledger records each transaction.

After 14 days without a workout, a new workout brings health up to at least 50. The crew closes overdue reports, even those waiting for space. One unfinished major stays open. If there is no major, the newest open routine report becomes Medium, costing 60 credits. A report can only spread once over its lifetime. Follow-ups scheduled for a later day still arrive. Leave pauses the incident clock but counts toward the 14-day return rule.

**Verification.** `node scripts/soc/content.ts` checked all 66 variants and produced an unmarked export. All three major stories passed [browser playthroughs](../scripts/soc/major.spec.ts). The [fresh content check](soc/reviews/content-06.md) matched all 66 variants and verified the technical material. The debrief names the relevant ATT&CK technique after the player resolves a stage or report. Run `node --test src/game/watch.test.ts` and `node scripts/soc/balance.ts`. The 52-week simulation with equipment gave weekly players median health 65 and a minimum four-week peak of 81. Twice-weekly players averaged 98.6 health and owned a median of three items at week 26. The three-workout median completed the collection in week 32. Six workouts earned 1.52 times the three-workout credits. All 500 returners reached 80 in time. In 2,000 [comeback checks](../src/game/watch.test.ts) over four break lengths, the next day brought only scheduled arrivals. The [progression test](../src/game/watchCareer.test.ts) reached all eight ranks and every pin on one file, then confirmed that a second long break took none away.

### Station cases

**Built.** Six crews each run one railway system. Secure them in any order, independently of the train’s location. Each correct repair fills one of eight marks toward that crew’s patch. The eighth earns the patch and reveals the crew’s outcome. Patches cost no extra credits and confer no gameplay advantage.

| System | Station | Crew patch | Credits for all eight fixes |
| --- | --- | --- | ---: |
| Ticketing | Pilatus | Summit Pass | 30 |
| Dispatch | Frankfurt | Night Shift | 43 |
| Equipment | Hamburg | [Dock Watch](screenshots/25-dock-watch.png) | 8 |
| Signals | Copenhagen | Signal Boost | 20 |
| Identity | Stockholm | Key Keeper | 43 |
| Freight | Narvik | Polar Haul | 30 |

The [inbox](screenshots/24-soc.png) lists standby calls first, then one top finding per unfinished system. Filter by system or severity in **Case files** and choose one of three responses based on the evidence. A wrong answer costs nothing. A correct, affordable repair spends credits once. Review permanent repairs in **Activity log**.

**Standby calls.** Take two rest days after a qualifying workout. Starting on day three without training, Pip receives one [extra incident](screenshots/26-standby.png) per day. A Monday lift leaves Tuesday and Wednesday clear. The first call arrives on Thursday if there’s no new workout. The queue holds three calls. Further days at capacity add no debt. Clearing a slot leaves it empty until another eligible day. Six fictional reports rotate without repeating a waiting report. **Resolve call** costs zero credits and leaves the 48 permanent cases and six patches intact. A workout restarts the rest period and leaves unanswered calls in the inbox.

Days change at midnight UTC. A first visit uses the latest qualifying workout or starts fresh with no history. A demo also counts skipped Journey days. If real time and the demo both advance, the longer interval counts once. A sample workout restarts the rest period only in demo mode. With Hevy connected, only qualifying imports do so. **Reset Breach Press** clears calls and starts a fresh rest period.

| Severity | Findings | Credits per fix | Total |
| --- | ---: | ---: | ---: |
| Critical | 6 | 8 | 48 |
| High | 12 | 5 | 60 |
| Medium | 18 | 3 | 54 |
| Low | 12 | 1 | 12 |

**Decisions.** Free calls keep the shift playable when credits run out. The three-call limit means players can take long breaks without returning to weeks of extra tasks. Eight starting credits let a new player choose between a critical fix and a complete first patch. All eight Hamburg findings are low severity and cost one credit each. A workout with counted weight or at least one eligible working set earns one credit. Add one per complete 1,000 kg of combined leg and other volume, capped at 12 credits per workout. Fractions stay within that session. Count the current demo or linked history, including sessions after Narvik. Train weight and decisions have no effect. [Changes to the history](architecture.md#security-operations-simulator) can lower the balance, even below zero. Prior repairs stay resolved. New workouts cover the difference first.

For example, a fresh demo has eight credits. Restricting the exposed Frankfurt console to the management network costs all eight. An 11 t **Breach Press sample workout** adds 12 credits. Fixing Stockholm’s missing second factor costs eight, leaving four. The 42 t Journey demo also earns 12 credits. Samples can be repeated until the available balance covers the remaining repairs.

**Verification.** The [game tests](../src/game/soc.test.ts) check the catalog, choices, decimal thresholds, session cap, zero volume, reduced balances, duplicates, saved progress, all six patch costs and each step toward Dock Watch. The [shift tests](../src/game/shift.test.ts) cover day boundaries, late imports, skipped days, the queue limit, load validation and repeat reports. Clearing all 48 costs 174 credits. With no Journey workouts, 14 samples plus the starting balance leave two credits.

## Race Your Past Self

**Built.** The [two-period race](../src/game/pastRace.ts) starts both riders at Pilatus with the same vehicle, empty tanks and no route choices. The simulation applies the ordinary 14-day automatic bypass. Compare main-line distance at the same elapsed stage. Keep bypass travel separate. If both reach Narvik, the shorter elapsed time from the start of the period wins. Exact ties stand. An empty period offers the sample. A session without rolling power still counts.

| Sample day | Current bike | Earlier bike |
| --- | --- | --- |
| 1 | 36 t rolling reaches km 60 | 42 t rolling reaches km 65 and saves 5 km |
| 2 | 6 t rolling reaches km 65 and saves 5 km | Still at Hauenstein |
| 3 | 48 t legs clears 160 m and releases 5 km | Still at Hauenstein |
| 15 | km 70 | Automatic bypass spends 5 km, leaving 40 km |
| 16 | km 70 | 48 t legs arrives after the fork |
| 20–28 | 27 t rolling reaches km 115 | 27 t rolling pays the last 40 km and reaches km 70 |

Both lifted 117 t and rode 115 km. The earlier rider spent 45 km on the Hauenstein bypass. **Why?** returns to day 15. In personal races the explanation attributes the whole gap to a single bypass only when both riders travelled equally far and that bypass accounts for the difference. Otherwise it reports arrival or the last change of lead.

**Decisions.** The default race compares the last 28 [calendar days](stats.md) including today to the preceding 28. Both final days end at the same local time. Daylight saving can change the elapsed duration of either period. A deadline still takes 14 × 24 hours. The shorter lane holds at its cutoff. The demo uses its own day clock.

The linked year-to-date and month comparisons use equal elapsed time from local midnight on the first day. The shorter period limits both riders, including leap years and incomplete months. The strongest month is the one with most counted lifting volume over the same initial span of **all** available months. That ranking can change as the current month grows. A pair compares the full span shared by those two months.

The race applies corrections before splitting the history. It copies only timestamps, volumes and working set counts, including training after arrival on the saved trip. A race lane stops moving at its own first arrival. Its lifting total includes the rest of the selected period. The timeline combines simultaneous sessions into one frame after the engine processes deadlines and tied sessions in order. Only automatic departures need another simulation to capture movement between workouts.

**Verification.** The 13 [race tests](../src/game/pastRace.test.ts) passed on Node 24. They cover the seven sample checkpoints, all four vehicles, decimal payments, expiring sets, daylight saving, leap years, incomplete months, tied sessions, stationary races, arrivals one millisecond apart and 10,000 workouts. A separate comparison of 400 synthetic races checked 16,374 lane positions against independent replays, including 659 automatic departures. Real imports and the five-player explanation check remain open.

## Race the freight train

**Built.** Guess how far a freight train will roll on level track. Each of the four vehicles receives the same non-leg lifting volume from one workout or the entire history. The race uses rolling power before any hills, obstacles or route limits. It leaves the journey, route choices, selected vehicle and workout history unchanged.

| Non-leg volume | Freight train | Tram | Handcar | Rail bike |
| --- | ---: | ---: | ---: | ---: |
| 42 t | 26.25 m | 350 m | 10.5 km | 70 km |
| 2.4 t | 1.5 m | 20 m | 600 m | 4 km |
| 2,922 t across the sample tour | 1.82625 km | 24.35 km | 730.5 km | 4,870 km |

**Decisions.** [The race](../src/game/race.ts) uses the same four masses and distance calculation as the journey. For example, 42,000 ÷ (4 × 400,000) gives 0.02625 km. With the same load, the 150 kg bike rolls about 2,667 times as far as the 400 t locomotive. The [two-track scene](race-scene.md) compresses their separation so the player can see both. The finish numbers use up to four significant digits. The four seconds of animation are for storytelling and do not estimate actual speed.

**Race all workouts.** From Journey, choose the shortcut below the guesses or use the workout picker. With at least two workouts and some rolling power, the race counts every loaded workout, including sessions after arrival. Leg-only sessions count toward the history length and add zero rolling power. With fewer sessions or no rolling power, **Race all 82 sample workouts** uses the fictional tour on its own. On 2,922,000 kg of rolling power, the train covers 1.82625 km of the first 15 km. Its [report](screenshots/22-freight-history.png) reads 1.826 km travelled and 13.17 km to Lucerne.

The small track uses the actual fraction of the distance to the first stop. Reaching Lucerne takes 15 × 1,600,000 = 24,000,000 kg of rolling power. Beyond that mark, the engine stays at the last tick and the caption reports the overshoot. The verdict uses the unrounded difference in kg. An approximate 15 km result can still be a few millimetres short. This flat-track comparison earns no stops or postcards.

Single personal rounds use the latest workout with positive rolling power and the largest such volume if different. Sessions containing only leg or unweighted work cannot power a race. The picker offers two samples to every player. The available volumes stay fixed while the dialog is open. Reopening it picks up new imports. The [invitation](challenge-card.md) at `/freight` opens only the samples, starting at 42 t. A friend can play without receiving any training data, even if the sender raced a personal workout.

**Ride to the first climb** appears on the 42 t sample result. It opens the first decision of the sample rail bike tour. The same 42,000 kg earns 70 km, of which the first 65 km reach Hauenstein. No leg fuel is available, so 5 km remain in reserve. Choices stay in this replay even if the player is signed in. A personal workout with the same weight remains a private comparison.

**Verification.** [Calculation tests](../src/game/race.test.ts) compare all four results to the engine, including saved distance. They check tiny loads, all three answer positions, the full sample, lifting after arrival and the station threshold to 0.01 kg on either side. [Browser tests](../tests/race.spec.ts) cover individual and full-history rounds, illustrated mode, graphics loss, keyboard access, reduced motion, a private workout, new and older sample links, the native share sheet and manual copying. Linked tests use synthetic data and the chooser is simulated.

### Beat Berta

**Built.** Choose **Race the freight train → Beat Berta**. A 400-tonne train races a cow to lunch over five metres. Back the train, call a tie or pick Berta. In each round the animation stops as soon as a nose crosses the line. Your prediction changes the feedback only. **Rematch** reopens that workout, and **Next workout** changes the load. Neither affects the main journey.

| Non-leg volume | Train at finish | Berta at finish | Outcome |
| --- | ---: | ---: | --- |
| 2.4 t | 1.5 m | 5 m | Berta wins by 3.5 m |
| 8 t | 5 m | 5 m | Dead heat |
| 42 t | 5 m | 95.24 cm | Train wins by 4.048 m |

**Decisions.** In one fictional interval Berta walks 5 m and the train can cover its [flat range](#race-the-freight-train). With 1,600 kg of non-leg volume per metre it takes 8,000 kg to match her. Both use the same animation curve. A 42 t workout would move the train 26.25 m, so Berta gets only 5 × 5 ÷ 26.25 metres before the train finishes. The [calculation](../src/game/berta.ts) compares volumes before rounding and measures the gap when the winner arrives. An approximate 5 m can still lose. This is a game rule with no claim about actual train or cow speeds.

**Your record.** Each workout with positive rolling power counts once, including earlier workouts and training beyond Narvik. A leg-only session adds no loss. After a personal round, the record counts train wins, ties and losses against Berta, independent of guesses. Pick any of the latest five eligible sessions, your strongest rolling workout or one of the three samples. The record stays off sample results, including samples with exactly the same load. Reopen the race after a new import. There is no saved leaderboard.

[Calculation tests](../src/game/berta.test.ts) cover the three outcomes, a 10 g difference on either side of the tie, recent sessions and sample invitations. A separate check compared 160,001 loads from 0 to 16 t with a calculation based on the time needed to cover 5 m. A 10,000-workout example counted 2,500 wins, 2,500 ties and 2,500 losses, excluding 2,500 sessions without rolling power. [Browser tests](../tests/berta.spec.ts) use synthetic accounts and a simulated share sheet.

### Three-round challenge

**Built.** After the 42 t sample, select **Play for a score**. Each correct answer punches one of three spaces on the [ticket](screenshots/16-score.png). There is no timer. The first guess counts. A [friend’s invitation](challenge-card.md) sets the total to beat before you start.

| Round | Question | Correct result |
| --- | --- | --- |
| Freight | How far does the 400 t train roll? | 26.25 m on flat track |
| Detour | How much of the 45 km bypass is left? | 40 km after the rail bike uses 5 km saved at Hauenstein |
| Leg day | Where do you stop if you wait instead? | At km 70. The second sample workout spends 48 t of leg power on the 160 m climb and releases the same 5 km. |

**Decisions.** Both mountain questions start at the same red signal. The second choice rewinds to km 65 so you can compare the two tracks. The [quiz](../src/game/freightChallenge.ts) simulates both outcomes from the opening of the full sample tour. Personal races cannot enter the quiz, even if the weight happens to match. The ticket awards Station cat, Bell ringer, Conductor or Stationmaster for zero through three correct guesses. The higher score wins. Equal scores tie, including zero.

**Verification.** [Calculation tests](../src/game/freightChallenge.test.ts) check the two simulated endings, all 27 combinations of answers, the four possible targets and malformed invitations. [Browser tests](../tests/freightChallenge.spec.ts) cover playing again and entering the temporary climb replay from the ticket.

## The other track

Choose **Compare routes** after your first stop. A wait or unanswered signal compares with taking the detour immediately. A detour, including an automatic one, compares with waiting for the requirement. Other decisions and their dates stay the same. Compare the [two outcomes](route-comparison.md) without changing any saved choice.

The lead measures position along the main line. A rider can cover several kilometres of bypass while the marker holds at the same kilometre. When both vehicles reach Narvik, compare how many workouts they used and then their arrival times. Only training up to your original arrival counts. During replay only the workouts and clock reached so far are available.

From the second stop onwards, **Check all stops** tests each switch separately. A tie keeps your original route. If several improvements are equal, the latest stop wins. On the sample tour, waiting at Dransfeld saves a workout and four days. This comparison never commits a change or combines multiple switches.

## One workout at a time

[Watch this workout](workout-ride.md) compares two positions at the same instant. A detour already due when the session starts counts in the starting position. For instance, if a rail bike has 40 km left on a detour, another 6,000 kg of rolling work pays 10 km and leaves 30 km. The main line can still read km 65 on both sides. A later leg-only workout can add fuel without paying any more of the bypass.

[Trip highlights](workout-ride.md#trip-highlights) ranks rides by what happened on the railway. The longest ride includes saved travel used and distance spent on bypasses. The biggest climb counts all the metres climbed in one session. On the sample trip, the last workout earns 65 km and uses only 8.33 km to reach Narvik. The film reports the remaining 56.67 km as spare distance. The trip ends there.

## Obstacles and replay

### Built

Climbs consume leg volume. Other obstacles check working sets for a muscle group over the preceding 14 days without spending them. Waiting preserves unused distance. A detour adds distance to travel. An unanswered choice defaults to the detour after 14 days.

After eight inactive days on an unfinished trip, Berta the cow appears without erasing progress. She offers a [rest day pass](postcards.md#rest-day-pass). Stamping it spends nothing and leaves the automatic detour deadline alone. The pass is separate from the 20 station postcards.

A break starts at a workout and qualifies after eight full 24-hour periods. Trip log counts the break even if a workout ends it at exactly that instant. If saved distance brings the train to Narvik between sessions, count only through arrival. Time before the first workout, sessions after Narvik and future replay frames never qualify.

[Your timetable](interface.md#your-timetable) repeats the most recent 14 to 90 days of training and rest. The first training day counts as Day 1. The timetable opens as early as Day 14, with at least two workouts in the window and either recent rolling volume or saved distance. The window includes today. A workout exactly 90 days old falls outside it. Demo, replay and linked trips use the same rules.

Each station counts additional workouts from now. Zero means the train gets there on saved distance before the next workout. A player waiting at Hauenstein with no leg work in the repeated pattern can have 3,600 km saved and still stay at km 65. Taking the 45 km detour in the preview releases the balance. A forecast never unlocks a postcard.

Keep map distances and fictional obstacles clearly labelled.

When the route marker reaches Narvik at km 3,600, the trip ends. Count the whole workout that took the vehicle across the line. Later sessions remain in the training history and leave the completed trip unchanged. A detour can also spend banked distance and finish the journey between workouts. The cow leaves on arrival.

### Decisions

Choosing **Wait** disables the automatic detour. If you change your mind later, replay spends the bank when you took the detour. For example, a rail bike with 75 km saved at Hauenstein uses 45 km to bypass the climb and moves 30 km to route km 95. Stations reached along those 30 km count on the day of the decision. Older choices without a date still apply on first reaching the obstacle because their exact timing is unknown.

If a corrected workout clears the climb before the decision, the detour costs nothing. If the correction delays the first encounter until after the decision, the saved detour still applies when blocked. This keeps choices across edits even when the player might have chosen differently on the corrected trip.

Total travel includes the kilometres already paid on detours. A rail bike that reaches Hauenstein and pays 5 km toward the bypass has travelled 70 km. The marker stays at km 65 with 40 km of detour remaining. At the final pass, 200 km in the bank covers the 120 km detour plus 80 km to Narvik. If the bike took no other detours, that journey covers 3,720 km. The arrival date is the day the bank paid for the bypass.

### Verification

All 16 [engine tests](../src/game/engine.test.ts) passed, including the 75 km bank, partial bypass and 3,720 km finish examples, changed workout history and 14-day deadlines across long gaps. These synthetic checks cover the simulation. Live imports still need verification.

## Route reference

From the project brief. Station order runs from Pilatus Kulm through Lucerne, Basel, Freiburg, Karlsruhe, Frankfurt, Kassel, Hannover, Hamburg, Flensburg, Odense, Copenhagen, Malmö, Linköping, Stockholm, Uppsala, Sundsvall, Umeå, Boden and Kiruna to Narvik. The [map](map.md) uses approximate station distances. Treat kilometre markers as progress along the main route. Detours add travel cost without shifting later markers.

| Route km | Obstacle | Climb or working sets | Detour km |
| ---: | --- | --- | ---: |
| 65 | Hauenstein | 160 m | 45 |
| 240 | Fallen Black Forest fir | 12 back | 30 |
| 520 | Distelrasen ridge | 180 m | 60 |
| 680 | Dransfeld ramp | 180 m | 50 |
| 900 | Jammed gate on Lüneburg Heath | 10 chest | 35 |
| 1090 | Rendsburg High Bridge | 42 m | 60 |
| 1230 | Jutland headwind | 8 core | 40 |
| 1410 | Great Belt tunnel exit | 75 m | 90 |
| 1530 | Øresund Bridge | 57 m | 95 |
| 1840 | Småland highlands | 300 m | 200 |
| 2130 | Södertälje hand-cranked bridge | 12 arms | 45 |
| 2400 | Logs near Gävle | 9 shoulders | 40 |
| 2680 | High Coast | 200 m | 90 |
| 2980 | Snowdrift near Boden | 14 back | 60 |
| 3240 | Climb to Gällivare | 350 m | 150 |
| 3520 | Riksgränsen Pass | 180 m | 120 |
