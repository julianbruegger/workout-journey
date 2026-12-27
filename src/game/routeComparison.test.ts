import assert from 'node:assert/strict'
import { test } from 'node:test'
import { masses, obstacles, routeKm, simulate, type Vehicle } from './engine.ts'
import { bestSwitch, compareProgress, routeComparison } from './routeComparison.ts'
import { tour } from './timeline.ts'

const day = 86_400_000
const start = { at: 0, legs: 0, other: 42_000 }
const legs = { at: day, legs: 48_000, other: 0 }
const lastPass = {
  at: 0, other: 2_160_000, legs: 463_200,
  sets: { back: 14, chest: 10, core: 8, arms: 12, shoulders: 9 },
}

const tourChoices = Object.freeze({65: 'wait', 240: 'detour', 680: 'detour', 2980: 'detour'} as const)

test('one switch at Dransfeld beats both the arrival and the next-best position en route', async () => {
  for (const count of [18, 63, 64, 82]) {
    const history = tour.slice(0, count)
    const now = history.at(-1)!.at
    const trip = simulate(history, tourChoices)
    const tried: number[] = []
    const compare = (km: number) => {
      tried.push(km)
      return routeComparison(history, tourChoices, 'rail-bike', now, {}, trip, km)!
    }
    const km = await bestSwitch(trip, compare, new AbortController().signal)
    assert.deepEqual(tried, trip.stops.map(s => s.km).reverse())
    assert.equal(km, 680)
    const {other, alternate} = compare(km)
    assert.equal(other, 'wait')
    if (count === 18) {
      assert.equal(trip.km, 950)
      assert.equal(alternate.km, 1000)
    } else {
      assert.equal(alternate.workoutCount, 63)
      assert.equal(alternate.arrivedAt, 257 * day)
      assert.equal(trip.arrivedAt, count === 63 ? null : 261 * day)
    }
    assert.deepEqual(trip, simulate(history, tourChoices))
  }
})

test('checking past stops keeps the original when a switch is tied or worse', async () => {
  const history = tour.slice(0, 5)
  const trip = simulate(history, tourChoices)
  assert.equal(trip.stops.length, 2)
  const compare = (km: number) => routeComparison(history, tourChoices, 'rail-bike', history[4].at, {}, trip, km)!
  assert.equal(compareProgress(compare(240).alternate, trip), 0)
  assert.ok(compareProgress(compare(65).alternate, trip) < 0)
  assert.equal(await bestSwitch(trip, compare, new AbortController().signal), null)
})

test('arrival ranks by workouts, then time, and an equal improvement prefers the later stop', async () => {
  const trip = simulate(tour, tourChoices)
  const compare = (km: number) => routeComparison(tour, tourChoices, 'rail-bike', tour.at(-1)!.at, {}, trip, km)!
  const earlier = {...trip, arrivedAt: trip.arrivedAt! - 1000}
  assert.ok(compareProgress(earlier, trip) > 0)
  assert.equal(compareProgress(earlier, earlier), 0)
  assert.ok(compareProgress({...trip, workoutCount: 63}, earlier) > 0)
  assert.equal(await bestSwitch(trip, km => ({...compare(km), alternate: earlier}),
    new AbortController().signal), trip.stops.at(-1)!.km)
})

test('closing a comparison interrupts further scans', async () => {
  const trip = simulate(tour, tourChoices)
  const controller = new AbortController()
  let calls = 0
  const result = await bestSwitch(trip, km => {
    calls++
    controller.abort()
    return routeComparison(tour, tourChoices, 'rail-bike', tour.at(-1)!.at, {}, trip, km)!
  }, controller.signal)
  assert.equal(calls, 1)
  assert.equal(result, null)
})

test('only a shortfall creates a stop, even when a stale choice exists', () => {
  const workouts = [{ ...start, legs: 48_000 }]
  const choices = { 65: 'detour' } as const
  const trip = simulate(workouts, choices)
  assert.equal(trip.events[0].kind, 'cleared')
  assert.deepEqual(trip.stops, [])
  for (const km of [65, 240, 0, 17.5, NaN]) {
    assert.equal(routeComparison(workouts, choices, 'rail-bike', 0, {}, trip, km), null)
  }
})

test('pending and explicit waits both compare with immediate partial detour payment', () => {
  const workouts = [start, { at: day, legs: 50, other: 600 }]
  for (const action of ['pending', 'wait'] as const) {
    const choices: Record<number, 'wait'> = action === 'wait' ? { 65: 'wait' } : {}
    const trip = simulate(workouts, choices)
    const result = routeComparison(workouts, choices, 'rail-bike', day, {}, trip, 65)!
    assert.equal(result.stop.name, 'Hauenstein')
    assert.equal(result.at, 0)
    assert.deepEqual(trip.stops, [{ km: 65, at: 0 }])
    assert.equal(result.actual, trip)
    assert.equal(result.action, action)
    assert.equal(result.other, 'detour')
    assert.equal(trip.bankedKm, 6)
    assert.equal(result.alternate.bankedKm, 0)
    assert.equal(result.alternate.detourTravelKm, 6)
    assert.equal(result.alternate.detourKm, 39)
    assert.equal(result.alternate.km, trip.km)
  }
})

test('a scheduled detour can still be pending or cleared first, and the alternative starts immediately', () => {
  const workouts = [start, legs]
  const choices = Object.freeze({ 65: 'detour' as const })
  const times = Object.freeze({ 65: 2 * day })
  for (const now of [0, 3 * day]) {
    const trip = simulate(workouts, choices, 'rail-bike', now, times)
    const result = routeComparison(workouts, choices, 'rail-bike', now, times, trip, 65)!
    assert.equal(result.action, now === 0 ? 'pending' : 'wait')
    assert.equal(trip.km, now === 0 ? 65 : 70)
    assert.equal(result.alternate.events[0].at, 0)
    assert.equal(result.alternate.detourKm, 40)
    assert.equal(result.alternate.legKg, now === 0 ? 0 : 48_000)
    assert.deepEqual(trip, simulate(workouts, choices, 'rail-bike', now, times))
  }
})

test('a dated detour runs before a tied leg workout while waiting lets the workout clear the climb', () => {
  const workouts = [start, legs]
  const choices = { 65: 'detour' } as const
  const times = { 65: day }
  const trip = simulate(workouts, choices, 'rail-bike', day, times)
  const result = routeComparison(workouts, choices, 'rail-bike', day, times, trip, 65)!
  assert.equal(result.action, 'detour')
  assert.equal(result.other, 'wait')
  assert.equal(result.at, 0)
  assert.equal(trip.events[0].at, day)
  assert.equal(trip.detourKm, 40)
  assert.equal(trip.legKg, 48_000)
  assert.equal(result.alternate.km, 70)
  assert.equal(result.alternate.legKg, 0)
})

test('only one choice changes, preserving later dates when the train reaches the next obstacle earlier', () => {
  const workouts = [{ ...start, other: 198_000 }, legs]
  const choices = { 65: 'wait', 240: 'detour' } as const
  const times = { 240: 5 * day }
  const trip = simulate(workouts, choices, 'rail-bike', 6 * day, times)
  const alternate = routeComparison(workouts, choices, 'rail-bike', 6 * day, times, trip, 65)!.alternate
  assert.equal(trip.stops[1].at, day)
  assert.equal(alternate.stops[1].at, 0)
  assert.deepEqual(alternate.events[1], trip.events[1])
  assert.equal(trip.km, 300)
  assert.equal(alternate.km, 255)
  const other = routeComparison(workouts, choices, 'rail-bike', 6 * day, times, trip, 240)!.alternate
  assert.deepEqual(other.events[0], trip.events[0])
  assert.equal(other.blocked?.km, 240)
  assert.equal(other.bankedKm, 90)
})

test('automatic detours, expiring sets and stops reached between workouts use the original clock', () => {
  const workouts = [
    { at: 0, legs: 48_000, other: 360_000, sets: { back: 11 } },
    { at: 14 * day, legs: 54_000, other: 0, sets: { back: 1 } },
    { at: 14 * day, legs: 0, other: 0, sets: { back: 11 } },
  ]
  const trip = simulate(workouts, {})
  assert.deepEqual(trip.stops, [{ km: 240, at: 0 }, { km: 520, at: 14 * day }])
  const result = routeComparison(workouts, {}, 'rail-bike', 14 * day, {}, trip, 240)!
  assert.equal(result.action, 'automatic')
  assert.equal(result.other, 'wait')
  assert.equal(trip.km, 570)
  assert.equal(result.alternate.workoutEffects[1].km, 240)
  assert.deepEqual(result.alternate.stops, [{ km: 240, at: 0 }])
  assert.equal(result.alternate.km, 600)
})

test('the comparison ends at the actual arrival, excluding later sessions even at the same instant', () => {
  const workouts = [lastPass, { at: 0, legs: 54_000, other: 0 }, start]
  const trip = simulate(workouts, {})
  assert.equal(trip.arrivedAt, 0)
  const { alternate } = routeComparison(workouts, {}, 'rail-bike', 50 * day, {}, trip, 3520)!
  assert.equal(alternate.workoutCount, 2)
  assert.equal(alternate.inactive, false)
  assert.equal(alternate.detourKm, 40)
  assert.equal(alternate.arrived, false)
})

test('arrival by a scheduled detour excludes the workout exactly at the detour deadline', () => {
  const workouts = [{ ...lastPass, other: 2_232_000 }, { ...legs, legs: 54_000 }]
  const choices = { 3520: 'detour' } as const
  const times = { 3520: day }
  const trip = simulate(workouts, choices, 'rail-bike', day, times)
  assert.equal(trip.arrivedAt, day)
  const { alternate } = routeComparison(workouts, choices, 'rail-bike', day, times, trip, 3520)!
  assert.equal(alternate.workoutCount, 1)
  assert.equal(alternate.blocked?.km, 3520)
  assert.equal(alternate.bankedKm, 200)
})

test('both routes can reach Narvik, with the alternate route arriving a workout earlier', () => {
  const workouts = [{ ...lastPass, other: 2_232_000 }, { ...legs, legs: 54_000 }]
  const trip = simulate(workouts, {})
  const { alternate } = routeComparison(workouts, {}, 'rail-bike', day, {}, trip, 3520)!
  assert.equal(trip.arrivedAt, day)
  assert.equal(trip.workoutCount, 2)
  assert.equal(alternate.arrivedAt, 0)
  assert.equal(alternate.workoutCount, 1)
  assert.equal(alternate.km, trip.km)
  assert.equal(alternate.detourTravelKm, 120)
})

test('all 16 immediate detours are selectable on every vehicle, even within one workout', () => {
  const choices = Object.fromEntries(obstacles.map(o => [o.km, 'detour' as const]))
  const travel = routeKm + obstacles.reduce((sum, o) => sum + o.detour, 0)
  for (const vehicle of Object.keys(masses) as Vehicle[]) {
    const workouts = [{ at: 0, legs: 0, other: travel * 4 * masses[vehicle] }]
    const trip = simulate(workouts, choices, vehicle)
    assert.equal(trip.arrived, true)
    assert.deepEqual(trip.stops, obstacles.map(o => ({ km: o.km, at: 0 })))
    for (const [index, stop] of obstacles.entries()) {
      const { alternate } = routeComparison(workouts, choices, vehicle, 0, {}, trip, stop.km)!
      assert.equal(alternate.km, stop.km)
      assert.equal(alternate.blocked?.km, stop.km)
      assert.deepEqual(alternate.events, trip.events.slice(0, index))
    }
  }
})
