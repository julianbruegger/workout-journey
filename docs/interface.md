# Journey interface

## Built

The English demo in `src/main.tsx` has four views. Journey combines a landscape, distance travelled along the main line, the next action, vehicle selection and the leg tank. Route lists requirements and detours for all 16 obstacles. Trip log shows obstacle events and demo or imported workouts, newest workout first. Stats shows training trends independently of vehicle and route choices.

The **Breach Press** link opens a separate [security operations game](#security-operations-center) outside replay.

The [first screen](screenshots/11-departure.png) offers two ways to use the same example. **Race the freight train** invites a guess on flat track without starting a trip. **Add demo workout** spends 42 t of rolling power on the selected vehicle.

1. Keep the rail bike and select **Add demo workout**. The first 42 t upper-body example stops at Hauenstein with 5 km saved.
2. Select **Wait**, then **Add leg workout**. The example covers the required 48 t. The bike continues to km 70.
3. Use **Restart demo** in the header and confirm **Restart**. Add the first workout again, choose **Take detour** and check that 40 km remain. The next demo workout contributes 27 t and reaches km 70.
4. Switch vehicles to compare progress on the same workout history. Each vehicle retains its own obstacle choices. Restart clears all four.

## Decisions

Give the race its own button beside the workout on an empty demo. Both stack on a small screen. Once a workout is on the trip, move the race beside the replay controls to leave the next track decision first. The button shows the weight of the demo workout. Its accessible description reads the weight separately from the action.

- Replay captures the current time when it starts. If the last workout precedes a saved detour or an eight-day break, **Show current progress** advances from that workout to the captured time. This preserves a chance to decide at the earlier stop. A dated detour displays the choice date while replay passes through the wait.

- Store synthetic workouts, the selected vehicle and decisions under `narvik.demo.v1` in browser local storage. Reloads resume on the same origin. With storage disabled, the app runs in memory. The synthetic demo works without an account. Optional live imports are separate.
- Each sample moves the simulated clock by one day. Examples for a blocked player cover the missing requirement. A detour example pays the distance remaining plus 5 km. These are illustrative inputs, never training targets. Normal examples contribute 42 t even on heavy vehicles so the mass difference is visible.
- Recalculate through the [engine](engine.md) after each action. The tank shows the next climb's target and the journey heading explains the immediate obstacle. Main-line distance can stay fixed while travelling a detour.

## Security operations center

### Night watch

**Built.** Select **Night watch** below the control room or open `/soc#watch`. At the desk Pip quotes an affordable repair or the smallest shortfall. On the monitor Pip quotes the open report. Escalation messages identify a single report by title. A pending follow-up keeps the desk from announcing an all-clear. Pip previews the Medium price before a 14-day comeback and reports how many overdue repairs the crew handled. Reading is always free. **Log demo workout** supplies invented volume and warns when the next deposit advances a day. A reduced payment includes its reason and, for today’s workout, the next full reward day. **Shift log** explains the rolling limit, names each purchased tool and reserves a separate column for amounts. Each report shows its price and explains the cost of delay. Open the first report, compare the evidence, pick one of four radio buttons and use **Apply response**. The result explains the effect and the cost. **Try again** leaves the same evidence on the monitor. **Station cases** returns to the existing queue.

Watch Pip’s coffee, the alert beacon, the notes on the screens and Cache’s hiding place. A paid workout brings a parcel. Petting Cache adds a reply beside Pip’s briefing, with different lines across visits. **Take leave** leaves the chair to Cache. Use the building lift to visit any room, read where a failure would spread or open that room’s first report. Selecting a quiet floor keeps the connection caption in view. A radio exchange follows Liv, Bo and Ida as they reopen the platform café. [Twelve desk props](../src/soc/watch/sprites.ts) appear during the story. Open **Equipment shelf** for the effects and costs before spending. The shelf checks the combined cost of one response per open report. Installing a tool returns keyboard focus to it. Owned items appear below the lamp. **Career wall** shows promotions and a list of earned and locked pins. A debrief reports the rank points earned, the distance to the next rank or a promotion, and any new pins.

[**CVE trends**](soc/trends-390.png) in the header opens a separate comparison. Choose 4, 12 or 52 weeks, then move through seven-day groups. A dumbbell marks a gym day, a dash marks a rest day. Each bar shows a real count. The scale follows the highest daily count in the whole period and stays fixed when paging between weeks. Select a date to open examples at the CVE Program. The explanation covers the [calculation and its limits](architecture.md#gym-days-and-cves).

**Decisions.** Desktop keeps the reports beside the monitor. On phones the monitor replaces the list and **Desk** returns to it. Each choice displays the same price. Selection adds a check mark that remains in forced colours. The confirmation scrolls into view when it can fit alongside the selected text. Keyboard focus moves to the report, the explanation and back to the desk. A long debrief starts with the debit and verdict in view. Using **Skip a day** or **Skip a week** returns focus to the new briefing. Logging a workout or changing leave reveals a clipped briefing. When another tab replaces an investigation, focus moves to the explanation. Ordinary refreshes leave the reader in place. The shelf uses 4× icons in portrait. On short phones it fits the same tools in two rows at 3× so the purchase terms stay visible. The [room](../src/soc/watch/studio.ts) separates the moving railway and weather from the eight-pose-per-second desk layer. Both stop when hidden or when motion is reduced. The [lift](../src/soc/watch/World.tsx) uses a 296 × 162 canvas, at 1× on phones and 2× where space allows.

**Verification.** [Playwright](../scripts/soc/watch.spec.ts) covers the sample, response prices and text width, keyboard retry, explanation and station return at 390 × 844 and 1440 × 900. The [return tests](../scripts/soc/play.spec.ts) exercised each room state, the lift, leave, comeback, palette and target size at both viewports. Both evidence views and both opening views passed the automated accessibility scan in Chromium. The [story check](../src/game/watchRadio.test.ts) covers all 60 lines, 12 events and the wraparound. The [career checks](../scripts/soc/career.spec.ts) passed on phone and desktop, including keyboard purchases, persistence, all 20 pins and accessibility scans of both panels. The purchase shortfall, forced-colour marker, touch confirmation, cross-tab leave and demo clock checks passed in Chromium. The phone checks also keep the day, health and briefing visible after five skips at both 390 × 844 and 320 × 568. The fifth deposit, Cache’s next reply, quiet-floor visibility, follow-up reminders after reload and both ways to end a long leave passed. The workout-from-monitor tests passed at both sizes. Chromium also verified two prices in the same room, two repairs competing for one budget, keyboard focus after installation, the printer bonus and 16 broadcasts in sequence. The 320 × 568 check fits the selected tool, warning, installation and balance together with 44 px targets. A second tab replacing a phone investigation returned focus to the visible notice. Rank gains were verified for routine responses and all major stages. Both ledger amounts line up at 320, 390, 851 and 1440 px. The equipment name survives reload. The [dashboard checks](../scripts/soc/trends.spec.ts) passed at 320, 390 and 1440 px, including focus return, target size and a phone accessibility scan. A failed calendar download leaves the shift usable. Two weeks of rendered bar heights matched the same scale at each width. A tall debrief kept the price, verdict and follow-up visible at 320 × 568 with and without a workout. Manual assistive technology testing is still open.

### Station cases

**Built.** Open **Breach Press** or `/soc` to join Pip in the [pixel-art control room](screenshots/24-soc.png). A red beacon and Pip’s message announce [standby calls](gameplay.md#breach-press). Answer them for free, use workout credits to repair the six systems, or pet Cache under the lamp. **Inbox** shows incoming calls and one priority case per unfinished system. The selected case appears alongside the list on desktop and opens in a dialog on screens up to 780 px wide. For permanent repairs, **Next fix** stays within the current system and active filters. For standby calls it opens the next matching call.

**Case files** supports search by title, case number, asset, system and station. **Systems** shows the six missions and remaining severities. **Patch collection** lists the cost of each crew’s outstanding repairs and suggests the cheapest affordable patch. **Activity log** lists completed repairs, sample workouts and the number of calls answered. **Workouts** shows credits and the standby rule. **Reset Breach Press** restarts the shift and clears repairs, patches, samples and calls for this browser profile.

**Decisions.** The [room](../src/soc/room.ts) places the map on Pip’s monitor so the report and responses have space on the desk. The [canvas](../src/soc/ControlRoom.tsx) uses a 512 × 144 pixel grid at eight frames per second and stops animating when hidden or reduced motion is requested. The train, blinking lights and reactions carry no exclusive game information. Text, controls and the [patch meter](screenshots/25-dock-watch.png) remain available without animation. The bundled Jersey 10 font supplies the display lettering. Narrow screens crop the room around Pip and Cache. **Back to Journey** reloads the trip, so temporary camera and workshop settings are lost. The link stays out of replays.

**Verification.** Nine [Breach Press browser tests](../tests/soc.spec.ts) passed in Chromium. Coverage includes keyboard use, automated accessibility checks, the cat, saved patches, a simulated linked account, storage failure, two tabs, the first standby call on day three and skipped demo days. A 390 × 844 touch simulation cleared all 48 permanent cases with 14 samples and reloaded with all six systems secured. Six views at 27 widths from 320 to 1,920 px with standard and 24 px minimum text showed no horizontal overflow. The [animated sample](night-shift.gif) shows the regular watch, alarm, successful fix and cat reaction over 80 frames. Firefox, WebKit, physical devices, spoken feedback and a live import remain unverified for this mode.

## Compare routes

On Journey or Trip log choose **Compare routes** after the first time a requirement stopped your train. On Journey during replay, pause or reach a decision first. **The other track** opens on the latest stop. Pick a different stop in the menu. Choose **Your route** or **What if?** to move the camera between the [two results](route-comparison.md). Gold marks the selected branch. Both distances remain visible and the buttons announce which is pressed. The balances below the scene belong to the selected train.

The miniature starts with the same view and vehicle. Changing the camera or selecting the illustration stays within the dialog. Close it with the cross or Escape. No decision changes. During replay this uses only the history already shown.

## Watching a workout

**Built.** On a linked trip underway, **Watch last workout** opens the latest session. A pending decision keeps **Wait** and **Take detour** first. At Pilatus, **See last workout** takes a stationary player to the set breakdown. Narvik offers **Watch final workout** for the trip's last session. For any earlier session, expand a row under **Trip log → Trip workouts** and choose **Watch this workout**. The list runs newest first and retains its place after closing the dialog.

**Decisions.** Use a [read-only reconstruction](workout-ride.md) for one session. Keep the separate **Replay my trip** flow for making choices. **Before** and **After** select the scene and the highlighted reading. The caption and figures always describe the outcome so the player can inspect the starting scene while reading about the climb. When the route marker stays put, the comparison can show remaining detour distance, banked kilometres, fuel or a muscle check. Show up to three relevant figures. The full breakdown stays in the log.

**Verification.** The [browser checks](workout-ride.md#verification) include a 320 × 568 dialog, keyboard controls, an automated accessibility scan, session changes, an older postcard, graphics fallback, skipping and reduced motion. The linked sessions are synthetic. Real imports and physical phone performance remain to be checked.

## Weekly journal

**Built.** Choose **Trip log → Weekly journal** after your first workout. The newest active week opens first. Select **Journal week** to see the illustrated railway at the end of another week, with the vehicle, route positions, travel, lifting, sets and recorded crossings. A week can include a detour payment without a workout. A replay shows only the history reached so far. Close the journal or press Escape to return to the log.

**Decisions.** [Weekly pages](../src/game/journal.ts) group linked trips by the [Stats calendar](stats.md) from local Monday through Sunday. The next local midnight ends the week even when a clock change shortens or lengthens it. Demo weeks start on Days 1, 8, 15 and so on. Only weeks containing workouts or route events get a page. A partial week ends at the displayed time or first arrival. Later workouts stay in Stats.

The [journal](../src/WeeklyJournal.tsx) compares two simulations with the same vehicle and choices, immediately before the week and at its end. The difference in main-line and detour distance gives the total travel. It counts travel beyond the individual workout effects as savings spent between sessions, in addition to the savings spent during workouts. The static illustration avoids creating another WebGL context. An open journal keeps its snapshot through an import and closes on a session change. It has no share link, download or separate storage.

**Example.** A 42 t rolling workout on Day 1 earns 70 km for the rail bike. With no choice at Hauenstein, the Day 15 automatic bypass spends 5 km of savings. The Day 15–21 page shows zero workouts and 5 km travelled on detours. A 27 t rolling workout on Day 22 spends 40 km completing the detour and reaches km 70.

**Verification.** TypeScript and all four [journal calculations](../src/game/journal.test.ts) passed with the Europe/Zurich time zone. They cover tied sessions, stationary fuel, the Day 15 payment, a local Monday boundary across the March clock change and arrival. The [browser test](../tests/journal.spec.ts) passed in Chromium, Firefox and WebKit at 320 × 568, including selection, unchanged demo, illustration, Escape and focus return. Physical phone checks remain open.

## Railway sounds

**Built.** Choose **Sound off** on Journey, in **Route → Preview the first 65 km** or in **[Ride all six regions](map.md#ride-all-six-regions)**. Wheels click on movement, Berta’s arrival rings a bell and a chime marks a station. On a device with a local English voice, the conductor also names the stop. The Alpine film adds echoes in the tunnel. **Skip tunnel** takes the open view. All progress and place names are visible with sound muted.

**Decisions.** Each control starts muted. [Web Audio](../src/RailSound.tsx) synthesises short cues on demand and reads the same journey or preview position as the picture. No recordings, network speech service or listening permission are needed. Closing the player, leaving the tab or hiding the page silences that control. Switch sound back on when you return. Names from the workshop and imported workout details never enter an announcement.

**Verification.** The [Alpine tests](../tests/alpine.spec.ts) checked muted startup, sound activation, wheel and bell scheduling and automatic muting in Chromium and Firefox. Windows WebKit lacked Web Audio. It displayed **Sound unavailable** and the ride remained playable. All three passed the bypass, graphics interruption and four vehicle cost checks. Listen on a physical phone to check volume, echo and the device voice. A system without a local voice has the chime only.

## Watching your finish

At Narvik, choose [**Watch your finish**](workout-ride.md#watch-your-finish) to ride the final stretch. Drag the slider or use the arrow keys, Home and End. When several rides contributed, open **Choose finish ride** to pause and jump to the beginning of one. A single ride shows its label without a menu. Escape or **Close finish** returns focus to the button. **Watch final workout** still opens the before and after view of one session.

## Watching trip highlights

**Built.** [Trip highlights](workout-ride.md#trip-highlights) appears on Journey and Trip log once the selected vehicle has two distinct highlights. During a full replay, pause, stop for a decision, reach the end or open Trip log. Future workouts stay out of the film. A pending save hides the action until the choice settles.

**Decisions.** Use the workout player so the miniature, camera, before and after positions and postcards behave consistently. The gold segment marks the current scene. A fixed frame keeps the arrows in place. In a short landscape viewport at least 620 px wide the story moves beside the train. Clips without a new postcard show the next station and remaining main-line distance plus any active bypass. Full set counts stay in the single-workout view.

**Controls.** Previous, Next and the left and right arrow keys cut to the selected result. Before and After hold a scene for inspection. Pause holds its result. Play restarts that chapter and continues through the film. The last result stays in view until the player replays or closes the film. Selecting a camera control or hiding the tab stops automatic progress. With reduced motion, use the manual controls from the first scene.

**Verification.** In Chromium at 320 × 568 px all four [sample chapters](workout-ride.md#trip-highlights) fit at standard size. With a 24 px minimum font, each story could scroll vertically and all figures and their labels stayed within their columns. The [layout test](../tests/tripHighlights.spec.ts) checks the station name and distance, chapter controls, earned postcards, enlarged labels and a 667 × 375 px landscape view.

## Still at Pilatus

**Built.** Once a workout counts toward the trip, Journey explains why the vehicle can still be at km 0. Leg volume fills the tank. Weighted work outside the legs moves the wheels. With no lifting volume, the message distinguishes recent sets, sets outside the 14-day window and a history with no eligible sets. On a linked trip, **See last workout** opens Trip log with the newest session expanded and its summary focused. The regular Trip log tab leaves sessions collapsed.

**Decisions.** Journey and the workout preview share the same [departure message](../src/TripRecord.tsx) and use the engine's readiness check for the selected vehicle. With 1.5 t stored, the rail bike still needs 46.5 t for Hauenstein. The tank, obstacle panel and workout details use kilograms when two decimal places in tonnes would lose precision. The longer label keeps a 0.01 kg shortfall visible. This changes no travel or fuel costs.

At a blocked stop the workout preview opens on legs for a climb or on the muscle being checked. The result names the cleared stop even when there is no saved distance to release. At the Lüneburg gate, for example, three unweighted chest sets can bring the count from seven to ten and clear the gate at km 900 without moving the marker.

**Verification.** Chromium, Firefox and WebKit passed the [preview tests](../tests/experiment.spec.ts) for the 14-day window, a change to the handcar and back, the small remaining balance in Route and Trip log, and the Lüneburg example. The [imported workout checks](../tests/impact.spec.ts) compared stored fuel, a read-only trial and the original trip on a synthetic account. The [long log check](../tests/arrival.spec.ts) verified the shortcut with 1,001 sessions. The [playtest](playtest.md) still needs volunteers and physical phones.

## Detours

The [detour diagram](screenshots/08-detour.png) keeps the obstacle on the dashed main line. The gold marker on the lower track advances as saved or newly earned rolling power pays the bypass. The text and accessible value give distances covered and still to travel. A genuine shortfall that rounds the display to the full distance reads **Almost** with the remaining amount in metres. The marker respects reduced motion.

The schematic uses the active stop's cost minus its remaining distance. Earlier bypasses count only toward the trip total. The geographic map and route strip stay at the junction because detours have a cost but no surveyed path. The [direction board](stops.md) disappears at the end of the bypass. An inactive trip shows the cow in its place.

The workout preview reports the remaining distance or the payment that rejoins the line. Finishing exactly at a junction can leave the route kilometre unchanged. During the detour, workout details follow the next action so a long exercise list leaves the button within reach on a short screen. In Trip log the current distances include savings spent between workouts. Individual sessions keep their balances as of the workout, so the new total can exceed the sum of the session distances.

The [browser checks](../tests/detour.spec.ts) covered manual, automatic and working-set detours at 320 × 568 in Chromium, Firefox and WebKit. They checked a reload after the first of two decimal payments, a 1.67 m shortfall, the atlas, the expanded map, accessibility and a historical workout that kept its original 5 km of savings after an automatic detour started.

A separate Chromium check exercised all 16 detours at widths of 320, 356, 375, 761 and 940 px. In all 80 cases the workout button fit without scrolling and the page stayed within the viewport width. The Södertälje example covers a two-line stop name and a long workout summary.

## Replay navigation

**Keyboard controls.** Start the tour with Enter. Focus moves to **Pause**. Tab reaches **Next workout** and then **Next decision**. A jump or step to a decision focuses the heading, which describes the stop and remaining requirement. Press Tab for **Wait** or twice for **Take detour**. A choice during a paused replay returns focus to **Play** unless another decision or the last frame takes priority. Ending replay returns to the current trip. The demo restart prompt initially focuses **Cancel** and describes what would be cleared.

The [focus helper](../src/journeyFocus.ts) handles controls that disappear or become disabled. It checks for keyboard focus at activation and again before handing off a delayed choice. Opening a dialog, using a different control or moving away during a save keeps focus with that new action. Autoplay can hand a focused playback button to the next choice. The speed control announces its current multiplier. The [larger text layout](reflow.md) allows controls and station readings to wrap.

The [keyboard checks](../tests/journeyKeys.spec.ts) exercised starting and leaving replay, both decisions, changing speed, resetting the demo and automatic arrival at a stop in Chromium, Firefox and WebKit. They inspect focus and accessible descriptions. A [listening check](playtest.md#phone-and-accessibility-checks) with a screen reader is still pending.

**Ride to the first climb** on the 42 t sample result opens the existing rail bike tour at its first decision. The replay is paused at Hauenstein, so both choices are available immediately. A linked player can try either path without writing a decision to their own account. **End replay** restores the original journey. The action appears only for the public sample. A personal result always stays attached to the selected workout.

Opening a shared challenge has no launcher to return to. Closing it focuses the Journey heading, while closing a race opened from Journey returns to its button. The race question groups all three guesses. From Journey, **Race all** below the answers moves focus to the selected workout source and resets the guess. The result heading describes the guess, joke and distances. A [whole-history result](screenshots/22-freight-history.png) also announces the distance to or past Lucerne. The little train and rails repeat that information visually. From the 42 t sample result, Tab reaches **Play for a score**, then **Ride to the first climb**. In the [three-round challenge](challenge-card.md), focus moves to the question, answer or ticket heading as each step opens. The three punch marks have text alternatives. Entering the climb or using **Back to train** focuses the heading and describes the stop. At Hauenstein the next Tab reaches **Wait**. The [location selectors](obstacle-info.md) and [postcard picker](postcards.md) receive focus when opened directly from Journey.

**Next decision** pauses at the first stop that needs input. After choosing, press **Play** to resume, **Next workout** to step or **Next decision** to jump again. If no choice remains, the jump ends at arrival or the end of the available history. Choosing **Wait** can leave the train blocked at that point. A jump can skip scenery and the cow. Stepping still visits the eighth inactive day during a long break.

The [race browser checks](../tests/race.spec.ts) followed the link to the climb at 320 × 568, inspected the obstacle, selected **Wait**, advanced to km 70 and restored a saved handcar demo. Taking the detour in the sample replay restored a linked tram with no account writes. The linked case uses a synthetic account.

Both stepping and automatic playback use the same [decision limit](engine.md). A saved detour can spend enough banked travel to reach a new obstacle during a break. Even if the following workout would clear it, replay now stops at the exact instant of that decision. Changing vehicles during replay can bring an earlier missed stop into view. The jump itself does not record a choice or send a request. A decision in a linked account replay still updates that journey. A sample tour stays temporary even when launched from a linked account.

The [browser checks](../tests/decisions.spec.ts) cover the four stops on the sample path at 320 × 568, the arrival ticket and returning to the unchanged demo. A synthetic linked account reaches a new choice 16 days into a 60-day break. Both stepping and jumping expose the same day before a subsequent decision is saved. In a separate Chromium check with a synthetic 10,000-workout account, the jump paused at Hauenstein on workout 9,750. Visiting the obstacle map and ending replay made no account writes and left the demo empty.

## Design context

For lifters and judges trying a short browser demo, the journey should feel playful, legible and adventurous. The miniature railway sits inside a Swiss railway poster design. Use forest-green ink on warm paper, vermilion for actions and gold for the route marker. Barlow Condensed and DM Sans are bundled locally. Provide the route and controls as readable HTML. Show both route choices without pressuring the player to exercise.

The [landscape](scenery.md) and [map](map.md) support dragging and keyboard-accessible camera buttons. The Journey illustration preference survives tab switches until a reload. The map has separate view controls. The game remains playable while 3D loads.

The climb, working-set obstacle and active detour rows open their location on Route. On a short screen the map scrolls just enough to expose the selected stop and **Back to train**. That button returns to Journey without spending fuel or saving a decision. During a replay the map pauses playback, so the player can inspect the current frame.

At a replay decision the heading identifies the pause. The workout breakdown follows **Wait** and **Take detour** so a long set list cannot push the decision down the page. Journey reserves space for both choices by limiting the default landscape height on short screens. **Expand landscape** still opens the larger view. Up to 500 px wide and 630 px high the progress bar shows a single line with flags and distance. The station names remain in the markup.

At short viewport heights the illustration uses a tighter crop and the action area uses smaller vertical gaps. This keeps both first-stop controls visible while preserving the rider and track. Later controls can still require scrolling. The [journey checks](../tests/journey.spec.ts) verify the first choice in the demo and replay at ten sizes from 320 × 640 through 1920 × 1080.

## Verification

The [first visit and both mountain choices](reflow.md#verification) fit at 320 × 568 with a simulated signed-out account and with Hevy disabled. The race and demo workout remain reachable with larger text.

`npm run typecheck` and `npm run build` passed. Reviewed Chromium screenshots of the starting screen at 390 × 844, 1280 × 840 and 1366 × 768. The mobile layout stacks controls below the illustration. Keyboard focus and reduced-motion rules are present. Automated axe scans covered the first obstacle, route, log and demo dialog in Chromium, Firefox and WebKit. The [touch test](../tests/compact.spec.ts) passed in all three engines at 320 × 568. Both choices fit without scrolling. Ending the replay left the demo at km 0, and the first two demo workouts took the rail bike to km 70 via the climb. A separate keyboard test opens a map link and returns to the journey. [Workout detail tests](../tests/impact.spec.ts) passed at 320 px in all three engines, including keyboard expansion, set exclusions and automated accessibility checks. Physical phones and assistive technology still need human testing.

## Training stats

[Stats](stats.md) covers the training overview, muscle map, break analysis and browser-only measurements. An empty local demo previews the full synthetic tour. Adding the first workout replaces the preview with the current demo. Hevy accounts never use the sample for their own stats. Replay shows only the training reached so far and hides measurements.

## Scene implementation

The original SVG in `src/Scene.tsx` layers peaks, a village, lake, viaduct and four vehicle variants. A central crop keeps the rider visible on narrow screens. A brief arrival animation respects reduced motion. Inline vectors avoid external asset requests and allow vehicle changes without loading a new image. Six [landscapes](scenery.md) change with distance. The progress strip gives the actual distance.

## Replay, estimates and postcards

**Arrival.** Narvik station appears at km 3,600. The arrival ticket replaces the leg tank and shows the arrival date, travel including paid detours, workouts, total lifting volume, obstacles cleared and detours taken. The progress strip continues to show the main route. The ticket is private to the screen. See [postcard exports](postcards.md) for the public image contents.

The engine stops the trip when it reaches Narvik. The trip log and replay stats use only workouts contributing to this journey, even when a stored detour between two workouts triggers the final crossing. Stats outside replay includes the entire history for the selected period. Another vehicle recalculates from the full history. A correction to an earlier workout can still change the arrival.

**Trip workouts.** Select a row to compare rolling power with actual travel. The row shows the distance travelled during the workout, including detour payments and any saved kilometres released. Its details show the main-line position, remaining distance savings and leg tank at the end of that workout. A detour chosen during a break can use those savings later. The trip total includes that travel even when no workout caused it.

Each imported workout includes its local time and, once available, [set counts](normalization.md). A workout without qualifying sets stays in the list. An unweighted workout can help clear a muscle check, even if it earns no rolling power. Older imports offer a sync reminder until detailed counts become available.

Trip workouts appear newest first in pages of 20. The controls move focus back to the workout heading and announce the displayed range. Only the current page renders into the document. All normalized workouts remain in memory for replay and Stats. A synthetic 1,001-workout browser test checks the row count, order and keyboard paging.

Try a full trip plays 82 synthetic workouts with a fixed reference clock. It starts on the rail bike. Replay my trip uses the selected vehicle, existing decisions and current history. Demo replays use disposable choices. During a linked history replay, a visible reminder explains that choices update the account. Vehicle selection persists on the account outside replay. The controls pause for unanswered obstacles, step one frame at a time, change speed and pause advancement while inspecting Route, Trip log or Stats. Switching tabs does not end the replay. Closing replay restores the original journey. A gap over eight days inserts a rest frame so the cow can appear.

Each reached station after departure unlocks a [postcard](postcards.md) with a miniature or illustrated scene, the chosen vehicle, a stamp and a joke.

Chromium exercised a complete synthetic trip through six landscapes, an interruption for the cow, 20 unlocked cards and return to the original demo. A 1200 × 630 Lucerne export was visually verified. Cross-browser font metrics and physical-device sharing remain unverified.

## Your timetable

**Built.** Find the [station timetable](screenshots/20-timetable.png) below the next station on Journey or below the postcard album in Trip log. It lists the next two stations and Narvik. Expand to see every remaining stop. Each row gives an arrival day or date and the number of additional workouts. Zero means a detour released saved distance. A dash means no projected arrival. The completed trip keeps its actual arrival record.

**Decisions.** The [projection](architecture.md#projecting-station-arrivals) uses the same engine and [eligibility rules](gameplay.md) for demo, replay and linked histories. During replay, only workouts seen so far qualify. Waiting can stop the train indefinitely. The board names the obstacle and the requirement when the repeated pattern falls short. While the train is stopped, compare the current route with waiting or taking the detour now. The board highlights the change at Narvik or the first station with a different time if the finish stays the same.

The preview changes only the board. **Back to train** returns focus to the journey heading. Choose on Journey to change the trip. The preview controls stay above the board so the rider can switch paths without losing their place. With enlarged type, station, arrival and workout count stack vertically.

**Example.** After waiting at Hauenstein, the [sample tour](showcase.md#see-the-whole-trip) reaches the fir on Day 17. Waiting here never supplies 12 back sets in 14 days. Leaving the decision open sends the train around the fir on Day 31 and reaches Karlsruhe that day after four more workouts. A detour now gets there on Day 26 after three. Both forecasts reach Narvik on Day 251, 69 workouts away. The full tour includes later workouts and a break that the player hasn’t seen yet, so the actual date can differ.

**Verification.** The [browser tests](../tests/timetable.spec.ts) check a replay, a synthetic linked trip that can finish between workouts, insufficient history and a slow freight train. The [large-text check](reflow.md#verification) expands the remaining stops on a 320 px phone. A separate comparison of 180 forecasts across all four vehicles checked 2,722 station outcomes against 24 cycles of repeated workouts. All matched, including 76 crossings between workouts.



## Demo controls and feedback

When a demo skip first brings Berta onto the tracks, the view follows the train and focuses **Rest day pass**. A background update or replay reaching the same gap leaves focus alone. Opening the pass pauses playback. Activate the circle on the ticket or **Stamp my pass**. Focus moves to **Save PNG**. Reduced motion reveals the seal immediately. Escape or **Close rest day pass** returns to the opener. Press **Play** to resume a paused tour. [Trip log](postcards.md#rest-day-pass) also offers the pass after a qualifying break.

**Last workout** reports the travel credited to that session. For a stopped train the route controls come first, so a detailed summary leaves both decisions within reach. When earned distance exceeds travel, both numbers appear. A [ride paid from savings](screenshots/23-saved-ride.png) explains the source. On a bypass the summary distinguishes the total travel from the portion spent on detours. A workout that clears a signal in place names it even though the marker stays put. The heading includes the result for keyboard users, and the summary stays quiet during automatic replay.

At Hauenstein the first workout earns 70 km and travels 65 km. The last 5 km can pay for the next stretch after leg day or go toward the bypass. In the latter case, the next demo workout travels 45 km with 40 km on the detour. The [browser checks](../tests/impact.spec.ts) also cover the fir clearing at km 240 and a linked workout at the instant a detour spends earlier savings.

When a workout pays for a climb, Journey shows the metres climbed and the leg power used. Climbs cleared in one workout share a single total. Separate workouts finishing at the same instant keep independent results. For example, the first demo leg day adds 48 t and spends the same amount on Hauenstein, leaving the tank empty. The trip log and arrival ticket sum climbs cleared on the main line. Working-set checks and bypasses add no ascent. The values come from the current replay frame or trip events, independent of the choice of 3D or illustrated scenery.

**Custom workout** combines exercise rows into one session. **Add exercise** creates a row and moves focus to its muscle selector. The trash button removes that row. Enter 0 kg for eligible unweighted sets. **Add to demo** stores one summary in the browser. Restart clears it with the other demo state. On a linked trip, **Preview a workout** is read-only. Closing the window discards the draft. Neither mode sends an exercise to Hevy.

The default preview uses the next demo entry time or the current linked trip time. [Repeat last workout](#repeat-last-workout) lets a rider move that session forward in time. The result separates raw rolling power from actual route position and shows saved distance, missing power or remaining detour travel. The simulation reruns while the dialog is open so a changed import can affect the preview.

Browser checks at 320 px combine upper-body and leg volume, remove a row, reject fractional set counts, verify a single recorded session and check keyboard focus. A synthetic linked trip verifies that a trial can clear a climb while leaving the original trip, local storage and server unchanged. Automated accessibility checks cover the multi-exercise dialog.

Skip demo days advances the saved reference clock by up to eight days, stopping at the next automatic bypass deadline. It adds no workout. A blocked journey shows missing leg fuel or qualifying sets, saved distance, and whether waiting is indefinite. The example working set amount takes into account sets that will expire by the next simulated day. Bodyweight-only histories retain their qualifying sets and get an explanation of why the train is stationary. The [difficulty audit](balance.md) explains why these cues were added.

A postcard shows its crossing date and cumulative lifted volume in the trip log. Both are omitted from the exported file. Native sharing appears only when the browser advertises PNG file support. The download remains available independently. Closing the native chooser does not show an error. Browser tests cover the download, simulated breaks, partial leg volume and unweighted sets. Native device sharing still needs a physical-device check.

## Repeat last workout

**Built.** Once you have a workout, open **Custom workout** on a demo or **Preview a workout** on a linked trip. Switch between **Custom** and **Repeat last workout** without losing the exercise rows. The repeat shows the original date and counted volume. Choose **Workout time** to compare different days. The [preview](screenshots/21-next-ride.png) shows what happens before the workout, the session’s own movement and the postcard it would earn or the distance to the next one. Closing the window discards the draft. The linked preview sends no writes and offers no save action.

**Decisions.** The choices cover a full 14-day set window in 24-hour steps. A linked preview starts at the current journey time. The first demo workout always starts at Day 1. Later demo workouts are at least one day apart so their times stay in order after a reload. **Add to demo** advances to the day shown and saves a single workout. If a detour has already brought the train to Narvik by then, the preview shows the arrival date and disables the button.

A [separate calculation](architecture.md#trying-a-future-workout) accounts for expired sets at the next muscle check, savings spent and decisions already due before the session. This avoids giving credit to a workout for moving the train while it was still waiting to start. Check the [Hauenstein example](showcase.md#same-workout-different-day) with the choice open and again after choosing **Wait**.

**Verification.** The [logic tests](../src/game/experiment.test.ts) cover tied timestamps, exact expiry, automatic and dated detours, station credit and arriving before the session. The [browser tests](../tests/experiment.spec.ts) check draft switching, saving and reloading Day 15, preventing a post-arrival entry and keeping a synthetic linked preview private. A local comparison covered 440 synthetic trips across the four vehicles. For offsets of 0, 1, 7, 13 and 14 days, all 2,200 outcomes matched the [workout replay](workout-ride.md), including 811 cases with movement between workouts and three arrivals before the proposed session.
