import assert from 'node:assert/strict'
import { test } from 'node:test'
import { simulate } from '../../src/game/engine.ts'
import { normalizeWorkout, type ExerciseTemplate } from './normalize.ts'

const templates = new Map<string, ExerciseTemplate>()
function template(id: string, primary_muscle_group: string, type = 'weight_reps') {
  templates.set(id, { id, primary_muscle_group, type })
}
template('squat', 'quadriceps')
template('press', 'chest')
template('pull', 'lats', 'bodyweight_reps')
template('assisted', 'upper_back', 'bodyweight_assisted_reps')
template('curl', 'biceps', 'reps_only')
template('plank', 'abdominals', 'duration')
template('unknown', 'unmapped')

const base = { id: 'demo', end_time: '2026-12-26T10:00:00+01:00', exercises: [] }
const lift = { type: 'normal', reps: 10, weight_kg: 12.5 }
const exercise = (exercise_template_id: string, ...sets: unknown[]) => ({ exercise_template_id, sets })

test('one primary muscle per working set and no private metadata', () => {
  const workout = normalizeWorkout({ ...base, title: 'Private', exercises: [
    { ...exercise('squat', lift, { ...lift, type: 'warmup' }), notes: 'Private', secondary_muscle_groups: ['lower_back'] },
    exercise('press', { ...lift, type: 'failure' }, { ...lift, type: 'dropset' }),
    exercise('pull', { ...lift, rpe: 7, notes: 'Private' }),
  ] }, templates)
  assert.deepEqual(workout, {
    id: 'demo', at: Date.UTC(2026, 11, 26, 9), legs: 125, other: 375,
    sets: { legs: 1, chest: 2, back: 1 },
    setBreakdown: { loaded: 4, setsOnly: 0, warmups: 1, unmapped: 0, skipped: 0 },
  })
})

test('unweighted, timed and assisted work counts for obstacles without travel', () => {
  const workout = normalizeWorkout({ ...base, exercises: [
    exercise('assisted', lift, { ...lift, weight_kg: -15 }),
    exercise('pull', { ...lift, weight_kg: null }),
    exercise('plank', { type: 'normal', duration_seconds: 30, reps: null }),
    exercise('curl', { type: 'normal', reps: 6 }),
  ] }, templates)
  assert.deepEqual(workout.sets, { back: 3, core: 1, arms: 1 })
  assert.equal(workout.legs + workout.other, 0)
  assert.deepEqual(workout.setBreakdown, { loaded: 0, setsOnly: 5, warmups: 0, unmapped: 0, skipped: 0 })
})

test('unknown templates, missing values, empty and malformed sets do not invent progress', () => {
  const workout = normalizeWorkout({ ...base, exercises: [
    null, {}, exercise('missing', lift), exercise('unknown', lift),
    exercise('squat', undefined, {}, { ...lift, reps: -1 }, { ...lift, reps: '5' }, { ...lift, type: 'unrecognized' }),
  ] }, templates)
  assert.deepEqual(workout.sets, {})
  assert.equal(workout.legs + workout.other, 0)
  assert.deepEqual(workout.setBreakdown, { loaded: 0, setsOnly: 0, warmups: 0, unmapped: 2, skipped: 5 })
})

test('warm-ups and incomplete sets stay separate from valid work with no matching template', () => {
  const catalog = new Map(templates)
  catalog.set('mismatch', { id: 'press', primary_muscle_group: 'chest', type: 'weight_reps' })
  const workout = normalizeWorkout({ ...base, exercises: [
    { sets: [lift, null, { type: 'warmup' }] },
    exercise('missing', { type: 'normal' }, { type: 'normal', distance_meters: 3 }, { ...lift, type: 'warmup' }),
    exercise('mismatch', lift),
    exercise('unknown', { type: 'failure', custom_metric: 10 }, { ...lift, type: 'unrecognized' }),
  ] }, catalog)
  assert.deepEqual(workout, {
    id: 'demo', at: Date.UTC(2026, 11, 26, 9), legs: 0, other: 0, sets: {},
    setBreakdown: { loaded: 0, setsOnly: 0, warmups: 2, unmapped: 4, skipped: 3 },
  })
})

test('each set belongs to one category and eligible sets agree with the muscle totals', () => {
  const catalog = new Map(templates)
  catalog.set('new-format', { id: 'new-format', type: 'unfamiliar', primary_muscle_group: 'chest' })
  const exercises = [
    exercise('squat', lift, { ...lift, type: 'warmup' }, { ...lift, reps: 0 }),
    exercise('press', lift, { type: 'normal', distance_meters: 10 }, { type: 'normal', custom_metric: 3 }),
    exercise('new-format', lift),
    exercise('assisted', lift),
    exercise('missing', lift),
  ]
  const { setBreakdown, sets, legs, other } = normalizeWorkout({ ...base, exercises }, catalog)
  assert.deepEqual(setBreakdown, { loaded: 2, setsOnly: 4, warmups: 1, unmapped: 1, skipped: 1 })
  assert.deepEqual(sets, { legs: 1, chest: 4, back: 1 })
  const total = (a: number, b: number) => a + b
  assert.equal(Object.values(setBreakdown).reduce(total, 0), exercises.flatMap(e => e.sets).length)
  assert.equal(setBreakdown.loaded + setBreakdown.setsOnly, Object.values(sets).reduce(total, 0))
  assert.equal(legs, 125)
  assert.equal(other, 125)
})

test('an empty workout has explicit zero counts even with no exercise catalog', () => {
  const workout = normalizeWorkout(base, new Map())
  assert.deepEqual(workout.setBreakdown, { loaded: 0, setsOnly: 0, warmups: 0, unmapped: 0, skipped: 0 })
})

test('reject malformed workouts and use a zoned start time when the end is absent', () => {
  for (const input of [null, {}, { ...base, id: '' }, { ...base, exercises: null },
    { ...base, end_time: '2026-12-01T12:00:00' }, { ...base, end_time: 'invalid' }]) {
    assert.throws(() => normalizeWorkout(input, templates), TypeError)
  }
  assert.equal(normalizeWorkout({ ...base, end_time: null, start_time: '1970-01-01T00:00:00Z' }, templates).at, 0)
})

test('re-importing an edited workout replaces the previous engine event', () => {
  const first = normalizeWorkout({ ...base, exercises: [exercise('press', lift)] }, templates)
  const edit = normalizeWorkout({ ...base, exercises: [exercise('squat', lift)] }, templates)
  const journey = simulate([first, edit], {})
  assert.equal(journey.km, 0)
  assert.equal(journey.legKg, 125)
})
