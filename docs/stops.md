# Trackside stops

## Built

[`makeStop`](../src/miniature/stops.ts) creates a miniature obstruction at rail height for any of the 16 [route obstacles](gameplay.md#route-reference). Ten climbs share a hinged semaphore, a striped crossing board and a lamp that [turns green](scenery.md#clearing-the-gate) once the board is upright. The six working-set checks keep their fixed red signals and distinct silhouettes.

| Route km | Model | Triangles including lamp |
| --- | --- | ---: |
| All climbs | Hinged barrier with diagonal stripes | 548 |
| 240 | Fallen fir with layered boughs | 536 |
| 900 | Bolted timber gate with padlock | 456 |
| 1230 | Windsock and lowered barrier | 604 |
| 2130 | Bridge handwheel and crank | 716 |
| 2400 | Six stacked logs | 1,056 |
| 2980 | Snowdrift and striped depth stake | 728 |

An active detour has a [golden direction board](../src/miniature/diversion.ts) on the near edge of the bridge. A dark arrow bends to the right above a red and cream post. The board appears in both the valley and Ride while extra distance remains. Waiting keeps the red stop. The cow takes precedence during a break. The board disappears on rejoining the main line.

## Decisions

The [railway](railway.md) runs along X. The post stands behind the rails at Z = −1.82 on climbs and −1.15 elsewhere. Its lamp turns 0.62 radians toward the approaching vehicle so that the lens is visible from [both cameras](scenery.md#ride-behind-the-train). The forward camera leaves extra track between the vehicle and the stop to keep the signal in sight past the cab. Angling the boards across the track makes the stripes visible from the valley. The windsock replaces the horizontal arm to keep its shape clear. The snowdrift's underside is compressed to keep it within the girder deck.

Vertex colours and flat shading keep the fixed parts in one shadow-casting mesh. A separate emissive lens stays visible in Arctic light without a point light or extra shadows. On climbs, two extra meshes let the board pivot through 90° about its gold pin and the semaphore rotate through 54°. The containing scene controls placement and disposal. Models have no effect on requirements or costs. A route change that moves a working-set check needs a matching entry in the model selector.

The diversion post stands at Z = 1.57 on the [bridge kerb](railway.md). The panel extends out over the edge to leave the widest vehicle clear of the sign. The valley camera makes space for the board beyond each vehicle. Ride brings the board closer to the cab and turns its face toward the rider to keep the tunnel entrance in view. Scale varies with vehicle length to keep the arrow legible. A manual close-up can crop it. Each workout brings the next board towards the vehicle with the existing deck motion. One mesh combines the rim, enamel face, rivets and post. It needs no texture or separate animation loop.

## Verification

The [gate tests](../src/miniature/gate.test.ts) build all 16 stops and check mesh counts, finite positions and unit normals. The raised hardware leaves room for the tram, including the pantograph, and both freight wagons. All four vehicles pass the signal with 5 km of savings in either perspective.

### The conductor’s camp

**Built.** Choose **Add demo workout → Wait**. Select **Skip 8 demo days** three times to see the conductor with a tent. Skip once more to see the vegetable garden and read Berta’s new excuse below the workout. Both scenes appear in the valley, Ride and illustration. Taking a detour or clearing the stop packs up the camp. Berta’s [printed pass](postcards.md#rest-day-pass) stays the same.

**Decisions.** The [selector](../src/game/journeyView.ts) counts days at the current blocked signal, including arrival as day 1. The tent appears on day 19 and the garden one week later, on day 26. Only a saved **Wait** qualifies. Unanswered stops normally divert on day 15. A future dated bypass can keep the train still in replay but never earns a camp. A workout that leaves the signal blocked keeps the camp even if the cow goes home. The [model](../src/miniature/camp.ts) uses one static mesh, with the platform on the visible side of the viaduct for each camera. Rebuilding that small mesh on a camera switch keeps it clear of the rails without extra rendering while idle.

**Verification.** The [selector tests](../src/game/journeyView.test.ts) passed at both time boundaries, with a scheduled bypass, an unanswered stop, a further workout and clearance. The [model test](../src/miniature/gate.test.ts) verified track clearance and disposal for both versions of the lookout. The [browser test](../tests/gate.spec.ts) followed both stages, reloaded and cleared the signal in Chromium, Firefox and WebKit. Reviewed the garden in Chromium at 320 × 568 with the bike, tram and freight train. Physical phones remain unverified.

### Diversion and camera checks

Reviewed the integrated scene at 360 px in Chromium with all four vehicles at Hauenstein, all six working-set checks on the rail bike and the cow at Boden. The camera frames the full vehicle and the stop in the default view. Touch and performance on physical phones still need testing.

TypeScript and the ten [diversion](../src/miniature/diversion.test.ts) and [Ride](../src/miniature/rideCamera.test.ts) tests passed. The 341-triangle board clears all four vehicle bodies. In 432 projections across six viewport sizes, both cameras and nine angles at normal zoom, the sign stayed in frame beyond the cab. The face remained wider than 15 CSS pixels and clear of the camera controls. The tests also check placement during travel and release of the mesh and material. Screen projection alone cannot establish how easy the arrow is to recognise on a physical phone.

Reviewed all four vehicles at 320 × 568 in the valley, Ride and illustration. The [phone capture](screenshots/08-detour.png) shows the rail bike at Hauenstein. The next workout button fit at six viewport sizes from 320 × 568 to 1920 × 1080.
