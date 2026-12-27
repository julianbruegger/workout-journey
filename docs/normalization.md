# Hevy workout normalization

## Built

[`normalizeWorkout(raw, templates)`](../server/hevy/normalize.ts) accepts one entry from the workouts array and a map keyed by exercise template ID. Each template provides `id`, `primary_muscle_group` and `type`. The function returns the workout ID, timestamp in milliseconds, leg and other volumes in kilograms, working set counts by muscle for the [simulation](engine.md) and a [`setBreakdown`](../src/game/setBreakdown.ts). It keeps no titles, notes, exercise IDs or individual set details and performs no network or database operations.

The [Hevy API reference](https://developers.hevy.com/docs) documents the workout and exercise template response examples and the Set, CustomExerciseType and MuscleGroup schemas. Read all pages of exercise templates for the same account before mapping exercises by `exercise_template_id`. An incomplete catalog can understate the journey.

Each entry in an exercise's `sets` array contributes to exactly one count. Exercises without an array contribute none. An empty workout returns five zeroes.

| Count | Meaning |
| --- | --- |
| `warmups` | A set marked `warmup`, even if its measurements or template are missing. |
| `skipped` | A malformed entry, unsupported set type or working set without a usable measurement. |
| `unmapped` | Valid work with a missing or mismatched template ID, missing template or unknown primary muscle. |
| `setsOnly` | A mapped working set that counts toward checkpoints without earning volume. |
| `loaded` | A mapped working set that earns volume and counts toward checkpoints. |

In the mixed nine-set fixture, two loaded sets earn 125 kg each for legs and other muscles respectively. Four more sets count toward checkpoints only. The muscle counts sum to six, with one warm-up, one unmapped set and one skipped entry accounting for the rest.

## Decisions

- Use the completed workout's `end_time` or, if absent, its `start_time`. Require an explicit time zone so replay is independent of host location. Reject invalid root structures, IDs, undated records and overflowing totals. Preserve the ID so reprocessed edits replace earlier events.
- Check warm-ups and usable measurements before classifying missing exercise data. This keeps the unmapped count specific to work that a corrected catalog could recover.
- Normal, failure and drop sets qualify when they contain a positive safe integer repetition count or a positive duration, distance or custom metric. Assisted and unweighted working sets can satisfy checkpoints.
- Only `weight_reps` and `bodyweight_reps` with positive `weight_kg` and repetitions earn volume. Treat bodyweight exercise load as external resistance only. Never add estimated body mass or turn assistance into resistance. An unfamiliar exercise format with a known primary muscle earns set credit only, which may undercount volume.
- Use only the template's primary muscle. Quadriceps, hamstrings, calves, glutes, abductors and adductors supply leg fuel. Lats, upper and lower back and traps map to back. Biceps, triceps and forearms map to arms. Abdominals map to core. Chest and shoulders stay separate. Cardio, neck, full body and other share the remaining category. All eligible non-leg volume moves the vehicle.

## Verification

Eight synthetic tests passed with `node --test server/hevy/normalize.test.ts`, along with a strict TypeScript check of this module and its tests. Coverage includes reconciliation of all five counts with the input and eligible sets, metadata exclusion, assisted and timed sets, incomplete catalogs, unfamiliar formats, timestamp fallback and replacement of an edited workout in the simulation. Real account data, custom exercises and prototype parity remain unverified.
