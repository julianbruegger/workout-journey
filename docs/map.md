# Route map

## Built

The Route view has three modes. Twenty-one station records include illustrative coordinates, estimated route kilometres and original postcard text. The station selector and arrow buttons offer the same destinations as the clickable map. The gold dot marks actual progress, including while inspecting another station. It disappears if the player is outside the local terrain. Reached stations reveal a message. All 16 obstacles come from the engine.

- **3D terrain** opens a relief model centred on the train, a station or an obstacle. The railway rounds bends between small [station villages](relief-village.md). The selected vehicle follows the rails over [stone viaducts](#railway-through-the-mountains). A mountain marks a climb and a flag marks a working-set check. Drag across the canvas to rotate and up or down to tilt. Camera buttons zoom in and out, turn, change tilt or reset. The red end of the compass needle points north. Its cream backing keeps the needle visible over dark slopes.
- **Full route** shows the whole trip on one European model. Switch between **Stations** and **Obstacles** to see each set of markers without losing the camera angle. Select a pin to return to local terrain. The red line marks the completed main line.
- **Atlas** shows all stations, a red ring around the selected location and a diamond for each obstacle. If WebGL 2 or a grid is unavailable the atlas opens automatically. Choosing a 3D mode retries the load. If focus was in the terrain or its expanded dialog, it goes to **3D terrain** or **Full route** so Enter retries that view. A player using the station selector keeps control of it.

Open **Route** while the train is blocked, waiting or on a bypass. The [active stop](screenshots/14-hauenstein-map.png) appears above the map with the missing leg power, missing working sets or remaining detour. Select the heading to focus **Choose obstacle** and reveal the details. **Back to train** returns to Journey. To browse postcards, choose **Stations**.

## Ride all six regions

**Built.** Beneath any map choose **Ride all six regions** for a 3,600 km journey from Pilatus Kulm to Narvik. The train travels through the Alps, Black Forest, northern Germany, Denmark, Sweden and the Arctic. At Riksgränsen it turns onto the [last 80 km](#preview-the-last-80-km) automatically. **Replay ride** returns to Pilatus. The first 65 km preview also offers **Continue to Narvik** at Hauenstein with the same vehicle and tunnel choice.

- Open the region name or use the arrows to jump between chapters. **Arctic finish** goes straight to Riksgränsen Pass.
- Open the sign in the landscape to pick any of the 21 stations or either pass. Drag the slider to seek. Arrow keys move one kilometre, Home goes to Pilatus and End goes to Narvik. Choosing a destination pauses playback.
- Change vehicles or select ½×, 1×, 2× or 4× speed. Sound starts muted. Use **Skip tunnel** in the opening stretch for the outdoor view. Press Escape to return to the same map.
- **2D** switches to the [illustration](scenery.md#all-six-regions-in-2d). A missing grid or interrupted WebGL context gives the same illustration and **Retry 3D** at the current kilometre. Reduced motion starts paused. Hiding the tab or enabling reduced motion pauses playback.

**Decisions.** The [clock](../src/game/regionalRide.ts) gives the two detailed crossings their original pace and compresses longer stretches. At normal speed the through ride takes 2 minutes 4 seconds. The slider always measures distance from Pilatus. This preview follows the main line with clear signals. It reads just the selected vehicle and leaves workouts, fuel, decisions and postcards untouched. The [earned finish](workout-ride.md#watch-your-finish) still uses the rider’s own history.

| Chapter | Starts at | Film time | Look for |
| --- | ---: | ---: | --- |
| The Alps | 0 km | 0:00 | Morning light, Lucerne and the tunnel |
| Black Forest | 140 km | 0:22 | Castle above the firs |
| Northern Germany | 650 km | 0:36 | Wind turbines and Hamburg cranes |
| Denmark | 1,150 km | 0:50 | Lighthouse and sailing boats |
| Sweden | 1,530 km | 1:02 | Lake cabins, jetties and autumn birches |
| The Arctic | 2,950 km | 1:36 | Snow-covered roofs and the Kiruna mine |
| Arctic finish | 3,520 km | 1:52 | The final viaduct into Narvik |

**Verification.** The [timeline checks](../src/game/regionalRide.test.ts) cover every quarter kilometre, the precise chapter boundaries and all 23 destinations. The [browser tests](../tests/regions.spec.ts) cover playback, touch and keyboard navigation, compact layouts, interrupted graphics, missing elevation data and unchanged saved trips. The [17-second sample](six-regions.mp4) has eight excerpts and a one-second hold at Narvik. Checked each chapter and the cut at Riksgränsen. The silent file has 408 frames at 24 fps. See [integrated results](status.md) for browser coverage and physical device gaps.

## Preview the first 65 km

**Built.** On Route, choose **Preview the first 65 km** beneath the map. The [Alpine crossing](railway.md#alpine-crossing) follows the railway from Pilatus Kulm through Lucerne to Hauenstein. Pause at km 15 for a close view of the wheels. At km 35 choose **Skip tunnel** to see the open track. Switch vehicles to compare the cost of the 65 km approach and the 160 m climb that follows. The preview neither spends fuel nor saves a route choice. [Sound](interface.md#railway-sounds) starts muted.

**Decisions.** Both previews use the [crossing player](../src/PassPreview.tsx) with a distance slider and an illustrated fallback. The Alpine film runs for 18 seconds. The alternative view removes the tunnel and shows the bypass sign at the junction, without adding detour kilometres to the approach. The terrain is illustrative. Only the named obstacle charges leg fuel.

**Verification.** The [preview checks](../tests/alpine.spec.ts) in Chromium, Firefox and WebKit exercised all four vehicles, a graphics interruption at km 35, keyboard seeking, the signal, the 320 × 568 layout, automated accessibility and returning to an unchanged trip. Check gestures, audio and graphics recovery on a physical phone before release.

## Preview the last 80 km

Select **Preview the last 80 km** below any of the three maps. A 12-second ride follows your selected vehicle from Riksgränsen Pass over the viaduct to [Narvik station](screenshots/18-final-crossing.png). It is available before you reach the pass. The preview shows the [full cost](gameplay.md#the-final-crossing) of the direct climb and ride. It never spends fuel, changes vehicles on your trip or unlocks a postcard.

Pause and drag the distance slider to inspect the arches. Use the arrow keys for one-kilometre steps, Home for the pass and End for Narvik. Change **Preview vehicle** to compare costs and see the same bend under the freight wagons. The slider stays where you left it. Replay from the end or press Escape to close. The map keeps its selection and camera.

Reduced motion starts the ride paused. Enabling reduced motion during playback or hiding the page pauses it. If the 3D player or elevation data cannot load, an illustrated Arctic scene keeps the same controls. Losing the player's graphics context during the crossing preserves the distance, vehicle and costs. [Watch the rail bike ride](final-crossing.mp4).

Once you arrive, **Journey → Watch your finish** opens a [night ride](workout-ride.md#watch-your-finish) on the same track. The lower viewpoint brings the northern lights into view above the mountains. Selecting 2D on Journey gives you the illustrated ride.

## Railway through the mountains

Open **Expand map** and select **Riksgränsen Pass**. Zoom in four steps to see the [curve into Narvik](screenshots/17-arctic-viaduct.png). The two rails rest on timber sleepers. Stone piers carry the arches over the valleys. Turn the camera to see the height of each span. The red track shows completed travel and the dark track continues ahead. The simplified continental line and flat atlas use the same distances as before.

Station markers sit on round platforms. The vehicle, station and obstacle anchors follow the local railway. Its bends and gradients illustrate the trip. The model exaggerates the size of the vehicles and uses a narrower track to leave the ground visible. A tap measures the terrain under the track. The cost of crossing Riksgränsen remains [180 m of ascent](gameplay.md), independent of surrounding elevations or the height of a pier.

## Explore the mountains

Select **Expand map** on either 3D view. The location menu in the header leads to **Your train**, **Full route**, any station and any obstacle. **Reduce map** or Escape returns to the inline map with that location selected. The game continues to use the actual train position. [See the Alpine view on a phone](screenshots/07-alpine-relief.png).

Pinch around a peak to zoom. Slide two fingers together to pan. On a computer, hold Shift while dragging. Focus the map with Tab to use the [keyboard controls](relief-camera.md). The arrow keys pan, + and − adjust zoom, Enter samples the centre and Home resets the view.

Tap a point on the ground or water. A red diamond marks the sample and the readout shows approximate elevation above sea level. Rotate the map and the marker stays with the sampled point. Tap elsewhere for another reading. **Clear elevation**, **Reset map** or changing terrain clears the sample. A tap on a station or obstacle selects that location.

The reading estimates altitude on the [smoothed terrain grid](terrain.md), rounded to the nearest ten metres. It can differ substantially from surveyed heights. In particular, the continental model leaves out small peaks and islands. For example, the label **180 m climb** at Riksgränsen is the amount of ascent the game charges for crossing. Exploring the surrounding peaks never changes that amount.

## Climbs and crossings

The [profile](../src/ClimbProfile.tsx) appears below all three maps. Ten peaks show metres of ascent on a shared scale. The six flags show the number of working sets. The number under each stop is its kilometre along the main route. Stops are spaced evenly so the buttons remain usable on small screens. The peak shapes illustrate gameplay requirements. Actual topography comes from the separate [terrain grids](terrain.md).

The gold dot marks the active or next obstacle. A check marks a direct crossing and a route symbol marks a detour. The totals split 1,724 m between climbs cleared, climbs bypassed and remaining ascent. A bypass counts when chosen, including while it is being paid. See the [Hauenstein example](gameplay.md#movement).

Select a stop to centre the map and check its cost. On a phone the strip scrolls sideways with touch or the arrow controls and brings the selected stop into view. In 3D the details link jumps to the full list for the selected or current obstacle. In the atlas the diamonds link to individual list entries.

## Decisions

- The [preview](../src/PassPreview.tsx) opens a separate native dialog. It takes only the initial vehicle, so it can show an unreached station without changing the player's route selection or rewards. The second canvas costs an extra WebGL context while open. Closing it releases the scene, renderer and context. The inline map stays mounted.
- The [moving camera](../src/miniature/passFilm.ts) uses the local cutaway centred on the last pass. With a perspective lens the train grows as the camera approaches. The camera then pulls back for Narvik. The fog starts beyond the train, including on a tall phone. The track stays dark throughout this hypothetical ride. Only the regular map colours completed travel red.
- The [night scene](../src/miniature/aurora.ts) tints the terrain in its own scene, keeps the snow brighter than sheltered faces and adds two warm lights at the train and platform. A sky shader draws stars and two bands of light. Both the sky and wheels follow distance, so pausing freezes the whole scene and seeking backwards restores the same frame. The extra shading runs only in the 3D finish.
- Each route kilometre advances the playhead. The [carriages](models.md) turn and roll by distance on the graded model. All vehicles take the same screen time so the player can compare the required work at the same point. The film does not predict workout dates or railway speeds.

- The previous local track copied every change in the exaggerated terrain. In the Arctic, adjacent segments could go almost straight down and gaps appeared behind the snow. The [track builder](../src/miniature/reliefTrack.ts) samples the line every half kilometre. It rounds corners over up to five model units on either side and keeps separate runs where the line leaves and re-enters the cutaway. The model can shift a bend slightly while the engine keeps the same route distances.
- At each sample, check eleven points across the deck on the rendered triangles. Raise approaches in both directions to limit the change in height to 0.24 model units per horizontal unit. Average five heights along the route to soften the crests. This can produce a tall viaduct near the coast. It leaves the mountains, lakes and terrain reader intact.
- Size arch spans and space sleepers by projected distance. Draw the coloured deck, two rails and arch faces in one mesh. Reuse one box geometry for the piers and sleepers. Rebuild the geometry when the local cutaway or trip changes. Rotation and zoom only update the camera and markers.
- Showing both sets of pins on the continental model would crowd the endpoints. The full route separates them, while the local map includes both. The selected location gets first choice of caption space. The native selectors remain available even when a marker is obscured.
- Pilatus and Lucerne can project just a few pixels apart. On both maps the [pin layout](../src/miniature/mapTargets.ts) reserves space for camera controls, the position marker, vehicle and elevation reading. It looks for the nearest free 26 × 26 px target for each stop. The camera projects the eight corners of the vehicle bounds to keep pins and captions clear of the rider and freight wagons at close range. If a large train fills the usual search area, the layout tries the nearest free edge. A thin leader connects a displaced pin to its projected location. This trades a little visual density for reliable touch selection. Off-screen points and pins without enough space remain available through the selectors.
- The selected station has a red centre, matching the full route. A hidden set of label samples uses the same font and padding as the visible captions. A resize observer measures the samples after layout or a text-size change. This costs a small number of elements and avoids measuring text during camera movements. The selected caption gets extra rows above and below its marker. Move candidates just inside the map edge before checking for collisions. Neighbouring captions can still disappear to keep the controls clear.
- The [expanded frame](../src/TerrainFrame.tsx) moves the existing canvas and buttons into a native dialog. The browser keeps focus in the dialog and React keeps the same portal target. The renderer, angles and sample survive expansion. On a tall screen the first expansion of a centred local view moves closer, up to 2.15×. A deliberate pan or zoom takes precedence. The first close restores the original scale if it was untouched. The full route keeps its initial scale to show both ends.
- Cast a ray from the tap into the painted surface on demand. The rendered vertex height divided by the local exaggeration factor yields metres. Buildings, trees and trains do not contribute to the reading. Keeping the sampled point in model coordinates avoids another ray intersection on every drag. The canvas and controls are keyboard reachable. A missing grid or lost graphics context restores the atlas, even in expanded mode.
- Local surfaces use [ridge shadows and light](relief-light.md). The [surface sampler](../src/miniature/reliefSurface.ts) fits the railway and village foundations to the same two triangles as the rendered cell. Signs identify water and magnitudes give the height. Trees leave the tracks and buildings clear.

- [Natural Earth 1:50m country boundaries](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) are bundled as [atlas.svg](../src/atlas.svg). The app needs no tile service or third-party map requests. The [source GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) used for the artwork had SHA-256 digest `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`.
- [Relief rendering](../src/miniature/relief.ts) uses an orthographic camera so the model can turn without distant stations shrinking. Scale longitude by the cosine of the central latitude, sample the [local elevation grids](terrain.md) and smooth the land heights with four neighbouring samples. Keep water surfaces level. Interpolate the supporting terrain on the same triangles used for the elevation reader. The Alps and the far north use more detailed grids. Vertical scale, train size and architecture are exaggerated for legibility. The resulting gradients have no effect on climb costs. Station pins are HTML buttons projected each frame, with space reserved around the other pins and camera controls before adding captions.
- Both flat artwork and [atlas route](../src/game/stations.ts) use an equirectangular projection. Longitude 14° E maps to x=195 with 9.45 units per degree eastward. Latitude 71° N maps to y=0 with 17.5 units per degree southward. For the 390 × 460 view, country outlines were clipped with a two-unit margin and simplified to 0.54 units. Islands smaller than 0.8 square units were omitted.
- The route interpolates between stations and nine intermediate bends. Geographic distances and obstacles are approximate. Freiburg at km 175 preserves the prototype's 50 km remaining at km 125. Detour progress stays on the main-line marker. Sparse labels keep the continental overview readable. Close markers can overlap, so all stations remain accessible through the native selector and obstacle details appear in the list below.

## Verification

The [crossing tests](../tests/pass.spec.ts) passed in Chromium, Firefox and WebKit, including four sets of costs, seeking and replay, switching to reduced motion, Escape, focus return, an automated accessibility scan, graphics loss and the illustrated fallback. Chromium exercised the 3D view. An additional Chromium check at a 24 px minimum font covered 11 window sizes per vehicle, including 568 × 320. The distance slider and vehicle menu stayed reachable with no scrolling in those 44 views. Six consecutive openings, including a simulated context loss, preserved a rotated, zoomed map, its elevation reading, the selected Hauenstein signal and the demo save. See [model verification](models.md#verification) for camera framing. Physical phone graphics limits still need testing.

The four [track tests](../src/miniature/reliefTrack.test.ts) cover a steep crest, lateral clearance, a lake, a broken cutaway, orientation, pier foundations, resource disposal and all four vehicle bounds. The [marker tests](../src/miniature/mapTargets.test.ts) include a freight train wider than the normal search area.

An offline check used the bundled grids for all 21 station and 16 obstacle views plus 91 views at 40 km intervals. Each view used its own local scale and sampling origin. The largest absolute rise per model unit fell from 5.38 on the original centre line to 0.24 on the graded track. Across 6,954,472 samples on the new deck, the smallest measured clearance above the terrain was about 0.71 model units. The largest sampled bridge mesh had 32,846 triangles. The survey samples the width at 15 offsets and the length at four positions per segment. It does not establish a bound between samples or measure performance on a physical phone.

The [expanded map browser checks](../tests/terrain.spec.ts) passed across Chromium, Firefox and WebKit. They tap a snowy slope on a 375 × 812 viewport, check the projected diamond, navigate across the route, turn to landscape, close with Escape and check focus and canvas identity. Additional cases cover a simulated pinch, keyboard sampling and pan, an accessibility scan, local station targets at 320 px and loss of the graphics context. Browsers without WebGL 2 check the atlas instead. Hardware gestures and assistive technology still need testing.

The [layout tests](../src/miniature/mapTargets.test.ts) verify spacing and leader endpoints for a dense group of stations at 24 angles. A separate test places obstacles on and beyond the edge of the view. The browser measurements use emulated pointer input.

A Chromium sweep opened all 21 stations and 16 obstacles with the train at Hauenstein, using inline and expanded maps at 320 × 568 px. All 148 selections had a caption, including Lucerne in the crowded Alpine view. Hit testing resolved 326 pin centres at default size and 329 with a 24 px minimum font to the intended buttons. All 406 visible captions fit without overlapping one another, the pins, position dot, compass or controls. These measurements cover initial views. Panning away or zooming out can still hide a caption.

The browser tests also cover keyboard recovery of the selected station and the full route after graphics loss.

The [pin checks](../tests/mapTargets.spec.ts) reproduced misdirected taps on the original layout. They check all 21 station and 16 obstacle targets at 320 and 1280 px with the train at km 0 and km 3,520 respectively. They also tap the centres of Pilatus Kulm, Copenhagen and Narvik and check that changing overlays preserves rotation. The [profile checks](../tests/profile.spec.ts) cover keyboard selection, short-screen scrolling, vehicle-specific costs, direct ascent and partial and finished detours.

`tests/obstacles.spec.ts` checks a blocked climb at 320 × 700, a switch from waiting to taking a detour, a completed bypass, the handcar at km 125 and the journey back from Riksgränsen. It checks keyboard navigation, obstacle counts, map selection and an automated accessibility scan. See the [calculation examples](obstacle-info.md).

Three tests passed with `node --test src/game/stations.test.ts`. They check station order, unique postcard text, projected marker bounds, interpolation and endpoint clamping. Reviewed the Route tab in Playwright Chromium at 1280 and 390 px including the next-station control. The line has not been validated against rail track geometry or a timetable.

`tests/miniature.spec.ts` covers mobile terrain rotation, reset, the full route, a jump to Narvik, return to the train, label clearance and atlas fallback. A failed grid load can be retried without losing the selected station. The tests check all three grids come from the local server. Chromium requires a working WebGL 2 renderer for the camera checks. Firefox and WebKit exercise the atlas when the headless environment lacks a graphics context. Physical-device frame rates and touch gestures need a separate check.

## Navigation

The next-station shortcut opens that station directly. Opening Route from the main navigation follows the train. Its panel shows the active obstacle, or the last reached station when no obstacle is holding up the trip. A new import can move the selection with the train. A manual station or obstacle selection stays put. In the expanded map, **Your train** resumes following. **Obstacles** starts with the active bypass, next obstacle or final crossing. The shortcut on Journey opens the chosen climb, working-set check or bypass directly. At a blocked stop, **Back to train** returns to the decision.

Selecting an atlas diamond jumps to the route list. Selecting an obstacle name in the list returns to that point on the map. The [status panel](../src/ObstaclePanel.tsx) distinguishes a direct crossing from an unfinished or completed detour. Upcoming distances include any unserved detour, while the train stays at the bypassed obstacle. Current fuel and set counts are a snapshot. Intervening climbs can spend fuel and later workouts can change the 14-day window.

During a [detour](interface.md#detours), **Your train** and the active obstacle in the expanded map show the same route kilometre and remaining bypass distance. Other obstacles keep their climb or working-set caption. The map avoids drawing a fictional alignment through the surrounding terrain. The Journey diagram shows how far the train has gone around the obstacle.
