# Exploring the relief map

## Built

The [camera controller](../src/miniature/reliefCamera.ts) works on both 3D [route maps](map.md). Drag with one finger or the mouse to rotate and tilt. Spread two fingers to zoom in around their midpoint. Slide both fingers together or hold Shift while dragging with the mouse to move the landscape across the screen. A single tap passes its screen coordinates to the terrain elevation reader. Lifting a finger after a pinch leaves the reading alone.

The camera accepts the existing zoom, turn, tilt and reset buttons. With keyboard focus on the canvas, the arrow keys move the viewing window by 12% of its width or height. For example, moving the view right slides the landscape left. Use + and − for zoom, Enter for elevation and Home for reset. Reset restores the opening angle, 1× zoom and centred position. All of these controls operate on the view alone.

**Expand map** opens the [terrain frame](../src/TerrainFrame.tsx). The native location menu includes the full route, train, 21 stations and 16 obstacles. **Reduce map** and Escape bring keyboard focus back to **Expand map**. The existing canvas moves between the two layouts. Its location and dimensions can change, so gesture handling measures the live canvas bounds.

## Decisions

- On the local stretch from Hauenstein up to Basel, look back toward the Alps. The steeper starting view keeps the snowy ridge above Lucerne and Pilatus on a phone. The north arrow turns to reflect the change in direction since departure. Wide maps show a little more terrain on this stretch so the summit clears the frame. Narrower maps already have room above the ridge when the railway fits the available width. Reset restores the local framing, and the Europe view keeps its usual orientation.
- Each pinch starts with a fixed scale, distance and midpoint. The controller keeps the same point between the fingers as they move, up to the pan limits. Calculating each change from this shared starting position prevents a two-finger pan from shrinking the scene at maximum zoom when one finger reports its movement first.
- Zoom ranges from 0.68× to 3×. Spacing under 16 CSS pixels counts as 16 pixels to prevent tiny movements between nearly coincident contacts from causing a large zoom. Pan is measured in fractions of the viewport. Extra travel above 1× accounts for aspect ratio and tilt so the tray remains within reach even in a shallow landscape view.
- The first two contacts control the pinch. When contacts change or a camera command runs, the next movement starts from the new positions. Pointer capture keeps a drag working past the canvas edge. Cancellation, lost capture and teardown remove active contacts. If capture is unavailable, leaving the canvas ends the gesture.
- A primary contact must remain within six CSS pixels of its starting point to count as a tap. This allows small finger tremors while measuring a peak. Shift, multiple contacts, cancellation and movement beyond that radius cancel selection for the gesture.

## Verification

Run `node --test src/miniature/reliefCamera.test.ts`. Eight tests passed, including an off-centre pinch, a pan at maximum zoom, contact replacement, capture loss, resize, button controls, tap suppression and teardown. TypeScript passed.

Compared ten starting angles for Hauenstein in Chromium, then checked the chosen [phone view](screenshots/14-hauenstein-map.png) at 320 × 568 and 375 × 812 px. The first climb and the marker for the train remain separate. At 667 × 375 px, the ridge had 13 CSS pixels of clearance in the inline view and 14 in the expanded view in Chromium. The [landscape check](../tests/terrain.spec.ts) measures the first row of terrain in the middle third of each map. The [caption survey](map.md#verification) covers all stations and obstacles at two text sizes.

An isolated Playwright check used an offset 320 × 240 CSS pixel canvas with network access disabled. Chromium, Firefox and WebKit passed a mouse drag beyond the canvas, Shift-drag, tap selection, a pinch from 1× to 2× with a moving midpoint, a single tap after the pinch and disposal. Chromium used emulated touch input for the pinch. Firefox and WebKit received synthetic pointer events for that step. This check exercised the controller alone. On physical devices, verify pinch and release near the map controls and check that the selected peak stays under the fingers until the pan limit.
