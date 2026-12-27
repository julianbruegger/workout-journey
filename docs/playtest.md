# First ride playtest

## Setup

Use a fresh browser profile and the [local demo](../README.md#play-locally). Start at Pilatus with the rail bike and no workouts. Give each participant a separate demo. Keep personal workouts and account details out of this exercise. The [Hevy review](review.md) covers account tests separately.

Use these prompts one at a time with 5–8 volunteers when testing is approved. Let people try the controls before offering help. Record a hint if you need to provide one. Keep the expected results out of view.

| Prompt | What to watch for |
| --- | --- |
| Take your first ride using a demo workout. Why did you stop? | The signal appears at Hauenstein. The player finds the 160 m climb, the missing 48 t of leg power and the 5 km saved. |
| Choose a way through. What did that change? | Waiting preserves saved travel. Taking the detour applies the saved distance and leaves 40 km to pay. Check whether the player can explain why one gold marker stays at km 65 while the other moves 5 km along the lower track. |
| Reload, then get past the first climb. What did the last workout do? | The decision survives reload. Can they explain the 5 km of travel from savings without opening the replay? A leg workout spends 48 t and records 160 m climbed. The bypass spends rolling power and records zero ascent. Either path reaches km 70. |
| Show me the first workout again. What did you earn on that ride and where did it take you? | Look for an unprompted visit to the earlier workout in Trip log. Check whether the player can distinguish 70 km earned from the 65 km travelled on the waiting path, or explain the 5 km spent on the bypass. Can they open the Lucerne card and return without changing the trip? |
| Could you be closer to Narvik if you’d taken the other route? | Look for **Compare routes**. Can they identify their saved track, tell which train is farther along and explain where the other one spent its distance? On a trip with several stops, see if they can find the strongest single change. Close the comparison and check the original trip. |
| Find the next obstacle. Can you tell what it needs and where it is? | The fir is 170 km ahead and needs 12 back sets in 14 days. Observe whether players find the map, understand its markers and can get back to their trip. |
| Find the tallest climb and see what it costs. | The profile points to the 350 m climb to Gällivare. It costs 105 t on the rail bike. Look for confusion between ascent at a single obstacle and the elevation of the terrain. |
| Can you show me a couple of memorable rides without replaying every workout? | Look for **Trip highlights** after two or more distinct rides. Can players explain why a workout was selected, pause to inspect the result and tell the difference between watching and changing the route? |
| Try the whole journey. Leave the replay and check your original progress. | The player distinguishes replay from a saved demo and returns to km 70. Check whether players find **Next decision** and know how to continue after a jump. Ask which part felt steep and what, if anything, made the route confusing. |

In a separate fresh demo, open **Custom workout**, switch the default exercise to **Legs** and choose **Add to demo**. Ask the player what happened and how they could make the bike move. Check whether they recognise the 1.5 t stored at [Pilatus](interface.md#still-at-pilatus), the remaining 46.5 t for Hauenstein and the difference between fuel and rolling power.

## A decision at the fir

For a separate sample ride, [jump to the fallen fir](showcase.md#see-the-whole-trip) after waiting at Hauenstein. Ask “Would a detour today get you to the next station sooner? Would you finish earlier too?” Watch whether the player finds **Your timetable** and can explain what the dates assume. The immediate detour saves five days to Karlsruhe. Both estimates reach Narvik on Day 251. See if the player can get back to the decision and tell whether it has been saved.

## Berta’s pass

From a fresh demo, add a workout and skip eight days. Ask what the cow is doing and who is taking the blame. Can the player stamp and save her [excuse note](postcards.md#rest-day-pass)? Check whether they expect stamping to change the climb or the deadline. Ask them to choose **Wait**, add a leg workout and find the pass again. On a supported phone inspect the share sheet and cancel before sending. Note if they would want to send the image to a training partner.

## Race first impression

Give a new visitor a choice on the [opening screen](screenshots/11-departure.png) before naming any button. Ask what the two actions would do and what the 42 t means. Note which action they notice first. With another visitor, show just the [invitation](../public/freight-preview.jpg). Check whether they can describe the challenge and want to guess before opening `/freight`.

For a separate first impression, open the [freight challenge](gameplay.md#race-the-freight-train) without revealing the answer. Ask for a guess. After the race, check whether the player remembers how far each vehicle went and can explain the difference between the flat track and the Hauenstein climb. Note spontaneous laughter, a second round or interest in sharing. Ask what a friend would see before explaining the sample link. Leave all personal data out of the notes.

With a rider who has at least two workouts and some rolling power, start from Journey. Ask whether all their lifting would get the freight train to the first stop. Can they find the full history without a hint, explain the bike distance and predict what a friend would receive? After their next import, see whether they return to check the gap. Record observations without workout totals. The 82-workout sample is a rehearsal for this test.

For a second pair, open the sample race. After the first guess, see if they notice **Play for a score**. Ask one person to challenge the other and explain what the link will reveal. Can the second person spot the target, distinguish 40 km left on a bypass from km 70 on the main line and send back their result? Use a test installation both people can reach. On one device, open the copied invitation in a new private window.

Ask where the rail bike would stop in the mountains. Observe whether the player finds **Ride to the first climb**, understands the 5 km of saved distance and can return to the original journey. With a keyboard, try moving from the result to the climb, opening the obstacle and returning to **Wait**. Check that a screen reader announces the station, requirements and savings.

## Beat Berta

Ask a player to find the cow race from the first screen. Let them pick the 2.4 t sample and guess who gets lunch. Can they explain the outcome and then find a load that ties? On the 42 t sample, check whether they can explain why the train stops at 5 m with 26.25 m of range.

In a separate demo add a workout, then choose **Wait** and add a leg workout. Ask the player to find their record against Berta. The rail bike travelled on both days, but only the first workout powered the freight train. Look for recognition that the record counts workouts, even if they replay a race or make a wrong guess. Let them open a copied link in a fresh tab and check what a friend can see. The address should end in `/berta`. With the app available on a test host, check the [preview](../public/berta-preview.jpg) in a messaging draft without sending it. Look for the train and cow, a readable question and no personal figures.

## Phone and accessibility checks

- Start **Try a full trip** with the keyboard. Without using the pointer, reach the first decision, choose to wait, find the next decision and take the detour. Check whether the player can identify the current stop, savings and detour progress from speech alone. End replay and open **Restart demo**. Verify that the question is announced and that pressing Enter on **Cancel** keeps the original journey.
- Enlarge text on a phone. At 320 px wide, try reaching **Stats**, turning the scene and choosing a vehicle. Check for clipped labels, overlapping distances or controls that need sideways page scrolling. Compare against the [automated reflow checks](reflow.md).
- At the first signal, check that both choices are within reach. Try **Ride** and find the red light, the next climb and the tunnel. Turn the camera, expand and reduce the view, then scroll down the page without accidentally turning the train. Switch back to the valley and confirm the same route choice is still available. Repeat with system reduced motion enabled.
- Open Route at a blocked signal. Can the player identify what is missing and reach the details without dragging the terrain? Locate the current train, inspect a distant pass and return to the last station. Try the selector and camera buttons without dragging. On a screen reader, listen for the stop name, readiness, chosen option and updated workout effect.
- Open **Expand map** in portrait. Spread two fingers around a snowy peak and pan across the valley. Lift one finger, then both. Check that the map stays steady and the gesture leaves no extra marker. Tap a slope, rotate to landscape and compare the reading with the cost of a climb. Ask the player what the two numbers mean. Use the location menu and **Reduce map**. Confirm the location and page position survive closing.
- On a supported phone, use **Share** on a race result. Check that the sheet shows the 42 t question and the `/freight` link. Cancel, then check the result and copy option. Open the Lucerne postcard and start sharing. Check the image preview and cancel before sending anything. Confirm that the trip is intact. On a device without file sharing, check the PNG download.

## Record the result

Keep a short aggregate tally for each task of independent completions, completions with a hint and blockers. Note device class, browser, affected control and reproducible steps. Ask permission before quoting feedback. The [difficulty audit](balance.md) is synthetic. Use player feedback to distinguish an unclear action from a genuinely difficult climb.

The two Hauenstein paths and distances are covered by the [browser checks](../tests/journey.spec.ts). The physical-device, screen-reader and volunteer sessions are still pending.
