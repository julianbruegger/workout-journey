import assert from 'node:assert/strict'
import { test } from 'node:test'
import { workoutRide } from './workoutRide.ts'

const day = 86_400_000
const empty = { at: 0, legs: 0, other: 0 }
const start = { ...empty, other: 42_000 }
const lastPass = {
  at: 0, other: 2_232_000, legs: 463_200,
  sets: { back: 14, chest: 10, core: 8, arms: 12, shoulders: 9 },
}

test('tied workouts bank distance, release it at the climb and store fuel separately', () => {
  const history = [start, { ...empty, legs: 48_000 }, { ...empty, legs: 400 }]
  const [first, climb, fuel] = history.map((_, i) => workoutRide(history, i, { 65: 'wait' }, 'rail-bike')!)
  assert.equal(first.before.km, 0)
  assert.equal(first.earnedKm, 70)
  assert.equal(first.effect.travelKm, 65)
  assert.equal(first.effect.savedKm, 5)
  assert.equal(first.releasedKm, 0)
  assert.deepEqual(first.stations.map(s => s.name), ['Lucerne'])
  assert.deepEqual(climb.before, first.after)
  assert.equal(climb.before.blocked?.km, 65)
  assert.equal(climb.earnedKm, 0)
  assert.equal(climb.releasedKm, 5)
  assert.equal(climb.effect.travelKm, 5)
  assert.equal(climb.effect.ascent, 160)
  assert.equal(climb.after.km, 70)
  assert.deepEqual(climb.events.map(e => e.message), ['Cleared Hauenstein'])
  assert.deepEqual(fuel.before, climb.after)
  assert.equal(fuel.effect.travelKm, 0)
  assert.equal(fuel.effect.legKg, 400)
  assert.deepEqual(fuel.events, [])
  assert.deepEqual(fuel.stations, [])
})

test('a mixed workout spends only the net savings it needs and keeps tiny amounts on heavy trains', () => {
  const mixed = workoutRide([start, { ...empty, legs: 48_000, other: 6_000 }], 1, {65:'wait'}, 'rail-bike')!
  assert.equal(mixed.earnedKm, 10)
  assert.equal(mixed.effect.travelKm, 15)
  assert.equal(mixed.releasedKm, 5)
  const freight = workoutRide([
    { ...empty, other: 65 * 1_600_000 + .01 },
    { ...empty, legs: 128_000_000, other: 12_345.67 },
  ], 1, {65:'wait'}, 'freight')!
  assert.equal(freight.releasedKm, .01 / 1_600_000)
  assert.equal(freight.after.bankedKm, 0)
})

test('sets expire before a comeback and a set-only workout can clear a stop in place', () => {
  const history = [
    { at: 0, other: 144_000, legs: 48_000, sets: { back: 11 } },
    { ...empty, at: 14 * day, sets: { back: 1 } },
    { ...empty, at: 14 * day, sets: { back: 11 } },
  ]
  const comeback = workoutRide(history, 1, { 240: 'wait' }, 'rail-bike')!
  assert.equal(comeback.before.inactive, true)
  assert.equal(comeback.before.recentSets.back, 0)
  assert.equal(comeback.after.inactive, false)
  assert.equal(comeback.after.recentSets.back, 1)
  assert.equal(comeback.after.blocked?.km, 240)
  const clearance = workoutRide(history, 2, { 240: 'wait' }, 'rail-bike')!
  assert.equal(clearance.effect.travelKm, 0)
  assert.equal(clearance.after.blocked, null)
  assert.deepEqual(clearance.events.map(e => e.km), [240])
})

test('bypasses, climbs and stations reached on a deadline precede the workout at that instant', () => {
  for (const at of [day, 14 * day]) {
    const history = [{ at: 0, other: 360_000, legs: 102_000 }, { ...empty, at, other: 30_000 }]
    const ride = at === day
      ? workoutRide(history, 1, { 240: 'detour' }, 'rail-bike', { 240: at })!
      : workoutRide(history, 1, {}, 'rail-bike')!
    assert.equal(ride.before.km, 570)
    assert.equal(ride.before.detourTravelKm, 30)
    assert.deepEqual(ride.before.events.map(e => e.km), [65, 240, 520])
    assert.deepEqual(ride.events, [])
    assert.equal(ride.releasedKm, 0)
    assert.equal(ride.effect.travelKm, 50)
    assert.deepEqual(ride.stations.map(s => s.name), ['Kassel'])
  }
})

test('partial and final detour payments move the vehicle while keeping the same route marker', () => {
  const history = [start, { ...empty, at: day, other: 24_000 }]
  const first = workoutRide(history, 0, { 65: 'detour' }, 'rail-bike')!
  assert.equal(first.events[0].kind, 'detour')
  assert.equal(first.effect.detourKm, 5)
  const payment = workoutRide(history, 1, { 65: 'detour' }, 'rail-bike')!
  assert.equal(payment.before.detourKm, 40)
  assert.equal(payment.effect.travelKm, 40)
  assert.equal(payment.effect.detourKm, 40)
  assert.equal(payment.after.km, payment.before.km)
  assert.equal(payment.after.detour, null)
  assert.deepEqual(payment.stations, [])
})

test('the finishing ride excludes unused distance and later workouts at the same instant', () => {
  for (const [other, released] of [[0, 80], [18_000, 50], [60_000, 0]]) {
    const history = [lastPass, { ...empty, legs: 54_000, other }, start]
    const finish = workoutRide(history, 1, {}, 'rail-bike')!
    assert.equal(finish.before.bankedKm, 200)
    assert.equal(finish.after.arrivedAt, 0)
    assert.equal(finish.effect.travelKm, 80)
    assert.equal(finish.effect.savedKm, 0)
    assert.equal(finish.releasedKm, released)
    assert.deepEqual(finish.events.map(e => e.kind), ['cleared', 'arrival'])
    assert.deepEqual(finish.stations.map(s => s.name), ['Narvik'])
    assert.equal(workoutRide(history, 2, {}, 'rail-bike'), null)
  }
  const history = [lastPass, { ...start, at: day }]
  assert.equal(workoutRide(history, 1, { 3520: 'detour' }, 'rail-bike', { 3520: day }), null)
})

test('invalid indexes are distinct from a zero-volume session or a tiny freight movement', () => {
  const history = [empty, { ...empty, other: 0.01 }]
  for (const i of [-1, 0.5, 2, NaN, Infinity]) assert.equal(workoutRide(history, i, {}, 'freight'), null)
  assert.equal(workoutRide([], 0, {}, 'freight'), null)
  const zero = workoutRide(history, 0, {}, 'freight')!
  assert.equal(zero.effect.travelKm, 0)
  assert.equal(zero.after.workoutCount, 1)
  const tiny = workoutRide(history, 1, {}, 'freight')!
  assert.equal(tiny.earnedKm, 0.01 / 1_600_000)
  assert.equal(tiny.effect.travelKm, tiny.earnedKm)
})
