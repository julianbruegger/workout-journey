# Breach Press: overnight build plan

**Lift heavy. Patch often.**

A pixel-art cybersecurity management game, powered by real workouts from Hevy. It already exists as the `/soc` subpage of the workout app "Narvik or Bust". Continue that implementation. Do not start again from zero.

**The one test that matters:** after a workout, the player wants to open the game to see what happened and what they can now afford to fix.

---

## 1. Rules for the unattended run

Nobody is available to answer questions during the night.

1. **Repository first.** If this plan and the code disagree about the stack, the routes or the data model, the code wins. Record the difference in `docs/soc/DECISIONS.md`.
2. **Do not stop to ask.** Choose the safest option that can be undone, record it in `DECISIONS.md`, and continue.
3. **Work on the branch `night/breach-press`.** Commit after each green work package. Never push, deploy, or change a production database.
4. **Hevy is read-only.** Never call an endpoint that creates or changes workouts, routines or measurements. Use recorded or invented fixtures for tests.
5. **Protect the Narvik journey.** Its behaviour, data and appearance must not change. Shared code may change only if the Narvik tests stay green.
6. **No secrets, no new paid services, no new accounts.** If a credential is missing, build against a mock and record the gap.
7. **Do not weaken a check to pass it.** Do not delete, skip or loosen a test, and do not lower a score threshold. If a test is wrong, fix it and give the reason in `DECISIONS.md`.
8. **Three failed attempts at one problem:** stop, record it under "Blocked" in `PROGRESS.md`, and take the next task.
9. **Keep state on disk.** Update `docs/soc/PROGRESS.md` after each work package: done, next, blocked, last gate results. After a context compaction, read this plan and `PROGRESS.md` before you do anything else.
10. Never end a turn with a background process running. Start the dev server inside the test command and stop it there.
11. Check the time before each work package and each review round. From 06:30 start nothing new. Commit and write the morning report.
12. Learn from mistakes as described in docs/LESSONS.md. Before each work package, note in PROGRESS.md which active rules apply. DECISIONS.md records choices, PROGRESS.md records state, LESSONS_LOG.md records mistakes. Do not write the same thing twice.

---

## 2. Game loop

1. **Return.** Pip gives a short handover: what happened, what got worse, which workouts arrived.
2. **Look.** The room shows the state before any text does.
3. **Investigate.** Open an incident and read the evidence. Basic evidence is always free.
4. **Decide.** Choose one of four responses. Pay repair credits.
5. **Learn.** See why the choice was right or wrong.
6. **Improve.** Save for equipment that appears in the room.

A normal visit takes 2 to 5 minutes. The player can stop after any step without a loss.

---

## 3. Economy and time

These are start values. Keep them all in one config file. Tune them with the simulation in gate G3, not by feeling.

### Credits

| Event | Credits |
|---|---|
| Completed workout | 120 |
| Volume bonus, relative to the player's own 8-week median | 0 to 40 |
| Workout after 4 full rewards in the last 7 days | 40 |
| First connection, one time only | 200 |

- **Volume bonus:** award 0 credits at 50 % of the player's 8-week median or less, 20 at the median and 40 at 150 % or more. Interpolate linearly in between. Always award 20 with fewer than 4 earlier workouts or without weight volume.
- Only a full reward counts toward the limit of 4. A reduced reward does not.
- Reward a maximum of one workout per calendar day.
- Compare players only with themselves. Never reward absolute weight, body weight or calories.
- A workout ID can pay only once. Repeated webhooks, new imports and edited workouts pay nothing more.
- A deleted workout does not take credits back.
- Workouts from before the first connection count for career statistics only. They pay no credits.
- Write each change to an append-only ledger. The balance is the sum of the ledger and never goes below 0.

### Incidents

| Severity | Fix cost | Health loss per open day |
|---|---|---|
| Low | 30 | 1 |
| Medium | 60 | 2 |
| High | 120 | 4 |
| Major, 3 stages | 240 in total | 5 |

- All four responses to an incident show the same price. False positives cost the same as real incidents, so the price never reveals the answer.
- **Routine incidents:** approximately one every 3 days (50 % low, 35 % medium, 15 % high).
- **Major incident:** approximately one every 28 days. Never start one while the player is inactive. For major incidents, inactive means no workout in the last 7 days.
- **Inactivity incidents:** a day counts as inactive only after it ends without a workout. The two calendar days after a workout are recovery days and are always safe. From day 3, add one low incident every 2 days.
- **Maximum 5 open incidents.** The game never buries the player after a break.
- Once every 7 days, when a workout arrives and 3 or more routine incidents are open, colleagues close the oldest routine incidents for free until 2 are left.
- **Escalation:** an open incident goes up one severity after 4 days and again after 8 days. High is the limit. An incident that stays on High for 4 days spreads once, causing one low incident in the connected location.
- **Health:** 20 to 100, start at 80. Routine incidents cost at most 4 health per day in total. Major incidents come on top. Each fix gives +5. Each day without open incidents gives +3.
- **Comeback:** the first workout after a break of 14 days or more raises health to at least 50. The colleagues have closed all incidents except one, which is now medium. An unfinished major incident stays major.
- **No permanent loss.** Ranks, equipment and achievements are never taken away.
- **On-leave mode:** the player can pause the game for illness or holidays. No new incidents, no escalation, no guilt text. There is no health loss and no daily health gain. A workout ends the leave and pays as usual.

### Time

- Calculate the elapsed time when the player opens the game. Do not depend on a background job.
- Use a seeded random generator. The same seed, workouts and choices must always give the same result.
- Use the player's time zone. Test daylight saving time, a clock set backwards, and a 90-day absence.

---

## 4. Incidents

Incidents are data files with a schema, not code. Deliver **at least 24 scenarios, 4 per location**, and 3 major incidents that use more than one location.

If time is short, keep at least 12 scenarios, 2 per location, and 1 major incident. G5 checks this minimum.

Each scenario has 2 evidence variants. In at least half of the scenarios, the variant changes the best response. Always show the variant the player has not seen for the longest time.

Each scenario has:

- ID, location, severity, title and a one-sentence summary
- 3 to 5 pieces of evidence (log line, mail header, alert, user statement). At least one is harmless noise.
- 4 responses: one best, one acceptable, two wrong but plausible
- An explanation for **each** response: what it does, why it fits or fails, and what happens next
- One lesson of maximum 25 words
- MITRE ATT&CK technique ID, where one applies
- Follow-up: which connected location is affected if nobody acts

**Result of a choice**

| Choice | Effect |
|---|---|
| Best | Full fix, +5 health |
| Acceptable | Fixed, no health bonus, one low incident in the connected location 3 to 6 days later |
| Wrong | 25 % of the fix cost, explanation, incident stays open, player can try again |

**Content rules**

- Everything is fictional: use `example.com`, documentation IP ranges (RFC 5737) and invented companies. Also allow `*.example` domains for lookalike senders and private IP ranges for internal hosts.
- Teach defence only. No working exploit code, no usable attack steps, no real victims.
- The best answer must follow from the evidence. If a player must guess, the scenario is a defect.
- The best answer must not always be the longest or in the same position.
- Avoid easy clichés such as "reboot everything". Good topics: consent phishing, MFA fatigue, a noisy false positive, an expired certificate, a forgotten service account, a failed backup restore.
- At least 4 scenarios are false positives. The best response there is to close the incident with a reason.

---

## 5. World

### Six connected locations

| Location | Protects | Failure spreads to |
|---|---|---|
| Mail Gateway | Mail and links | Identity Vault |
| Identity Vault | Accounts and access | Cloud Deck, Server Room |
| Endpoint Floor | Laptops and phones | Identity Vault, Network Core |
| Network Core | Traffic and segments | Server Room |
| Server Room | Servers and backups | Endpoint Floor |
| Cloud Deck | Cloud services and data | Mail Gateway |

The player moves between them through the building, not through a menu of cards.

### Control room

The room is a cozy SOC at night. It must show the state without numbers:

| State | Room |
|---|---|
| Health 80 to 100 | Warm light, Cache sleeps, Pip drinks coffee |
| Health 50 to 79 | Some amber monitors, Pip types, Cache watches |
| Health 20 to 49 | Dim light, blinking racks, many notes, Cache hides |
| Major incident | Red alert lamp, storm at the window, all monitors on one topic |
| New workout | Delivery arrives, Pip reacts, lights become brighter |
| On leave | Quiet room, note on the door, Cache in Pip's chair |

### Characters

- **Pip:** the analyst. Dry, competent, kind. Never shames the player.
- **Cache:** the office cat. Knocks things over, finds clues by accident.
- **Three recurring colleagues** with their own voice and a small story across several incidents.
- At least 12 unexpected events, and at least 60 different short lines. Do not repeat a line within 10 visits.

### Progression

- 8 career ranks, from Night Shift Trainee to Head of Security. Rank points come from fixed incidents and good decisions, not from training volume.
- 12 equipment items, approximately 6,000 credits in total. Prices range from about 150 to 950 credits. Each one is visible in the room and has a small effect.
- 20 achievements. At least 5 are for good decisions and at least 2 are for recovery. None reward training on many days in a row.

---

## 6. Art and interface

- **Real pixel art.** Fixed internal resolution, whole-number scaling, no smoothing, one palette of maximum 32 colours, one light direction.
- **Original assets only,** created in this repository. Do not copy sprites or characters from other games.
- **Sprites:** build a sprite sheet, render it, look at the image, correct it. Do this before you place a sprite in the room.
- **Minimum animation:** Pip (idle, type, drink, worried, celebrate), Cache (sleep, walk, jump, stare), monitors, racks, lamp, rain, snow, clear sky.
- **Interface lives in the world:** incidents open on a monitor, equipment is on a shelf, the career is on the wall.
- **Text is real text,** not part of the canvas. Minimum 14 px, readable font, contrast 4.5:1.
- **Avoid:** SaaS dashboards, rows of cards, gradients, glass effects, charts without a decision behind them, hooded hackers, green code rain.
- **Mobile:** design a separate portrait view. Do not shrink the desktop. Touch targets are minimum 44 px.
- **Access:** full keyboard use, reduced-motion support, and no information through colour alone. Sound is off until the player turns it on.

---

## 7. Work packages

Do them in this order. The game must be playable after each one.

| # | Package | Finished when |
|---|---|---|
| 0 | **Audit.** Read the repo, run the app, take baseline screenshots of Narvik and `/soc`, add Narvik regression tests, compare the code with this plan | `AUDIT.md` lists what to keep, change and add |
| 1 | **Rules engine.** Ledger, time, incidents, health, seed. No interface | G2 and G3 are green |
| 2 | **One complete loop.** One location, 4 scenarios, real room, handover, decision, explanation | A player can finish the full loop on desktop and mobile |
| 3 | **Hevy connection and saves.** Existing login and import, duplicates, migration of old saves, demo mode with invented data | G4 is green |
| 4 | **All content.** 6 locations, 24 scenarios, 3 major incidents | G5 is green |
| 5 | **Living world.** Room states, characters, weather, events | G6 is green |
| 6 | **Progression.** Ranks, equipment, achievements | Everything can be reached in the simulation |
| 7 | **Polish loop.** See section 9 | Goal condition is met |

If time becomes short, reduce the amount of content. Do not reduce the quality of the loop, the tests or the explanations.

---

## 8. Quality gates

Create one command, `soc:verify`, that runs all automatic checks and prints one line per gate with PASS or FAIL.

| Gate | Check | Pass |
|---|---|---|
| **G1 Build** | Build, types, lint, all tests | Exit code 0, no skipped tests |
| **G2 Rules** | Unit and property tests for ledger, time and escalation | Balance never negative, no double reward, same seed gives same result |
| **G3 Balance** | 500 simulated players per profile, 52 weeks. Each attempt is 50 % best, 20 % acceptable, 30 % wrong. Include equipment effects as soon as package 6 exists. | See the table below |
| **G4 Safety** | Mocked Hevy: failure, empty account, duplicates, edited and deleted workouts. Scan for write calls to Hevy | No write call, no lost save, clear message on failure |
| **G5 Content** | At least 12 scenarios, 2 per location, and 1 major incident. Check the schema, unique IDs, all explanations, position and length of best answers, and the domain and IP rules in section 4. | 0 errors |
| **G6 Play** | Browser tests at 1440×900 and 390×844: new player, return after 1, 3 and 30 days, major incident, on leave, demo | All flows finish, 0 console errors, no horizontal scroll |
| **G7 Narvik** | Regression tests and screenshot comparison with a frozen clock and fixture data | No unplanned difference |
| **G8 Speed** | Production build in Chromium at 390×844 with 4x CPU slowdown, median of 5 runs | Playable in under 3 s, animation at 50 fps or more |

**Balance targets for G3**

| Profile | Target |
|---|---|
| 1 workout per week | Median health of at least 30 and health of 50 or more on at least one day in every 4 weeks |
| 2 per week | Average health above 80 and at least 3 equipment items after 26 weeks |
| 3 per week | The median player owns all equipment after 25 to 35 weeks |
| 6 per week | Maximum 2.5 times the free credits of 3 per week |
| Stops after 90 days, returns after 90 more | Back to health 80 within 3 weeks at 3 per week, for 95 % of players |

Create a second command, `soc:done`. Print the commit, local date and time. Print `SOC_DONE=YES` only if every item in section 10 is true and `docs/soc/MORNING_REPORT.md` exists. Otherwise print `SOC_DONE=NO` and the missing items.

---

## 9. Review and polish loop

Tests cannot tell if the game is good. After package 6, repeat this loop:

1. Run `soc:verify`. Repair each failure first.
2. Take new screenshots of all room states and main flows, on desktop and mobile. **Open and look at each image.**
3. Start a **new reviewer subagent** that did not write the code. Give it this plan, the screenshots and the running game. It must play and try to find faults.
4. The reviewer gives 1 to 5 points for each line below, with evidence. Each reviewer writes its own findings in `docs/soc/reviews/NN.md`. The main agent never edits these files.
5. After its own findings are written, the reviewer compares them with LESSONS_LOG.md and marks every repeated mistake.
6. Repair all P1 and P2 findings, then the line with the lowest score.
7. Commit. Write the scores and changes in `docs/soc/REVIEWS.md` and link to each reviewer's file.

| Line | 5 points means |
|---|---|
| Return | The first 10 seconds show what changed and make me curious |
| Decisions | I must think, and the evidence supports the answer |
| Learning | A junior analyst learns something correct |
| World | It feels like a place, not a dashboard |
| Pixel art | Consistent, readable, clearly handmade |
| Progress | I can see in the room what I have achieved |
| Fairness | Rest, illness and small training volumes are respected |
| Humour | Dry and varied, never in the way |
| Mobile | Designed for the phone |

**Findings:** P1 = broken, wrong or unsafe. P2 = confusing, boring or ugly in a main flow. P3 = small detail.

**Content check:** a second new subagent gets an export without solutions and answers all scenarios from the evidence only. This blind content checker must not open the scenario files. If it chooses a different best answer, examine the scenario and correct it. It also checks each technical claim and each ATT&CK ID against the official source.

**Before you add anything new, ask:**

1. Does it improve the return, the decision or the visible progress?
2. Would the player miss it if it was gone?
3. Is it better than a repair of the weakest existing part?

If one answer is no, do not build it. Put it in `docs/soc/IDEAS.md`.

---

## 10. Definition of "perfect"

The game is finished when all of these are true:

- [ ] G1 to G8 pass in the same `soc:verify` run
- [ ] Two reviews in a row, from different new reviewers, have no P1 or P2 finding
- [ ] In both reviews each line has 4 points or more, and the average is 4.5 or more
- [ ] The content check has no open disagreement
- [ ] All work is committed, and `PROGRESS.md` has no open item except "Blocked by missing access"
- [ ] Every P1 and P2 finding is named as a trigger in LESSONS_LOG.md, and every entry with Seen 2 or more has a check or a reason why none is possible

## 11. Morning report

Write `docs/soc/MORNING_REPORT.md`, maximum one page:

1. What the player can do now that was not possible yesterday
2. Gate results and the last review scores
3. Decisions that Julian must confirm
4. Blocked items and known faults, stated honestly
5. How to start the game, with 5 things to try first
6. The 3 most important lessons, every mistake that happened twice, and lessons that should become permanent rules in CLAUDE.md. Julian decides on those.
