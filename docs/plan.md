# Narvik or Bust implementation plan

Target submission on 14 January 2027. The [Hevy Labs rules](https://www.hevyapp.com/labs/rules/) give a deadline of 17 January at 08:59 CET. Keep the final weekend for recovery. Dates below are targets. Mark a milestone complete only after its acceptance tests pass.

**First playable outcome** — A visitor opens the app without credentials, sees a rail bike reach Hauenstein, understands why it stopped and can try both ways through. The same simulation runs on imported Hevy workouts.

## Start immediately · 26–28 December

- [x] Check the public Hevy references for callback handling, read permissions, pagination, workout totals, rate limits, token rotation, webhook delivery and deletion. Record the [documented contracts](architecture.md#hevy-contracts) separately from live verification. Use synthetic fixtures.
- [ ] Verify developer portal access, registration, test slots and approval status. The [Hevy Labs rules](https://www.hevyapp.com/labs/rules/) allow up to ten initial test connections and require judges to connect their own accounts. Check remaining capacity before inviting testers.
- [x] Verify the public demo at [workout.jubr.app](https://workout.jubr.app/). The home page and health endpoint responded through Cloudflare.
- [ ] Verify the registered callback and webhook with the operator. Changes to the live deployment and external submissions require a separate request.
- [x] Use the [gameplay reference](gameplay.md) now. If prototype source becomes available, compare its replay behavior and artwork before replacing working code. Keep personal history outside Git.

## 1. Run the first 65 km locally

**Target 28 December.** Two small changes, each independently testable.

- [x] **Boot the app.** Use one npm project, TypeScript, Vite/React and Hono. Serve the production frontend and API from one non-root Node container. Add a lockfile, multi-stage Dockerfile, build exclusions, example settings, Compose health check and persistent SQLite volume. Use Drizzle migrations and a readiness check at `/api/health`. Bind local development to loopback. Document startup, logs, shutdown and reset safety.
- [x] **Play the first obstacle.** Implement pure movement and climb functions in `src/game/`. Add a synthetic workout, an English journey screen, a leg tank, Wait, Detour and Restart. Keep demo state separate from real accounts. Use the Node test runner for calculations and a browser smoke test for the two choices.

**Pass when** a clean checkout runs with `docker compose up --build -d` without Hevy or Cloudflare secrets. Health returns 200, the browser loads, and a synthetic database record survives container recreation. Verify the following from a fresh demo each time.

| Rail bike scenario | Expected result |
| --- | --- |
| Apply 42,000 kg of non-leg volume with an empty tank | Earn 70 km, stop at km 65 and bank 5 km |
| Wait, then add 48,000 kg of leg volume | Spend exactly 48,000 kg, reach km 70 and show an empty tank |
| Choose the 45 km detour instead | Apply the banked 5 km and show 40 km of detour remaining |
| Add another 27,000 kg of non-leg volume on that branch | Finish the detour and reach km 70 without paying for the climb |

## 2. Complete the simulation and demo · 29 December–2 January

- [x] Define normalized workouts, stable IDs, timestamp ordering, primary muscle mapping and set exclusions. Store full precision until display. Version route data. Test all 21 stations, 16 obstacles and four vehicle masses.
- [x] Replay chronologically from workouts, choices and an explicit clock. Track banked travel, detour distance and leg volume independently. Test multiple crossings in one workout, exactly 14 days, expired sets, eight inactive days, duplicate events and changes to earlier workouts.
- [x] Compare the outcome of a [different decision](route-comparison.md) on the same workout history. Check all reached stops for a single change that improves the trip. Keep the alternate trip read-only, including during linked and sample replays.
- [x] Explicit Wait preserves the choice until eligible or changed. Only unanswered prompts time out.
- [x] Pause interactive historical replay at each unresolved choice and advance time using workout dates. Keep choices per vehicle.
- [x] Allow a [jump to the next decision](engine.md), including when an earlier choice spends saved travel during a break. Use the same stopping point during automatic playback.
- [x] Distil long trips into [personal highlights](workout-ride.md#trip-highlights). Compare the selected rides with the original trip, keep playback separate from decisions and cover a new import during playback.
- [x] Add a locally bundled Natural Earth map, next station, obstacle preview, vehicle switcher, travel log, replay controls and a resettable demo. Show the effect of each workout, including released savings, detours and climb costs. Provide a reduced-motion option and keyboard controls.

**Pass when** the same synthetic history produces identical state in replay and direct calculation. Verify zero workouts, a full trip and a blocked trip on mobile and desktop. Returning to a vehicle restores its decisions. Demo actions never call Hevy.

## 3. Connect real accounts · 30 December–5 January

Start the integration against synthetic responses while the demo is in progress. Use the same normalized workout contract as milestone 2.

- [x] Add migrations for accounts, sessions, workouts, choices and durable jobs. Check account isolation and consistent SQLite backups.
- [x] Confirm the stored detour time and keep a [delayed route decision](account.md#saving-a-route-choice) separate from new imports, vehicle changes and session changes.
- [x] Reject stale decisions at save time. Test two tabs at the same signal, a new import during a request, and an unchanged reimport during replay.
- [x] Restore a synthetic backup onto a separate Docker volume. See the [recovery rehearsal](runtime.md).
- [x] Implement OAuth with state validation, secure sessions, encrypted tokens and one refresh at a time per account. Import all available pages with progress, retries and resume. Check the catalog, workout pages, independent total and newest edits and deletions before publishing. Explain set exclusions for each workout and the complete import. Request only required permissions. Support manual resync.
- [x] Pause [account checks](account.md#background-account-checks) in hidden tabs and refresh the trip on return. Reuse unchanged workouts within the current session. Verify same-time edits and restore the revision with the database.
- [x] Verify webhook signatures against the raw body, persist accepted work before acknowledgement and process asynchronously. Handle duplicates, edits, deletions and out-of-order delivery. A deleted account must stay deleted even when a job retries.
- [x] Add [privacy information](privacy.md), logout, disconnect and deletion. Disable shared caching in API responses. Include the optional Compose tunnel profile. Test the browser sign-in and deletion flow over isolated HTTPS with synthetic provider responses.
- [x] Draft the [Hevy review request](review.md) and prepare reviewer steps. Provider approval and submission remain unverified.
- [ ] Publish operator details and confirm actual retention. Validate public callback, private cache behavior and webhook delivery with authorized real accounts after deployment approval.

**Pass when** two test accounts remain isolated, interrupted imports resume, a repeated event adds no distance, and an edit or deletion recalculates the journey. Test disconnect with pending jobs. Verify a fresh sign-in over HTTPS and prepare the Hevy review request by 5 January. Track review status separately from engineering progress.

## 4. Make the journey memorable · 6–11 January

The [next rides](next-rides.md) proposal sets out the next local builds and their acceptance tests. Start with the first climb and the 117-tonne sample race. The later milestones are proposals beyond the current submission checklist.

- [x] Explain [the last workout](interface.md#demo-controls-and-feedback) directly on Journey. Distinguish earnings from travel, savings spent and detour payments. Show a signal cleared in place. Keep both first choices reachable at 320 × 568.
- [x] Replay an individual workout from Journey or Trip log, including saved travel released by leg day. Let players compare both ends with reduced motion and open the [station card](postcards.md) they earned.
- [x] Build [Race the freight train](gameplay.md#race-the-freight-train) with a guess, a side-by-side Alpine race, four vehicle results and a sample link that omits workout data. Test it at 320 px, with reduced motion and with the graphics context lost.
- [x] Race a single workout against [Berta](gameplay.md#beat-berta). Align the finish in 3D and illustrated mode, count wins, ties and losses, and give friends a sample race without sharing personal results. Give the [cow race invitation](challenge-card.md) its own page and preview image while preserving old links.
- [x] Turn the [whole workout history](gameplay.md#race-the-freight-train) into a race to the first station. Include the full fictional tour for new visitors and keep all personal figures out of invitations.
- [x] Follow the sample race with a [three-question challenge](challenge-card.md). Let friends compare scores without sending any training details. Cover replays, zero scores, ties and invalid links.
- [x] Let players take the sample from the flat race to the first climb, inspect the obstacle and open a numbered [station postcard](postcards.md) without changing their own journey.
- [x] Add six regional scenes, recognizable vehicles, the cow, English station postcards, a 90-day forecast and arrival in Narvik. Use an honest fallback for insufficient history. Offer detours without pressuring users to train.
- [x] [Preview a future workout](interface.md#repeat-last-workout) with the last session’s volume or a custom draft. Account for expiring sets and any departure between workouts. Keep linked previews read-only.
- [x] Show [estimated dates and workouts for each remaining station](interface.md#your-timetable). Preview the current stop without changing the choice. Include muscle checks, waits, paid distance and departures between sessions.
- [x] Let Berta take the blame for a delay with a [stampable pass](postcards.md#rest-day-pass). Let players recover it from earlier breaks without sharing a training history.
- [x] Build a [3D miniature railway](scenery.md) and a [relief map](map.md) with Alpine and Arctic terrain. Support the valley and Ride cameras along with an illustrated fallback for browsers without WebGL.
- [x] Let players [preview the final 80 km](map.md#preview-the-last-80-km), compare the four costs and return to the same trip. Keep the player usable without WebGL and with reduced motion.
- [x] Unlock a [night ride](workout-ride.md#watch-your-finish) at first arrival with the recorded vehicle, final pass outcome and the workouts or saved distance behind the last 80 km.
- [x] Carry the [local railway](map.md#railway-through-the-mountains) over steep valleys with stone arches. Check the deck against the elevation grids and keep markers clear of zoomed vehicles.
- [x] Expand the terrain map on phones and computers. Support rotation, pinch zoom, pan and [elevation readings](map.md#explore-the-mountains) with keyboard alternatives. Fit the village foundations to the slopes and use ridge shadows to show depth. Follow the active obstacle and keep [terrain labels](map.md#verification) clear of controls at larger text sizes.
- [x] Separate overlapping station targets on the continental model. Provide a selectable [climb profile](map.md#climbs-and-crossings) across the route.
- [x] Add [trackside signals](stops.md) and let players inspect the [requirements, detour balance and crossing history](obstacle-info.md) for each obstacle on the map.
- [x] Animate the [climb](scenery.md#uphill-motion), rider, wheels, handcar and cable car. Explain fuel spent on each climb and report total ascent. Cover reduced motion and train geometry.
- [ ] Invite 5–8 testers within available account capacity once approved. Use the [first ride playtest](playtest.md) to check the first stop, route choice and last workout effect without coaching. Collect voluntary feedback without combining personal workout histories.
- [x] Run a [difficulty audit](balance.md) across synthetic profiles. Keep the physical model, explain missing resources and show the automatic detour deadline. Add PNG postcard export with no personal identifiers.
- [ ] Check the native share sheet on a supported phone and verify the controls with a screen reader.

**Pass when** a new player can explain movement and leg fuel, take a detour, resume after reload and find the next obstacle on a phone. Record blockers and fix broken journeys before adding visual extras.

## 5. Release candidate · 12–14 January

- [x] Run type checks, unit tests, browser tests, production build, Compose smoke test and documentation check. Test a clean deployment, database migration, backup restore and rollback to a known image. Document commands and recovery steps.
- [x] Prepare the [jury guide, screenshots and proposed Funniest Idea entry](showcase.md), a [20-second 3D preview](miniature.mp4) and a [26-second illustrated trailer](narvik-or-bust.mp4).
- [ ] Verify the live link with a fresh jury-style Hevy account, demo access and deletion. Confirm remaining account capacity and review status. Submit only with approval.

## Handoff between sessions

Pick the earliest unchecked item whose dependencies are satisfied. Update this checklist and [status](status.md) with observed results, remaining gaps and the next concrete step. Follow [AGENTS.md](../AGENTS.md) for documentation and verification. A planned command becomes a README instruction only after it works.
