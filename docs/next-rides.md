# Narvik or Bust product roadmap

**Local build.** Open Journey for the [last workout](interface.md#demo-controls-and-feedback) or an [in-tab recap](account.md#workout-recap) after a new import. Choose **Race Your Past Self** to compare training periods. The [sample invitation](../public/past-preview.jpg) and [14-second film](../public/past.mp4) show the two riders. Live verification and player tests are still open.

The [release plan](plan.md) still governs Hevy verification, the public build and submission. The milestones below separate local behavior from checks that need a real device, account or player.

**Suggested effort split** for the first release cycle is 40% for the Alpine ride and visual quality, 30% for the race, 20% for recaps and onboarding, and 10% for humour and sound. Treat those shares as priorities. The live account checks take precedence over new features.

## The first 30 seconds

| Time | What the player sees |
| --- | --- |
| 0–5 s | A rail bike beneath the peaks. A red signal. “You saved 5 km here last time.” |
| 5–10 s | The striped gate lifts. The signal turns green. The rider pedals uphill as the camera looks down into the gorge. “Leg day cleared Hauenstein.” |
| 10–15 s | “160 m climbed · 5 km from savings.” The player can return to Journey or choose **Race Your Past Self**. |
| 15–25 s | Two labelled rail bikes run side by side. The earlier rider takes the long way around. The player can pause at the fork. |
| 25–30 s | “Same 117 tonnes. You’re 45 km closer to Narvik.” **Why?** jumps back to the day that changed the race. |

These times are a walkthrough target. The sample starts with the current rider’s day-three replay. Choose **Race Your Past Self → Start race** to compare the full 28 days. **Results** skips the film. **Why?** pauses on the automatic departure. Escape or the close button returns to Journey without recording a workout. The sample never supplies facts for a personal recap.

## 1. Finish the first climb

**Built.** [Journey](scenery.md#clearing-the-gate) and the [workout replay](workout-ride.md) use the same gate sequence. The camera dips over the viaduct and the illustrated view follows the same order.

- [x] Check the closed gate, mid-lift, green lamp, first movement and final position. Check all four vehicles and an interrupted approach.
- [x] Verify stationary clearance, the bypass sign, sufficient fuel on arrival, the cow, vehicle changes and graphics fallback.
- [ ] Repeat the [first ride](playtest.md) and spoken result on a physical phone. Browser checks cover 320 × 568, reload, reduced motion and keyboard operation. See [startup measurements](runtime.md#first-ride-loading).

**Pass when** a new player can explain why the train reached km 70 after a workout that earned zero new kilometres. Resolve any obscured controls or incorrect motion before adding weather.

## 2. Make the return visit personal

**Built.** The [workout recap](account.md#workout-recap) shows text immediately. The player starts or skips each film. The first import offers a route replay and highlights when two distinct chapters qualify. A group of new workouts has a summary and a selector.

- [x] Compare complete snapshots of the same session. Distinguish additions, edits, removals and identical imports. Use workout effects and events for savings, climbs, bypass payments, stationary sessions and training after arrival.
- [x] Keep comparison in memory and offer a replay without a new-workout claim on fresh visits. The [cross-visit design](account.md#workout-recap) awaits storage and deletion review. No acknowledgement is persisted.
- [x] Check equal timestamps, an older edit, deletion, interrupted import, account replacement and sign-out with synthetic accounts.

**Pass when** a returning player can identify the effect of the latest workout in ten seconds. Verify a real sign-in, import totals, one excluded set, a new workout and an edit using the [Hevy checklist](hevy.md) before releasing personal recaps. Synthetic development can proceed independently.

## 3. Race Your Past Self

**First playable race.** Ask “Both riders lifted 117 tonnes. Who gets closer to Narvik?” Run the following two histories with rail bikes on the [parallel viaducts](race-scene.md). Both riders travel 115 km. The decisive difference is where 45 of those kilometres went.

| Day | Current rider | Earlier rider | Main-line km, current / earlier |
| --- | --- | --- | --- |
| 1 | 36 t rolling | 42 t rolling, held at Hauenstein | 60 / 65 |
| 2 | 6 t rolling, now held too | Rest | 65 / 65 |
| 3 | 48 t legs, releases 5 km | Rest | 70 / 65 |
| 15 | Rest | Automatic bypass spends 5 km, 40 km left | 70 / 65 |
| 16 | Rest | 48 t legs, already on the bypass | 70 / 65 |
| 20–28 | 27 t rolling on day 20 | 27 t rolling on day 20 | 115 / 70 |

### Comparison rules

1. Start with the last 28 calendar days including today and the previous 28 days. This lets riders with two months of history play. Cut both periods off at the same local time on day 28. Show the date ranges and mark both final days as partial. Follow the [Stats calendar](../src/game/stats.ts) for day labels and actual elapsed time for engine deadlines. Use the complete normalised history, including training after the saved trip reached Narvik.
2. Start both riders at Pilatus with empty tanks, the same vehicle and no saved choices. Use the [simulation](engine.md) independently with its 14-day automatic detour. Explain this rule on the result. A fresh race isolates training history and can differ from a saved trip.
3. Compare main-line kilometres at the same elapsed stage. Show bypass travel separately. If both reach Narvik, earlier elapsed arrival wins. Honour exact ties and show extra precision for close finishes. With an empty period offer the labelled sample or another period.
4. Build the timeline from workouts, timed departures and arrival. Keep a shared distance scale, persistent lane labels and different paint patterns. Switch to a route overview when the riders separate. Allow pause, scrub, replay and instant results. Explain the decisive event from the simulation. Omit causal claims when several events could explain the gap.

### Build order

- [x] **Engine.** [Independent replays](gameplay.md#race-your-past-self) cover all seven checkpoints, four vehicles, clock changes, tied sessions, stationary rides, set expiry, timed bypasses and two arrivals.
- [x] **Player.** The [parallel viaducts](race-scene.md#race-your-past-self) and illustrated fallback show both riders, the lead and main-line and bypass distances. The player can pause, step, scrub, replay or jump to results.
- [x] **Personal history.** Opening the race takes a read-only snapshot. A new import appears on reopening. Changing accounts closes it. The invitation always uses a fictional pair.
- [x] **More periods.** The local linked preview includes year to date and month pairs, with equal elapsed spans and the strongest month marked by lifting volume. Keep 28 days as the default for playtesting.

**Pass when** at least four of the first five approved testers can explain the 45 km gap unaided. If they attribute it to heavier lifting, revisit the fork and bypass payment before releasing more period options.

## 4. Make the mountains feel continuous

**Built through Narvik.** Choose **Route → [Ride all six regions](map.md#ride-all-six-regions)** for the 3,600 km main line. The [Alpine film](railway.md#alpine-crossing) leads into a continuous regional railway at Hauenstein. At Riksgränsen the same player continues onto the Arctic viaduct. The short previews remain available separately. [Watch the highlights](six-regions.mp4).

| Order | Deliverable | Acceptance check |
| --- | --- | --- |
| 1 | Adapt the [terrain railway](map.md) and Arctic crossing camera for a moving Alpine train. | All four vehicles stay on the rails. Seeking back restores the same view. Distinguish terrain elevation from fuel cost. |
| 2 | Replace the [closed scenic portal](tunnel.md) for this ride with an open bore, lit walls and an exit into daylight. | Check the pantograph, trailing wagons, camera clearance and light transitions. A bypass skips the tunnel. |
| 3 | Add sunrise, cloud shadows, a waterfall and high-altitude snow. Choose conditions from the scene and ride time. | Replays reproduce the same conditions offline. Signals stay readable. No extra idle render loop. |
| 4 | Extend across the six regions and join the existing Arctic finish. | Check terrain seams, memory after repeated crossings, touch controls and graphics recovery on phones before release. |

## 5. Give the railway a personality

**Built locally.** The [camp](stops.md#the-conductors-camp), muted [railway sounds](interface.md#railway-sounds), [train workshop](models.md#train-workshop), [weekly journal](interface.md#weekly-journal) and [sample invitation and downloads](challenge-card.md#race-your-past-self) are available. The journal stays private. The clip and postcard always show the sample. Friends, public messages and sharing personal data remain outside this build.

| Priority | Smallest useful release | Boundary |
| --- | --- | --- |
| First | After a long wait, the conductor pitches a tent, then plants a vegetable garden. Berta delivers a new excuse. | Show a day-19 camp only if the player explicitly chose **Wait** and is still blocked. An unanswered stop normally takes the bypass on day 15. Keep humour about the railway. |
| Next | Optional wheel sounds, cowbell, tunnel echo and station announcements. | Start muted. Pause in hidden tabs. Keep every cue visible. |
| Next | Name the locomotive, unlock a livery and display souvenirs from reached stations. | Preserve vehicle physics and existing trips. Keep names private by default. |
| Later | A weekly illustrated journal and an optional short race video with a postcard fallback. | Preview exactly what leaves the device. Omit identifiers and training details by default. Check native sharing and cancellation on phones. |
| Later | Extend the [existing invitations](challenge-card.md) to the two-rider sample. Then consider friends on the route and station messages. | Validate demand first. Personal sharing needs consent, revocation, blocking, reporting and deletion before launch. |

## Delivery and verification

**Decisions.** The gate and sample use the same workout effects as Journey. A fixed, fictional invitation keeps the demo playable without access to Hevy and prevents a personal comparison from leaving the tab. The [through ride](railway.md#regional-crossings) uses camera cuts at the two passes to retain the detailed endpoints while the central track uses one terrain model.

For each build, record decisions in the affected topic guide, update [status](status.md) and the [changelog](../CHANGELOG.md), then run the [repository checks](../README.md#verification). Use the [isolated Docker preview](runtime.md#preview-beside-a-public-deployment). Keep the public Cloudflare deployment separate.

**Verification.** See the [integrated results](status.md) and topic guides above. The local build uses synthetic accounts. Real imports, screen readers, physical phones, native share sheets and the player comprehension thresholds are still open. Check sustained frame rate, memory, audio, touch and graphics recovery on physical phones before the public release of the regional ride.
