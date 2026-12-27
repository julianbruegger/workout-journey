# Miniature railway landmarks

## Built

[`makeLandmark(region)`](../src/miniature/landmarks.ts) creates original scenery for the middle four [journey regions](scenery.md). The Alps and Arctic return empty groups. The parent landscape controls placement.

| Region | Landmark | Height above ground | Triangles |
| --- | --- | ---: | ---: |
| 1 · Black Forest | Three-tower castle with battlements and a pennant | 8.79 | 648 |
| 2 · Northern Germany | Two wind turbines with red blade tips | 8.61 | 704 |
| 3 · Denmark | Striped lighthouse and keeper’s cottage | 8.92 | 964 |
| 4 · Sweden | Red timber boathouse on a wooden jetty | 7.42 | 760 |

### Landmarks on the through ride

The [regional film](../src/miniature/regionalScenery.ts) places buildings and trees on one [terrain model](terrain.md) from Hauenstein to Riksgränsen. During the [full ride](next-rides.md#4-make-the-mountains-feel-continuous), pause and seek to any of these views. The structures are illustrations. Passing them leaves the trip and its fuel unchanged.

| Region | Places to look |
| --- | --- |
| Alps | Basel village and its steeple near km 100 |
| Black Forest | Fir-covered hills with castles near km 257 and 553 |
| Northern Germany | Turning wind turbines around km 755 and suspended cargo at the Hamburg cranes near km 960 |
| Denmark | A coastal steamer at km 1250, the striped lighthouse at km 1350 and sailboats over the Great Belt |
| Sweden | Red timber boathouses around km 1840, 2200, 2500 and 2610, autumn trees and a second steamer at km 2690 |
| Arctic | Snow-covered roofs around Boden at km 3060 and the red ore works at Kiruna near km 3400 |

## Decisions

The model origin is at ground level with Y up and the front facing positive Z. Foundations stay within five world units of the origin and extend 1.66 to 2 units below ground to hide small terrain variations. The silhouettes and colours echo the postcard art. The landmarks are illustrative and do not mark real buildings along the route.

Each Journey landmark uses one flat-shaded mesh with painted vertices and no texture requests. This keeps draw calls low. The Journey turbine blades are fixed in place, and the lighthouse lantern uses coloured geometry without a light source.

The through ride turns the rotors and rocks the sailboats from the current kilometre. This makes a rewind repeat the motion without an idle animation clock. Landmarks and villages reuse geometry. Grouping trees by 240 km stretches lets the camera skip distant trees. Only occupied slots in each batch reach the renderer. Terraces use a nearby dry plot and a stone base to span changes in elevation. A steep coast may leave no space for a village. Jetty piles and hulls use the water surface.

## Verification

`npm run typecheck` passed. A Node geometry check covered all six regions, including the two empty groups. The four meshes had finite positions and colours, unit normals, shadow casting and receiving, and foundations within the intended radius. An isolated 1080 × 320 Chromium WebGL render showed the four models from the front left. The isolated check does not cover terrain occlusion, mobile cropping or frame rate.

Both [through ride tests](../src/miniature/regionalScenery.test.ts) passed. They check landmark placement on the bundled elevation grid, clearance behind the railway, triangle count, repeatable motion and disposal of shared objects. An offline survey of the km 1410 pose found 290,778 vertex positions more than four model units behind the rail centre at matching X. The 13 distinct geometries and instance buffers used about 2.1 MB of typed arrays. This excludes the terrain, train and driver allocations. Physical phone performance remains unverified.
