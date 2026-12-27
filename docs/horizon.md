# Forward view of the railway

## Built

The [Ride camera](scenery.md) looks along the rails towards three overlapping ranges. Snow covers the high Alpine and Arctic rock faces. The Black Forest has a wooded skyline. Fields, coastal hills and autumn slopes take over in northern Germany, Denmark and Sweden. In those three regions the bridge disappears into a wooded cutting. Its trees rise with the ground as the rails tilt.

The [horizon model](../src/miniature/horizon.ts) uses the existing sun, sky and fog. It adds no animation clock, requests or game rules. The [route map](map.md) uses separate elevation grids.

## Decisions

- Shape the central divide by hand with the main summit at model coordinates (86, 24.5, −26). Vary the spurs, snow line and trees with a seed per region. Revisiting a landscape restores the same silhouette. The ranges illustrate the journey and reuse the same high ridge in both snowy regions.
- Merge the ranges and distant firs into one mesh. In regions without a tunnel, a separate bank rises near X = 69 to hide the moving end of the [bridge](railway.md). The bank scales vertically around a buried base while the distant skyline stays fixed. Updating the height of each instanced fir keeps its roots on the slope and its crown the same size. This costs two additional meshes in those regions.

## Verification

The miniature tests and TypeScript passed. The four [horizon tests](../src/miniature/horizon.test.ts) check reproducibility, finite geometry, disposal, tree placement and summit framing at aspect ratios 1.55 and 4.7. At grades 0 and 0.155, 768 sight lines from the four vehicle cameras to the bridge ends all hit the bank first. The six variants add 4,305 to 5,982 triangles each.

Reviewed 390 px Ride frames for the snow peaks and the three wooded cuttings. Performance and camera gestures on physical phones remain unverified.
