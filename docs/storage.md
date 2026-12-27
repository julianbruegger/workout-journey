# Linked account storage

## Built

The server uses one local SQLite database for migrations, readiness and account storage. Migrations `0001_hevy` and `0002_pages` create the six account tables even when linking is disabled. The browser demo uses none of them.

| Table | Records and ownership |
| --- | --- |
| accounts | Local UUID, unique Hevy identifier, encrypted token pair and expiry, vehicle preference, last successful import time and workout revision |
| sessions | SHA-256 digest of a random 32-byte session token, owner and expiry in epoch milliseconds |
| workouts | One summary per owner and workout ID with a timestamp, leg and other volume, working sets per muscle and an optional breakdown of imported sets |
| choices | Latest decision and timestamp per owner, vehicle and obstacle kilometre |
| jobs | Durable pending syncs, delivery digests, retry deadlines, optional retry reasons and worker leases |
| import_pages | Normalized summaries, page number, page count and optional fingerprint of exercise classifications and recent workout changes for each job |

When available, `setBreakdown` records five counts for a workout. They cover loaded sets, sets counted without volume, warmups, unmapped sets and skipped sets. A retry can read these counts from its saved pages. Only a successful replacement publishes the new snapshot. Rewriting a page removes all later pages for that job. Finishing an import clears the owner's saved pages.

The linked vehicle picker updates the trip immediately. A delayed account response can publish newly imported workouts while keeping the rider's latest selection. A failed save restores the last confirmed vehicle and requests a fresh account snapshot. Switching accounts or signing out discards queued changes. Demo and replay selections stay independent.

For a linked trip, `POST /api/choice` confirms **Wait** with `{"ok":true,"detourAt":null}`. A detour returns the effective journey time in epoch milliseconds. This is the replay time, including zero, or the server time for a current decision.

The current browser sends the displayed `X-Journey-Workout-Revision` and a `previous` field in the JSON body. A stop without a decision sends `null`. A saved wait sends `{"choice":"wait"}`. A detour includes `"choice":"detour"` and its `detourAt` date when known. A malformed revision, choice or date returns HTTP 400. A revision mismatch, changed decision or older write returns HTTP 412 with an empty body. The browser requests the current trip and leaves the next choice to the rider.

One full import covers all new, ready sync requests for the same account when a worker claims the job. This includes manual requests, scheduled checks and distinct webhook deliveries. Requests arriving after that claim wait for a fresh pass. A duplicate delivery never queues another pass.

The account response includes `lastSyncedAt` after a successful full import, even if the history was empty. While every pending job waits to retry, `retryAt` gives the earliest future retry deadline. Both use epoch milliseconds. When known, `retryReason` identifies a mismatch with Hevy's workout count (`count`), a change during import (`changed`) or a rate limit (`limited`). The reason stays visible after the deadline until a worker claims the job. Fresh or running work hides the stored retry fields. The account handler can still report a [shared request limit](hevy.md#decisions) when that prevents fresh work from starting.

Disconnect removes the account and its dependent rows in one cascading delete. Reconnecting creates a fresh local UUID. An old job cannot write into the new account. Logout removes only one session. Expired sessions fail lookup immediately and are pruned on session creation. Deletion covers the running database. Follow the [backup procedure](runtime.md#back-up-and-rehearse-a-restore) to prevent a restore from reintroducing deleted data.

## Decisions

- Migration 0008 starts each account at revision zero, retaining existing histories. Each successful full replacement, nonempty upsert or actual deletion advances `accounts.workout_revision` once in the same transaction. Failed changes roll back together. Time and row count alone can miss two edits in the same millisecond. Reimporting identical data still prompts one full read per tab, avoiding a comparison of entire histories.
- The [account check](account.md#background-account-checks) reads the revision, queue, vehicle, choices and any required workouts in one SQLite read transaction. When the revision and time match for the current session, the conditional lookup skips the workout rows. This avoids loading, parsing and transferring the full list between imports.

- Migration 0007 adds a nullable `jobs.retry_reason`. A retry writes the deadline and code together under the current lease. Legacy jobs and unclassified errors have no code. Equal deadlines use SQLite row order to match the next claim. The store clears the code on completion and never saves provider error messages.
- Only one worker claims an account at a time. Expired leases can be reclaimed after five minutes. A single transaction leases one job, removes redundant manual requests and marks the other covered webhook rows done, keeping only their delivery digests and queue metadata. A done row records a handled delivery. The leased job remains responsible for publication through retries and restarts. Keeping the digests until disconnect costs one row per distinct delivery.
- A retry may resume saved pages, so it cannot absorb newer requests that might change those pages. Already attempted jobs keep their own deadlines. This can mean another full read after a failure.
- Migration 0006 stores the counts together as nullable JSON in `workouts.set_breakdown`. The previous totals cannot reconstruct the counts. Older rows omit the field until reimport, preserving the distinction between unknown counts and zeroes. Each workout update replaces its breakdown, including clearing it if the new summary lacks counts.
- Reuse the nullable `import_pages.catalog_hash` for the [versioned fingerprint](hevy.md#decisions) of exercise classifications and recent changes. This avoids a schema change and storing provider event bodies or a separate list of deleted workout IDs. Pages with missing or catalog-only hashes restart on the next attempt. The previous complete history remains available.
- Migration 0005 adds nullable `accounts.synced_at`. Older accounts keep their history and have no timestamp until their next complete import. The worker writes the server time in the same transaction as the replacement, subject to the same account and lease checks. A failed write preserves the previous timestamp. The retry deadline reflects the earliest eligible attempt. Shared rate limits and other jobs can delay it. Counting active leases separately prevents their expiry times from appearing as retries.
- Migration 0004 adds a nullable `detour_at` in epoch milliseconds. The server uses `decided_at` to order writes and `detour_at` to place the event on the journey. A replay can therefore set an earlier journey date without losing to a prior save. A wait clears that date. Old decisions retain immediate detours because their original replay dates cannot be reconstructed.
- One SQLite statement checks the account's publication revision, the previous decision and its effective date for this vehicle, stop and route version, then writes and returns the saved date. An import or another tab cannot change the expected state between those operations. Even at the same server timestamp a conflicting decision fails. Tabs opened before the update can omit either condition. With both omitted, only the timestamp guard applies and the last write wins a tie. Reload those tabs to enable both checks.

- Node's AES-256-GCM protects each token pair with a fresh 12-byte nonce and the Hevy identifier as authenticated data. Only tokens are encrypted at the application layer. Restrict access to the volume and backups, and keep the 32-byte key separate. Changing the key without re-encrypting existing tokens requires reauthorization.
- One store per server shares concurrent refreshes for an account and refreshes within a minute of expiry. A compare-and-set update persists the new pair together and rejects stale results after another login. This assumes one running app instance. If the process dies between provider rotation and local persistence, a user may need to sign in again.
- A single local database connection keeps foreign key enforcement consistent. Atomic workout replacement protects the previous import on failure. Each server job passes its lease into the write so a replaced worker cannot publish stale results. Large imports require memory for the whole normalized batch.
- Migration 0003 persists a vehicle preference and associates each choice with a route version. The current route uses stable kilometre markers. Decisions capture the latest choice only. Changing markers or supporting multiple routes will require a migration before existing journeys can be replayed on a different route.
- The [vehicle picker](../src/linkedVehicle.ts) sends one save at a time per tab and retains only the newest selection made during that save. A read that began before confirmation can return an older selection. The browser accepts the server preference again when a later request returns a vehicle. This keeps rapid changes in order without a database migration. Different tabs still share one server preference, so concurrent edits follow server write order.

## Verification

All 21 tests passed with `node --test server/hevy/routes.test.ts server/hevy/store.test.ts`, along with `npm run typecheck`. Synthetic cases check same-time edits, rollback, deletion, old tabs, a wait, current and replay detour times, equal timestamps, stale writes, revised imports and competing decisions at the same stop. Live requests from multiple devices remain unverified.

In a local API check with 10,000 synthetic workouts including muscle and set counts, an idle response fell from 1,503,466 bytes before this change to 328 bytes. A fresh read with the revision took 1,503,486 bytes. These are uncompressed JSON sizes without headers. The size of a compact response varies with preferences and sync status.

All 12 [vehicle checks](../tests/vehicleSync.spec.ts) passed in Chromium, Firefox and WebKit with synthetic account responses. They cover a late workout update, a subsequent change from another tab, rapid switching, a failed save during an outage, a session replacement with an old reply pending and an expired session. `npm run typecheck` passed. These checks simulate the server and leave live cross-device timing unverified.

The store, database and backup tests passed with synthetic data, as did `npm run typecheck`. The store suite tests 40 deliveries and a manual request per account in both queue orders, claim rollback, late arrivals after lease expiry, retry ordering and cascading deletion. It upgrades a database from migration 0005 with a published workout, sync time and unfinished page. A restart across two Node processes preserves the saved counts, checkpoint fingerprint and retry reason.

Run `node --test server/hevy/store.test.ts server/hevy/provider.test.ts server/database.test.ts server/backup.test.ts` to repeat these checks. They use local temporary databases and mocked provider responses. Live provider rotation, external backup recovery and multi-instance coordination remain unverified by this suite.
