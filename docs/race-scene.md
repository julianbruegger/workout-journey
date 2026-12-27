# Alpine race scene

## Built

The [race renderer](../src/miniature/raceScene.ts) places the green freight locomotive and the red rail bike on two parallel stone viaducts. The front of each vehicle starts at the same marked point. The rider pedals ahead as the freight train rolls to a stop. A tracking camera keeps both in sight beneath the moving [cable car](gondola.md).

`raceScene(canvas)` returns `draw(progress)` and `dispose()`. The caller supplies progress between 0 and 1. Drawing 0 restores the start, drawing 1 shows the finish immediately, and redrawing the same progress after a resize updates the framing. The caller owns timing, reduced motion, context loss and fallback. The scene has no animation loop or workout data.

## Beat Berta

[Beat Berta](gameplay.md#beat-berta) replaces the bike and near bridge with a [walking Alpine cow](models.md) on a flowered meadow. She walks six strides toward a bale of hay. The freight train uses the upper track. Both start level and stop on the first finish. [Watch the 2.4 t race](beat-berta.mp4).

Pass the current fractions of the two lanes to `draw(progress, {cow, train})`. Omitting them restores the original race. The [meadow](../src/miniature/lunchTrack.ts) is built on first use, and switching modes reuses one landscape and WebGL context. Both racers use the same clock. The [illustrated fallback](scenery.md#beat-berta-in-2d) takes the exact fractions on context loss, and reduced motion skips directly to the result.

A fixed camera makes a tie legible. The two lanes have different depths, so the freight lane spans more world units. Projecting the front of the train and both chequered markers to the same screen positions as the cow’s course keeps the finish aligned when the window changes size. The [race rule](../src/game/berta.ts) decides the winner, even when the gap is smaller than a screen pixel.

## Race Your Past Self

**Built.** Choose **Journey → Race Your Past Self**. The fictional rail bike stops at km 65 and plays [day three](gameplay.md#race-your-past-self). Continue with **Race Your Past Self** or choose the 28-day sample in **Race periods**. On a trip with both periods available the race opens on your comparison. The upper rider wears teal with double stripes. The current rider wears red on the lower viaduct. Both lanes have text labels, a common main-line scale and separate bypass readings. The diamond and circle repeat the lane positions below the bridges. When the riders separate, the gap and gold bypass branches mark the route overview.

**Controls.** Start or pause, use the arrow buttons or move the race timeline to a workout or automatic departure. **Fork** pauses the sample on the day-15 bypass. **Results** skips to the end. **Why?** returns to the relevant event when one can be identified. The sample finishes at km 115 and km 70 after 115 km of travel each. Hiding the tab pauses the race. With reduced motion, step through the events or show the result directly.

**Decisions.** The [player](../src/PastRacePlayer.tsx) advances one event per step and compresses idle days. Only the visuals interpolate between checkpoints. The [two vehicles](../src/miniature/twinTrack.ts) use the same projected scale despite different depths. Distance along the main line moves the front of each train. Actual travel, including bypass payments, drives wheel rotation. The overview marks the junction with a branch. Its shape is schematic. A [shared renderer](../src/RaceTrack.tsx) owns graphics loading, resize and the fallback to illustrated vehicles on the same clock. It stops drawing when the playhead stops.

**Verification.** The [projection tests](../src/miniature/twinTrack.test.ts) checked five aspect ratios, three positions, four vehicles, wheel movement in place and rewinding. The [browser tests](../tests/pastRace.spec.ts) passed in Chromium, Firefox and WebKit. Coverage includes the 320 × 568 layout, a keyboard and motion preference change, graphics loss, automated accessibility, account replacement, a 10,000-session history, a background edit and the sample-only invitation. A human playtest still needs to establish whether the change of lead and 45 km gap are clear unaided.

## Decisions

- Separate the tracks vertically so the cab never hides the rider. The bridges share geometry and materials. The [Alpine landscape](scenery.md) sits farther back to keep the foreground trees off the track. The sunlight stays in its original position.
- Use the same [moving models](models.md) as Journey. Their front ends line up using measured geometry. The wheels roll with the vehicle movement. The locomotive stops after 59% of the animation while the bike continues to the end.
- The camera shows a short, exaggerated race. With the same non-leg lifting volume on an open track, the rail bike [travels about 2,667 times as far](gameplay.md#movement) as the freight train. The scene compresses the difference so both vehicles remain legible. On narrow screens the freight wagons can extend beyond the left edge.

## Verification

`node --test src/miniature/raceScene.test.ts` passed both tests. The geometry check projects the bike and locomotive through 33 poses at each of five sizes from 280 × 180 to 680 × 245. It checks the common start, a growing lead, separation and framing. The second test checks returning to the start after a resize and releasing the shared bridge geometry once.

The [lunch race test](../src/miniature/lunchTrack.test.ts) checked 195 projections covering the three sample loads at five sizes. Both lanes remained separate. It checked aligned starting and finishing positions, the lead on each sample, switching back to the bike, and disposal. [Walking tests](../src/miniature/walkingCow.test.ts) cover foot contact and returning to the initial pose.

TypeScript passed. Rendered the start, midpoint and finish in isolated Chromium at 320 × 180 and 680 × 245, plus the finish at 280 × 180. Reviewed the silhouettes, rails, checkered markers, mountain skyline and gondola. Physical phone performance remains unverified.
