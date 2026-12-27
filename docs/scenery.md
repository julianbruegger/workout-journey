# Journey scenery

## 3D miniature

`src/Miniature.tsx` loads a perspective model of the railway in [diorama.ts](../src/miniature/diorama.ts). The selected vehicle sits on the bridge above the gorge. Drag horizontally to look along the line. On desktop, vertical dragging changes the viewing height. On phones the Journey scene allows vertical page scrolling. Buttons turn the view, toggle a close-up, reset the camera and expand the landscape. Escape reduces an expanded view even when a mouse click leaves keyboard focus on the page. An open dialog takes priority. Choose **2D** to switch to the illustration, or **3D** to return.

The [landscape generator](../src/miniature/landscape.ts) combines angular ridges, a snow line, a lake, instanced fir trees, a [village and bridges](railway.md) and changing light. The same six boundaries as the illustrations switch between Alpine peaks, the Black Forest castle, wind turbines, a Danish lighthouse, a Swedish boathouse and a snowy Arctic forest under the northern lights. See [landmark models](landmarks.md) and [rolling stock](models.md). A red station with lit windows and a name board appears at km 3600. The board is raised to remain legible above the freight locomotive.

Journey uses a composed skyline and an exaggerated track angle to keep the train legible in the narrow banner. The [Route view](map.md) uses geographic elevation samples. Trees and vehicles use shared geometry within each object to keep the number of draw calls low. There is no continuous animation loop while idle.

### Starting during the download

The illustration stays playable while **Loading 3D…** is visible. If you add a workout before the mountains load, the train makes its approach in the miniature as soon as it is ready. The control holding keyboard focus stays active. Reduced motion shows the destination directly.

The main scene remembers the departure view when the download starts and compares it with current travel when the module arrives. A forward move on the same vehicle produces one approach using the existing wheel and bridge motion. This also covers progress on a detour. A delayed load can condense several actions into one movement. Only the final landscape is built. Switching vehicles or loading a resting train shows the new state directly. Embedded players keep their own clocks.

### Single workout playback

The [workout replay](interface.md#watching-a-workout) opens a separate miniature with the current camera choice. Camera controls and the 2D switch affect only that dialog. Once a frame or the illustration is ready, a moving workout holds the starting view for 1.1 seconds and then advances over 2.2 seconds. This compresses the distance into one shot on the model railway. The ordinary Journey still uses distance and playback speed to time travel. Manual comparisons jump immediately. Reduced motion opens on the result. Stationary sessions also open on the result unless a climb gate opens in place.

A second canvas keeps the camera outside the dialog intact at the cost of another temporary rendering context. Closing the dialog releases the model. Each illustrated scene scopes its gradients, track patterns and tree references with a React ID so the two scenes can show different regions together. The [replay checks](../tests/workoutReplay.spec.ts) require the actual WebGL scene in Chromium and exercise the illustrated fallback with WebGL disabled.

### Recovering the landscape

If the browser cannot start WebGL 2 or loses the graphics context, the illustration stays playable. **Retry 3D** creates a new canvas and renders the latest position, vehicle and signal. It keeps the choice of Ride or valley and the expanded setting. Manual angles and zoom reset. Keyboard focus moves to **Retry 3D** only if a camera control was active. A player choosing a route keeps focus on that choice.

Recovery is manual so a browser without 3D support can keep running the lighter scene without repeated attempts. A missing JavaScript module gets a separate reload hint because the browser can remember a failed import for the rest of the page's lifetime. Reloading ends a temporary replay. The app never reloads automatically.

### Ride behind the train

Choose **Ride** on Journey to look up the track over the shoulder of the rider. Press it again to return to the valley. Each camera remembers its own angle and close-up while the landscape is open. **Reset camera** resets the active one. Visiting another tab or switching to 2D and back preserves the choice of camera and restores the default framing. Reloading the app starts in the valley. Camera controls work during the demo, replay and imported trips. They leave workout data and route choices untouched.

The [rear camera](../src/miniature/rideCamera.ts) looks just beyond the vehicle. Longer trains need more room before the stop so the red lamp stays in sight beyond the cab. The frame also leaves space below the wheels for the buttons on short phones. The extra rail visible before the signal has no effect on distances. The Alpine village sits farther to the left to separate the rider from the rooftops in the valley view.

[Snow peaks and wooded cuttings](horizon.md) close the horizon in the direction of travel. [Stone portals](tunnel.md) appear in the Alps, Black Forest and Arctic. The Alpine arch has a Swiss shield. The portal is a scenic backdrop, so the train stays outside. The two views use the same deck, vehicle, stops, village and lights. The forward view replaces the near trees with a stand along the far bank, hides the diagonal cable and turns the sky to frame the peaks. It builds the extra geometry on first use in each region and reuses it until the region changes or the scene closes.

The preview rendered Ride in Chromium with the Pixel 7 profile, WebKit with iPhone SE and iPad profiles, and Firefox with a 360 px touch viewport. In each, tapping the camera controls, expanding and reducing the view, waiting and adding the leg workout reached the 160 m climb without overflow or browser errors. Physical device performance still needs testing.

### Uphill motion

- At a climb the [bridge](railway.md) rises with the game requirement. The display grade is 0.0008 times the climb in metres, capped at 0.155. Over the 30 route kilometres after a cleared summit the angle eases back to level. The active detour and Narvik station stay level. This is an artistic cue. Neither the model angle nor the geographic elevations determine fuel use.
- The camera follows the vehicle. The deck moves underneath it and the train approaches the signal. The [rider, handcar and wheels](models.md) use the distance along the angled deck. The valley moves more slowly. The [cable car](gondola.md) follows the first 140 km from Pilatus into the foothills.
- Animation uses the increase in total distance including paid detours. Waiting leaves the wheels still. Ordinary travel covers at most one model span and lasts up to 1.1 seconds at normal replay speed. Passing a gate allows additional deck travel for long trains. A short easing curve accelerates and brakes the train. Replay speed shortens the shot. New input stays available throughout. Switching vehicle, loading a trip, going backwards or requesting reduced motion shows the new pose directly.
- The animated angle follows the current stop and the most recent crest. Large workouts can cross multiple hills in one step. The [workout readout](interface.md) counts all those climbs even if the camera is already past them.

Reviewed both perspectives, all six regions, the cow and Narvik in Chromium. [Projection tests](../src/miniature/rideCamera.test.ts) check 720 combinations of vehicles, viewport sizes, slopes, turns, camera heights and zoom settings against the screen edges, control bar and two lamp heights. A separate lifecycle check exercises all six regions at multiple grades. Switching back restores the original visible meshes, returning to Ride reuses them and leaving the region disposes of hidden geometry. The [browser test](../tests/miniature.spec.ts) exercises the toggle, reset, keyboard controls, trip state, the illustrated fallback and a climb at 320 × 568. Checked a 350 px wide arrival with the rail bike, tram and freight train. The browser tests compare camera frames before and after rotation, close-up and reset. The app keeps the illustrated scene and its accessible description during loading or graphics failure. [Postcards](postcards.md) use a dedicated [station camera](station-photo.md) and fall back to the illustrated scene.

### Clearing the gate

**Built.** On Journey choose **Add demo workout → Wait → Add leg workout**. The striped board rises at Hauenstein. The semaphore lifts and the lamp turns green before the wheels move. The valley camera looks down through the viaduct as the rider spends 5 saved kilometres. **Ride** looks uphill toward the portal. The bike reaches km 70 even though leg day earned no rolling distance. **Watch last workout** repeats the sequence, including in 2D. With exactly 65 km earned on the first workout, the second opens the gate without moving the train. Enough leg fuel on arrival gives a green approach. A detour uses the gold sign.

**Decisions.** The [view](../src/game/journeyView.ts) shows a green signal over the 30 km crest only after a recorded climb. A workout that ends beyond the crest shows its destination. The cow takes precedence during a break. [Timing](../src/miniature/gate.ts) at ordinary speed allows 360 ms for the lift and 90 ms of green before the ride. Only a transition from the red signal starts that sequence. A fast second workout finishes the approach at the hinge first. The camera widens as the deck moves and returns to the selected angle. The gate’s distance from the train depends on vehicle length and kilometres beyond the stop, so restoring a saved trip needs no animation state. The illustration animates over the final SVG and cancels on interruption. The [conductor’s camp](stops.md#the-conductors-camp) stays outside the rails.

**Verification.** TypeScript and 20 gate, camp, camera, diversion and view tests passed. The [model checks](../src/miniature/gate.test.ts) cover pivot position, lift and lamp timing, every raised triangle against the widest vehicle and 96 camera combinations including the 300 × 145 replay. The [view checks](../src/game/journeyView.test.ts) cover zero movement, direct passage, a bypass, the cow, changing vehicle and leaving the crest. The [browser suite](../tests/gate.spec.ts) passed ten cases. Only Chromium runs the WebGL frame check for an interrupted approach, the lift, green hold, departure and stationary finish at 320 × 568. The illustrated tests cover both 0 and 5 saved kilometres, skipping the film and reloading in Chromium, Firefox and WebKit. Check spoken announcements, player understanding and real phone performance separately.

## Illustrated mode

`src/Scene.tsx` renders inline SVG artwork from the main-line distance in kilometres, the selected vehicle, inactivity and blocked stop. The accessible name identifies the vehicle, landscape and any cow on the tracks. The description names the blocked stop even when the cow takes the signal's place. All illustrated stops share a red semaphore.

| Starting km | Region | Visual cues |
| ---: | --- | --- |
| 0 | Alps | Glacier peaks, lake, church, cable car and Swiss flag |
| 140 | Black Forest | Castle on a hill, half-timbered houses and sunset forest |
| 650 | Northern Germany | Wind turbines, grain fields and a river port |
| 1150 | Denmark | Cable-stayed bridge, striped lighthouse and sailboats |
| 1530 | Sweden | Red cabins, autumn foliage and sunset reflections |
| 2950 | Arctic | Snow, northern lights, lit windows and a headlamp beam |

The final approach displays the Norwegian flag from km 3520. At km 3600, Narvik station appears at the end of the bridge with a snow-covered roof, a clock and lit windows. The accessible description names the station. The illustrated edition of the Narvik postcard uses the same scene. Before arrival, an inactive journey shows a cow ahead of the vehicle in every region.

## Decisions

A [signal and obstruction](stops.md) appear ahead of the vehicle when the track is blocked. The camera pulls back for longer vehicles so the front of the train and the stop both fit. A cow takes the same spot during a break to keep the scene legible on a phone. The signal clears on passing or taking a detour, even when the kilometre counter stays still. Postcards omit temporary stops.

An active bypass displays a [golden arrow](screenshots/08-detour.png) beside the track in both 3D views and in the illustration. The cow still appears during a break. The [detour diagram](interface.md#detours) continues to show the remaining distance in either case. Postcards depict the station without the board.

Region boundaries and the flag change are approximate narrative markers. Detours leave the background in its current region until main-line progress resumes. Original vector shapes keep the scene independent of network access. A shared track height and central vehicle keep the route recognizable while the illustrations change. Small screens crop the outer landscape to preserve the central action.

The station is an original illustration. The gable and name board sit inside the narrow mobile crop, while the platform wing extends beyond it. The six letters are SVG paths so exported postcards render consistently without loading fonts. Changing the name requires editing the paths. The finish uses the engine’s route distance and suppresses the cow even if the player returns after a long break.

## Verification

The [full tour check](../tests/replay.spec.ts) identifies the six landscapes in travel order using their distinct accessible descriptions. A raised gate, detour or cow can change the rest of the label in the same region. Counting entire labels produced 13 apparent landscapes in CI. The corrected Chromium check passed and still checks the cow and Narvik station separately.

The [delayed download tests](../tests/miniature.spec.ts) hold the module request until a rider has started the demo and focused **Wait** at Hauenstein. With WebGL the test compares the pixels on arrival of the model and 460 ms later, with and without reduced motion. Without WebGL it checks the fallback. All six cases passed across Chromium, Firefox and WebKit. In each case the saved workout and focus stayed intact.

The [graphics recovery tests](../tests/miniature.spec.ts) passed in Chromium, Firefox and WebKit. At 320 × 568 the tests interrupt the expanded Ride view at Hauenstein, check keyboard focus and recover the red signal. A second interruption leaves **Wait** focused. The train completes the climb in 2D and returns to Ride beyond the signal. Other cases block the 3D module or WebGL itself. A real phone under memory pressure still needs testing.

The motion check in `tests/miniature.spec.ts` samples actual rendered frames with a controlled clock, including the approach, a stationary wait and a reduced-motion departure. Where a WebGL context is unavailable it checks the illustrated signal and the climb readout. The [model tests](models.md) cover both rails and the moving parts separately.

TypeScript passed. Reviewed all six regions in Chromium at 800 × 240 and 390 × 240 with the rail bike. The cable car and some foreground details are outside the narrower crop.

At 320 × 206 in Chromium, the station sign appeared at km 3600 for all four vehicles and was absent at km 3599 on the rail bike. Reviewed the full rail bike scene at 1200 × 360. Isolated Chromium, Firefox and WebKit checks decoded each vehicle’s arrival SVG and rendered it to PNG on a 1200 × 360 canvas. All 12 descriptions named Narvik station without a cow even when the inactive flag was set. Physical devices and native sharing remain unverified.

## Illustrated motion

A vehicle enters the frame when selected. Subsequent kilometres rotate the wheel spokes and move the sleepers beneath it without restarting the vehicle entrance. Motion is disabled under the reduced-motion preference. This avoids repeated horizontal jumps during faster replays. The full tour was exercised on Chromium, Firefox and WebKit. Physical devices remain unverified.

### All six regions in 2D

**Built.** In **Route → Ride all six regions**, choose **2D** or continue in the illustration after graphics loss. The [illustrated film](../src/RegionalIllustration.tsx) pans across the six landscapes above. The train passes lamps in the Alpine tunnel unless **Skip tunnel** is selected. On the last crossing the engine brakes beside the lit Narvik nameboard. The same controls seek, pause and change vehicles in both views.

**Decisions.** The [ride clock](../src/game/regionalRide.ts) supplies a single position. The illustration uses it to turn the wheels, pass the sleepers and drift the nearer trees faster than the hills. Each landscape dissolves into the next over the last 1.45 seconds at normal speed. Only those two landscapes can overlap. This keeps the existing vector art available without terrain grids or a second animation loop. The side view compresses distances and shows the route landmarks without modelling the grades of the 3D railway.

**Verification.** TypeScript passed. Isolated Chromium, Firefox and WebKit checks sampled 25 positions on all four vehicles at five sizes from 320 × 155 to 820 × 337, including a tall 360 × 625 frame. The checks covered wheel clearance, tunnel and bypass descriptions, rewinding and the Narvik arrival. Reviewed the six landscapes, the lit tunnel and the station sign in Chromium. Real phone performance and spoken descriptions still need checking.

### Beat Berta in 2D

**Built.** In the [illustrated race](../src/Scene.tsx), the freight train runs above a meadow. Berta walks six strides to the hay, nodding her head and swinging her bell. Both lanes have a chequered finish at 5 m.

**Decisions.** The [race](race-scene.md) supplies the fraction of each lane covered. Both noses travel the same screen distance per metre, so a tie lines up even on a narrow screen. The edges of the Alps can crop. Each hoof stays planted between steps. The drawing has no independent clock, so it can show a still result immediately.

**Verification.** TypeScript passed. Standalone Chromium, Firefox and WebKit checks sampled 601 positions per browser. Each hoof took six steps, stayed still during ground contact and touched down at every whole stride. The cab, cow, hay and flags stayed in view at six poses across seven sizes from 280 to 680 px wide. The front edges matched within a quarter pixel on ties. Five comparisons with the original rail bike race produced identical SVG. Physical phones remain unverified.
