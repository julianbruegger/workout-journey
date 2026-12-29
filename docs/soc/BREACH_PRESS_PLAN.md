# Breach Press plan

## 1. Working rules

**Rule 3.** Never push.

**Rule 10.** Never end a turn with a background process running. Start the dev server inside the test command and stop it there.

**Rule 11.** Check the time before each work package and each review round. From 06:30 start nothing new. Commit and write the morning report.

**Rule 12.** Learn from mistakes as described in docs/LESSONS.md. Before each work package, note in PROGRESS.md which active rules apply. DECISIONS.md records choices, PROGRESS.md records state, LESSONS_LOG.md records mistakes. Do not write the same thing twice.

## 3. Workouts, incidents and health

| Severity | Fix cost in credits |
| --- | ---: |
| Low | 30 |
| Medium | 60 |
| High | 120 |
| Major | 240 |

All four responses to an incident show the same price. False positives cost the same as real incidents, so the price never reveals the answer.

### Volume bonus

Compare the workout's weight volume with the player's median. Award 0 credits at 50% of the median or less, 20 at the median and 40 at 150% or more. Interpolate linearly between these points. Always award 20 with fewer than 4 earlier workouts or without weight volume.

### Inactivity and leave

- A day counts as inactive only after it ends without a workout. For major incidents, inactive means no workout in the last 7 days.
- On leave there is no health loss and no daily health gain. A workout ends the leave and pays as usual.

### Incident effects

- Routine incidents cost at most 4 health per day in total. Major incidents come on top.
- Once every 7 days, when a workout arrives and 3 or more routine incidents are open, colleagues close the oldest routine incidents for free until 2 are left.
- An acceptable choice causes one Low incident in the connected location 3 to 6 days later.
- An incident that stays on High for 4 days spreads once, causing one Low incident in the connected location.

## 4. Scenarios

- Each scenario has 2 evidence variants. In at least half of the scenarios, the variant changes the best response. Always show the variant the player has not seen for the longest time.
- If time is short, keep at least 12 scenarios, 2 per location, and 1 major incident. G5 checks this minimum.
- Allow `*.example` domains for lookalike senders and private IP ranges for internal hosts.

## 5. Equipment

Equipment prices run from about 150 to 950 credits.

## 8. Gates and commands

### G3. Balance simulation

Simulate 52 weeks. Each attempt has a 50% chance of the best response, 20% acceptable and 30% wrong. Include equipment effects as soon as package 6 exists.

| Workouts per week | Target |
| ---: | --- |
| 1 | Median health of at least 30 and health of at least 50 on at least one day in every 4 weeks. |
| 2 | Average health above 80 and at least 3 equipment items after 26 weeks. |
| 3 | The median player owns all equipment after 25 to 35 weeks. |

Leave the other two G3 targets unchanged.

### G5. Scenario minimum

Check the minimum in section 4.

### G7

Use a frozen clock and fixture data.

### G8

Use the production build in Chromium at 390×844 with 4x CPU slowdown. Report the median of 5 runs.

### `soc:done`

Print the commit, local date and time. Print `SOC_DONE=YES` only if every item in section 10 is true and the morning report exists. Otherwise print `SOC_DONE=NO` and the missing items.

## 9. Reviews

Each reviewer writes its own file `docs/soc/reviews/NN.md`. The main agent never edits these files. `REVIEWS.md` links to them.

The blind content checker gets an export without solutions and must not open the scenario files.

**After step 4.** After its own findings are written, the reviewer compares them with LESSONS_LOG.md and marks every repeated mistake.

## 10. Completion checklist

- [ ] Every P1 and P2 finding is named as a trigger in LESSONS_LOG.md, and every entry with Seen 2 or more has a check or a reason why none is possible

## 11. Morning report

- The 3 most important lessons, every mistake that happened twice, and lessons that should become permanent rules in CLAUDE.md. Julian decides on those.
