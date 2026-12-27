# Hevy review preparation

This is an unsent draft for the [developer portal](https://developers.hevy.com/apps). The public link has served the demo. The linked build and operator details still need verification before review. The [Hevy Labs entry](showcase.md) is a separate submission.

## Application description

Narvik or Bust is a rail game for people who train with Hevy. Players travel from Pilatus Kulm in Switzerland to Narvik in Norway. Leg exercises power climbs. Other weighted work moves the train. When an obstacle blocks the track, the player can wait for more training or take a longer route. A fictional demo is available without an account.

Players can replay their workout history, compare training periods and collect miniature railway postcards. Postcards show the station, route distance, vehicle, numbered stamp and a joke. Sharing is optional and excludes workout dates, volume and account details.

**Race the freight train** uses non-leg volume from one workout or the imported history for a private comparison on flat track. The browser calculates all four distances. The challenge link always opens a sample race and contains no workout or account details. Only the fictional 42-tonne race offers two more questions. Players may send their score out of three to a friend. No scores are saved by the app. **Beat Berta** compares a single workout with the five metres a cow walks to lunch. Use the sample selector for a win, a loss and a tie. From Journey a rider can also try their recent workouts and check their record. A shared Berta invitation omits that record and opens a sample.

## Why the app requests access

- `read-workout` supplies completed workouts, dates and sets. The app uses those to calculate travel, climbing power, qualifying sets and training trends. It checks the total and recent edits and deletions before replacing a trip.
- `read-exercise` supplies exercise types and primary muscle groups. The app uses them to classify each set once. Warm-ups are excluded. Assisted and unweighted work cannot move the vehicle.

The game makes no changes to Hevy. The server processes workout creation notifications, periodically checks for edits and deletions and supports manual refresh. It stores account and workout identifiers, encrypted tokens, session records, workout summaries including set counts, import state and game preferences. The browser keeps imported summaries in memory. Signing out ends the session. **Disconnect & erase** deletes linked records from the active database. The player can revoke the provider grant separately in Hevy.

The app discards the username and profile photo link supplied on connection. It never downloads that photo or requests separate exercise history or pinned notes. See the [data handling guide](privacy.md) for storage and proxy details. Confirm the actual operator, recipients and retention before using this draft.

## Suggested reviewer path

1. Open the [game](https://workout.jubr.app/) in a fresh browser profile. Select **Add demo workout**. The rail bike should stop at Hauenstein with 5 km saved.
2. Select **Connect Hevy**, open **Privacy & data details** and return to the game. Choose **Continue to Hevy** and authorize your own test account.
3. After import, check the count under **My Hevy**. On a build with set details, open **How your sets counted** and compare one workout in **Trip log** against the original. If **Watch this workout** is available, check that the replay agrees with that row's travelled distance and climb figures. Close it and verify the journey is unchanged. Open **Stats** and compare the all-time workout count with the imported history. If the account is empty, the app should show an empty history and offer a sample trip.
4. Open **Journey** and choose **Replay my trip** with a nonempty history. Confirm the replay pauses for unanswered decisions. Choices in linked replay are saved. **End replay** returns to the current trip. A change to the imported workouts also ends that replay. If a choice conflicts with a new import or a choice from another tab, check the refreshed journey before deciding again.
5. Under **My Hevy**, sign out and confirm the earlier demo returns. Reconnect and confirm the saved journey reappears. To remove the test journey, choose **Disconnect & erase**, then **Confirm & erase**.

## Operator checks before sending

| Check | Evidence to record |
| --- | --- |
| Portal | Confirm the registered callback and webhook match [the deployment](hevy.md), requested permissions, available test capacity and actual review fields. |
| Privacy | Open the public `/privacy` URL signed out. Verify the operator, contact, backup retention and notice against deployed practice. Confirm off-host restore and deletion handling. |
| Authentication | Verify decline, first login, reconnect and refresh after token expiry with an authorized test account. Open another account in a separate browser profile. Confirm both see only their own journey. |
| Imports | In a disposable test history, check creation, duplicate delivery, edit and deletion. Verify the workout count and recomputed route after each sync. Check that provider revocation ends further imports. |
| Erasure | Confirm cancelling the dialog leaves the test trip intact. Confirm erasure signs out all sessions, removes pending imports and leaves workouts in Hevy intact. |
| Release | Record the tested build, test date, outcomes and unresolved issues. Use synthetic screenshots. Keep account identifiers, session data and private workout details out of the report. |

## Verification and decision

The isolated HTTPS browser test covers consent, import, reconnect and erasure with a simulated provider. The server suite checks signed event processing, retries and account isolation. These results support an engineering review. They cannot establish portal approval or live behavior. Keep this draft separate from the jury pitch so provider access and contest submission can be tracked independently.
