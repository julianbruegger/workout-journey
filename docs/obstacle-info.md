# Obstacle status and remaining distance

## Built

[`obstacleInfo`](../src/game/obstacleInfo.ts) describes one obstacle using the current [journey](engine.md), vehicle, obstacle and waiting flag. It returns the route state, remaining distance in kilometres, current readiness, required and missing leg volume in kilograms, and available and missing working sets. It reads the simulation result without advancing time or changing the trip.

| State | Meaning |
| --- | --- |
| `blocked` | The vehicle has reached the obstacle and needs a decision. |
| `waiting` | The player chose to wait, or replay has a later decision scheduled. |
| `detour` | The vehicle is still paying for the bypass. |
| `bypassed` | A chosen or automatic detour is fully paid. |
| `passed` | The vehicle cleared the requirement directly. |
| `next` | This is the next obstacle on the open route. |
| `ahead` | Another obstacle comes first. |

The [map heading](map.md#navigation) uses the same status and balance as the obstacle panel. Select it to move directly to the details without dragging across the terrain. This shortcut is available for the active obstacle in the local and atlas views.

Selecting a station, climb, working-set check or detour on Journey opens the [route map](map.md) with keyboard focus on **Choose station** or **Choose obstacle**. The selector describes the visible details. For example, at Hauenstein it includes the climb, saved distance, remaining leg power and bypass cost. Changing the selection updates a live region with the place name and its details.

## Decisions

- The Journey shortcut disappears when Route opens. Focus its destination before positioning the panel so the first Tab stays near the details on short screens. Previous and next arrows keep focus for repeated steps. When an arrow becomes disabled at the end of the list, focus returns to the selector. Expanded maps, pins and profile jumps keep their own navigation.
- The [obstacle panel](../src/ObstaclePanel.tsx) uses the displayed details for the accessible description. The readiness meter supplies its text value and the caption below it is hidden from assistive technology to avoid repeating the balance. **Back to train** stays outside the announcement as a separate keyboard stop.
- Match obstacles by their main-line kilometre. A bypass appears in the event log as soon as it starts, so the current detour takes priority over that event. Clearing a climb or paying a bypass can leave the marker exactly level with the obstacle.
- `aheadKm` measures travel to a marker. It is zero at or beyond that marker. Future markers include any unpaid detour distance. Use `trip.detourKm` for the active bypass and `trip.bankedKm` for stored rolling power. Keeping saved travel separate avoids assuming a route choice.
- The [detour readout](../src/Detour.tsx) supplies the same distance wording to the active obstacle, Journey, Trip log and the workout preview. A remaining 1 kg of rolling volume on the rail bike reads **1.67 m left** even when the covered distance rounds to the full bypass length.
- `ready` checks current resources against the [game requirement](gameplay.md). Earlier hills can spend fuel before the player arrives, and the simulation expires sets at 14 days. Use the state to describe past crossings because the resources available now can differ from what was spent then.

## Verification

`node --test src/game/engine.test.ts src/game/obstacleInfo.test.ts` passed 21 tests including five status checks. `npm run typecheck` passed. Two synthetic examples illustrate the results.

- The first rail bike workout earns 70 km. Waiting at Hauenstein leaves 5 km saved. Taking the detour uses those 5 km and leaves 40 km extra, so the fallen fir at km 240 is 215 km away. Paying exactly those 40 km leaves the marker at km 65 with the fir 175 km ahead.
- A handcar with 680 t of non-leg volume, 210 t of leg volume and 30 back sets can bypass Hauenstein and reach km 125. The fir is 115 km away and its set requirement is met. Distelrasen is 395 km away, with 150 t missing from its 360 t requirement.

The [browser tests](../tests/obstacles.spec.ts) cover keyboard entry from Journey at 320 × 568, including the Lucerne postcard hint, Hauenstein savings and the working sets for the fallen fir. The route tests also check the signal heading, the 40 km detour balance and the return to station browsing. With five back sets at the fir, both the heading and the details report seven more. The [sync test](../tests/import.spec.ts) follows a new stop and keeps a manually selected station across a second update. Chromium’s accessibility tree showed the selected name, a single tank reading and the remaining bypass distance. Screen reader speech and physical phone input still need verification.
