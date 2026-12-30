# Public privacy and data page

## Built

**Night watch.** The [game save](architecture.md#night-watch) persists on this browser across sign-out, disconnection and demo restarts. Matching codes and credit dates can reveal repeat visits and training patterns. **Shift log → Erase Night watch saves → Confirm erase** clears all Night watch profiles here, separately from Journey and the station cases.

Open [Privacy & data](http://127.0.0.1:3000/privacy) on the local app. The page covers saved demos, optional Hevy imports, cookie lifetimes, the Cloudflare proxy, postcards and [how to delete linked data](http://127.0.0.1:3000/privacy#delete). It explains why signing out leaves sync active, how to erase the active database records and how to revoke the provider grant separately. The introduction reflects whether this server enables Hevy.

The [Hevy section](http://127.0.0.1:3000/privacy#hevy) names the two read-only permissions and explains which data the app uses. Hevy’s [authentication and scope reference](https://developers.hevy.com/authentication) lists the account workout count, workout changes and exercise history under `read-workout`, and templates and pinned notes under `read-exercise`. The app requests workouts, their total count, recent edits and deletions, and exercise templates. It skips the separate history and pinned notes requests. On connection, Hevy also includes the username and an optional profile thumbnail URL. The [server](../server/hevy/provider.ts) discards both and never fetches the image.

The site operator’s server handles the connection and stores [workout summaries](storage.md), including counts of eligible and excluded sets. It keeps a temporary fingerprint of exercise classifications and recent workout changes with unfinished imports. The server discards the event bodies after processing. Raw sets, notes and exercise names stay out of the database and the browser response. On a proxied deployment, browser requests and responses, including imported summaries, pass through Cloudflare.

**Sign out** leaves the connection and sync active. **Disconnect & erase** removes the account from the app’s active database. To revoke the provider grant, remove the integration under **Apps and AI plugins** in Hevy profile settings, as described in [Hevy’s developer terms, section 7](https://developers.hevy.com/terms). The [worker](hevy.md) can detect that change later during refresh. This is a separate step from erasing the app’s copy.

The [measurement section](http://127.0.0.1:3000/privacy#measurements) explains local CSV processing, visibility within the browser profile and separate deletion of the [measurement log](stats.md#measurements). Sign-out, disconnect and demo reset leave the log intact. Clearing the site's browser data removes the log but leaves any exported files.

The demo section explains [Breach Press storage](architecture.md#security-operations-simulator). Alongside fictional repair IDs and sample entries, this browser keeps game and demo day counters, the training source, rest days and standby call numbers and counts. Someone sharing the browser profile could infer a training break. No workout record or account identifier is copied into these entries. **Reset Breach Press → Reset progress** clears the log and starts a new shift clock independently of Journey, Hevy and measurements.

The [sharing section](http://127.0.0.1:3000/privacy#sharing) explains the [race invitations](challenge-card.md). Freight and Beat Berta links open fixed samples. The cow race link omits the player’s record. The optional three-round link includes the number correct on the sample. The recipient can see this total. No invitation includes a personal workout or the individual answers.

Opening the [rest day pass](postcards.md#rest-day-pass) fetches a fixed public picture from this site without cookies or referrer. The picture does not identify a player, the trip, the dates or how long the break was. The device chooser receives the same file as the download. The stamp has no server record.

The [site operator section](http://127.0.0.1:3000/privacy#operator) takes four optional settings from the server environment. Compose passes these through from its environment or the ignored local `.env`. All four are public. Use only information intended for visitors.

| Setting | What visitors see |
| --- | --- |
| `PRIVACY_OPERATOR` | Operator name |
| `PRIVACY_CONTACT` | Public contact details as plain text |
| `PRIVACY_BACKUP_RETENTION` | Description of backup retention, including the actual period |
| `PRIVACY_NOTICE_URL` | Link to the operator’s own privacy notice at an absolute HTTPS URL |

Missing details are explicitly marked as unpublished. An absent or invalid notice URL produces no link. The retention description only informs visitors. It does not expire, change or delete backups. Follow the [recovery procedure](runtime.md#back-up-and-rehearse-a-restore) and the [Hevy operator checklist](hevy.md) before using live accounts.

## Decisions

- Describe permissions and actual requests separately. Readers can match the names on Hevy’s consent screen to the data flow. The explanation must be reviewed if the portal permissions, sign-in response or worker requests change.
- Hono renders the same page for every visitor at server startup. It does not query accounts, set cookies or need JavaScript. Recreate the app container after changing public settings. The page reuses two local fonts from the frontend build and falls back to browser fonts when unavailable.
- Treat operator text as text and reject links with embedded credentials. The app does not fetch the external notice. Visitors can follow the link without sending a referrer.
- Describe how the app works and let the operator supply deployment-specific details. The page cannot establish whether the operator’s storage, retention and contact practices match those descriptions.

## Verification

All six cases in `tests/privacy.spec.ts` passed in Chromium, Firefox and WebKit against a loopback Hono server with a synthetic demo account response. They open the page at 320 px, check the permissions and deletion instructions, verify that the page makes no account request, run an accessibility scan and follow the measurement link with JavaScript disabled.

All four tests in `node --test server/privacy.test.ts` and `npm run typecheck` passed. The tests cover both deployment modes, session-independent output, operator text escaping, link handling, the sample score notice, read permissions, discarded profile fields, proxy traffic, erasure and backup notices. The operator still needs to verify the actual permissions and consent screen, publish their contact and applicable privacy notice, and confirm the backup retention cycle. Live authorization, physical phones and screen readers remain unverified.
