# Difficulty audit

**Keep the rail bike as the default and retain the existing formulas for the first playtest.** Four of five moving profiles encounter a choice at the first climb. The biggest usability risk is a player mistaking a stationary marker for lost progress. A sixth profile with no recorded external load cannot move at all.

## Built

Run `node scripts/balance.mjs` with Node 24. The [audit](../scripts/balance.mjs) calls the [production simulation](engine.md) for six invented profiles, four vehicles and three decision policies on route version 1. It uses no personal data, network requests or database.

Each profile repeats two equal synthetic sessions per week on days 1 and 4. The table gives weekly totals in metric tonnes and working sets ordered by back, chest, core, arms and shoulders. These are input scenarios, never training targets.

| Profile | Legs (t) | Other (t) | Sets | First rail-bike encounter at Hauenstein |
| --- | ---: | ---: | --- | --- |
| Beginner | 2 | 3 | 4 / 4 / 2 / 2 / 2 | Week 13, stop |
| Regular | 6 | 10 | 6 / 6 / 4 / 6 / 6 | Week 4, stop |
| Bodybuilding | 12 | 24 | 12 / 10 / 6 / 10 / 8 | Week 2, stop |
| Powerlifting | 18 | 8 | 6 / 8 / 2 / 2 / 2 | Week 5, pass |
| Upper only | 0 | 15 | 8 / 8 / 4 / 8 / 6 | Week 3, stop |
| Bodyweight | 0 | 0 | 8 / 6 / 8 / 8 / 6 | Never reached |

## Results

Main-line distance after 52 weeks with **unanswered prompts**. The default allows 14 days for a requirement to be met before taking the detour. Distance excludes detour travel and saved kilometres. Values are rounded for display.

| Profile | Rail bike (km) | Handcar (km) | Tram (km) | Freight train (m) |
| --- | ---: | ---: | ---: | ---: |
| Beginner | 215 | 39 | 1.30 | 97.5 |
| Regular | 821.67 | 85 | 4.33 | 325 |
| Bodybuilding | 2,035 | 267 | 10.40 | 780 |
| Powerlifting | 693.33 | 104 | 3.47 | 260 |
| Upper only | 1,090 | 150 | 6.50 | 487.5 |
| Bodyweight | 0 | 0 | 0 | 0 |

**Choosing immediately** gives the following rail-bike results. Wait stays in effect until eligible. Detour applies only at unmet requirements. An empty finish result means the run did not finish within 260 weeks.

| Profile | Wait (km at week 52) | Detour (km at week 52) | Wait finish week | Detour finish week |
| --- | ---: | ---: | ---: | ---: |
| Beginner | 240 | 215 | — | — |
| Regular | 866.67 | 821.67 | — | 223 |
| Bodybuilding | 2,080 | 2,035 | 90 | 92 |
| Powerlifting | 693.33 | 693.33 | — | — |
| Upper only | 65 | 1,090 | — | 183 |
| Bodyweight | 0 | 0 | — | — |

For these inputs, automatic and immediate detours happen to yield identical 52-week distances and rail-bike finish weeks. Their short-term effects differ. The upper-only profile reaches the climb with 10 km banked. Taking the detour immediately leaves 35 km of extra travel. With no decision, the marker stays at km 65 until the 14-day deadline, then reaches km 80 with that day's session.

## Decisions and recommendations

- **Explain the choice.** Waiting lets the bodybuilding profile finish two weeks earlier. The regular profile later stalls at the 14-set back check because its repeating fortnight supplies only 12 sets. Show banked distance, the timeout and the ability to change a Wait decision. Avoid implying that additional exercise is required.
- **Set expectations before switching vehicles.** Even the fastest tram run falls short of Lucerne at km 15 after a year. Present the tram and freight train as humorous comparisons. Show distances under a kilometre in metres.
- **Offer an accessible first experience.** A bodyweight-only history supplies obstacle sets but no travel. Explain this on import and keep the full-trip demo available. For slow profiles, celebrate nearby stations before emphasizing the arrival forecast.
- **Validate with players before changing difficulty.** Ask whether testers understand the stationary marker and can find a detour without prompting. Check that a person with no external load understands why the demo moves while their recorded trip does not.

## Verification

All 72 one-year scenarios passed distance bounds, nonnegative balances and choice checks. The script also verified exact first-climb pass, stop, stored distance, immediate bypass and automatic timeout behavior. Finish weeks use the first session at which arrival is visible. The model assumes identical weeks and fixed decisions, so it cannot predict typical completion, retention or perceived fairness. No live player testing was performed.
