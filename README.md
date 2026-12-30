# Narvik or Bust

Turn Hevy workouts into a rail journey from Pilatus Kulm to Narvik. Leg training pays for climbs. Other weighted work moves the vehicle forward.

[Open the public app](https://workout.jubr.app/). For the Hevy test, choose **Connect Hevy → Continue to Hevy**. After authorization, check the import under **My Hevy** and open **Stats → All time**. The demo remains available without signing in.

[Play Breach Press](https://workout.jubr.app/soc) · *Lift heavy. Patch often.* Join Pip on the night shift. Use your Journey workouts to fix simulated incidents, or start with the eight free credits.

**New on Route.** [Ride all six regions](docs/map.md#ride-all-six-regions) from Pilatus Kulm to Narvik on one timeline. [Watch the 17-second highlights](docs/six-regions.mp4).

[Race Your Past Self](docs/next-rides.md) on two [Alpine viaducts](docs/race-scene.md). Both riders lifted 117 tonnes. Who gets closer to Narvik? [Watch the 14-second sample](public/past.mp4) or [try the public race](https://workout.jubr.app/past).

[Watch the 20-second 3D preview](docs/miniature.mp4) · [Ride up the viaduct](docs/screenshots/06-ride.png) · [View the Alpine map](docs/screenshots/04-terrain.png) · [Explore the last pass](docs/screenshots/05-riksgransen.png) · [Jury guide and illustrated trailer](docs/showcase.md) · [Game rules](docs/gameplay.md)

![A rail bike waits for leg power at Hauenstein](docs/screenshots/01-hauenstein.png)

## Play locally

The public [Portainer Git stack](docs/runtime.md#portainer-git-stack) checks main every five minutes and builds new commits on the server. A push can go live before CI finishes. Keep [previews](docs/runtime.md#preview-beside-a-public-deployment) and [file-based installations](docs/runtime.md#public-hevy-deployment) separate. Never start a second writer or connector for the same trip database and tunnel.

On the former serving host, use the [isolated preview commands](docs/runtime.md#preview-beside-a-public-deployment) to keep the rollback volume intact. In a fresh checkout on a new host, run `docker compose up --build -d --wait` and open [Narvik or Bust](http://127.0.0.1:3000/). No account or secrets are needed. Add a demo workout, then try waiting for leg power or taking a detour. Restart resets the demo in this browser. Stop the app with `docker compose down`.

**[Breach Press](http://127.0.0.1:3000/soc)** · *Lift heavy. Patch often.*

Select **[Night watch](http://127.0.0.1:3000/soc#watch)** to try a [Mail Gateway investigation](docs/interface.md#night-watch). Choose **Log demo workout**, open the report and read the evidence before deciding. Take the lift, try **Equipment shelf**, or check **Career wall** after the debrief. **Station cases** returns to the original game.

In Night watch, open **CVE trends** to compare gym days and rest days over 4, 12 or 52 weeks. Inspect a date to see example CVE records. A linked account supplies workout dates. The demo labels its sample dates. The [data and methods](docs/architecture.md#gym-days-and-cves) describe coverage, privacy and refreshing the public snapshot.

Select **Breach Press** in Journey to join Pip in the [night control room](docs/screenshots/24-soc.png). [Watch the room in motion](docs/night-shift.gif) or try petting Cache under the desk lamp. Open **Patch collection → Dock Watch** to help the Hamburg crew track its equipment. Choose the first incident, read the report, pick a response and select **Apply fix**. Use **Next fix** to continue. The eight starting credits cover the [entire Hamburg patch](docs/screenshots/25-dock-watch.png).

[Journey workouts earn repair credits](docs/gameplay.md#breach-press). To practice without workout history, choose **Workouts → Use sample workout**. To try the [standby calls](docs/screenshots/26-standby.png) in a fresh Journey demo, select **Add demo workout → Wait → Skip 8 demo days**, then open Breach Press. Answer any call for free. Repairs and practice leave your trip and Hevy unchanged.

On **Journey**, select **Race Your Past Self**. The [sample](public/past-preview.jpg) opens on day three. Watch leg day lift the gate, then select **Race Your Past Self → Start race**. Try **Fork**, **Results** and **Why?**. **Invite** previews the fictional question, link, postcard and film. A linked trip with workouts in both periods opens on [your last 28 days against the preceding 28](docs/gameplay.md#race-your-past-self). Choose **Race periods** for the sample, year to date or two months.

On a linked trip, keep the tab open through the next import for a [workout recap](docs/account.md#workout-recap). Step through new or corrected sessions and start the film when ready. A reload starts a fresh comparison. On either trip, choose **Trip log → Weekly journal** for an [illustrated week](docs/interface.md#weekly-journal).

On **Route**, choose **Ride all six regions** below the map. Open the region name to jump to Denmark, or use the station sign to pick Kiruna. Let the train run across Riksgränsen Pass into Narvik. The full journey takes 2 minutes 4 seconds at normal speed. Try the speed selector, **2D** or any of the four vehicles. The preview leaves your saved trip untouched.

For a shorter ride, choose **Preview the first 65 km**. Seek to Lucerne at km 15 or look out of the [tunnel](docs/railway.md#alpine-crossing) at km 35. Switch vehicles or choose **Skip tunnel**. At Hauenstein, **Continue to Narvik** picks up at km 65. Railway sounds start muted. Choose **Sound off** to turn them on in the preview or on Journey.

For a [long wait](docs/stops.md#the-conductors-camp), choose **Add demo workout → Wait**, then **Skip 8 demo days** three times. Skip once more for the garden. Under the vehicle details open **Train workshop** to name the train, try the [Lake teal paint](docs/models.md#train-workshop) and inspect the souvenirs. Names and colours last only in this tab.

To meet Berta, the railway’s Head of Delays, choose **Add demo workout → Skip 8 demo days → Rest day pass**. Stamp her [excuse note](public/rest-day-pass.png) and save it as a PNG. [The pass](docs/postcards.md#rest-day-pass) stays available in Trip log after your next workout. Stamping leaves your trip and decisions unchanged.

Choose **Race the freight train** on the [first screen](docs/screenshots/11-departure.png) or open [the local challenge](http://127.0.0.1:3000/freight). Pick one of three distances. **Next race** switches the load. On a linked trip, start the race from Journey to try your latest or strongest workout with rolling power.

**Can you beat a cow to lunch?** Choose **Race the freight train → Beat Berta** or [open the race](http://127.0.0.1:3000/berta) on the default demo. Try the 2.4 t sample, the 8 t dead heat and the 42 t rematch. [Watch the ten-second dash](docs/beat-berta.mp4). Race a recent rolling workout to see [your record against Berta](docs/gameplay.md#beat-berta). [The invitation](public/berta-preview.jpg) shows the starting line. Its `/berta` link opens a 42 t sample and leaves your record private.

**Can your entire lifting history get a 400-tonne train to Lucerne?** From Journey open **Race the freight train** and choose **Race all** below the guesses. An empty demo offers 82 sample workouts. The [result](docs/screenshots/22-freight-history.png) marks the train’s position on the first 15 km. Reopen the race after a Hevy import to try again.

**Challenge a friend.** After the 42 t sample race, choose **Play for a score**. Your first guess counts. Try the detour and leg day at Hauenstein, then select **Show my score** to get a [three-round ticket](docs/screenshots/16-score.png). Share or copy the score link to give a friend the same questions and your total to beat. [Try matching 2/3](http://127.0.0.1:3000/freight#score=2).

On a rail bike race result, **Share** and **Copy challenge link** invite a friend to the fictional 42 t round without a score. All [invitations](docs/challenge-card.md) omit your workouts and answers. A loopback link works on the host computer only. See [runtime setup](docs/runtime.md#challenge-links) for a public installation.

After the 42 t sample, choose **Ride to the first climb**. The same workout powers a rail bike to Hauenstein in a temporary replay. Inspect **Lucerne postcard**, the first of 20 [miniature views](docs/station-photo.md), or try the climb. **End replay** returns to your original vehicle and trip.

On **Journey**, select **Ride** to follow the train from behind. Watch the rails rise toward a stone tunnel as you approach the first signal. Select **Ride** again for the valley and cable car. Drag the scene to turn the camera, or use the camera buttons to expand the landscape, get a close-up and reset. Select **2D** for the illustrated version. The miniature uses WebGL 2. Browsers without it keep the illustration. If graphics stop working, keep playing and select **Retry 3D** when ready.

Curious whether the detour would have been faster? Once the train has stopped for fuel or sets, open **Compare routes** on Journey or Trip log. Pick a stop and switch tracks to compare [the two outcomes](docs/route-comparison.md). **What if?** uses the same workouts and leaves your saved trip alone. After two stops, choose **Check all stops** to find which single switch helps the most. On the [sample tour](docs/showcase.md#see-the-whole-trip), [one switch saves four days](docs/screenshots/13-best-switch.png).

For a [close look at the first climb](docs/screenshots/10-workout-replay.png), choose **Ride → Add demo workout → Wait → Add leg workout → Watch last workout**. Compare **Before** and **After**. The rail bike spends 48 t of leg power climbing 160 m at Hauenstein. The [last workout summary](docs/screenshots/23-saved-ride.png) shows that the 5 km travelled came from savings. This takes you to km 70. With reduced motion enabled the replay opens on the result.

For the short version of a long history, open [**Trip highlights**](docs/screenshots/15-trip-highlights.png) on **Journey** or **Trip log**. The film picks up to four [standout workouts](docs/workout-ride.md#trip-highlights) for your current vehicle. Step between them with the arrows. To see a two-ride film from an empty demo, choose **Add demo workout → Wait → Add leg workout → Trip highlights**.

To [watch one workout](docs/workout-ride.md) from earlier in a demo or linked trip, expand its row under **Trip log → Trip workouts** and select **Watch this workout**. The replay uses the selected vehicle and its existing choices. It makes no changes to the trip. If this workout reached a station, you can go straight to its postcard.

To preview the [station timetable](docs/interface.md#your-timetable), start **Try a full trip**. Pause, choose **Next decision**, **Wait** at Hauenstein, then choose **Next decision** again. At the fallen fir, open **Your timetable** below the next station and try [**Detour now**](docs/screenshots/20-timetable.png). Compare the dates for Karlsruhe and Narvik. **Back to train** returns to the unanswered stop.

To try the [detour](docs/screenshots/08-detour.png) from a fresh demo, choose **Add demo workout → Take detour (+45 km)**. The gold marker under Hauenstein shows 5 km already covered. The main route stays at km 65 until the remaining 40 km are paid. Choose **Add demo workout** again to finish the bypass and reach km 70. Trip log shows 115 km travelled, including 45 km on detours.

With a keyboard, activate **Try a full trip**. At a stop, Tab moves from its heading to **Wait** and then **Take detour**. For a shorter tour, pause playback and press Tab twice to reach **Next decision**. A decision on a linked trip [saves to that vehicle](docs/account.md#saving-a-route-choice). Watch for the updated track or an error before trying again.

If a sync changes the workouts during **Replay my trip**, the app returns to your updated trip. A choice can also arrive after a new import or a different decision in another tab. In that case the app [checks the current trip](docs/account.md#saving-a-route-choice) and leaves the saved decision alone. Check the updated stop before choosing again.

On **Route**, choose [**Preview the last 80 km**](docs/map.md#preview-the-last-80-km) beneath the map. Ride from Riksgränsen Pass into [Narvik station](docs/screenshots/18-final-crossing.png). Pause on a bend and change the preview vehicle to see how much lifting the same crossing costs. Closing the player leaves your trip intact. [Watch the 14-second clip](docs/final-crossing.mp4).

At Narvik, choose [**Watch your finish**](docs/workout-ride.md#watch-your-finish). Your train crosses the viaduct under the northern lights. Select a workout to see where it took over. [Watch the sample finish](docs/your-finish.mp4) or [play through the sample trip](docs/showcase.md#see-the-whole-trip).

Open **Route** at the first signal to see [Hauenstein and the Alpine ridge](docs/screenshots/14-hauenstein-map.png). Select the stop name above the map for the missing leg power, savings and detour cost. Choose **Stations** to browse the postcard stops.

Open **Route → Expand map** and [tap a snowy slope](docs/screenshots/07-alpine-relief.png) to check its approximate elevation. Drag to rotate and tilt. Pinch to zoom. Slide two fingers together to pan or hold Shift while dragging. From the keyboard, focus the map and use the arrow keys to pan, + and − to zoom, Enter to sample the centre and Home to reset.

Use the location menu at the top of the expanded map to jump to **Riksgränsen Pass** or **Your train**. At Riksgränsen, select **Zoom in** four times and rotate the map to see the [stone arches into Narvik](docs/screenshots/17-arctic-viaduct.png). Choose **Full route** to inspect the trip across Europe. Select **Reduce map** or press Escape to return to the route details. **Atlas** opens the flat overview. All elevation data ships with the app. No map API key is needed.

When the red signal drops, select the obstacle name on **Journey**. The map shows what you need to cross, how much distance you have saved and the cost of going around. Select **Back to train** to choose a route. **Route → Obstacles** lets you inspect any of the 16 stops without changing your trip.

Open **Stats** for [training trends, muscle maps and breaks](docs/stats.md). Compare the last three training days before a break with earlier training and the first days back. An empty demo shows a labelled sample until you add a workout.

Use **Stats → Measurements** to enter weight, body fat and circumferences, or select **Import CSV** to download a template. The log stays in this browser profile across demo resets and sign-outs. Anyone using this profile can see it. Use **Delete all measurements** to clear it.

Select **Try a full trip** for a guided journey with synthetic history. Choose **Next decision** to skip to the next unresolved stop or the end of the trip. The replay stays paused after a jump. Choose a route, then jump again or press **Play**. **End replay** restores the original demo. Choices during replay of your own linked Hevy history update your journey.

Under **Route → Climbs & crossings**, compare the ten climbs and six working-set checks. Select a peak or flag to see its location, requirements and detour. The profile shows the climb at each obstacle in metres. The 3D map shows the surrounding terrain.

Open **Trip log → Trip workouts** and select a workout. Compare the distance you earned with the distance you travelled. For example, the first demo ride saves 5 km at Hauenstein. **Wait** and add a leg workout to see those 5 km released after the 160 m climb. Linked trips also show [which sets counted](docs/normalization.md). [See an example with two synthetic workouts](docs/workout-details.png). **My Hevy → How your sets counted** covers the full import, including workouts after arrival.

Return to a linked trip or reconnect to check for [newly imported workouts](docs/account.md#background-account-checks). Background checks pause in hidden tabs and reuse the workout list in memory until it changes. Choose **My Hevy → Sync now** to request an import from Hevy.

The worker [checks the total with Hevy](docs/hevy.md#decisions) before replacing a trip. If the totals differ, keep exploring the last complete trip. **My Hevy** shows the retry time and the last successful sync. The first import also checks the total when Hevy reports no workouts.

At Narvik, the arrival ticket shows the workout count, lifting volume, obstacles cleared and actual distance including detours. **Trip log** stops at arrival. **Stats** outside replay includes later training. Switch vehicles to recalculate the full history.

To try [the same workout on a different day](docs/interface.md#repeat-last-workout), choose **Add demo workout → Custom workout → Repeat last workout**. Leave the signal at Hauenstein unanswered. Change **Workout time** from **In 1 day** to [**In 14 days**](docs/screenshots/21-next-ride.png) to see the automatic detour. Choose **Add to demo** only if you want to record that session. On a linked trip use **Preview a workout**. Nothing is sent to Hevy.

Use **Custom workout** to try weights and combine exercises in one session. The preview shows where you would stop and how much distance or fuel you would have left. On a linked trip, **Preview a workout** makes no changes. **Skip 8 demo days** introduces a cow without erasing progress. At a blocked track, leaving the decision unanswered triggers a detour after 14 demo days. Choosing **Wait** prevents the automatic detour.

See [runtime setup](docs/runtime.md) for local Node development and database checks. With Node 24 and the app running, run `npm ci`, `npx playwright install chromium --only-shell` and `npx playwright test tests/journey.spec.ts` for desktop and mobile browser tests. Set `JOURNEY_URL` for a custom URL.

For an existing remotely managed tunnel, follow the [Cloudflare setup](docs/runtime.md#cloudflare-tunnel) before running `docker compose --profile tunnel up -d --wait`. Stop both services with `docker compose --profile tunnel down`.

Hevy account linking is opt-in. Read the [operator checklist](docs/hevy.md) and [public privacy page setup](docs/privacy.md) before enabling it. During sync, [the worker](docs/hevy.md#decisions) checks the workout count and recent changes. If the history changes during import, the last complete trip remains available while the app retries. Real account access still needs verification. A completed sign-in offers **Replay from Pilatus** to revisit your historical route choices.

## Verification

For the [overnight build](docs/soc/BREACH_PRESS_PLAN.md), use Node 24, run `npm ci`, provide Chromium as below and leave port 3000 free. Run `npm run soc:verify` for all eight gates. Each browser group owns its disposable local server. Logs and screenshots are under `test-results/watch-verify/`. Use `node scripts/soc/sheet.mjs` for the [sprite sheet](docs/soc/sprites.png). The [verification notes](docs/soc/DECISIONS.md#verification-environment) describe the speed benchmark.

Run `npm run soc:done` on the committed branch. It prints local time, commit and missing evidence, returning nonzero until the [definition of done](docs/soc/BREACH_PRESS_PLAN.md#10-definition-of-perfect) is met. Run verification again after a commit or source edit. The overnight time window is a separate condition.

For the [Breach Press audit](docs/soc/AUDIT.md), run `npm ci`, `npm run build` and `npx playwright test --config scripts/soc/playwright.config.ts scripts/soc/narvik.spec.ts --workers=1`. Leave port 3000 free. Playwright starts and stops an isolated local app with Hevy disabled. Use the installed Linux Chromium, set `SOC_CHROMIUM` to the browser executable or install Chromium with `npx playwright install chromium`. If the full existing suite needs a separate headless shell, supply its executable in `SOC_SUITE_CHROMIUM`. This does not affect the pixel or speed checks.

With an isolated demo running, use `node scripts/regional-film.mjs --proof` to check eight shots in `test-results/regions`. Run without `--proof` with FFmpeg on PATH to regenerate the [six-region highlights](docs/six-regions.mp4). The script uses Playwright Chromium, defaults to the loopback preview on port 3127 and accepts a local `JOURNEY_URL`. It supplies an empty account and blocks off-site requests.

To time the 3D startup, start an [isolated Docker preview](docs/runtime.md#preview-beside-a-public-deployment) and run `node scripts/measure-loading.mjs` with Playwright Chromium installed. The [loading check](docs/runtime.md#first-ride-loading) reports three cold visits at a simulated 1.6 Mbps. It uses the demo with Hevy disabled.

With Node 24 and dependencies installed, run `npm run typecheck` and `node --test src/game/*.test.ts src/miniature/*.test.ts server/*.test.ts server/hevy/*.test.ts scripts/check-docs.test.mjs`. Use `npm test` for just the game and miniature checks. Run `npx playwright test tests --workers=2` against the default Docker demo for all Chromium checks. Account tests use synthetic data. The HTTPS sign-in test needs a loopback `JOURNEY_URL` and OpenSSL on PATH or supplied by Git for Windows.

## Project guide

- [Current status and next steps](docs/status.md)
- [Implementation plan, milestones and acceptance tests](docs/plan.md)
- [Next Rides local features and outstanding release checks](docs/next-rides.md)
- [Game rules and reference calculations](docs/gameplay.md)
- [Synthetic difficulty audit](docs/balance.md)
- [First ride playtest and phone checks](docs/playtest.md)
- [Simulation and replay decisions](docs/engine.md)
- [Interface and demo behavior](docs/interface.md)
- [Larger text on small screens](docs/reflow.md)
- [Training stats and measurement log](docs/stats.md)
- [3D route map and atlas](docs/map.md)
- [Touch, pointer and keyboard camera controls](docs/relief-camera.md)
- [Mountain light, snow and water](docs/relief-light.md)
- [Village placement on slopes](docs/relief-village.md)
- [Obstacle status and remaining distance](docs/obstacle-info.md)
- [Signals and trackside models](docs/stops.md)
- [Elevation sources, credits and regeneration](docs/terrain.md)
- [Miniature landscape and illustrated scenery](docs/scenery.md)
- [Train models and cow](docs/models.md)
- [Viaducts and alpine village](docs/railway.md)
- [Alpine cable car](docs/gondola.md)
- [Ride view and mountain ranges](docs/horizon.md)
- [Stone tunnel and lamps](docs/tunnel.md)
- [Regional landmarks](docs/landmarks.md)
- [Postcards and native sharing](docs/postcards.md)
- [Station cameras, framing and the 3D postcard renderer](docs/station-photo.md)
- [Account controls](docs/account.md)
- [Hevy review draft and live verification steps](docs/review.md)
- [Privacy page and operator settings](docs/privacy.md)
- [Workout normalization](docs/normalization.md)
- [Account storage and worker leases](docs/storage.md)
- [Backup and recovery](docs/runtime.md#back-up-and-rehearse-a-restore)
- [Architecture and deployment decisions](docs/architecture.md)
- [Change history](CHANGELOG.md)
- [Shared agent instructions](AGENTS.md) used by Codex and imported by Claude Code

## Documentation check

Run from the repository root with Git and Node.js 22 or newer. No package install is required.

```sh
node scripts/check-docs.mjs
node scripts/check-docs.mjs --staged
```

The default checks tracked changes against HEAD plus untracked files. The second checks the index only. GitHub Actions checks the full pull request or the push to main. A new branch without a previous revision is compared with an empty tree.

Any change outside Markdown requires a new bullet under **Unreleased** in CHANGELOG.md and new content in a topic guide under docs/ (excluding status and plan). Each agent records what it built, its decisions and trade-offs, and verification results. The check detects additions in the version being reviewed. Reviewers verify accuracy and coverage. To enforce the check before merge, require the Documentation job in the repository rules.

The Application workflow runs type checks, Node tests, Docker Compose and Chromium on pull requests and pushes to main. For local cross-browser coverage install the additional engines using `npx playwright install firefox webkit` and run `npx playwright test tests --workers=2 --browser=all`. With the default Docker image built, `node scripts/check-container.mjs` checks synthetic OAuth configuration offline in a disposable container. See [image rollback](docs/runtime.md#image-rollback-rehearsal) before replacing a working image.

Run `node scripts/check-clean-demo.mjs` for a fresh Compose smoke test, `node scripts/rehearse-recovery.mjs` for a two-volume Docker recovery exercise and `node scripts/balance.mjs` for six synthetic profiles. The browser tests include automated accessibility checks. Real-player feedback, physical devices and live Hevy sign-in remain release checks.
