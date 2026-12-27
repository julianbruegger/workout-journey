import assert from 'node:assert/strict'
import { test } from 'node:test'
import { obstacles, simulate, type Vehicle, type Workout } from './engine.ts'

const day = 86_400_000
const first = { at: 0, other: 42_000, legs: 0 }
const legDay = { at: day, other: 0, legs: 48_000 }
const fullTrip = {
  at: 0, legs: 517_200, other: 2_160_000,
  sets: { back: 14, chest: 10, core: 8, arms: 12, shoulders: 9 },
}

test('empty trip and vehicle-specific rolling distances', () => {
  const start = simulate([], {})
  assert.equal(start.km, 0)
  assert.equal(start.inactive, false)
  assert.equal(start.next?.km, 65)
  assert.equal(start.arrivedAt, null)
  assert.equal(start.workoutCount, 0)
  assert.equal(start.detourTravelKm, 0)
  const expected: Record<Vehicle, number> = {
    'rail-bike': 10_000 / 600, handcar: 2.5, tram: 1 / 12, freight: 0.00625,
  }
  for (const [vehicle, km] of Object.entries(expected)) {
    assert.equal(simulate([{ ...first, other: 10_000 }], {}, vehicle as Vehicle).km, km)
  }
})

test('Hauenstein banks the surplus and spends leg fuel once', () => {
  const stop = simulate([first], {})
  assert.equal(stop.km, 65)
  assert.equal(stop.blocked?.km, 65)
  assert.equal(stop.bankedKm, 5)
  const cleared = simulate([first, legDay], { 65: 'wait' })
  assert.equal(cleared.km, 70)
  assert.equal(cleared.bankedKm, 0)
  assert.equal(cleared.legKg, 0)
  assert.equal(cleared.blocked, null)
  assert.equal(cleared.next?.km, 240)
})

test('a handcar needs 320 tonnes for the same climb', () => {
  const approach = { ...first, other: 260_000, legs: 319_999 }
  assert.equal(simulate([approach], {}, 'handcar').blocked?.km, 65)
  assert.equal(simulate([{ ...approach, legs: 320_000 }], {}, 'handcar').blocked, null)
})

test('a detour spends saved travel before the route resumes', () => {
  const stop = simulate([first], { 65: 'detour' })
  assert.equal(stop.km, 65)
  assert.equal(stop.bankedKm, 0)
  assert.equal(stop.detourKm, 40)
  assert.equal(stop.detourTravelKm, 5)
  assert.equal(stop.detour?.km, 65)
  const cleared = simulate([first, { ...legDay, other: 27_000 }], { 65: 'detour' })
  assert.equal(cleared.detourKm, 0)
  assert.equal(cleared.detourTravelKm, 45)
  assert.equal(cleared.km, 70)
  assert.equal(cleared.legKg, 48_000)
})

test('changing Wait to Detour spends the bank at the decision time between workouts', () => {
  const history = [first, { ...first, at: 16 * day }, { ...legDay, at: 22 * day }]
  const replay = (at: number) => simulate(history, { 65: 'detour' }, 'rail-bike', at, { 65: 20 * day })
  const waiting = replay(20 * day - 1)
  assert.equal(waiting.bankedKm, 75)
  assert.equal(waiting.autoDetourAt, null)
  assert.equal(waiting.blocked?.km, 65)
  assert.deepEqual(waiting.events, [])
  const detoured = replay(20 * day)
  assert.equal(detoured.km, 95)
  assert.equal(detoured.bankedKm, 0)
  assert.equal(detoured.events[0].kind, 'detour')
  assert.deepEqual(detoured.crossings.at(-1), { at: 20 * day, km: 95, liftedKg: 84_000, workoutCount: 2 })
  const later = replay(22 * day)
  assert.deepEqual(later.events, detoured.events)
  assert.equal(later.legKg, 48_000)
})

test('edited workouts can clear the climb before a dated detour or delay the encounter', () => {
  const replay = (history: Workout[]) => simulate(history, { 65: 'detour' }, 'rail-bike', 3 * day, { 65: 2 * day })
  const cleared = replay([first, legDay])
  assert.equal(cleared.events[0].kind, 'cleared')
  assert.equal(cleared.km, 70)
  assert.equal(cleared.legKg, 0)
  const delayed = replay([{ ...first, at: 3 * day }])
  assert.equal(delayed.events[0].at, 3 * day)
  assert.equal(delayed.detourKm, 40)
  const tied = replay([first, { ...legDay, at: 2 * day }])
  assert.equal(tied.detourKm, 40)
  assert.equal(tied.legKg, 48_000)
})

test('a dated detour expires old sets and starts the next unanswered timer from the crossing', () => {
  const history = [{ ...first, other: 600_000, sets: { back: 12 } }]
  const trip = simulate(history, { 65: 'detour' }, 'rail-bike', 34 * day, { 65: 20 * day })
  assert.deepEqual(trip.events.map(e => [e.kind, e.at]), [['detour', 20 * day], ['automatic', 34 * day]])
  assert.equal(trip.blocked?.km, 520)
  assert.equal(trip.blockedAt, 34 * day)
})

test('only unanswered prompts expire after 14 days and timeouts chain over gaps', () => {
  const longTrip = [{ ...first, other: 600_000 }]
  assert.equal(simulate(longTrip, {}, 'rail-bike', 14 * day - 1).blocked?.km, 65)
  assert.equal(simulate(longTrip, {}, 'rail-bike', 14 * day).blocked?.km, 240)
  assert.equal(simulate(longTrip, {}, 'rail-bike', 28 * day).blockedAt, 28 * day)
  assert.equal(simulate(longTrip, {}, 'rail-bike', 28 * day).blocked?.km, 520)
  assert.equal(simulate(longTrip, { 65: 'wait' }, 'rail-bike', 28 * day).blocked?.km, 65)
  const late = simulate([first, { ...legDay, at: 14 * day }], {})
  assert.equal(late.detourKm, 40)
  assert.equal(late.legKg, 48_000)
})

test('recent sets expire at 14 days and eligible sets remain available', () => {
  const back = { at: 0, other: 0, legs: 0, sets: { back: 12 } }
  const reach = { at: 14 * day, other: 144_000, legs: 48_000 }
  assert.equal(simulate([back, reach], {}).blocked?.km, 240)
  const pass = simulate([{ ...back, at: 1 }, reach], {})
  assert.equal(pass.blocked, null)
  assert.equal(pass.recentSets.back, 12)
  assert.equal(pass.next?.km, 520)
})

test('replay deduplicates by ID, applies edits and never mutates caller history', () => {
  const history: Workout[] = [legDay, { ...first, id: 'a', other: 1 }, { ...first, id: 'a' }]
  const original = structuredClone(history)
  assert.deepEqual(simulate(history, {}), simulate([first, legDay], {}))
  assert.deepEqual(history, original)
  assert.equal(simulate(history, {}, 'rail-bike', 0).km, 65)
})

test('the cow appears at eight days without erasing travel', () => {
  assert.equal(simulate([first], {}, 'rail-bike', 8 * day - 1).inactive, false)
  const paused = simulate([first], {}, 'rail-bike', 8 * day)
  assert.equal(paused.inactive, true)
  assert.equal(paused.bankedKm, 5)
})

test('one workout can clear every obstacle and reach Narvik', () => {
  assert.equal(obstacles.length, 16)
  const completed = simulate([fullTrip], {})
  assert.equal(completed.km, 3600)
  assert.equal(completed.next, null)
  assert.equal(completed.arrived, true)
  assert.equal(completed.arrivedAt, 0)
  assert.equal(completed.workoutCount, 1)
  assert.equal(completed.detourTravelKm, 0)
  assert.equal(completed.legKg, 0)
  assert.equal(completed.log.length, 17)
})

test('arrival freezes the journey at the finishing workout and leaves later training intact', () => {
  const finish = { ...fullTrip, legs: fullTrip.legs + 1, other: fullTrip.other + 600 }
  const history = [finish, first, legDay]
  const original = structuredClone(history)
  const trip = simulate(history, {}, 'rail-bike', 80 * day)
  assert.deepEqual(trip, simulate([finish], {}))
  assert.equal(trip.bankedKm, 1)
  assert.equal(trip.legKg, 1)
  assert.equal(trip.recentSets.back, 14)
  assert.equal(trip.workoutCount, 1)
  assert.equal(trip.totalKg, finish.legs + finish.other)
  assert.equal(trip.inactive, false)
  assert.deepEqual(history, original)
  // The input order is stable for two distinct sessions at the same instant.
  assert.equal(simulate([first, finish, legDay], {}).workoutCount, 2)
})

test('a saved final detour completes between sessions without expiring later sets or counting a tied workout', () => {
  const beforePass = { ...fullTrip, legs: 463_200, other: 2_232_000 }
  const finishAt = 10 * day
  const replay = (history: Workout[], now: number) =>
    simulate(history, { 3520: 'detour' }, 'rail-bike', now, { 3520: finishAt })
  const waiting = replay([beforePass], finishAt - 1)
  assert.equal(waiting.blocked?.km, 3520)
  assert.equal(waiting.arrivedAt, null)
  assert.equal(waiting.detourTravelKm, 0)
  assert.equal(waiting.inactive, true)
  const arrival = replay([beforePass], finishAt)
  assert.equal(arrival.arrivedAt, finishAt)
  assert.equal(arrival.detourTravelKm, 120)
  assert.equal(arrival.workoutCount, 1)
  assert.equal(arrival.recentSets.back, 14)
  assert.equal(arrival.inactive, false)
  assert.deepEqual(arrival.crossings.at(-1), { at: finishAt, km: 3600, liftedKg: 2_695_200, workoutCount: 1 })
  assert.deepEqual(replay([beforePass], 80 * day), arrival)
  for (const at of [finishAt, finishAt + day, 80 * day]) {
    assert.deepEqual(replay([beforePass, { ...legDay, at }], 80 * day), arrival)
  }
})

test('chained automatic detours finish at the last deadline and count all distance actually paid', () => {
  const extra = obstacles.reduce((km, obstacle) => km + obstacle.detour, 0)
  const departure = { ...first, other: (3600 + extra) * 600 }
  const deadline = obstacles.length * 14 * day
  const trip = simulate([departure, { ...legDay, at: deadline }], {}, 'rail-bike', deadline + 60 * day)
  assert.equal(trip.arrivedAt, deadline)
  assert.equal(trip.events.filter(e => e.kind === 'automatic').length, obstacles.length)
  assert.equal(trip.detourTravelKm, extra)
  assert.equal(trip.workoutCount, 1)
  assert.equal(trip.legKg, 0)
  assert.equal(trip.bankedKm, 0)
  assert.equal(trip.inactive, false)
})

test('crossings preserve volume and time before and after a climb',()=>{
  const trip=simulate([first,legDay],{65:'wait'})
  assert.deepEqual(trip.crossings,[
    {at:0,km:65,liftedKg:42000,workoutCount:1},
    {at:day,km:70,liftedKg:90000,workoutCount:2},
  ])
  assert.equal(trip.totalKg,90000)
  assert.equal(trip.events[0].at,day)
  assert.equal(trip.autoDetourAt,null)
  assert.equal(simulate([first],{}).autoDetourAt,14*day)
  assert.equal(simulate([first],{65:'wait'}).autoDetourAt,null)
  const late=simulate([first],{},'rail-bike',20*day)
  assert.equal(late.events[0].at,14*day)
  assert.equal(late.events[0].kind,'automatic')
})
