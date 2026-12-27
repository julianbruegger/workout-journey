# Mountain tunnel

## Built

The [tunnel model](../src/miniature/tunnel.ts) frames the view ahead of the train on the [miniature railway](railway.md). The entrance has 15 wedge stones, two tapered buttresses, a decorative course of capstones and four lamps inside the arch. Angular rock and a dozen fir trees rise above the opening. The Alpine portal uses ochre stone and carries a brass-edged red shield with a white Swiss cross on the keystone. The Black Forest has warmer brick tones and the Arctic version has blue stone and snow.

`makeTunnel(region)` returns a Three.js group. Place its origin at rail height on the front face with the track running towards positive X. The opening is 5.2 model units wide and about 5.84 high. A dark wall closes the barrel 6.4 units behind the entrance. The train stays in front of this scenic model. The entrance adds no stop, fuel cost or change to the route.

The [Alpine crossing](railway.md#alpine-crossing) in Route has its own open tunnel. The train and camera pass through a lit bore and emerge into daylight. **Skip tunnel** shows the same route in the open. See the [clearance checks](railway.md#verification) for the through ride.

## Decisions

- Keep the portal upright on a slope. The barrel has enough headroom for the [tram](models.md) pantograph at the steepest displayed grade of 0.155. The dark wall hides the end of the repeated rails from the approach camera. A camera travelling through the entrance would need a longer, open bore.
- Combine the masonry, trees and rock in one mesh. The four lamps share a second, instanced mesh with an emissive material. The Alpine model uses 1,064 rendered triangles and each other version uses 1,023. The lamps glow without illuminating nearby surfaces.
- Use seeded variation to keep the silhouette stable across visits. The tallest tree or ridge stays below 12 model units to leave space for the distant skyline.

## Verification

`npm run typecheck` and all eight tests in `node --test src/miniature/tunnel.test.ts src/miniature/models.test.ts` passed. The [tunnel tests](../src/miniature/tunnel.test.ts) cast rays along level and maximum grades for the deck and all four vehicle envelopes in each region. They check the crown, lamps, closed back, capstones, regional crest, vertex data, triangle budget and geometry disposal. At 390 px the rendered Ride view showed the shield above the tram at Hauenstein and the snowy portal above the rail bike at Gällivare. Performance on physical phones remains unverified.
