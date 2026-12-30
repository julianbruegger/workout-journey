# Runtime and deployment

## Built

The app includes a local production server, an SQLite readiness endpoint and a Compose configuration with persistent storage. The default demo records server starts. The optional [Hevy configuration](hevy.md) enables account storage. Demo actions do not write to this database. An operator can take a consistent online snapshot and rehearse recovery into an isolated directory.

## Portainer Git stack

**Built.** [compose.portainer.yaml](../compose.portainer.yaml) is a standalone production stack with one app and one Cloudflare connector. The connector reaches `http://app:3000` after the SQLite readiness check succeeds. Neither container publishes a host port. The app refuses to start without an existing database and the Hevy configuration.

1. Provision three external Docker volumes on one Linux Docker host. Use a consistent [snapshot](#back-up-and-rehearse-a-restore) from the previous host. Stop its connector and writer before the final snapshot. Keep the old volume offline.
2. Put the standalone `journey.sqlite` in `narvik-production-data`. The directory and database must be writable by UID 1000. Keep historical backups separate.
3. In `narvik-production-hevy`, place the original `hevy_client` and `journey_key` files and a `hevy.env` file with the existing `APP_URL` and `HEVY_CLIENT_ID` assignments. Include any configured [privacy settings](privacy.md). Only the app needs to read these files as UID 1000. Put the raw `tunnel_token` in `narvik-production-tunnel` for the connector's UID 65532. Mount both credential volumes read-only in their respective services.
4. Choose **Stacks → Add stack → Repository** in Portainer. Set the repository to this project's HTTPS Git URL, reference to `refs/heads/main` and Compose path to `compose.portainer.yaml`. Enable **GitOps updates → Polling** every five minutes. Leave **Re-pull image** and **Force redeployment** off. Validate the file locally with `docker compose --env-file .env.example -f compose.portainer.yaml config --quiet`.
5. Check the deployed commit, app health and tunnel registration. Verify `/api/health`, the signed-out `/api/account`, `/privacy` and the ride through the public origin. Never restart the old writer against stale account state. For rollback, suspend polling, stop public traffic and the writer, and [restore a compatible snapshot](#off-host-recovery-procedure) with the matching key after reconciling intervening writes and deletions.

**Decisions.** [Portainer polling](https://docs.portainer.io/user/docker/stacks/add) keeps the management API private. A new commit on main can go live before CI completes. Review and test changes before merging. Compose uses `pull_policy: build` to rebuild from the checkout even for source-only changes. Cached layers reduce work, but builds consume resources on the host. The connector is pinned to a digest and needs a deliberate update. External volumes survive stack replacement and stay outside the clone. Set `NARVIK_VOLUME_PREFIX` to select a separate set for a rehearsal. Never attach a live token or database to a rehearsal.

**Verification.** For an isolated test set `NARVIK_TUNNEL_REPLICAS=0` and use a separate volume prefix, a synthetic database and synthetic credentials. Restore the production prefix and one connector for cutover. Compose validation, a source-only rebuild, the offline account check and the two-volume recovery exercise passed locally. The release candidate migrated a disposable copy of the earlier database through migration 0008 with unchanged row counts and a successful readiness check. Portainer built the Git checkout on a second host and reported a healthy app with synthetic settings, no published ports and no connector. See [status](status.md#public-deployment) for the cutover and remaining checks.

The public stack followed a second main commit without a manual redeploy. The original connector and app stopped before the final snapshot. A read-only mount of the stopped WAL database prevented a comparison on the first attempt. The original services restarted before any production transfer. For the successful move, the comparison used the standalone snapshot. Its restore rehearsal passed. The snapshot and four configuration files matched byte for byte after transfer over certificate-pinned HTTPS. The temporary transfer container used only the destination volumes and had no network. The production app then passed the integrity, foreign key, migration and account, session, choice and workout row-count checks. Cloudflare registered four connections. The previous host retains its stopped containers, volume and pre-move backup. These copies do not include later writes.

## Public Hevy deployment

For a file-based installation outside Portainer, use the existing tunnel, persistent data volume and the Hevy override. Include both files for service maintenance. Check that installation with `docker compose -f compose.yaml -f compose.hevy.yaml --profile tunnel ps`. Keep the existing encryption key when rebuilding. See [Hevy setup](hevy.md) before changing credentials.

The earlier file-based release kept the connector running during app replacement. For the current deployment, use the [Portainer stack](#portainer-git-stack). See [status](status.md#public-deployment) for remaining verification.

## Start with Docker

Run these commands from the repository root with Docker Engine 25+ and recent Compose v2 or later.

```sh
docker compose up --build -d --wait
docker compose ps
docker compose logs app
```

Open [the demo](http://127.0.0.1:3000/) and [the readiness endpoint](http://127.0.0.1:3000/api/health). A successful database read returns HTTP 200 and `{"ok":true}`. A failed read returns 503. If the port is taken, set `JOURNEY_PORT` in the environment or in a local `.env` file. Only the host port changes. No credentials are required.

### Breach Press subpage

**Built.** The Journey server serves [Breach Press](https://workout.jubr.app/soc) at `/soc` and redirects `/soc/` there. Journey remains at `/`. The [Portainer Git stack](#portainer-git-stack) rebuilds both pages together. No new environment variables, volumes, tunnel rules or database migrations are required.

**Decisions.** The same origin lets the game reuse Journey’s Hevy session and demo workouts. The browser loads the room on demand and [keeps repairs locally](architecture.md#security-operations-simulator). Repairs stay on that browser even if a player opens the same trip elsewhere.

**Verification.** A local image built from a Git export with the build host’s trusted certificates mounted for npm passed health, signed-out account, privacy, page title, redirect and JavaScript checks in both demo and synthetic Hevy configurations. The [Night watch](interface.md#night-watch) image was also built from a checkout with a 0077 umask. The local build mounted the host proxy CA only for the two npm install steps. In an isolated container with Hevy disabled, health, signed-out account, privacy and two Chromium flows passed at 390 × 844 and 1440 × 900. Each flow entered Night watch from Station cases, logged a demo workout, opened the 52-week CVE comparison, reloaded and returned to Journey. All requests were local reads. Recovery passed with nine migrations across two disposable volumes.

On the public origin, verify that `/api/health` reports `ok`, a signed-out `/api/account` reports `enabled: true`, and Journey opens **Breach Press** with the title *Breach Press · Lift heavy. Patch often.* A successful session check alone does not verify a workout import.

### Challenge links

The production server serves three sample races and their [starting-line images](challenge-card.md). Each of `/freight`, `/berta` and `/past` has a matching `-preview.jpg`. The fictional past race also has a 14-second `/past.mp4` download. A local build uses root-relative paths in its preview. To advertise absolute URLs on a public demo, set `APP_URL` to the HTTPS origin without a trailing slash before starting Compose. The Hevy override already requires this value. The copied invitation always uses the origin open in the browser. Vite can open all three races but preview metadata needs the combined build.

### Preview beside a public deployment

When the default Compose project serves a tunnel, use a separate project, volume, image and loopback port for local work. These PowerShell commands use the checked-in demo defaults and leave the serving project alone.

```powershell
$env:JOURNEY_PORT = '3127'
docker compose --env-file .env.example -p narvik-preview up --build -d --wait app
$env:JOURNEY_URL = 'http://127.0.0.1:3127'
$env:JOURNEY_REHEARSAL_IMAGE = 'narvik-preview-app:latest'
node scripts/check-container.mjs
node scripts/rehearse-recovery.mjs
```

Run browser tests in the same shell. The preview has its own browser storage because the port differs. Stop only the preview with `docker compose --env-file .env.example -p narvik-preview down`. Close the shell to clear these environment overrides.

### First ride loading

**Built.** Start the [isolated preview](#preview-beside-a-public-deployment) and install the project dependencies and Playwright Chromium. With the demo on port 3127, run `node scripts/measure-loading.mjs`. Set `JOURNEY_URL` for a different loopback demo. The script checks that linking is disabled. It opens three clean 375 × 812 Chromium contexts with a simulated 200,000 bytes per second downstream and 90 ms latency. Let other browser suites finish first.

It reports milliseconds from navigation until the Journey controls mount and the miniature signals its first rendered WebGL frame. These times exclude physical display latency. Browser resource timing reports transfer size including header estimates, encoded body bytes and decoded body bytes for subresources. These totals exclude the HTML document.

**Decisions.** The [build and server](architecture.md#single-docker-host-for-the-initial-release) keep the original, gzip and Brotli versions of scripts, styles, the atlas and terrain grids. Hono selects the file according to the request. The `Vary: Accept-Encoding` header applies even when serving the original. Only Vite assets with a hash in the filename get long-lived caching. This avoids waiting for stale HTML after a release. No connector setting changes. Proxy behavior and real phone timings still require a separate check.

**Verification.** On a local Docker preview one cold baseline visit transferred 1,234,399 bytes. The controls appeared at 3,065 ms and the 3D frame at 6,915 ms. After compression, three visits each transferred 382,066 bytes. The median was 1,200 ms for controls and 2,619 ms for 3D.

With [Next Rides](next-rides.md) each of three cold visits transferred 400,698 bytes, an increase of 18,632 bytes over the previous compressed build. Median times were 1,313 ms for controls and 2,764 ms for 3D. With the [through ride](map.md#ride-all-six-regions) three cold visits each transferred 405,516 bytes, an increase of 4,818 bytes. Median times were 1,334 ms for controls and 2,825 ms for 3D. The sample video, two-rider player and regional 3D modules load separately. Timing is illustrative and depends on the host and WebGL support. The [clean Docker test](#clean-demo-smoke-test) verifies byte equivalence independently of browser timing.

### Persistence

To check persistence, compare the database startup count in the logs before and after `docker compose up -d --force-recreate --wait`. It increments once on each process start. The named volume survives `docker compose down`. Avoid `down -v` unless you intend to permanently erase that volume. Browser demo progress and the server database are independent.

## Cloudflare Tunnel

The optional `tunnel` profile connects to an existing remotely managed tunnel once the app is healthy.

1. Save only the raw tunnel token in `.env.tunnel` in the repository root. Keep this plaintext file private. Git and the Docker build exclude it.
2. Run `docker compose --profile tunnel up -d --wait`. Check `docker compose logs cloudflared` for registered connections.
3. In Cloudflare, add a published application route on that tunnel for the chosen hostname. Select HTTP and enter `app:3000`. The connector uses Docker DNS regardless of `JOURNEY_PORT`. Loopback inside the connector points to the connector itself.
4. Check the public homepage and confirm that `/api/health` returns HTTP 200 and `{"ok":true}`. Registration alone does not verify DNS or routing.

Stop only the connector with `docker compose stop cloudflared`. After [rotating the token](https://developers.cloudflare.com/tunnel/reference/tunnel-tokens/), replace the file and run `docker compose --profile tunnel up -d --force-recreate --no-deps cloudflared` while the app is healthy.

## Work without containers

Use Node 24 and npm. Run `npm ci`, then `npm run dev` for the Vite frontend. Run `npm run build` followed by `npm start` for the combined app on loopback port 3000. Vite proxies API requests to that port. Stop the local server before starting Compose on the same port.

Run `npm run typecheck`, `npm test` and `npm run test:runtime` separately. The runtime test opens an isolated temporary database from two Node processes. It checks migration, readiness and persistence between processes and removes the fixture afterwards.

## Back up and rehearse a restore

Use the same environment that runs the server. Local Node and Compose have separate databases. Keep enough free space for both a complete snapshot and a rehearsal copy. Run from the repository root. Replace `SNAPSHOT_ID` with the exact ID printed by the first command.

```sh
node server/backup.ts create
node server/backup.ts rehearse SNAPSHOT_ID
```

For the Docker volume, run the corresponding commands inside an app container built with this script.

```sh
docker compose exec -T app node server/backup.ts create
docker compose exec -T app node server/backup.ts rehearse SNAPSHOT_ID
```

Only use snapshots from successful commands. A snapshot is a single `data/backups/SNAPSHOT_ID/journey.sqlite` file. The rehearsal checks integrity, foreign keys and the runtime row, then runs the real migrations and readiness probe on a separate copy. The printed `rehearsal-…` directory contains this copy with an incremented startup counter. The script never switches the running app to it. Failed runs may also leave directories. Review and remove unneeded copies under a retention policy.

### Disposable Docker recovery test

Run `node scripts/rehearse-recovery.mjs` with Node 24, Docker and the local `workout-journey-app:latest` image. To test a newer checkout, build the image first with `docker compose build app`. The script pins the local image ID and uses two fresh, uniquely labelled Docker volumes. It starts isolated containers with networking disabled, no published ports, no host file mounts and no operator credentials. It never attaches the Compose database.

The source contains one synthetic account with a completed trip and a pending retry. While a database write is in progress, the production backup command snapshots the last committed workout. The write then commits, making the source distinguishable from the snapshot. A second container mounts the source read-only and copies only the snapshot into the empty replacement volume. A third opens the replacement alone, applies migrations and verifies the migration hashes, readiness, startup counter, integrity, foreign keys, encrypted token round trip, workout, vehicle and decision.

The recovered queue must ignore a duplicate delivery, wait until the saved deadline and return the original checkpoint and its [import fingerprint](storage.md#decisions) when claimed. The test finishes that job without a provider call and verifies the previous workout still exists. The script checks volume ownership labels before cleanup.

### Off-host recovery procedure

1. Keep a copy outside the host. For Docker, create a private, empty `backups` directory on the host for staging and use `docker compose cp app:/app/data/backups/SNAPSHOT_ID ./backups/` with a fresh ID. For local Node, use the generated snapshot directory directly. Encrypt and transfer that directory using your approved backup service. Keep keys separately. Restrict access, verify the transferred checksum and set a retention period before using real accounts.
2. On an isolated recovery host, decrypt the trusted directory into `data/backups/SNAPSHOT_ID` under a clean checkout with Node 24 and `npm ci`. Rehearse there using the local Node command. Verify expected records in the rehearsal copy. A local rehearsal alone cannot verify the off-host copy.
3. For actual recovery, keep the original volume intact. Stop writers and the public connector before cutover. Provision an empty replacement data directory or named volume. Copy only the verified snapshot file into its root as `journey.sqlite`, with permissions for the app user. Never combine a snapshot with old WAL or SHM files. Start the target version privately against that volume, check readiness and records, and reconcile account deletions and stale sessions before reconnecting external traffic. If validation fails, stop and retain both volumes for diagnosis.

## Decisions

- One Hono server serves the Vite build and API under the same origin. A multi-stage build keeps dev packages out of the runtime image. Node 24 runs the erasable TypeScript server files directly. The image runs as the built-in node user. A restrictive checkout can give Docker owner-only source files. The runtime stage keeps the code owned by root and grants the node group read and directory traversal access to the package manifest, server, shared modules and built assets. Build-time checks run as node to verify reads, a writable data directory and a non-writable server entry point. Compose publishes only to loopback.
- Drizzle applies versioned migrations before listening. The libSQL client opens a local SQLite file in WAL mode at `data/journey.sqlite`. This keeps deployment to one container but requires a writable volume and a single host. npm installs the native package for each platform inside its own environment.
- The first migration creates a singleton startup counter to exercise persistence without storing personal data. Logs show the counter. The public readiness response exposes only a boolean. Readiness checks database access. Verify the frontend separately in a browser.
- A Compose secret keeps the token out of container arguments and mounts it only in the connector. The host must retain the file. Cloudflare manages routes separately so a local checkout cannot reproduce DNS settings.
- Node 24's built-in SQLite online backup reads the live database in read-only mode and includes committed WAL changes. It adds no package dependency, although Node may print an experimental SQLite warning. Only the snapshot switches to a standalone journal mode. Fixed paths, generated directories and strict ID checks reduce the risk of overwriting live data. Keep the entire data volume private and writable only by trusted operators and the app.
- Snapshot storage shares the database volume for simple local operation. Host loss can destroy both. Scheduling, encrypted off-host transfer and cleanup are operator tasks. The separate-volume test catches dependencies on source sidecars without risking live data. Both disposable volumes still reside on the same Docker host.

## Verification

The [application workflow](../.github/workflows/application.yml) runs the browser suite with two workers against the Compose app. [Playwright](../playwright.config.ts) adds GitHub annotations alongside the progress log on Actions so a failed assertion can be inspected without downloading the logs. The separate Night watch suite keeps its own configuration. Both reporter settings listed the same 196 tests in 44 files. A synthetic failure outside the repository emitted a file and line annotation and exited unsuccessfully. The hosted check then identified two timing issues. The [map](../tests/terrain.spec.ts) now checks the result of the first tap before measuring the second target. The [workout replay](../tests/workoutReplay.spec.ts) checks for dialog removal after focus returns. Each passed five times with two Chromium workers. The original touch, scene and focus assertions remain in place.

Compose selected only the app by default and both services with the profile. The connector rejected a dummy token and registered four connections with a valid token. Docker DNS resolved the app. The [public demo](https://workout.jubr.app/) served the app through Cloudflare and its health endpoint returned HTTP 200 with caching disabled.

The local Node server returned HTTP 200 with `{"ok":true}`. The runtime test observed startup counts 1 and 2 across fresh Node processes. Type checking and `docker compose config --quiet` passed. See [project status](status.md) for the integrated Docker and browser checks. Off-host recovery remains untested.

`node --test server/backup.test.ts` passed on disposable databases. The tests held a transaction open during backup, recovered the committed WAL row without the in-flight row, verified integrity and startup in a separate copy, and confirmed the original snapshot and live counter stayed unchanged. They also rejected missing databases, malformed IDs, linked directories and corrupt snapshots. The tests do not exercise operator-managed backup transfers or a live volume cutover.

`node scripts/rehearse-recovery.mjs` passed with nine verified migrations through `0008_workout_revision`. Set `JOURNEY_REHEARSAL_IMAGE` to select a separately built local image when the default Compose project serves visitors. The restored workout retained 48,000 kg of leg volume while the source changed to 999 kg after the snapshot. The restored database retained the five [set counts](normalization.md), the dated detour, the last successful sync time and the workout revision. An [account check](account.md#background-account-checks) using the restored revision returned the saved tram and detour without sending the workout again. Both temporary volumes were removed. Off-host key recovery, retention and live cutover remain unverified.

## Image rollback rehearsal

Before replacing a working build, tag the exact running image and retain it until verification is complete. The default Compose project uses `workout-journey-app:latest`. Verify the running image with `docker compose images app` first. Use a unique release tag each time. An untagged image can disappear during rebuild.

For an isolated rehearsal, open a disposable named volume with the tagged image, the candidate, the tagged image again and finally the candidate. Run the following command once per image, replacing IMAGE and the disposable volume name. Never point this test at the live data volume.

```sh
docker run --rm --network none -v journey-disposable:/app/data IMAGE node --input-type=module -e "import {openDatabase} from './server/database.ts'; const db=await openDatabase('data'); console.log(db.starts,await db.ready()); db.close()"
```

The local rehearsal passed across the additive preferences migration. This tests migration compatibility and readiness. It cannot prove rollback across destructive changes. Before a live rollback, stop writes and verify a backup. Use a Compose override with the retained image and `--no-build` only for a compatible database. For incompatible changes, recover a matching database on an isolated host, verify retained deletions, then switch traffic after approval.

## Clean demo smoke test

Run `node scripts/check-clean-demo.mjs` with Docker running. The script stages source files in a fresh temporary directory without operator settings, host dependencies, database files or a previous frontend build. It starts a uniquely named Compose project with an ephemeral loopback port and checks readiness, disabled account linking, cookie-free privacy information, HTML, JavaScript and CSS delivery. Docker can reuse valid build layers. It removes only the disposable project resources and temporary source tree. This passed locally without connecting the tunnel or enabling Hevy.

The clean check follows local JavaScript references starting at the served HTML. It requires the Journey, Route, [race scene](race-scene.md), [two-rider player](next-rides.md), [Alpine film](railway.md#alpine-crossing), [regional ride and final crossing](map.md#ride-all-six-regions) and [postcard](station-photo.md) modules, checks JavaScript and CSS content types and compares the atlas and all three elevation grids byte for byte with the staged source. It sets a fictional HTTPS origin to verify absolute preview URLs. All three race pages must reference the app assets, include their own question without scripts and serve the matching JPEG byte for byte. The check also compares the sample MP4 with the source file and verifies its media type. It follows neither redirects nor external requests. It verifies the trailing slash redirects separately. It also checks all 23 generated script, style, atlas and elevation files in original, Brotli and gzip form. Compressed bodies must be smaller and decode byte for byte to the originals. The check verifies media types, cache policy, encoding negotiation and the account response’s no-store policy. This catches a build that serves the home page but leaves out a landscape. The check uses Vite's current asset names and local import paths. Update it if the output naming or bundling changes. Browser tests cover actual rendering.

The local build passed. In a second run, changing one byte of the Arctic grid in the test client's response caused the expected failure. Both runs removed their temporary containers and volumes.
