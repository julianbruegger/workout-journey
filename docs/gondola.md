# Alpine cable car

## Built

[`makeGondola()`](../src/miniature/gondola.ts) creates a red cabin with wraparound windows, a Swiss cross on each broad side, a vertical hanger, two rollers and an inclined cable for the [Alpine landscape](scenery.md). The model exposes a Three.js `group` and a `move(fraction)` function. The scene controls placement, timing and visibility. The cable car has no effect on the journey or its climb costs.

In local units the cable runs from (−60, −19.2, 0) to (60, 19.2, 0). The trolley starts at the centre. Passing 0, 0.5 or 1 puts the trolley at X = −5, 0 or 5 with Y = 0.32 × X. Finite values outside the range clamp at the ends. The cabin is 2.24 wide, 2.02 high and 1.54 deep. Its floor hangs 3.08 below the cable centre.

## Decisions

The cable car appears in the valley view. The [Ride camera](scenery.md#ride-behind-the-train) hides the cable assembly because it would run out of the frame across the foreground. The cable stays fixed while the second mesh translates along it. This keeps the cabin upright without updating individual vertices. Two meshes use 462 triangles in total. Flat colours, clipped corners and a broad white cross keep the silhouette distinct at a distance. The roller wheels stay fixed relative to the hanger. The model omits cable sag and cabin sway so the scene can set any position directly without running a separate animation loop.

## Verification

`npm run typecheck` passed. A Node geometry check confirmed finite attributes, unit normals, 101 positions on the cable, both endpoint clamps, an upright cabin and disposal of both geometries and materials. An isolated Chromium WebGL render at three camera positions showed the suspension and windows up close and the red cabin at a distance of 55 units. The integrated default view at 360 px shows the cabin to the left of the summits at Hauenstein. Users can turn the camera away from it. The model tests in `npm test` check that the suspension follows the cable and stays upright. Performance on physical phones remains unverified.
