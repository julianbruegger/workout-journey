import assert from 'node:assert/strict'
import {test} from 'node:test'
import {simulate, type Workout} from './engine.ts'
import {jumpToDecision} from './replayJump.ts'
import {day, tour} from './timeline.ts'

const departure = {at: 0, other: 42_000, legs: 0}
const legs = {at: day, other: 0, legs: 48_000}
const longRide = {at: 0, other: 600_000, legs: 0, sets: {back: 12}}
const finish = {
  at: 0, other: 2_160_000, legs: 517_200,
  sets: {back: 14, chest: 10, core: 8, arms: 12, shoulders: 9},
}

test('pause when blocked, even if the next workout would clear the climb or trigger its bypass', () => {
  for (const at of [0, day, 14 * day, 80 * day]) {
    const workouts = [departure, {...legs, at}]
    assert.deepEqual(jumpToDecision(workouts, {}, 'rail-bike', 90 * day), {count: 1, at: 0})
    assert.deepEqual(simulate(workouts, {}, 'rail-bike', 90 * day, {}, 'next-decision'),
      simulate([departure], {}))
    assert.equal(simulate(workouts, {}, 'rail-bike', 90 * day).events[0].kind,
      at < 14 * day ? 'cleared' : 'automatic')
  }
})

test('saved waits run through later training, including a second obstacle in the same workout', () => {
  const workouts = [departure, {...legs, other: 180_000}]
  assert.deepEqual(jumpToDecision(workouts, {65: 'wait'}, 'rail-bike', 90 * day),
    {count: 2, at: day})
  assert.deepEqual(jumpToDecision(workouts, {65: 'wait', 240: 'wait'}, 'rail-bike', 90 * day),
    {count: 2, at: 90 * day})
  assert.deepEqual(jumpToDecision(workouts, {}, 'handcar', 90 * day), {count: 2, at: 90 * day})
})

test('a dated choice can reveal a new prompt during a break, even before a tied workout', () => {
  const choices = {65: 'detour'} as const
  const times = {65: 14 * day}
  for (const following of [[], [{...legs, at: 14 * day, sets: {back: 12}}], [{...legs, at: 100 * day}]]) {
    const workouts = [longRide, ...following]
    const {count, at} = jumpToDecision(workouts, choices, 'rail-bike', 101 * day, times)
    assert.deepEqual({count, at}, {count: 1, at: 14 * day})
    const frame = simulate(workouts.slice(0, count), choices, 'rail-bike', at, times)
    assert.equal(frame.blocked?.km, 240)
    assert.equal(frame.recentSets.back, 0)
    assert.equal(frame.inactive, true)
    assert.deepEqual(frame, simulate(workouts, choices, 'rail-bike', 101 * day, times, 'next-decision'))
  }
  assert.deepEqual(jumpToDecision([longRide], choices, 'rail-bike', day, times), {count: 1, at: day})
})

test('a saved crossing uses the engine rules for undated, chained and superseded detours', () => {
  const choices = {65: 'detour', 240: 'detour'} as const
  const times = {65: 16 * day, 240: 19 * day}
  assert.deepEqual(jumpToDecision([longRide], choices, 'rail-bike', 50 * day),
    {count: 1, at: 0})
  assert.deepEqual(jumpToDecision([longRide], choices, 'rail-bike', 50 * day, times),
    {count: 1, at: 19 * day})
  assert.deepEqual(jumpToDecision([longRide, legs], choices, 'rail-bike', 50 * day, times),
    {count: 2, at: day})
})

test('arrival uses the finishing instant and count, including arrivals between workouts', () => {
  assert.deepEqual(jumpToDecision([finish, departure, legs], {}, 'rail-bike', day), {count: 1, at: 0})
  const beforePass = {...finish, legs: 463_200, other: 2_232_000}
  assert.deepEqual(jumpToDecision([beforePass, legs], {3520: 'detour'}, 'rail-bike', 15 * day, {3520: day}),
    {count: 1, at: day})
})

test('jump respects the source clock, empty history and long journeys without prompts', () => {
  assert.deepEqual(jumpToDecision([], {}, 'rail-bike', day), {count: 0, at: day})
  const workouts: Workout[] = Array.from({length: 10_000}, (_, at) => ({at, legs: 100, other: 200}))
  assert.deepEqual(jumpToDecision(workouts, {}, 'freight', 8_200), {count: 8_201, at: 8_200})
  assert.deepEqual(jumpToDecision(workouts, {}, 'freight', 10 * day), {count: 10_000, at: 10 * day})
})

test('successive decisions follow the sample trip without skipping a prompt or changing its source', () => {
  const original = structuredClone(tour)
  const choices: Record<number, 'wait' | 'detour'> = {}
  const times: Record<number, number> = {}
  const end = tour.at(-1)!.at
  for (const [expectedKm, expectedCount] of [[65, 1], [240, 5], [680, 13], [2980, 52], [3600, 64]]) {
    const {at, count} = jumpToDecision(tour, choices, 'rail-bike', end, times)
    const trip = simulate(tour.slice(0, count), choices, 'rail-bike', at, times)
    assert.equal(count, expectedCount)
    assert.equal(trip.km, expectedKm)
    if (expectedKm === 3600) {
      assert.equal(trip.arrived, true)
      assert.equal(count, trip.workoutCount)
      assert.equal(at, trip.arrivedAt)
      assert.deepEqual(trip, simulate(tour, choices, 'rail-bike', end, times))
      break
    }
    assert.ok(trip.blocked)
    assert.equal(at, trip.blockedAt)
    assert.ok(trip.autoDetourAt !== null)
    const km = trip.blocked.km
    choices[km] = km === 65 ? 'wait' : 'detour'
    if (choices[km] === 'detour') times[km] = at
  }
  assert.deepEqual(tour, original)
})
