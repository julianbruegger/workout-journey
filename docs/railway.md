# Miniature railway and village

## Built

The [railway models](../src/miniature/railway.ts) use original Three.js geometry. The Alps and Black Forest have a warm stone viaduct with 15 open arches, projecting keystones and tapered piers. Regions 2 through 5 have a girder bridge with diagonal bracing. Both bridges have steel rails, individual sleepers and a deck with raised edges. The Arctic version has snow on the edges.

The village has a bell tower, six chalets, pitched roofs, chimneys, timber balconies, shutters and window frames. Northern regions use red siding. Snow covers the roofs in the Arctic. These are illustrative landmarks with dimensions chosen for a toy railway.

### Alpine crossing

The [Alpine film](../src/miniature/alpineFilm.ts) follows 65 km of the [terrain railway](map.md#railway-through-the-mountains) from Pilatus Kulm to Hauenstein. Watch the sunrise and waterfall above the lake, the wheels on the bend at Lucerne, then the illuminated bore and the view back down the valley. The preview stops before the striped gate. The bypass view omits the bore and replaces the signal with a gold direction board. Both previews end at the same junction. The detour still costs [45 km of rolling power](gameplay.md#movement) on a real trip.

The downhill grade, snow line and height of a bridge are scenery. Only crossing the Hauenstein climb costs 160 m of ascent. The short ride ends here. **Continue to Narvik** opens the [through ride](map.md#ride-all-six-regions) at km 65.

### Regional crossings

**Built.** The [full film](../src/miniature/regionalFilm.ts) starts on the Alpine model with the gate rising on approach. At Hauenstein the camera cuts to a [continuous railway](terrain.md) through Basel and all the way to Riksgränsen. Forests, turbines, coastal boats and the Kiruna ore works appear in sequence. The camera turns behind the train for the cut to the existing daylight crossing and terminus. The [landmark guide](landmarks.md#landmarks-on-the-through-ride) lists places to pause.

**Decisions.** The regional line uses the same graded rail survey, viaducts and articulated vehicles at a smaller scale. Treat the ends as film cuts so that each crossing retains its detailed local relief. The six landscapes share one moving camera between those cuts. Its distance, yaw, elevation and lighting depend on the kilometre. Wider framing keeps the freight wagons in shot. The higher Swedish views reveal the boats beyond the bridge.

**Verification.** The [camera checks](../src/miniature/regionalCamera.test.ts) sampled 27,660 combinations of distance, vehicle and aspect ratio on the bundled terrain, including both ends of the connecting track. All carriage corners stayed in frame and sampled sight lines cleared the ground. The lights returned to the same colours on rewind. Reviewed the gate, regional landmarks, both cuts and Narvik in Chromium. Check sustained playback and memory on a physical phone.

## Decisions

- The [moving model](../src/miniature/crossing.ts) follows rail length between successive half-kilometre samples. The film extends the approach behind Pilatus to support both freight wagons. This can change the first few grades slightly from the map. The bogies follow the same surveyed curve as the bridge.
- The [camera](../src/miniature/alpineTrack.ts) follows the bike and handcar into the tunnel. It moves above the cab on longer vehicles to keep the exit visible. Two open halves of the [portal](tunnel.md) meet on the straight descent at the same grade. The front enters at km 28 and emerges near km 42. The stationary Journey portal keeps its dark end wall.
- The playhead drives the sun, drifting shadows, waterfall spray and wheels. Snow comes from the terrain's elevation and slope. The [renderer](../src/miniature/alpineFilm.ts) uses the bundled grids and no second animation clock. A seek restores the same weather. The bypass is a visual alternative on the same playhead and does not plot a new geographic alignment.
- The bridge is straight along local X. Its rails run from −90 to 90 with their tops at Y = 0 and centres at Z = ±0.7. All 15 spans use the same 12-unit spacing. This gives the vehicles a predictable contact surface and keeps the bridge independent of camera placement. The eyes of the arches stay open all the way through.
- In [Journey](scenery.md), the bridge repeats every span. The camera follows the vehicle as the deck slides underneath. At a climb the bridge uses a vertical shear with height equal to grade times horizontal position. This keeps the piers vertical. The vehicle rotates by the arctangent of the grade so each axle follows the railheads without stretching the body. Model angles are exaggerated for readability.
- The village origin is at ground level. Its footprint is about 22 × 12 units. Foundations extend 1.3 units below the origin to hide small terrain changes. The bell tower reaches Y = 9.65. Steep slopes need a level placement area.
- Each group merges its geometry into one flat-shaded, vertex-coloured mesh with shadow casting and receiving enabled. This reduces draw calls and keeps the scene independent of texture requests. Moving individual buildings or sleepers would require changing the geometry before merging.

## Verification

Three [Alpine geometry tests](../src/miniature/alpineTrack.test.ts) passed on Node 24. They check the rail path, vehicle and camera clearance through the bore, an open sight line in both directions, switching routes and repeatable shots with all four vehicles at four aspect ratios. The existing crossing, tunnel and relief track suites passed.

A separate check on the bundled Alpine grid sampled 5,240 camera poses across both routes, four vehicles and five aspect ratios. No start or finish was cropped. All 1,460 bounding corners sampled inside the tunnel cleared the walls. A Chromium WebGL review covered the sunrise, lake, wheels, crest, both ends of the tunnel, tram roof, trailing wagons and bypass sign. Performance and repeated graphics recovery on physical phones remain unverified.

An isolated Chromium WebGL review at 1024 × 560 showed the stone and girder bridge variants, chalet details and snowy roofs. A Node check of all six regions verified finite coordinates, unit normals, one mesh per group and matching shadow flags. Downward ray samples hit both rail tops at Y = 0 along each bridge. Horizontal rays passed through every span at Y = −9 and hit the neighbouring piers. The stone bridge has 8,874 triangles, the girder bridge 8,040 and a village 3,864 to 4,032. The model checks do not measure frame rates on physical phones.
