# Race invitation previews

## Built

The [share image](../public/freight-preview.jpg) poses the sample question before either vehicle moves. It shows the freight locomotive and rail bike at their checkered starting lines under the Alpine cable car. The caption always uses the same 42 tonnes and reveals no answer.

The single race result offers **Share** on devices that accept a link and **Copy link** alongside it. The share sheet receives the game title, the sample question and the current site’s `/freight` URL. Cancelling leaves the result open. If sharing is unavailable, use **Copy challenge link**. A failed share or clipboard request shows the URL for manual copying.

After the 42 t sample, choose **Play for a score**. Answer two more [questions](gameplay.md#three-round-challenge) using the same rail bike at Hauenstein. **Show my score** opens the [ticket](screenshots/16-score.png). Each punch shows which question you got right. **Play again** starts a fresh attempt. **Ride to the first climb** opens a temporary sample replay. Closing the challenge discards the score.

On the ticket, share or copy a link such as `/freight#score=2`. The recipient sees your total before guessing and a win, loss or tie at the end. A perfect score invites them to match it. They can share their own total back. Sending a score requires an explicit action. Personal and demo workouts never qualify for scoring. Select the 42 t sample in the race picker to play.

[Beat Berta](gameplay.md#beat-berta) has a dedicated [starting-line image](../public/berta-preview.jpg) and a sample invitation at `/berta`. The 400-tonne locomotive and Berta line up under the peaks. The link opens the 42 t question with the 2.4 t and 8 t examples in the selector. The sender’s load, record and guess stay private. An older `/freight#berta` link still opens the race when the fragment is intact.

## Race Your Past Self

**Built.** Open **Results → Invite** in the [two-rider race](race-scene.md#race-your-past-self) to inspect the sample question, link and a silent [14-second sample film](../public/past.mp4). **View postcard** shows the [sample image](../public/past-preview.jpg). The player offers the postcard if video playback fails. Save either file locally or share the link using the system chooser. Cancelling leaves the preview open. A clipboard failure selects the address for manual copying.

**Decisions.** The fixed `/past` route opens the sample climb, even for a signed-in rider. Neither the link nor either public file includes the sender’s workouts, answers, result, name or account. The invitation uses static media to avoid recording anything from an active account. The download is the same fictional pair for everyone. There is no upload, public profile or direct messaging.

**Verification.** With the isolated demo running, use `node scripts/past-film.mjs --proof` to inspect the stills in `test-results/past`. Remove `--proof` with FFmpeg on PATH to render both public files. Rebuild the image after regeneration. The [script](../scripts/past-film.mjs) accepts a loopback host only, supplies an empty account and rejects off-site requests. Reviewed the 1200 × 630 JPEG and the film’s start, lead, fork, last movement and finish. The [server test](../server/challenge.test.ts) checks the question and preview metadata. The [invitation test](../tests/pastRace.spec.ts) checks the fixed link, simulated native cancellation and return to a linked trip. Physical share sheets and message previews need separate checks.

## Decisions

The [generator](../scripts/challenge-card.mjs) captures the [3D race](race-scene.md) in a fresh Chromium session. It uses the app’s logo and fonts, supplies a fictional signed-out account and blocks other API calls and off-site requests. Static JPEGs keep personal workouts out of previews and avoid running a browser on the server. Changes to the race or brand require regenerating the affected image.

The [app server](../server/challenge.ts) renders the invitation tags from three fixed sets of copy. A reader can fetch `/berta` without running JavaScript. The HTML includes the image, question and a short instruction to enable JavaScript to play. With scripting enabled, the browser skips this fallback and downloads the game assets without loading the preview image.

The [share controls](../src/FreightRace.tsx) build a URL from the current origin and the fixed path for each game. Only the ticket supplies a number. The [invitation builder](../src/game/freightChallenge.ts) puts that digit in the fragment so the [server](architecture.md#challenge-links) receives the ordinary freight preview request. An invitation never contains the rider’s profile, workout, answers or previous opponent’s score. The public preview still asks the first question.

This is a friendly comparison. Scores can be edited, questions can be replayed and the game keeps no standings. No score service or new storage is needed. If a messaging app drops the fragment, the recipient gets the ordinary sample. The sender can still include the target in the message.

Start the [isolated preview](runtime.md#preview-beside-a-public-deployment) on port 3127 and install [the local browser dependencies](../README.md#play-locally). From the repository root run `node scripts/challenge-card.mjs` for the rail bike or `node scripts/challenge-card.mjs --berta` for the cow. For another loopback demo set `JOURNEY_URL` to its origin. The tool needs WebGL 2 and checks both the game title and sample values before writing. Review the image, then rebuild the app to include it.

## Verification

The [scoring tests](../src/game/freightChallenge.test.ts) check all 27 possible tickets against all four friend scores. All 12 [challenge checks](../tests/freightChallenge.spec.ts) passed in Chromium, Firefox and WebKit. They exercise the 3D and illustrated trips, keyboard focus, the accessible result, a tie at zero, winning a rematch, a loss, a malformed fragment and a personal workout of exactly 42 t. They check the simulated native message and copied URL separately. In a separate local exchange, one Chromium context copied its 2/3 link. A second context opened it, won with 3/3 and sent the new target back via a simulated clipboard. Both requests used the plain `/freight` path. No external invitations were sent.

Both previews were regenerated from the isolated demo. Each matched its bundled JPEG byte for byte. The rail bike image is 121,202 bytes and Berta’s is 111,579 bytes, both 1200 × 630. Reviewed the full images and 320 × 168 thumbnails. The generator rejected a nonlocal origin before opening Chromium.

[Browser checks](../tests/berta.spec.ts) cover a private record, the sample invitation, legacy links, extraneous score parameters, returning to Journey and reloading. In Chromium, Firefox and WebKit the two invitations with scripts disabled showed the correct image and question at 320 × 568 without a session cookie or account request. With scripting enabled, neither thumbnail loaded during the race. The [server tests](../server/challenge.test.ts) check the public HTML independently of the caller and the [clean Compose test](../scripts/check-clean-demo.mjs) verifies absolute URLs, redirects and both image responses. Actual share sheets, messaging previews and cropping remain unverified.
