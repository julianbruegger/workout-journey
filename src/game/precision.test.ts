import assert from 'node:assert/strict'
import {test} from 'node:test'
import {masses, obstacles, simulate, type Vehicle, type Workout} from './engine.ts'
import {combineExercises} from './experiment.ts'
import {journeyView} from './journeyView.ts'
import {obstacleInfo} from './obstacleInfo.ts'

const day = 86_400_000
const first = {at: 0, other: 42_000, legs: 0}

test('two decimal workouts pay the exact Hauenstein balance in either order', () => {
  const payments = [
    {kg: '179.85', reps: '11', sets: '8'},
    {kg: '145.95', reps: '7', sets: '8'},
  ].map(row => combineExercises([{...row, muscle: 'chest'}])!)
  assert.deepEqual(payments.map(w => w.other), [15_826.8, 8_173.2])
  for (const [a, b] of [payments, payments.toReversed()]) {
    const history = [first, {...a, at: day}, {...b, at: 2 * day}]
    const trip = simulate(history, {65: 'detour'})
    assert.equal(trip.detour, null)
    assert.equal(trip.detourKm, 0)
    assert.equal(trip.detourTravelKm, 45)
    assert.equal(trip.km, 65)
    assert.equal(trip.bankedKm, 0)
    assert.equal(trip.next?.km, 240)
    assert.equal(trip.workoutEffects.at(-1)?.detourKm, b.other / 600)
  }
})

test('repeated decimal volumes reach exact signal, climb and automatic detour boundaries', () => {
  const series = (count: number, other: number, legs: number) =>
    Array.from({length: count}, (_, i) => ({at: 14 * day + i, other, legs}))
  const signal = simulate(series(1250, 31.2, 0), {})
  assert.equal(signal.blocked?.km, 65)
  assert.equal(signal.bankedKm, 0)
  const climb = simulate([first, ...series(1875, 0, 25.6)], {65: 'wait'})
  assert.equal(climb.legKg, 0)
  assert.equal(climb.km, 70)
  const bypass = simulate([first, ...series(1875, 12.8, 0)], {})
  assert.equal(bypass.events[0].kind, 'automatic')
  assert.equal(bypass.detourKm, 0)
  assert.equal(bypass.detourTravelKm, 45)
  assert.equal(bypass.km, 65)
})

test('genuine sub-gram differences survive a detour, a climb and an open section', () => {
  const margin = 0.000001
  const payment = (other: number) => simulate([first, {at: day, other, legs: 0}], {65: 'detour'})
  const short = payment(24_000 - margin)
  assert.equal(short.detour?.km, 65)
  assert.ok(Math.abs(short.detourKm * 600 - margin) < 1e-10)
  assert.ok(payment(24_000 + margin).km > 65)
  const climb = simulate([{...first, legs: 48_000 - margin}], {})
  assert.equal(climb.blocked?.km, 65)
  assert.ok(climb.legKg < 48_000)
  assert.equal(simulate([{...first, other: margin}], {}, 'freight').km, margin / 1_600_000)
})

test('every manual and automatic bypass preserves a hundredth of a kg on either side of rejoining', () => {
  for (const vehicle of Object.keys(masses) as Vehicle[]) {
    const mass = masses[vehicle]
    const kgPerKm = 4 * mass
    // Supply just enough fuel and working sets for the preceding stops.
    const sets: Record<string, number> = {}
    let climbed = 0
    for (const [index, stop] of obstacles.entries()) {
      const arrival = {at: 0, legs: 2 * mass * climbed, other: (stop.km + 5) * kgPerKm, sets}
      for (const manual of [true, false]) {
        const deadline = (manual ? 3 : 14) * day
        const run = (time: number, payments: Workout[] = []) => simulate([arrival, ...payments],
          manual ? {[stop.km]: 'detour'} : {}, vehicle, time, manual ? {[stop.km]: deadline} : {})
        const waiting = run(deadline - 1)
        assert.equal(waiting.blocked?.km, stop.km)
        assert.equal(waiting.bankedKm, 5)
        const bypass = run(deadline)
        assert.equal(bypass.detour?.km, stop.km)
        assert.equal(bypass.detourKm, stop.detour - 5)
        assert.equal(bypass.detourTravelKm, 5)
        assert.equal(journeyView(bypass).grade, 0)
        const owed = (stop.detour - 5) * kgPerKm * 100
        const part = Math.floor(owed * 43 / 100) + 23
        for (const delta of [-1, 0, 1]) {
          const trip = run(deadline + 2 * day, [
            {at: deadline + day, other: part / 100, legs: 0},
            {at: deadline + 2 * day, other: (owed - part + delta) / 100, legs: 0},
          ])
          const scenario = JSON.stringify({vehicle, km: stop.km, manual, delta})
          assert.equal(obstacleInfo(trip, vehicle, stop, false).state, delta < 0 ? 'detour' : 'bypassed', scenario)
          assert.ok(Math.abs(trip.km - (stop.km + Math.max(0, delta) / 100 / kgPerKm)) < 1e-10, scenario)
          assert.ok(Math.abs(trip.detourKm - Math.max(0, -delta) / 100 / kgPerKm) < 1e-10, scenario)
          assert.equal(journeyView(trip).totalAscent, climbed, scenario)
          assert.equal(trip.next?.km, obstacles[index + 1]?.km, scenario)
        }
      }
      if (stop.muscle) sets[stop.muscle] = Math.max(sets[stop.muscle] ?? 0, stop.sets!)
      climbed += stop.climb ?? 0
    }
  }
})
