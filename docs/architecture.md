# Architecture decisions

## Implemented boundaries

The [runtime](runtime.md) serves the [demo](interface.md) and checks database readiness. The [simulation](engine.md) runs locally in the browser. Demo workouts stay in the browser, so demo progress does not sync across devices. The optional [Hevy integration](hevy.md) uses the [account tables](storage.md) and keeps imported workouts separate.

## Security operations simulator

### Night watch

**Built.** [Verification](../scripts/soc/verify.mjs) runs a production build, application and support types, full-project lint, atlas validation, Node and browser tests, simulated balance, schema and unmarked export. Every browser group requests its own temporary database. [Completion](../scripts/soc/done.mjs) checks the local branch, verification record, [review evidence](soc/REVIEWS.md), progress, report and lesson triggers.

**Decisions.** Verification records the commit and hashes the non-Markdown working files. A new run invalidates older success before the first check and retains per-command logs. Status reports gaps without changing files. It checks finding IDs for both gameplay and blind reports. The [two-stage export](soc/DECISIONS.md#independent-evidence) withholds technique labels from the blind questions. Browser scores and reviewer independence require human judgment. The status reader checks the recorded identities and scores, without inferring either from screenshots.

**Verification.** [Readiness tests](../scripts/soc/readiness.test.mjs) exercise absent, duplicate, low-scoring and incomplete reviews, unresolved answers, unverified claims, missing progress, missing lesson references and absent reports. See [progress](soc/PROGRESS.md) for the combined results.

**Built.** Opening Night watch uses the current Journey session. On `/soc`, public game downloads can begin while the account check runs. Only a direct request or a remembered choice loads Night watch in advance. Save selection and profile reads wait for the session result. A signed-in client reads `GET /api/soc/workouts` with its current view header. The [route](../server/hevy/routes.ts) checks the session, refuses a stale view and reads only the imported local rows. It returns timestamps, combined volume and opaque matching codes. It sends no request to Hevy. The ordinary Journey account response stays unchanged.

**Decisions.** A separate code per linked profile and per workout survives sign-out and subsequent sign-in. The [local save](../src/soc/watch/save.ts) stores matching codes, a connection instant, day-based ledger, incident and variant progress and station repair count. A separate per-profile visit counter selects the next radio line. The same erase control clears both. No exercise details, raw IDs, credentials or workout weights go in the save. The first open of Night watch in this browser establishes the credit cutoff. A new device or deliberate local reset starts a new game. Historical workouts count for the career and reference volume. The original station saves remain accessible and are never spent in the new economy. A failed import cannot replace a linked save with an empty demo.

Storage events propagate changes between tabs. Deleting the current shift in another tab returns this tab to Station cases, closing any open comparison. The same rule applies if focus returns before the storage notification. Only an explicit return to Night watch should start a fresh shift after erasure. An external update retires the selected response before another stage can use it. Before writing, check whether the previously read value is still current. This detects stale views, but simultaneous cross-process local storage writes are not atomic. Before advancing the clock, the reader checks pending reports, stage numbers, variant records and ledger entries, including duplicate deposits and equipment charges. Unreadable data stays intact and temporary play displays a warning.

**Verification.** The [route test](../server/hevy/watch.test.ts) uses a synthetic in-memory database, two profiles and multiple sessions. [Browser fixtures](../scripts/soc/import.spec.ts) exercise duplicate, edited, missing and removed imports, retries, persistence, migration, a delayed session response, erasing with another tab open and focus arriving before a deletion event. [Frozen comparisons](../scripts/soc/narvik.spec.ts) also check that neither game bundle loads on the Journey page. [Save tests](../src/game/watchSave.test.ts) cover nested damage, same-day leave and a year of valid state changes. The [source scan](../scripts/soc/read-only.test.mjs) checks direct network calls. Live Hevy remains untested.

#### Gym days and CVEs

**Built.** The [publication dashboard](../src/soc/watch/Trends.tsx) loads only when opened from Night watch. The linked comparison uses dates from the same read-only local import as the game, including earlier history. The [comparison](../src/soc/watch/trends.ts) never needs the volume, workout identifier or a matching game payment. Logged out, it uses an explicitly labelled fictional schedule. The public [snapshot](../src/soc/watch/publications.json) has a release tag and digest, 15-minute publication counts and up to four example identifiers per UTC day. There are no affected product details or private inputs in it. Reference links open only on request with no referrer.

**Decisions.** Use the CVE Program's published timestamps, including identifiers assigned in earlier years. The snapshot excludes rejected records. Fifteen-minute buckets preserve the offset boundaries used by current local time zones, including daylight saving transitions. Skip the first and last partial local days. The time window ends at the earlier of yesterday and the last complete day available. For a linked player it starts no earlier than the first logged workout. Treat missing workout days as rest. Incomplete history can distort the comparison. Gym days have equal weight regardless of volume or number of sessions. The demo never substitutes for missing linked history.

The raw difference is mean publications on gym days minus the mean on rest days. Pearson’s point-biserial coefficient uses the daily counts and a binary gym indicator. Hide it with fewer than three days of either kind or constant counts. For the adjusted difference compare each gym day with rest days on the same weekday. Omit unmatched days and show the number used. This helps account for weekday publication patterns. Neither number establishes causation.

**Data refresh.** Download the double ZIP of all CVEs at midnight from a [CVE Program release](https://github.com/CVEProject/cvelistV5/releases). Supply the tag and the matching SHA-256 from the official release asset metadata to the [offline generator](../scripts/soc/cve-calendar.py) with Python 3.11 or later. Keep the archive outside Git. The generator checks its digest before reading records, processes the preceding 370 days and writes only public aggregates and examples. No scheduled job or browser request refreshes the snapshot.

```sh
python3 scripts/soc/cve-calendar.py "$ARCHIVE" "$RELEASE_TAG" "$ASSET_SHA256" src/soc/watch/publications.json
node --test src/game/watchTrends.test.ts
```

**Verification.** The [calendar tests](../src/game/watchTrends.test.ts) cover duplicate workout dates, empty history, small samples, perfect correlation in both directions, weekday bias, offset boundaries, daylight saving and snapshot shape. The source was the [30 December release](https://github.com/CVEProject/cvelistV5/releases/tag/cve_2026-12-30_0500Z). The archive matched the published digest and yielded 128,406 records from 25 December 2025 through 29 December 2026 UTC. The [browser tests](../scripts/soc/trends.spec.ts) passed with synthetic duplicate and empty imports and verified only the two existing local GET requests. No live workout history was accessed.

### Station cases

**Built.** Hono serves the Breach Press title, tagline and description at `/soc`. The app runs its existing session check and loads the [control room](../src/soc/Soc.tsx) on demand. It reads workout history and the demo clock. A changed account view remounts the game. The [case catalog](../src/game/socFindings.ts) and [standby reports](../src/game/shift.ts) are fictional. The game has no target connection, scanner, account write or trip save.

**Decisions.** Keep `narvik.soc.v1` for the ordered repair IDs and sample entries so earlier repairs count toward the six patches. The [model](../src/game/soc.ts) derives the open cases, patches and credit balance on each render. History corrections can reduce the balance without reopening completed work.

The [shift clock](../src/soc/useShift.ts) uses a separate `narvik.soc.shift.v1` entry for day counters, demo or live mode, the call serial, waiting serials and answer count. It checks the [standby rules](gameplay.md#breach-press) on entry, workout changes, focus and once per minute. Missed days are evaluated locally. No scheduled server process, account ID or workout record is needed. Source changes keep waiting calls without replaying a historical gap. Late imports may shorten a break, while existing calls stay open. All players on the same browser profile share progress even across sign-out. Tabs receive storage events, though simultaneous edits can overwrite each other. Invalid saves fall back to a fresh state. Blocked writes leave play available in memory with a warning.

**Verification.** [Browser checks](../tests/soc.spec.ts) verify both storage entries, simulated import corrections, navigation, the capped queue, reloads, final repair and patch reset. The linked scenario checks that the console sent no API writes. See [interface coverage](interface.md#security-operations-center) for remaining gaps.

## Challenge links

The [two-period race](gameplay.md#race-your-past-self) loads its player on demand. A Journey button keyed to the active account holds the initial history, vehicle and time until the player closes. Changing periods reads the same in-memory history. The race strips identifiers and breakdowns before running both lanes, including sessions beyond the saved arrival. Neither simulation receives the trip’s choices or a write callback. The fixed `/past` invitation supplies an empty demo even for a signed-in visitor and clears the route on opening. Its [video and postcard](challenge-card.md) are static sample files.

The [challenge page](../server/challenge.ts) adds a public question and [image](challenge-card.md) to the Vite shell for each race at startup. The HTML for `/freight`, `/berta` and `/past` carries separate Open Graph, large-card and script-free descriptions. A dedicated path lets a preview reader fetch these without running the game. A URL fragment alone never reaches the server. The same shell and assets boot the interactive race. Rebuilding the image refreshes all three.

The server uses only the configured HTTPS origin to form absolute preview URLs. The response is independent of request parameters, session and training history. After the usual account check the browser opens the fixed sample, even for a linked player. It replaces the invitation path with `/` so reloading returns to the trip. It also accepts older `/#freight` invitations. The optional [three-round challenge](challenge-card.md) adds a browser-only fragment such as `#score=2`. The client accepts only a single digit from 0 to 3 and compares it to the recipient’s total. A score is only valid on `/freight`. Missing and unrecognised fragments leave the path’s question unchanged. Scores are editable and informal. No leaderboard, account write or participant tracking is involved.

At launch, [raceSources](../src/game/race.ts) takes one pass over the loaded history. It retains only labels, rolling volumes, the aggregate workout count and sample flags. This keeps guesses stable through background refreshes. Close and reopen the race to pick up edits. The sum and the gap to Lucerne use the engine’s decimal addition, with no intermediate rounding to kilometres. The first two [stations](../src/game/stations.ts) set the scale. Since the miniature compresses the race to keep both vehicles visible, a separate track gives an accurate sense of distance. Invited players get two freight samples and an extra 8 t example in the cow race. The race never sends or persists the player’s lifting volumes, session count or progress.

[Beat Berta](gameplay.md#beat-berta) also takes a fixed snapshot of three counters and up to five recent positive volumes. This limits the selector size even on long histories. Each round reads only the loaded values. A separate sample flag keeps the record off fictional races even if their weights match a private workout. The dedicated `/berta` path lets a preview reader show the cow and ensures a messaging client can drop the fragment without changing the game. This adds a second generated image to the build. Old `/freight#berta` links still work in the browser. Their previews retain the freight artwork because the server only sees `/freight`.

[FreightRace](../src/FreightRace.tsx) releases the race renderer before displaying the [Journey miniature](../src/Miniature.tsx) at Hauenstein. The simulation supplies the signal, diversion, slope and travel for each answer. Replay choices stay outside the saved trip. The normal journey camera also retains its own settings.

## Saving decisions during a trip

The [linked choice handler](account.md#saving-a-route-choice) ignores further taps at the same stop on the same vehicle in one tab until the current save finishes. [SQLite](storage.md) checks the decision timestamp and returns the saved detour date from the same statement. A rejected older update returns HTTP 412. The client can distinguish a newer decision from a changed session. The database resolves writes across tabs by server timestamp, with the final write winning a tie. There is no offline queue.

## Comparing routes

The [engine](engine.md) records the first time each obstacle stops the train. The [comparison](route-comparison.md) holds the current trip and workouts when the dialog opens, then runs one alternate simulation for the selected stop. On request, **Check all stops** tests one changed decision at a time against this snapshot and ranks the outcomes in the browser. It yields between simulations on longer histories. Switching tracks reuses a single miniature renderer. This limits graphics memory and keeps the two views consistent if an import finishes. Reopen the dialog to pick up the new history. The account view key discards the comparison on sign-out or account change. No endpoint, stored copy or background job is involved.

## Projecting station arrivals

The [timetable](interface.md#your-timetable) runs on demand in Trip log. Journey checks eligibility only. The [projection](../src/game/timeline.ts) repeats the visible workout pattern with the existing engine, preserving gaps, set expiry and actual detour dates. A weekly average alone could send a waiting train through a climb without enough leg power. Repeating the sequence avoids a second implementation of the rules, but an unusual recent break repeats too.

The current trip and any preview have separate choice maps when a decision changes. The preview has no write callback, API request or stored state. Closing Trip log discards it. Calculations stop at 5,200 weeks or 20,000 extra workouts to bound client work on long freight trips. If a timestamp straddles the workout cap, only earlier timestamps qualify.

## Trying a future workout

[Workout previews](interface.md#repeat-last-workout) run two [simulations](../src/game/experiment.ts) at the selected time. The first advances the trip without a workout. The second includes the proposed session, unless the first already reached Narvik. This extra pass separates an automatic or scheduled departure from the effects of the lift and respects exact expiry times. The current position, choices and earned postcards remain unchanged.

A repeat copies only the latest session’s counted leg volume, other volume and eligible sets. The preview omits its identifier, original time and import breakdown. Reusing the identifier would replace the original in replay. The preview updates when the active import changes. Only the demo has a save callback, which adds one summary with the previewed timestamp. No job is scheduled.

## One-workout replay

The [recap](account.md#workout-recap) compares complete publications from one signed-in view. The server computes a session-specific matching key only when returning full workout rows. The original provider ID stays on the server. Compact updates, interrupted imports and changed accounts cannot supply a new baseline for another rider. Dismissing the recap advances the baseline in this tab. The [weekly journal](interface.md#weekly-journal), [workshop](models.md#train-workshop) and race also discard their state on a session change. No acknowledgement or cosmetic setting is written to the database.

The [workout model](workout-ride.md) runs on demand in the browser, using the same normalized history as the trip log. The React dialog holds the selected session, matching before and after states and vehicle for its lifetime. This keeps playback stable through a background refresh at the cost of retaining two simulation results while open. Closing and reopening picks up new data. Clearing or switching the account discards the selection. No snapshot, replay URL, database table or API request is required.

The [highlights selector](../src/game/tripHighlights.ts) ranks the current vehicle’s workout effects in linear time. Opening either film holds the workout prefix, choices, decision times, vehicle and chapter labels together. The dialog reconstructs only the selected chapter, keeping one canvas and one pair of simulation results as the player moves through the film. This trades a replay of the selected prefix at each cut for bounded graphics work and avoids retaining four separate copies of the history. Only a postcard still earned on the current trip can open after a sync.

## Miniature railway

The [rest day pass](postcards.md#rest-day-pass) needs no database field. Journey uses the existing inactivity flag. Trip log checks the selected journey’s workout prefix and arrival when the tab opens. Deriving access from the trip keeps historical corrections, vehicle changes and temporary replays consistent. The pass loads one fixed picture on request. The on-screen animation reveals the seal on that picture, so saving needs no new rendering context or upload. This trades personal details on the card for identical output across accounts, graphics settings and devices.

The [replay controller](interface.md#replay-navigation) stores a workout count and a clock instant. The [engine](engine.md) computes the first outstanding decision, arrival or end of history for each replay source. React reuses that limit for manual steps and the timer until the vehicle or choices change. This adds a history pass when a player makes a decision and avoids running a separate simulation for every possible destination.

[`journeyView`](../src/game/journeyView.ts) reads crossing events and per-workout results to provide cumulative travel, model slope and the leg power spent on the latest climbs. Keeping this calculation outside the renderer ensures the [training feedback](interface.md) also works in illustrated mode. The [camera](scenery.md) interpolates travel between updates. Intermediate frames never write back to the simulation.

The browser loads Three.js on demand for the [Journey landscape](scenery.md) and [Route map](map.md). Both read simulation state. Camera actions have no effect on workout history or route choices. The server serves versioned JavaScript and [terrain grids](terrain.md) with the static site. No provider key, map tile proxy or database migration is needed. This keeps player positions on the device. Across the entire route the grids take about 1.8 MB decoded and 945 KB with Brotli.

The [Ride camera](scenery.md#ride-behind-the-train) uses the same renderer and simulation as the valley camera. The additional horizon and portal are created on the first toggle in each region. They remain allocated while hidden to make repeated switches quick. React holds the selected perspective in memory so inspecting an obstacle on the map leaves the choice intact.

The perspective scene uses procedural ridges to control composition around the train. The orthographic route model uses sampled elevations to locate stations geographically. Both use flat shading, instanced repeating parts and a pixel ratio capped at 1.75. Frames render on demand for resize, input and progress. Leaving a view releases its geometry, materials, shadow buffers and renderer. [Station postcards](station-photo.md) use a separate camera and dispose of their temporary renderer after a single frame. The fallback illustration supplies the accessible description for both views and the artwork for 2D exports. If 3D initialization fails or the graphics context is lost, the browser retains the SVG journey or opens the atlas.

The engine owns [readiness](engine.md) for crossings and previews. The [obstacle selector](obstacle-info.md) derives the status of each stop from the same trip, including past decisions and the current bypass balance. The map follows the active obstacle until the player selects a location. Preserve this distinction in React so that a background import can update a train view without moving the player away from another place. Choosing **Your train** resumes following. Inspecting a different stop changes only the map camera and selection. The railway renders a [trackside obstruction](stops.md) only for the actual blocked stop. This keeps the scene, map and replay consistent without another saved state.

The [through ride](map.md#ride-all-six-regions) shares the [clock and graphics lifecycle](../src/useRailScreen.ts) with the shorter film players. A distance lookup converts elapsed time to a main-line kilometre. The [renderer](../src/miniature/railFilm.ts) owns one WebGL context and builds each of three scenes on first use. Holding up to three scenes costs memory but avoids rebuilding terrain on every seek. Only the visible scene renders. Changing a vehicle replaces the current model. Closing the dialog or switching to illustration disposes the models, scenes and renderer. A graphics retry creates a fresh canvas and retains the playhead. The map and films reuse the same validated elevation grids. No new data service or external asset is required.

The [final crossing player](map.md#preview-the-last-80-km) loads on demand and reuses the map's terrain builder and cached grids. The daytime preview takes only a vehicle type and calls `readiness` and `rollingKgPerKm` to price the climb and ride. The [night ride](workout-ride.md#watch-your-finish) takes a snapshot derived from the completed trip when the player opens it. Keeping only the movements, workout numbers, times and trip totals needed for playback avoids a second simulation and lets a sync finish without changing the scene mid-ride. Reopen to see corrections. Changing accounts or vehicles discards the snapshot. Neither mode writes to the game or contacts the account service. The camera, clock and 3D scene live only as long as the dialog.

The [relief camera](relief-camera.md) has one canvas across embedded and expanded layouts. A React portal keeps its target while a native dialog takes focus. The [local surface](map.md#explore-the-mountains) uses signed samples to place [villages](relief-village.md) and trees, compute [light and shade](relief-light.md) and support the [local railway](map.md#railway-through-the-mountains). The renderer shares one graded line between viaducts, the selected vehicle and map anchors. The engine still uses route kilometres and obstacle costs. Lighting is baked into each triangle when the terrain changes. Rotating the model only updates the camera and projected labels. A tap casts a ray into those triangles. All samples stay in memory and leave the trip unchanged.

## Documentation workflow

Codex reads AGENTS.md and Claude Code imports the same file. Each parallel contributor owns one topic guide. The integrator reconciles the guides and records shared outcomes in the changelog and status. The local and CI check requires added guide content and a new bullet under **Unreleased** for non-Markdown changes. A combined diff cannot prove every contributor wrote an accurate handoff. Reviewers check the substance.

The [documentation check](../scripts/check-docs.mjs) uses the new line numbers from Git to locate added bullets. It reads the section headings from the same version of the changelog as the changes under review. The default uses the working copy, `--staged` reads the index and `--ci` reads HEAD. A correction to an older release cannot satisfy the check, even if the editor has a different version open. A new changelog counts all its lines as additions. This lightweight check supports the repository's Markdown heading and list format without requiring a package install.

## Single Docker host for the initial release

The [Portainer Git stack](runtime.md#portainer-git-stack) builds the application on the deployment host. Its persistent SQLite volume and the two service-specific credential volumes live outside the Git checkout. The file-based Compose setup remains available for independent deployments. Run only one writer and one active tunnel origin for the public database.

Expected traffic is low. A single application container serving a React frontend and a Node.js API reduces deployment work. The stack uses Vite, TypeScript, Hono and Drizzle. Docker Compose manages the app and an [optional cloudflared connector](runtime.md#cloudflare-tunnel) on the same network.

A published application route in Cloudflare must point to the internal service at `http://app:3000`. The connector publishes no host ports. Keep private responses out of shared caches. Hevy must be able to reach the webhook endpoint. Validate signatures before accepting events.

The [Vite build](../vite.config.ts) writes Brotli and gzip copies of the final JavaScript, CSS, map and elevation assets alongside each original. This adds build time and image space but avoids compression work during a visit. [Hono](../server/index.ts) selects the representation at the static file handler. Versioned assets can stay in browser caches for a year. The app shell and unversioned pictures require revalidation. Account and other API responses keep their route-specific controls. See [first ride loading](runtime.md#first-ride-loading) for measurements.

## Storage and processing

Use SQLite on a persistent local volume for sessions, users, workout summaries, choices and pending jobs. This keeps the initial deployment on one host. Plan off-host backups and verify restores before storing live data. Revisit the database if concurrent writes or multiple hosts become necessary.

Keep credentials outside Git, encrypt stored OAuth tokens and serialize refreshes per account. Make imports idempotent per user and workout. Remove linked data on disconnect. Keep synthetic demo data separate.

[Stats](stats.md) combines workouts by calendar date in memory for muscle and break comparisons. A browser-only measurement log uses a separate local storage key. It needs no account, migration or provider permissions. The trade-off is shared access within a browser profile and no server backup or device sync. The log is loaded only when its view opens. Switching account views remounts Stats.

The server renders [privacy information](privacy.md) independently of account state and JavaScript. The [linked account interface](account.md#background-account-checks) checks the local trip while visible and on return. A matching session, workout revision and sync time allow it to reuse the workout list in memory while accepting current decisions, vehicle and import status. The [database](storage.md#decisions) advances the revision atomically with each publication, so two imports in one millisecond still produce distinct snapshots.

[Linked decisions](account.md#saving-a-route-choice) carry the displayed workout revision and the previous decision at that vehicle and stop. [SQLite](storage.md#decisions) checks these while writing. This closes the interval between a background check and a click without locking other tabs or vehicles. A conflict requires a fresh decision. Automatically resending the old one could spend newly imported savings on a route the player no longer wants.

## Hevy contracts

Checked the public references on 26–27 December 2026. These describe the platform. The operator still needs to confirm the registered app, audience and actual delivery.

- The [API reference](https://developers.hevy.com/docs) documents pages of up to 100 exercise templates and 10 workouts. `GET /v1/workouts/count` returns an integer in `workout_count`. Comparing that total with the distinct workouts catches short pages that a stable first page misses. It costs one extra request and can delay publication during a provider outage. The [worker](hevy.md#decisions) also checks the first page of `GET /v1/workouts/events` before and after reading workouts. The newest changes come first. These two extra reads catch edits and replacements that preserve the total. The six-hour reconciliation covers delayed events and changes outside that window.
- [Authentication](https://developers.hevy.com/authentication) covers the registered redirect, code exchange, refresh token rotation and the two read permissions. The server discards the username and profile thumbnail link returned on connection. It uses the account ID to associate signed creation events with the correct account. The webhook must return HTTP 200 within five seconds. Three retries can deliver duplicates, so the handler saves the event before responding and the [queue](storage.md) groups fresh work by account.
- The [request limit](https://developers.hevy.com/rate-limits) applies per IP. One worker and one process share a conservative [request budget](hevy.md#decisions) with interactive sign-ins. This is a local estimate. Other clients on the host can cause an earlier HTTP 429.
- Review the [developer terms](https://developers.hevy.com/terms) before inviting users. The operator needs to confirm permitted testing, recipients, provider approval and retention. Disconnect removes linked records from the active database. A restored backup must have erasures reapplied before use. Provider revocation can precede local detection.

## Reproducible journeys

Run a pure TypeScript simulation over normalized workouts, vehicle, route version, choices and an explicit reference time. Recalculate after workouts change to avoid drift. See [journey rules](gameplay.md).

The [engine](engine.md) records travel, climbs and balances as it applies each workout. This adds a small result per session and avoids replaying the full history for every row. A timestamp alone cannot distinguish simultaneous workouts or a detour deadline that fires just before a workout. The trip log reads results in simulation order. The server stores only normalized inputs, including [set counts](normalization.md), so a vehicle switch or edited history can change the results.

The built-in Node test runner handles calculation, database and documentation tests with no extra unit-test dependency. Playwright covers the rendered app. Run `node --test scripts/check-docs.test.mjs` to verify local, staged and CI documentation behavior against a disposable Git repository. This passed locally. The hosted workflow has not run yet.

The local and CI TypeScript checks include browser tests to catch interface changes before the browser run. The production Docker build excludes those test files and the runtime image omits development dependencies.
