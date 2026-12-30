# Breach Press · 30 December 2026

**Time up · local branch only.** In Night watch, new workouts fund repairs. Pip briefs you on 24 routine cases and three major stories across six locations. Collect 12 visible tools, eight ranks and 20 pins. Station cases and Journey saves stay separate.

## Try the demo

With Node 24 and dependencies installed, run `npm run build`, then `node scripts/soc/server.mjs`. Open [Night watch](http://127.0.0.1:3000/soc#watch). This uses a temporary database with Hevy off. Stop with Ctrl+C.

1. Log a demo workout. Watch the delivery and read Pip’s price.
2. Take the lift to Mail Gateway. Check the evidence and choose a response.
3. Check your rank. Install a tool and find it in the room.
4. Take leave and skip two weeks. Log a workout and check what the crew cleared.
5. Open [CVE trends](trends-390.png). Compare gym days with rest days. Demo workouts are fictional. A linked account uses imported dates locally. The [manual snapshot](../architecture.md#gym-days-and-cves) covers 128,406 CVE publications through 29 December UTC.

## Verification and gaps

**Sign-off remains open.** [Round 8](PROGRESS.md) on `d7e6f34` passed G2–G6, all 349 Node tests and 41 import and gameplay checks. **G1 failed** with [23 of 196 existing browser checks](PROGRESS.md#last-gates) missing deadlines, including second-tab station startup and 22 Journey checks. Cause unresolved. **G7** timed out before both Journey pixel comparisons. Both passed in round 7. **G8** reached play in 2.657 s but missed 50 fps at 41.77 fps. Both are five-run medians.

[Reviews 06 and 07](REVIEWS.md) scored 43/45 and 42/45 with no P1 or P2. The [blind check](reviews/content-06.md) matched 66 answers and verified 330 statements and 13 technique labels. Some official pages were inaccessible. The checker used official alternatives. Tested synthetic workouts in Chromium. No live account, physical device or spoken screen reader checks. Nothing pushed or deployed.

## Decisions for Julian

Confirm the opt-in shift, browser-local saves with a per-browser first connection and five health per weekly crew repair.

## Lessons

Julian decides on three proposed CLAUDE.md rules. Keep feedback visible. Recalculate prices against current funds. Check claims against both evidence variants.

[Repeated mistakes](../LESSONS_LOG.md) include those three (L-016, 014, 013), unclear day and reward changes (015, 021), mismatched accessible names (017), unavailable sources (011), late screenshots and 3D frames (003, 010), slow animation and startup (007, 022), and route, account, tour, terrain and film timeouts (018, 025, 027, 028).
