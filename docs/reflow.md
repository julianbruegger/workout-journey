# Larger text on Journey and Route

## Built

At narrow widths, the [journey header](../src/style.css) can move the account and restart controls onto a separate line. At standard text size the narrower logo and spacing leave room for **Connect Hevy** and **Restart demo** in the first row at 320 px. At tight widths the four navigation buttons and the [Breach Press link](interface.md#security-operations-center) hide their icons to keep the labels on one line. With larger text the controls can wrap across rows. The camera strip stays inside the scene. The vehicle picker and obstacle readings can wrap under their labels. The route distance can take a separate line below the station names and wrap between the current and total distance.

On [Route](map.md), the camera modes and station or obstacle tabs wrap as space runs out. The climb profile keeps a minimum width for each reading. The active stop and its requirements can wrap independently. The header button moves focus past the map to the obstacle selector.

The [workout player](interface.md#watching-trip-highlights) keeps each figure with its label. The figures can move onto a second row on a narrow screen.

On short landscape screens at least 660 px wide, the single-race selector and track sit beside the question or result. A player can see the lanes while choosing the winner. The [cow race](gameplay.md#beat-berta) has separate checks for a 667 × 375 phone and enlarged labels. Results can scroll vertically if the user needs larger type.

The [sample challenge](challenge-card.md) keeps the score and controls within the race dialog. With larger type, the selected workout label can wrap. The camera controls move below the Alpine scene, and the three vehicle readings stack in rows.

## Decisions

At a 24 px minimum font size, the label **Climbed** extended 14 px beyond its column on a 320 px screen. Size each item to its contents and allow the row to wrap. This can require vertical scrolling, so the [player test](../tests/tripHighlights.spec.ts) also checks individual label widths.

At 320 px, enlarged map tabs used to extend to 324 px. Allow the columns to shrink and the buttons to wrap. The terrain measures its own caption boxes. It may omit a nearby label before covering a pin. Selecting the location gives its label priority.

The header and route bar use container widths measured in `ch` so their layout responds to the rendered type as well as the viewport. Keeping the distance in the normal text flow when space is tight lets the bar grow with its contents. The progress marker remains on the track. The [comparison window](route-comparison.md) wraps long balances and keeps short camera labels such as **Ride** intact. A large minimum font can move the first choice below the fold. Scrolling vertically preserves the text size and the controls.

At 320 px with 24 px minimum text, the camera controls wrapped across the rider. The container query uses character widths so the controls get a separate row when necessary. A visible label mirrors the native picker at that size because the browser cropped the selected weight. Vertical scrolling keeps the enlarged controls usable.

[Your timetable](interface.md#your-timetable) uses the width of 28 digits in the board’s own type as the threshold for switching from three columns to a vertical layout. A fixed phone breakpoint split “Workouts” over three lines with a 24 px minimum. Keep the table headings available to assistive technology in the stacked view. Show the unit beside each count.

## Verification

At 320 × 568 px the [station test](../tests/reflow.spec.ts) expands all 17 remaining stops at the sample fir. It checks the width of each control and cell, verifies the vertical layout at 24 px and checks that every station name fits on one line.

A Chromium survey checked the opening question, race result, both mountain questions and score ticket at ten viewport sizes from 320 × 568 to 1280 × 720, including 568 × 320 landscape. With standard type and a 24 px minimum, all 100 views fit horizontally. Standard views at least 568 px tall fit vertically. The [challenge tests](../tests/freightChallenge.spec.ts) check the larger picker, the camera position relative to the railway and access to a rematch.

The [map test](../tests/reflow.spec.ts) checks 24 px text at Hauenstein, verifying document width, caption clearance and keyboard access to the 48 t shortfall. The [obstacle test](../tests/obstacles.spec.ts) repeats the shortcut at a working-set check. Both passed in Chromium, Firefox and WebKit. See the [37-location sweep](map.md#verification) for the broader caption check.

The signed-out header used to push the bottom of **Wait** and **Take detour** to 604 px on a 320 × 568 screen. With **Connect Hevy** visible, Chromium now puts the bottom of the race button at 535 px on entry and both choices at 556 px at Hauenstein. The [touch test](../tests/compact.spec.ts) checks both signed-out and demo-only headers before any scrolling. Both layouts passed in Chromium, Firefox and WebKit. A separate Chromium check with **Connect Hevy** visible found both actions on screen before and after the first workout across 24 sizes from 320 × 568 to 1920 × 1080.

In Chromium with a 24 px minimum font, the old 320 px layout extended to 424 px. Stats and the right side of the vehicle picker sat outside the initial viewport, and the distance overlapped station names at 420 px. The [reflow test](../tests/reflow.spec.ts) checks for horizontal scrolling, clipped controls, misplaced distance text and a detached picker arrow. It takes the climb in a sample demo, selects the freight train, then takes the detour in a temporary replay.

TypeScript passed. The reflow and [compact touch](../tests/compact.spec.ts) tests passed in Chromium, Firefox and WebKit against the local production image. Chromium uses its native minimum font setting. Firefox and WebKit use 24 px style overrides on the tested controls. At the default text size, both Hauenstein choices remained visible without scrolling at 320 × 568. The [first-stop checks](../tests/journey.spec.ts) passed across ten viewport sizes in the demo and replay in all three engines. Those checks assume the account service is available. An outage banner can push actions below the fold. These browser checks use synthetic data. Physical devices and operating system text preferences still need manual checks.
