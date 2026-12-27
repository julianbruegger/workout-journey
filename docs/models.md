# Miniature trains and cow

## Built

[Journey](scenery.md) uses [`makeMovingVehicle`](../src/miniature/models.ts). The rail bike rider pedals with bent knees, wearing a racing helmet, goggles and trailing scarf. The handcar rocks its pump lever and slides two pistons above the timber deck. The red and cream tram has an overhead pantograph. The green freight locomotive pulls two ribbed container wagons. All four vehicles have turning wheel markings. The [map](map.md) uses `makeVehicle` for the same models in their resting pose. The spotted Alpine cow from `makeCow` wears a bell and faces the approaching train.

`makeMovingVehicle(vehicle)` returns a Three.js `group` and a `roll(distance)` function. Supply the absolute distance rolled in model units since the starting pose. Calling `roll(0)` restores that pose. The parent positions and tilts the group, chooses the time curve and handles reduced motion. The model owns no clock and has no effect on the game.

`makeWalkingCow()` returns a `group` facing positive X and a `walk(distance)` function for the [race](race-scene.md). Berta nods her head, swishes her tail and swings the bell on her collar. Move the group along the track and pass its absolute travel divided by the model scale to `walk`. One model unit completes four steps. At any whole stride, including `walk(0)`, all four hooves rest on the ground. Journey keeps the stationary cow.

The model origin lies at track height with Y up. Railheads are at Z = ±0.7. Vehicles travel toward positive X. The following dimensions are world units for visual composition. The [vehicle masses](gameplay.md) drive the simulation independently.

| Model | Length X | Height Y | Width Z | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Rail bike | 3.225 | 2.500 | 1.760 | 4,288 |
| Handcar | 3.680 | 2.280 | 1.847 | 2,304 |
| Tram | 6.950 | 3.845 | 2.424 | 3,864 |
| Freight train | 17.840 | 3.140 | 2.218 | 8,184 |
| Stationary cow | 2.609 | 1.893 | 1.296 | 1,548 |
| Walking cow at rest | 2.609 | 1.893 | 1.296 | 2,348 |

[Preview the last 80 km](map.md#preview-the-last-80-km) uses `makeTrainCars` to position the same moving models on a bend. The freight engine and two wagons each have their own origin. The [Narvik terminus](../src/miniature/terminus.ts) uses longer piers to reach below the terrain.

## Train workshop

**Built.** Below the vehicle details on Journey, expand **Train workshop**. Give the selected vehicle a name of up to 24 characters and apply it to see a nameplate in the landscape. Clear the field and apply again to remove it. Reaching Lucerne at km 15 unlocks **Lake teal** for this vehicle and adds the first souvenir, a lake steamer. Each of the twenty stations after Pilatus adds one souvenir. The shelf lists them from the most recent stop back to Lucerne.

**Decisions.** Keep one name and paint choice per vehicle in tab memory, separately from the demo and account. Reloading, restarting the demo or changing sessions clears the workshop. The [shelf](../src/TrainWorkshop.tsx) and paint eligibility come from the selected vehicle’s current main-line position. A corrected import can therefore remove a souvenir or lock the paint again. Starting a replay hides the workshop until you return. Names stay out of films, route choices, invitations and postcards.

The 3D model and illustration share the teal paint used by the earlier rider in [Race Your Past Self](next-rides.md). A repaint replaces the vehicle mesh while keeping wheel rotation, track position and camera. It changes no workout costs. The private nameplate sits outside the 3D renderer so it survives graphics loss. At narrow widths a long name is shortened on the plate and remains available in the workshop.

**Verification.** TypeScript and the [workshop tests](../tests/workshop.spec.ts) passed in the integrated build. Chromium, Firefox and WebKit checked all twenty souvenirs, switching riders and vehicles, keyboard use at 320 × 568, the corrected sound label, reload and restart. The linked fixture made no account writes and created no demo record. The WebKit reload check passed on its own after timing out during a concurrent run. Check the nameplate and controls on a physical phone.

## Decisions

- Mirror the walking cow's single mesh along X so the bell and ear tag still face the camera. Each hoof stays planted for three quarters of a stride. While planted it moves back by the exact distance the group advances. Two rigid leg segments fold in opposite directions for the front and hind legs. This keeps the walk readable with three supporting hooves and no physics loop. Expand the bounding sphere by 0.2 model units to cover the extended heel without measuring the mesh on every frame.

- For the [crossing](../src/miniature/crossing.ts), accumulate 3D distances between consecutive half-kilometre track samples. Position each rigid body between its front and rear axle groups and use the chord between them for pitch and heading. The freight train needs three meshes here because the rear wagon may still be on the bend when the locomotive reaches straight track. Journey and the static map keep one mesh. The wheelbase is fixed, so individual wheel contacts on sharp curves are approximate.

- Painted geometry keeps the props legible at small sizes and requires no texture downloads. Exaggerated proportions and a compressed train length preserve the silhouette.
- Each model has a single mesh and material. Rotating the spokes and rim stripes by `−distance / wheel radius` shows rolling without making the low-poly tread bounce on its facets. The tread stays tangent to the rail.
- One crank turn drives three rail bike wheel turns. The pedals stay half a cycle apart and level. Two fixed lengths between hip, knee and ankle determine the forward bend of the knee. The handcar pump completes a stroke cycle every two wheel turns. These ratios set a readable cadence for the miniature.
- Moving parts use ranges of the same position and normal buffers. Recompute each from its original local coordinates to avoid drift on repeated or reversed motion. This takes CPU work and up to 55 KiB of changed attributes per moving frame on the bike. It keeps one draw per model per pass, including the freight train's twelve axles. Unchanged distances skip the work. Each invocation owns its resources and the parent calls `release(group)` when retiring it.

## Verification

The [walking cow tests](../src/miniature/walkingCow.test.ts), model and race scene tests passed all nine cases, along with focused TypeScript checks. A 97-pose stride checks the order of lifted hooves, stationary ground contact, normals and rendering bounds. Also checked rewind, disposal and the finish after five or six strides. In a separate sweep of 721 poses the closest pair of same-side hooves had 0.086 model units of clearance. Reviewed nine isolated WebGL poses in Chromium. The stationary cow's position, colour and normal buffers matched the previous version exactly. Physical phone animation remains unverified.

The four [crossing tests](../src/miniature/crossing.test.ts) check distance interpolation, articulation and rewinding on a synthetic bend, disposal, camera bounds and engine costs. A separate survey projected each car's bounding corners on the bundled pass terrain at 121 points per vehicle and 13 aspect ratios from 0.42 to 4.15. All 6,292 projections fit the frame after the camera pulled back for the freight train. This checks cropping only. It cannot detect terrain obscuring a wheel.

Type checking passed. A local Node sweep checked 97 poses per vehicle, including the start and end of a full cycle. It verified matching map and Journey rest positions, ground contact within 0.000001 world units, unit normals, bounding spheres, repeatability, a single shadow-casting mesh and disposal. A second check compared the wheel details to the expected rotation at 181 signed distances per vehicle and verified that the pedals clear the deck.

An isolated Chromium WebGL render showed four poses per vehicle, including the two extremes of the handcar pump. The static cow retained its bounds and rail contact. Reviewed all vehicles at Hauenstein and on the last two climbs at 360 px in Chromium. The [model tests](../src/miniature/models.test.ts) check ground contact on both rails at the maximum displayed grade, motion in both directions, rest pose recovery, normals and disposal. Physical device performance remains unverified.
