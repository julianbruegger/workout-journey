import type { Workout } from '../../src/game/engine.ts'
import type { SetBreakdown } from '../../src/game/setBreakdown.ts'

export type ExerciseTemplate = {
  id: string
  primary_muscle_group: string
  type: string
}

const groups = new Map([
  ['quadriceps', 'legs'], ['hamstrings', 'legs'], ['calves', 'legs'],
  ['glutes', 'legs'], ['abductors', 'legs'], ['adductors', 'legs'],
  ['lats', 'back'], ['upper_back', 'back'], ['lower_back', 'back'], ['traps', 'back'],
  ['biceps', 'arms'], ['triceps', 'arms'], ['forearms', 'arms'],
  ['abdominals', 'core'], ['chest', 'chest'], ['shoulders', 'shoulders'],
  ['cardio', 'other'], ['neck', 'other'], ['full_body', 'other'], ['other', 'other'],
])

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function normalizeWorkout(
  raw: unknown,
  templates: Map<string, ExerciseTemplate>,
): Workout & { setBreakdown: SetBreakdown } {
  if (!record(raw) || typeof raw.id !== 'string' || !raw.id.trim() || !Array.isArray(raw.exercises)) {
    throw new TypeError('Expected a Hevy workout with an ID and exercises')
  }
  const timestamp = raw.end_time ?? raw.start_time
  const at = typeof timestamp === 'string' && /T.*(Z|[+-]\d\d:\d\d)$/i.test(timestamp)
    ? Date.parse(timestamp) : NaN
  if (!Number.isFinite(at)) throw new TypeError('Expected a dated Hevy workout with a time zone')

  const sets: Record<string, number> = {}
  const setBreakdown: SetBreakdown = { loaded: 0, setsOnly: 0, warmups: 0, unmapped: 0, skipped: 0 }
  let legs = 0
  let other = 0
  for (const exercise of raw.exercises) {
    if (!record(exercise) || !Array.isArray(exercise.sets)) continue
    const id = exercise.exercise_template_id
    const template = typeof id === 'string' ? templates.get(id) : undefined
    const group = template && template.id === id ? groups.get(template.primary_muscle_group) : undefined
    for (const set of exercise.sets) {
      // Report an unresolved exercise only if its set would otherwise count.
      if (!record(set)) {
        setBreakdown.skipped++
        continue
      }
      if (set.type === 'warmup') {
        setBreakdown.warmups++
        continue
      }
      if (set.type !== 'normal' && set.type !== 'failure' && set.type !== 'dropset') {
        setBreakdown.skipped++
        continue
      }
      const reps = positive(set.reps) && Number.isSafeInteger(set.reps) ? set.reps : 0
      if (!reps && !positive(set.duration_seconds) && !positive(set.distance_meters) && !positive(set.custom_metric)) {
        setBreakdown.skipped++
        continue
      }
      if (!template || !group) {
        setBreakdown.unmapped++
        continue
      }
      sets[group] = (sets[group] ?? 0) + 1

      // Only explicit loads on rep-based lifts count. Assistance is never a load.
      const weighted = template.type === 'weight_reps' || template.type === 'bodyweight_reps'
      if (!weighted || !positive(set.weight_kg) || !reps) {
        setBreakdown.setsOnly++
        continue
      }
      const volume = set.weight_kg * reps
      if (!Number.isFinite(volume)) throw new TypeError('Invalid workout volume')
      setBreakdown.loaded++
      if (group === 'legs') legs += volume
      else other += volume
    }
  }
  if (!Number.isFinite(legs + other)) throw new TypeError('Invalid workout total')
  return { id: raw.id, at, legs, other, sets, setBreakdown }
}
