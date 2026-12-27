# Account and privacy dialog

## Built

The header control in `src/Account.tsx` opens a native dialog with a brief guide to movement and obstacles, a privacy notice and attribution. The notice covers browser storage, the optional Cloudflare proxy, server-side account data, signing out, deletion and revocation in Hevy.

The dialog also explains that [body measurements](stats.md#measurements) are shared across this browser profile. Delete them separately in Stats. Account actions only affect the linked journey.

Before **Continue to Hevy**, the dialog explains the requested data, checks for workout totals and recent changes, server storage and optional Cloudflare proxy. **What Hevy shares** lists the read permissions and describes discarded fields. The [privacy page](privacy.md) explains the difference between signing out, deleting the app’s copy and removing access in Hevy.

| Account state | Control and action |
| --- | --- |
| Checking the session | A decorative Alpine scene and a status message appear before either trip becomes interactive. |
| Service unavailable | A failed first request identifies the local demo. **Try again** checks the session. A failed background refresh keeps the last confirmed trip visible with a warning. |
| Disabled | Demo mode explains the sample journey. No sign-in link appears. |
| Enabled, signed out | Connect Hevy explains the read-only permissions. Continue to Hevy navigates to `/api/hevy/connect`. |
| Connected | My Hevy shows the imported count, set breakdown and sync state. Sync now, Sign out and Disconnect & erase are separate actions. |

Open **My Hevy → How your sets counted** for the [five set categories](normalization.md) across all imported workouts. A warning after sign-in and inside My Hevy identifies unmatched sets. **Trip log → Trip workouts** shows individual sessions up to arrival. An older snapshot can have working-set totals without exclusion counts. The dialog shows how many workouts have details when coverage is partial and offers **Sync now** to fill the gap.

The example below uses two synthetic sessions. The first banks 5 km. The second releases them by paying for Hauenstein. Warm-ups are listed separately on each day.

**Watch this workout** opens a [private replay](workout-ride.md) of the chosen session. The date and local time identify the workout. Changing the camera or replaying the climb leaves the account and route choices untouched. A sign-out or session switch closes the replay. Automated [session checks](../tests/workoutReplay.spec.ts) cover tied timestamps, a second-tab sign-out and the absence of account writes.

![Trip log showing the Hauenstein climb and set breakdown under each workout](workout-details.png)

## Workout recap

**Built.** On a fresh visit, Journey offers **Watch last workout** for a trip underway, including a stationary one. After sign-in the completed import offers **Trip highlights** when two distinct clips qualify, alongside **Replay from Pilatus**. Only the route replay can save a choice. A pending first import with no published history cannot supply a baseline.

Keep the tab open through another import. The [recap](../src/WorkoutRecap.tsx) shows the changes since this tab first saw a complete list or since you last dismissed the recap. A route decision stays above it at a blocked signal. A new workout, an updated older session and a removal have separate labels. Multiple additions share a travel total. **Older workout** and **Newer workout** step through additions and edits. The date and workout number distinguish sessions completed together. **Watch this workout** opens the selected [private film](workout-ride.md). The film never starts automatically. A session after Narvik shows its counted training and a link to Stats. Removed sessions have no film.

**Decisions.** The server attaches a session-specific `recapKey` to each workout in a full account reply. It derives this opaque value from the signed-in view and the provider workout ID with HMAC-SHA-256. This adds a field per row but keeps the original ID private. Compact replies stay unchanged. A sign-in creates unrelated keys. The [comparison](../src/game/workoutRecap.ts) checks the time, both volumes, muscle counts and set breakdown for each matched key. Reordering muscle fields or republishing identical data produces no change. With older, unkeyed responses the only supported comparison is an unchanged prefix followed by additional workouts.

The recap uses the current vehicle and saved choices. It adds only the new workouts’ own travel, detour payments and climbs. Timed departures between sessions stay separate. It reconstructs only the selected session to distinguish tied gate clearances. A sign-out or account change drops both the comparison and any film. Dismissal sets a new baseline in tab memory. Neither action in the recap sends a write or stores a browser acknowledgement. A reload forgets which workouts were viewed.

**Across visits, proposed only.** A server-side acknowledgement could hold the last dismissed revision per account. Each current workout would need its first publication revision and last change revision, retained across full replacements for unchanged IDs. Deletions would need a bounded record of removed keys and revisions or a generic history-change notice. An explicit acknowledgement would name the displayed publication and require the signed-in view, with monotonic updates to protect newer visits in other tabs. Before implementing this, review retention, stale tabs, the privacy notice, cascading erasure and backup recovery. A revision by itself cannot identify added workouts.

**Verification.** All 26 [comparison](../src/game/workoutRecap.test.ts), [account route](../server/hevy/routes.test.ts) and storage checks passed, including key stability within one session, separation after a new sign-in, a same-count replacement and a detour payment just before a workout. The five [recap browser cases](../tests/workoutRecap.spec.ts) passed in Chromium, Firefox and WebKit at 320 × 568 with synthetic accounts. They cover first import, reload, interrupted sync, tied timestamps, film selection, an older correction, removal, an unchanged publication, arrival, session change, sign-out, keyboard dismissal and zero writes. Type checking and the automated accessibility scan passed. Before release, verify real authorization, import totals, an excluded set, a new workout and an edit against the [Hevy checklist](hevy.md). Check spoken feedback and ten-second comprehension on a physical phone.

## Saving a route choice

**Built.** When **Wait** or **Take detour** is saving on a linked journey, both actions at that stop are unavailable and a message below them names the pending choice. The first activation counts. After a confirmed wait you can still switch to the detour. A failed request offers a retry at the stop. Check the current trip first, since the server may have saved the choice even if the reply never arrived.

If a sync changes the workouts during **Replay my trip**, the app ends the replay, explains why and shows the updated journey. An identical reimport keeps the same frame and updates the revision for the next choice. The full-trip sample uses its own history.

Two tabs can reach the same unanswered stop. If one saves **Wait** first, the other cannot overwrite it from that old screen. A new workout publication can also overtake a pending choice, even when it repeats the same workouts. Both conflicts leave the stored decision alone. The app exits any linked replay and requests the current trip. Check the stop again before deciding.

**Decisions.** The [browser](../src/linkedChoices.ts) keeps one pending request per vehicle and obstacle in a tab. Registration before the network call also blocks rapid activations from a held key. The other vehicles, navigation and account controls remain available. Session replacement cancels outstanding requests and discards any late replies. The browser stops waiting after 15 seconds. Cancellation cannot undo a decision that already reached the database.

The [server confirmation](storage.md) supplies the effective date of a detour. The browser applies the confirmed choice to the latest local copy of the linked trip, retaining newer imports and the selected vehicle. It then requests the full account. That extra read reconciles other activity without making progress depend on a second successful request. A sample trip and local demo continue to use their own clock and never write account decisions.

**Verification.** All 24 [choice checks](../tests/choiceSync.spec.ts) passed in Chromium, Firefox and WebKit with simulated accounts. They cover repeated activations, a failed follow-up read, a retry, an account switch, an import and vehicle change during a save, a stale update, changed and unchanged reimports during replay, and recovery after timeout. The [HTTPS test](hevy.md) separately checks two tabs, a publication during a save, persistence and erasure with a local provider. In a separate 390 × 844 Chromium check, an identical import of 10,000 synthetic workouts kept keyboard focus on **Wait** at km 65. Editing the last session from 42 t to 30 t restored the current journey at km 50 with focus on the heading and zero writes. Live cross-device timing still needs verification.

## Decisions

- The first account read, a return from browser history and an account change in another tab can switch between different trips. Hold navigation, decisions and demo resets until the latest check resolves or fails. This can delay interaction by the 15-second request timeout. A background poll for an established session leaves the controls available. Only explicit demo actions write the browser's saved trip. Delayed reads respect the [latest vehicle selection](storage.md).
- Derive counts in memory from the same imported workouts used by Stats. This avoids another request and keeps the counts tied to the last complete sync during a retry. The demo and replay never contribute to the account summary.
- The account dialog links to the [privacy page](privacy.md) in another tab so opening it leaves the journey and confirmation state in place. Public operator settings are separate from sign-in credentials.
- A successful callback returns a short-lived marker in the URL. The browser removes it and checks the actual session before offering replay. The marker grants no access. Successful sign-in prompts other open tabs to discard their old journey and check the new session. A cancelled sign-in, failed exchange and missing session each have a separate message.
- The import strip and My Hevy report the current page, checks for changes and totals, and the next retry in local time. Retry times include seconds because an initial delay can be shorter than a minute. The app distinguishes differing totals, changes during import and request limits. Unknown errors get a general retry message. The browser never displays a provider error payload.
- A completed import offers **Replay from Pilatus** after sign-in, including the number of automatic detours when applicable. The current route stays accessible. **Dismiss** hides the offer. A player with no workouts sees a guided empty state and can try the sample trip.
- A visible linked trip checks `/api/account` every minute, or every 2.5 seconds during import with longer intervals during scheduled retries. Hiding the tab cancels its timer. A request already in flight can finish. Returning to the tab or going online prompts a fresh check, grouping rapid returns to limit repeated requests. This reads the local database. Use **My Hevy → Sync now** to request a new import from Hevy.
- The tab keeps its latest accepted workout list in memory. Initial loads, manual refreshes and session changes request the full account. Clearing the session discards the list and its [revision](storage.md#decisions). A failed check preserves the confirmed trip with a warning.
- My Hevy shows the last complete sync even if the latest import failed. An account service outage offers a retry without reloading. A confirmed expired session removes the imported journey and restores the independent demo.

- The native modal supports Escape and keyboard focus. A React portal keeps it outside the compact header styles. Dialog controls wrap on narrow screens. After sign-in, the permission summary moves below the account actions so shorter screens keep sync, sign-out and deletion together.
- A second action confirms deletion. Closing the dialog or cancelling the confirmation makes no deletion request. Logging out ends the session and leaves the imported account intact.
- Sync, logout and disconnect send same-origin POST requests with `X-Journey: 1`. Failed requests show a generic retry message. The parent owns the account snapshot, refreshes after successful requests and receives a separate callback after confirmed deletion. It must supply a safe error message and handle expired sessions.
- The notice describes the app’s intended behavior. Check the actual deployment, backup retention and provider revocation instructions before sharing with real users.

## Background account checks

A background request sends the session view in `X-Journey-Poll`, the last completed sync time in `X-Journey-Synced-At` (zero before the first sync) and the workout revision in `X-Journey-Workout-Revision`. The server authenticates the cookie on every request. When all three values match, it returns `workoutsUnchanged: true` with current sync status, vehicle, decisions and detour dates. The tab supplies the workouts and count from memory. Even an idle trip can pick up a choice from another device.

A new revision triggers a complete response, even during another pending import. If the browser receives a compact reply it cannot match, it requests the full account once. A changed session also clears the previous trip immediately. Older tabs without the revision header still receive progress alone during a matching import and full history once the queue clears.

## Verification

The [delayed session tests](../tests/session.spec.ts) held the account request open on return from Hevy, during sign-in in another tab and when retrying after an outage. All three cases passed in Chromium, Firefox and WebKit. They check the absence of premature demo controls, a byte-for-byte unchanged saved demo, accessibility at 320 px and an intentional demo choice during an outage. A separate [account test](../tests/account.spec.ts) verified that a linked choice leaves an empty browser without a demo record.

The [HTTPS browser test](hevy.md#verification) uses a synthetic provider with the real account API and database. It covers a fresh sign-in through erasure. Additional browser tests simulate a long import, an automatic detour, empty history, offline recovery, a scheduled retry with a retained trip and session expiry. Chromium, Firefox and WebKit passed these paths. No real account was used.

The [queued import test](../tests/import.spec.ts) advances a simulated clock through a changing history, a complete trip and a second pending import. It checks both poll timestamps and the narrow-screen retry message. After fixing a stale timestamp in WebKit, three consecutive runs passed in each of Chromium, Firefox and WebKit. At 320 × 690 px in Chromium, the expanded permission text fit the dialog and **Disconnect & erase** remained in view during the retry.

The linked trip registers its return and reconnect listeners before paint. All 24 [import checks](../tests/import.spec.ts) passed in Chromium, Firefox and WebKit. The timed tests pause the clock before navigation. They cover three hidden minutes with no checks, a return with a newer trip, recovery after a failed read, changes to vehicle and detour with no new workout, a same-count edit and a mismatched session. The retry test checks that no request arrives in the first 29 seconds of a 30-second delay.

Run `npx playwright test tests/import.spec.ts --browser=all --workers=2` against an isolated preview. Set `JOURNEY_URL` to its loopback URL.

An isolated Vite and Chromium test at 320 px passed for all three account states. Checked the conditional authorization link, dialog overflow, Escape, sync failure and retry, sign-out, cancellation, deletion confirmation, callback invocation, POST paths and headers. The test used synthetic responses. It did not contact Hevy, remove account data or verify provider permissions.

## Session changes

A session-bound view key accompanies writes. The server rejects writes from a stale view if another sign-in replaced the browser cookie. An account change remounts the dialog to discard previous confirmation state. Sign-out and disconnect clear the in-memory journey and notify other tabs through BroadcastChannel. Restoring a page from browser history triggers a fresh session check. Only the notification signal is broadcast. When channel support is unavailable, normal account polling refreshes the other tabs. The Hono integration test verifies that a stale view cannot disconnect the current user.
