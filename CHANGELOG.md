# Changelog

## Unreleased

- The short-phone map and linked workout replay tests now check that scrolling and dialog removal finish before the next interaction. Journey behavior is unchanged.

- GitHub now shows failed browser assertions directly on the application check. Local test commands are unchanged.

- The Docker image now starts from checkouts with owner-only file modes. The non-root runtime can read the packaged app and still cannot edit the server entry point. Rebuild the image to pick up the fix.

- Erasing Night watch saves now returns other open shifts to Station cases so they cannot recreate a deleted profile on focus or refresh.

- Night watch opens long results at the price and verdict on short phones. CVE trends now uses a labelled scale across the entire comparison period.

- Night watch adds **CVE trends**. Compare your imported gym days with real CVE publication counts locally, explore a week and check example records. The demo uses sample gym days. The dated public snapshot needs a manual refresh.

- Night watch aligns shift log amounts, names installed tools in purchase entries and clarifies incident scope and app permissions in the investigations.

- Night watch shows rank points in the debrief, fits the shelf and purchase terms on a short phone and explains when another tab closes an investigation.

- Night watch keeps workout payouts visible during an investigation and quotes the open report. The shelf warns about the combined repair budget and keeps keyboard focus on the installed tool. The wall counts the printer bonus and the radio moves on with demo days.

- On a Night watch comeback the crew also clears overdue reports waiting for space. Pip explains the return price, remembers upcoming follow-ups and saves the quiet-desk joke for the first clear desk. The lift keeps its destination caption in view.

- Breach Press starts downloading its public game files during the existing account check on `/soc`. Night watch draws the room before the first paint. The player’s save still waits for the account result.

- Night watch now brings the handover into view after demo skips, explains reduced rewards and keeps Cache’s replies beside the briefing. A new workout can end leave on a paid day. Damaged reports and ledgers stay untouched during temporary play.

- Night watch now quotes a repair within budget, explains overnight damage and marks the selected response in forced colours. Corrected evidence in 17 variants and separated the blind questions from technical references.

- Added `npm run soc:verify` and `npm run soc:done` for local release checks. Run `npm ci` to install the pinned linter. Night watch now caches scenery, railway cars and character poses for smoother animation.

- Added the Night watch equipment shelf and career wall. Buy 12 visible items, earn eight ranks through decisions and collect 20 permanent pins, including two for recovery.

- Night watch now shows health, storms, leave and workout arrivals in the room. Take the lift to a report or check in with the crew over the radio. The room supports reduced motion.

- Added 24 Night watch investigations, each with two versions of the evidence, plus three major incidents spanning three rooms each. Use `node scripts/soc/content.ts` to validate the catalog and export unmarked questions.

- Night watch now resumes separately for the demo and linked profiles. Only newly completed workouts pay credits. Rebuild the server and client together to use the read-only local workout feed. **Shift log** includes an option to erase local Night watch saves.

- Open **Night watch** from Breach Press to play a Mail Gateway investigation with four priced responses, evidence, credit consequences and a debrief. The 48 station cases stay available under **Station cases**.

- Added the Breach Press management rules engine and a 52-week simulation. Run `node scripts/soc/balance.ts` with Node 24. The existing station case balances are unchanged.

- Added a desktop and phone Journey regression check for visits to Breach Press. The check uses a disposable database and requires a local build.

- **Breach Press** adds a pixel-art night shift at [`/soc`](https://workout.jubr.app/soc). Join Pip to fix 48 simulated vulnerabilities with workout credits and collect six crew patches. After two rest days, free standby calls arrive daily, up to three waiting. The existing stack serves the page after its normal rebuild. For a local install, run `npm ci` and rebuild. No database migration is required.

- **Route → Ride all six regions** connects Pilatus Kulm to the Arctic finish in one 3,600 km preview. Jump to a region, station or pass, change speed or continue from Hauenstein. Graphics recovery keeps the current kilometre. Rebuild the app image to serve the new player. Existing trips and the earned night finish are unchanged.

- Added a Portainer Git stack for the Hevy app and Cloudflare Tunnel. Provision the database and two private credential volumes before deploying. Enable polling on main for automatic rebuilds. CI validates the stack and checks the tour's six landscapes independently of changing gate descriptions.

- **Race Your Past Self** compares two fresh journeys on the same vehicle. Try the fictional 117 t race, inspect the fork or share its fixed `/past` invitation and film. Linked riders can compare 28 days, years to date or two months. Rebuild the app image to serve the player and public sample files.

- Journey now lifts the gate before the train moves, recaps new and corrected workouts in the open tab and offers a private train workshop. An explicit long wait brings a campsite. Trip log adds an illustrated weekly journal. Route previews the first 65 km through a lit Alpine tunnel. Sound starts muted. Rebuild the app and refresh older tabs for the recap keys. Existing trips need no database migration or tunnel change.

- Beat Berta invitations now use `/berta` with their own preview of the train and cow. Older `/freight#berta` links still work. Both races show a picture and question with JavaScript disabled. Rebuild the app image before sharing the new address. Existing databases and tunnel settings stay the same.

- Race the freight train against Berta over five metres. Try three samples or recent workouts, see your record and share a sample invitation. Rebuild the app image to add the race. No migration or tunnel change is needed.

- A changed Hevy history ends a linked journey replay. The app also checks for a newer import or a different choice at the same stop before saving. If the trip has changed, check it before choosing again. Rebuild the app image and refresh older tabs to enable both checks. No migration is needed.

- Journey now shows how far the last workout moved the train, how much distance came from savings and whether the train cleared a stop in place. Trip log and the replay use the same figures. Rebuild the app image. Existing trips need no migration.

- Race all your workouts against the first 15 km to Lucerne. An 82-workout sample is available from an empty demo. Shared links still open the 42 t sample. Rebuild the app image. No migration is needed.

- Try the last workout again or build a custom session up to 14 days ahead. The preview separates expired sets and automatic detours from movement earned by the workout. Only **Add to demo** records the session. Rebuild the app image. No migration is needed.

- The mountains and map load faster on slower connections. A ride started during the 3D download now reaches the signal in the miniature too. Rebuild the app image to include the Brotli and gzip files. No database or tunnel change is needed.

- [Your timetable](docs/interface.md#your-timetable) estimates station dates and workouts left. Preview waiting or taking a detour without saving a choice. A train stuck on a climb or a set requirement no longer gets a false arrival date. Rebuild the app image. No migration is required.

- After eight days off, stamp [Berta’s rest day pass](docs/postcards.md#rest-day-pass) on Journey or find it later in Trip log. Save or share the same picture without workout data. Rebuild the app image. No migration is required.

- Reaching Narvik unlocks [Watch your finish](docs/workout-ride.md#watch-your-finish). Follow the last 80 km under the northern lights and jump to the workouts or saved distance that moved the train. Playback icons stay legible on hover in both crossing views. Rebuild the app image. Existing trips need no migration.

- [Preview the last 80 km](docs/map.md#preview-the-last-80-km) from Route. Follow the train into Narvik, seek along the viaduct and compare four vehicles without changing your trip. Rebuild the app image.

- The [local 3D map](docs/map.md#railway-through-the-mountains) carries the railway over valleys on stone viaducts. Zoom in to see the rails and curved approaches. Markers leave room for the vehicle as you rotate. The compass stays visible over dark slopes. Rebuild the app image.

- After the 42 t sample race, choose **Play for a score** to tackle two choices at Hauenstein. Challenge a friend from your [three-round ticket](docs/challenge-card.md). The link includes only your sample score. Rebuild the app image.

- [Linked trips](docs/account.md#background-account-checks) check for imported workouts when you return or reconnect. Hidden tabs pause checks and unchanged trips skip repeat downloads. [Back up the database](docs/runtime.md#back-up-and-rehearse-a-restore) before rebuilding the app image. Migration `0008_workout_revision` runs on startup.

- [Trip highlights](docs/workout-ride.md#trip-highlights) plays up to four standout rides from a demo, a linked history or the part of a replay already reached. Step through the film with the arrows. Finishing workouts now explain spare distance at Narvik. Rebuild the app image.

- [Route](docs/map.md) opens at the active climb, working-set check or detour. Select its name to reach the details. A new camera angle frames the Alps at Hauenstein. Map labels and controls adapt to enlarged text. Rebuild the app image.

- [Hevy imports](docs/hevy.md) now check recent edits and deletions before saving a trip, even when the total stays the same. Rebuild the app image. An unfinished import restarts once. No new permissions or database migration are required.

- [Compare routes](docs/route-comparison.md) now checks every stop for the single change that gets you farthest or brings you to Narvik sooner. Compare arrival dates side by side on the same workouts. Your saved choices stay intact. Rebuild the app image. No new Hevy access or migration is needed.

- The first screen puts the 42 t demo and freight race together. On a short phone the first mountain choices fit with **Connect Hevy** visible. Shared races now open at `/freight` with a [spoiler-free preview](docs/challenge-card.md). Use the device share sheet or copy a sample link. Older links still work. Rebuild the app image. For a public demo without Hevy, set `APP_URL` to its HTTPS origin for absolute preview links.

- Route decisions now show when they are saving and ignore repeated taps at the same stop. A confirmed detour keeps its date through a failed refresh. Keyboard focus follows the next choice during replay, and [large text](docs/reflow.md) fits on small screens. Rebuild the app image for the updated interface and API. No database migration is needed.

- [Watch one workout](docs/workout-ride.md) from Journey or Trip log. Compare the track before and after, see where saved distance went and open the last postcard earned on that ride. Rebuild the app image. No migration or extra Hevy access is needed.

- Each of the 20 station postcards now has a [miniature railway view](docs/station-photo.md), a numbered stamp and a kilometre postmark. The illustrated edition remains available in 2D. The Docker check covers the new renderer.
- The 42 t sample race now leads into the first climb on a temporary rail bike trip. Race results, station and obstacle shortcuts, **Back to train** and postcard links put keyboard focus on the relevant detail. Rebuild the app image. Existing trips need no migration.

- **Race the freight train** turns one workout into a guessing game on two Alpine viaducts. Compare all four vehicles, try another load or copy a sample challenge link without sharing workout data. Rebuild the app image to play or [watch the 10-second clip](docs/freight-race.mp4). The clean Docker check now verifies the race module.
- A delayed sign-in now waits for the right journey before showing trip controls. A failed first request labels the local demo. A late sync can update workouts without undoing a newer vehicle selection. No database changes are required.
- Journey explains why a workout can leave the train at Pilatus. Linked riders can open their last workout directly. Fuel amounts preserve small shortfalls and workout previews start on the muscle checked at a stop. Rebuild the app image.
- Active detours now have a separate progress line and a golden arrow in the 3D and illustrated scenes. The expanded map shows the remaining distance. Trip log counts distance spent between workouts, and the workout preview explains an exact return to the main line.
- Corrected a rounding error that could leave a fully paid detour active at 0 m. Genuine small balances still count. Rebuild the app image. Existing journeys recalculate from the same workouts and choices.

- If the 3D landscape stops working, **Retry 3D** restores the selected camera when WebGL 2 is available again. The illustrated trip stays playable. Route returns keyboard focus to the relevant map control if the terrain disappears. Rebuild the app image. The clean Docker check now verifies the 3D code, atlas and three elevation grids.
- Selected stations have a red centre and extra space for their names on crowded maps. Refreshed the desktop and phone captures.
- The documentation check now requires the new changelog bullet under **Unreleased**. Editing an older release alone no longer passes the local, staged or CI check.

- In **Route**, choose **Expand map** to explore the mountains. Pinch to zoom, pan with two fingers or the keyboard, and tap a slope to see approximate elevation. The location menu jumps to the train, a station, an obstacle or the whole route. Local pins have larger, separate tap areas.
- The Alps now catch morning light. Snowfields, ridge shadows, turquoise shallows and hillside villages follow the elevation grid. Refreshed the 3D film and map screenshots and added a phone view. Rebuild the app image. No saved trips, climb costs or map downloads change.
- The browser checks for queued imports now pause simulated time between requests, so a slow test machine can observe each stage of a retry.

- Hevy imports now check the workout count before replacing a trip. If a page is short or the count is unavailable, the last complete trip stays visible. The app explains known retry reasons, shows the next attempt in local time and picks up completed trips while more work is queued.
- New requests waiting for the same account share one import. Large imports leave room for sign-ins. The connection dialog and privacy page explain permissions, discarded data and revocation. Rebuild the app image to apply migration `0007_sync_retry` at startup. No additional Hevy permissions are required.

- Select **Ride** on Journey to follow the train up the track. The forward view adds layered mountain ranges, lit stone tunnels and wooded cuttings. The red signal faces both cameras. Updated the 3D preview film and screenshots. Rebuild the app image. Existing trips need no changes.

- Open a workout in **Trip log** to see distance travelled, saved kilometres, detours, climbing fuel and the resulting position. Workouts at the same time now get separate climb totals. **My Hevy** and imported workouts show which sets counted and why others were excluded.
- Interrupted imports restart when exercise classifications change. Missing pages and a shifting first page keep the previous trip visible while the worker retries. Rebuild the app image to apply migration `0006_import_details` on startup. Existing trips gain set counts on the next complete sync.

- Added **Climbs & crossings** to Route. Compare the ten climbs and six working-set checks, see how many metres you climbed or bypassed and select a stop to explore it. Full route separates crowded pins and keeps the camera angle when switching marker sets.
- Added **Next decision** to replay. Both playback and jumps now stop for unanswered choices that appear between workouts. Rebuild the app image for these changes. Existing histories and choices need no migration.
- The local HTTPS browser check now verifies the account response after accepting or declining sign-in before checking the controls.

- Journey now follows the train up each climb. Watch the rider pedal, the handcar pump and the cable car cross the Alpine valley. Reduced motion skips the ride. The last workout shows metres climbed and fuel spent. Trip log and the arrival ticket count only climbs cleared on the main line. Rebuild the app image to update the scenery. No saved data changes.
- Added rail contact, moving vehicle and cable car checks to `npm test` and the Application workflow. Updated the screenshots and 3D film to show the incline.
- Moved replay decisions above workout details and adjusted the landscape height on short screens. Both choices at Hauenstein now fit on a 320 × 568 display.

- Added selectable stops to the 3D map and a readout for all 16 obstacles in every map mode. Journey now shows a red signal and a barrier or a landmark such as the fallen fir. Inspect fuel, sets, saved travel and unpaid detours without making a choice. Rebuild the app image to pick up the changes. Existing trips need no migration.
- Added a 16-second camera tour of the miniature railway, refreshed the illustrated trailer and included Riksgränsen Pass in the five jury screenshots. The videos stay in the documentation and add no app download.

- Enabled optional Hevy sign-in at workout.jubr.app for testing. Keep the Hevy Compose override in public deployment commands. Use a separate project for the demo without Hevy.

- Added a draggable 3D miniature railway with six landscapes, four vehicles, a cow, changing landmarks and Narvik station. The Route tab now opens a relief map with local and continental views. WebGL 2 is optional. The illustrated journey and atlas remain available. Rebuild the image to include Three.js and the bundled elevation grids. No new credentials or external map services are required.
- Hevy sign-in now requests `/callback`. Register that path on the configured HTTPS origin and keep it uncached. The old callback still handles pending returns. The webhook path is unchanged.

- Expanded Stats with a muscle map, training changes around breaks and a local log for weight, body fat and circumferences. Enter readings or import a CSV. Anyone using this browser profile can open the log. Delete measurements separately from demo or account data.

- Added Narvik station and an arrival ticket. The journey now stops at the first arrival, including a detour completed between workouts. Later workouts remain available in Stats. Trip log shows 20 workouts per page.
- Prepare postcards before sharing, discard stale images when switching stations or vehicles and offer a retry if rendering fails. The native share sheet still needs a phone check.
- Adjusted the first obstacle layout for short screens. Added a script to capture the jury screenshots and refreshed the illustrated trailer from the local preview.

- Combine exercises into a single demo workout. Linked players can preview a workout against their own journey without saving or sending it.
- Offer historical replay after Hevy sign-in and show import progress, retry timing and the last completed sync. Migration 0005 runs on startup. The timestamp appears after the next successful sync.
- Added a public, script-free privacy page at `/privacy`. Configure the optional public operator, contact, retention and notice fields described in docs/privacy.md.
- Added an isolated HTTPS browser check for consent, import, reconnection and deletion. The full browser suite now needs OpenSSL. Type checking includes the browser tests.

- Keep the actual detour date when switching from waiting. Replay shows the wait and catches up after the final workout. Migration 0004 runs on startup and preserves existing undated decisions.
- Retry a rejected Hevy data request once with refreshed credentials. A delayed rejection from a previous login can no longer remove a newer connection.

- Added Stats with interactive workout trends, period comparisons and working sets by muscle for demo, replay and Hevy histories.

- Added custom demo exercises, rest days, dated trip events, obstacle readiness, automatic detour countdowns, native sharing where supported and station shortcuts. The rail bike remains the default after 72 synthetic difficulty scenarios.
- Protected account actions across browser sign-ins and added cross-tab sign-out, keyboard navigation checks and automated accessibility scans.
- Added an isolated two-volume recovery rehearsal, English jury guide, three screenshots and a captioned 26-second trailer.

- Resume interrupted Hevy imports from private page checkpoints and remember the linked vehicle. Added a Docker configuration check, application CI workflow and cross-browser tests.

- Added a playable full-trip replay, the 21-station map, six illustrated landscapes, a forecast and downloadable postcards. Try a full trip leaves existing demo progress intact.
- Added an optional Hevy integration with account controls, encrypted token storage, workout import, per-vehicle choices and signed webhook processing. Live accounts require the operator setup and verification in docs/hevy.md.
- Added consistent SQLite backups and isolated restore rehearsals. Follow docs/runtime.md before using real data.

- Added an optional Cloudflare Tunnel profile. Supply a local token file and configure the published route in Cloudflare. Local play needs no changes.

- Added a playable English demo with an illustrated Alpine viaduct, four vehicles, 16 obstacles, a trip log and browser-local progress. Start it with `docker compose up --build -d --wait`.
- Added a non-root Node server with SQLite readiness and persistence, plus simulation, runtime and Playwright checks.
- Require contributor handoffs in topic guides. The documentation check now looks for both a changelog bullet and a topic update.

- Added shared documentation instructions for Codex and Claude Code, project guides and a local and CI check for missing changelog updates.
