# Breach Press · 30 December 2026

**Local branch only.** Night watch turns new workouts into repair credits. Pip explains changes since the last visit. Take the lift to six locations, investigate 24 routine cases and three major stories, and collect 12 visible tools, eight ranks and 20 pins. The original station game and Journey saves stay separate.

## Try the demo

With Node 24 and dependencies installed, run `npm run build`, then `node scripts/soc/server.mjs` and open [Night watch](http://127.0.0.1:3000/soc#watch). This uses a temporary database with Hevy off. Stop with Ctrl+C.

1. Log a demo workout. Watch the delivery and read Pip’s price.
2. Take the lift to Mail Gateway. Compare the evidence and try a response.
3. Check the debrief and career wall. Install a tool and find it in the room.
4. Skip a week and inspect the queue and shift log.
5. Take leave for two weeks, then log a workout and check what the crew cleared.

## Verification and gaps

[Round 6](PROGRESS.md) passed G2–G8 and all 342 Node tests. G8 medians were 2.905 s and 55.36 fps. Both frozen Journey images matched. **G1 failed** with 189 of 196 existing browser tests passing. The HTTPS mock, desktop route, two races, tour, terrain and linked highlights missed deadlines. Terrain passed alone. All deadlines remain intact. [Reviews 05 and 06](REVIEWS.md) scored 42/45 and 43/45, both without P1 or P2. The [blind review](reviews/content-06.md) matched all 66 answers and verified 330 statements and 13 technique labels. The latest edits still require combined verification.

Only synthetic workouts and Chromium were tested. No physical device, spoken screen reader or live account checks. Direct RFC and some vendor pages were unavailable. The check used official alternatives. Nothing pushed or deployed.

## Decisions for Julian

Confirm the opt-in shift, browser-local saves with a per-browser first connection, and five health per weekly crew repair. At three workouts per week the median player bought the last tool in week 32.

## Lessons

Julian decides whether to add these three lessons to CLAUDE.md. Keep feedback visible after each action. Quote the selected repair against current funds. Check each shared claim against both evidence variants.

[Repeat log](../LESSONS_LOG.md) includes those three (L-016, 014, 013), unexplained day changes and rewards (015, 021), missing source access (011), late frozen captures and 3D frames (003, 010), and route, account and tour timeouts (018, 025, 027).
