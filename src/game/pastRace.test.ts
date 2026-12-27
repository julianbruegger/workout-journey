import assert from 'node:assert/strict'
import { test } from 'node:test'
import { masses, rollingKgPerKm, routeKm, simulate, type Vehicle, type Workout } from './engine.ts'
import { pastDuration, pastKm, pastMonths, pastRace, samplePastRace, type PastRace } from './pastRace.ts'
import { day } from './timeline.ts'
import { workoutRide } from './workoutRide.ts'

const noon = (n: number) => (n - .5) * day
const now = noon(56)
const workout = (at: number, other = 600, legs = 0) => ({at, other, legs})
const paired = (earlier: Workout[], current: Workout[], vehicle: Vehicle = 'rail-bike') =>
  pastRace([...earlier, ...current.map(w => ({...w, at: w.at + 28 * day}))], vehicle, now, false)
const finish = {
  at: 0, other: 2160000, legs: 517200,
  sets: {back: 14, chest: 10, core: 8, arms: 12, shoulders: 9},
}

// Check the seek table against independent engine runs from Pilatus, including
// the quiet lane when only its opponent has an event at this instant.
function checkFrames(race: PastRace) {
  for (const key of ['current', 'earlier'] as const) {
    const lane = race[key]
    assert.deepEqual(lane.trip, simulate(lane.workouts, {}, race.vehicle, lane.end))
    for (const frame of race.frames.slice(1)) {
      const at = Math.min(lane.end, lane.start + frame.elapsedMs)
      const trip = simulate(lane.workouts, {}, race.vehicle, at)
      assert.equal(frame[key].km, trip.km)
      assert.equal(frame[key].savedKm, trip.arrived ? 0 : trip.bankedKm)
      assert.ok(Math.abs(frame[key].detourKm - trip.detourTravelKm) < 1e-10)
      assert.ok(Math.abs(frame[key].remainingKm - trip.detourKm) < 1e-10)
      assert.ok(frame.caption.length)
    }
  }
}

test('the 117 t sample changes lead and explains the 45 km gap at the automatic departure', () => {
  const race = samplePastRace()
  assert.equal(race.sample, true)
  assert.equal(race.available, true)
  assert.equal(race.current.totalKg, 117000)
  assert.equal(race.earlier.totalKg, 117000)
  assert.equal(race.winner, 'current')
  assert.equal(race.gapKm, 45)
  assert.equal(race.gapMs, null)
  assert.deepEqual(race.frames.slice(1).map(f => [f.day, f.current.km, f.earlier.km, f.earlier.detourKm]), [
    [1, 60, 65, 0], [2, 65, 65, 0], [3, 70, 65, 0], [15, 70, 65, 5],
    [16, 70, 65, 5], [20, 115, 70, 45], [28, 115, 70, 45],
  ])
  const fork = race.frames[race.whyIndex!]
  assert.equal(fork.day, 15)
  assert.equal(fork.earlier.remainingKm, 40)
  assert.match(fork.caption, /5 km spent, 40 km left/)
  assert.match(race.explanation, /115 km.*45 km.*Hauenstein/)
  const ride = workoutRide(race.current.workouts, 2, {}, race.vehicle)!
  assert.equal(ride.before.bankedKm, 5)
  assert.equal(ride.effect.ascent, 160)
  assert.equal(ride.earnedKm, 0)
  assert.equal(ride.releasedKm, 5)
  checkFrames(race)
})

test('all four vehicles use the same rules on both tracks, including saved travel and decimal bypass payments', () => {
  for (const vehicle of Object.keys(masses) as Vehicle[]) {
    const rate = rollingKgPerKm(vehicle)
    const initial = workout(noon(1), 70 * rate)
    const race = paired(
      [initial, workout(noon(16), 15826.8), workout(noon(17), 40 * rate - 15826.8), workout(noon(19), rate)],
      [initial, workout(noon(2), 0, 320 * masses[vehicle])], vehicle)
    assert.equal(race.current.trip.km, 70)
    assert.equal(race.earlier.trip.km, 66)
    assert.equal(race.earlier.trip.detourTravelKm, 45)
    assert.equal(race.gapKm, 4)
    assert.doesNotMatch(race.explanation, /bypass/)
    checkFrames(race)
  }
})

test('deadlines precede tied workouts even when each rider takes a different bypass', () => {
  const first = {...workout(0, 360000, 48000), sets: {back: 12}}
  const later = {...workout(14 * day, 0, 54000), sets: {back: 1}}
  const final = {...workout(14 * day, 0), sets: {back: 11}}
  const race = paired([first, later, final], [{...first, sets: {back: 11}}, later, final])
  // Earlier reaches the ridge on day one. The 54 t workout lands just as
  // the 60 km bypass opens. Current spends only 30 km bypassing the fir.
  assert.equal(race.earlier.trip.km, 540)
  assert.equal(race.earlier.trip.detourTravelKm, 60)
  assert.equal(race.current.trip.km, 570)
  assert.equal(race.current.trip.events[1].kind, 'automatic')
  assert.equal(race.current.trip.workoutCount, 3)
  assert.equal(race.current.trip.workoutEffects[0].km, 240)
  assert.equal(race.current.trip.workoutEffects[1].km, 570)
  assert.equal(race.frames.filter(f => f.elapsedMs === 14 * day).length, 1)
  assert.equal(race.winner, 'current')
  assert.doesNotMatch(race.explanation, /bypass/)
  checkFrames(race)
})

test('set counts expire even when a deadline spends savings between sessions', () => {
  const initial = {...workout(noon(1), 300 * 600), sets: {back: 12}}
  const race = paired([initial], [initial, {...workout(noon(14), 0), sets: {back: 12}}])
  const fork = race.frames.find(f => f.day === 15)!
  assert.equal(fork.earlier.km, 240)
  assert.equal(fork.earlier.savedKm, 15)
  assert.equal(fork.current.km, 255)
  assert.equal(race.earlier.trip.blocked?.muscle, 'back')
  checkFrames(race)
})

test('stationary workouts still race, empty periods offer the sample, and ties ignore leftover fuel and banks', () => {
  const stationary = paired([workout(0, 0, 1)], [workout(noon(2), 0, 48000)])
  assert.equal(stationary.available, true)
  assert.equal(stationary.winner, 'tie')
  assert.equal(stationary.whyIndex, null)
  assert.equal(stationary.current.trip.legKg, 48000)
  assert.equal(paired([workout(noon(20), 42000)], [workout(noon(20), 39000)]).winner, 'tie')
  const empty = paired([workout(0)], [])
  assert.equal(empty.available, false)
  assert.match(empty.explanation, /sample/)
  checkFrames(stationary)
})

test('arrival is timed from the start of each period, ignoring workout count and preserving millisecond ties', () => {
  const race = paired([{...finish, at: day + 1}], [workout(0, 0, 10), {...finish, at: day}])
  assert.equal(race.winner, 'current')
  assert.equal(race.gapKm, 0)
  assert.equal(race.gapMs, 1)
  assert.equal(race.frames[race.whyIndex!].elapsedMs, day)
  assert.match(race.explanation, /1 ms sooner/)
  assert.equal(pastDuration(day + 3661001), '1 d 1 h 1 m 1 s 1 ms')
  const tie = paired([finish], [finish])
  assert.equal(tie.winner, 'tie')
  assert.equal(tie.gapMs, 0)
  assert.equal(tie.current.arrivalMs, 0)
  assert.equal(tie.whyIndex, null)
  checkFrames(race)
  checkFrames(tie)
})

test('arrival by timed detour stops the race but later lifting still counts in the period', () => {
  const atPass = {...finish, other: 2232000, legs: 463200}
  const race = paired([atPass, workout(14 * day, 1000), workout(15 * day, 500)], [workout(0)])
  assert.equal(race.earlier.trip.km, routeKm)
  assert.equal(race.earlier.arrivalMs, 14 * day)
  assert.equal(race.earlier.trip.workoutCount, 1)
  assert.equal(race.earlier.totalKg, race.earlier.trip.totalKg + 1500)
  assert.equal(race.frames[race.whyIndex!].day, 15)
  assert.equal(race.frames[race.whyIndex!].earlier.detourKm, 120)
  assert.equal(race.winner, 'earlier')
  checkFrames(race)
})

test('a genuine tiny gap is not a tie, even on the heaviest vehicle', () => {
  const race = paired([workout(0, 32000000)], [workout(0, 32000000.01)], 'freight')
  assert.equal(race.winner, 'current')
  assert.notEqual(pastKm(race.current.trip.km, race.gapKm), pastKm(race.earlier.trip.km, race.gapKm))
  assert.match(pastKm(race.gapKm), /µm/)
  assert.equal(pastKm(0), '0 m')
})

test('snapshot deduplicates before cutting, ignores future edits and isolates training after a saved arrival', () => {
  const changed = {...workout(28 * day, 600), id: 'changed', sets: {back: 1}}
  const history = [
    {...finish, at: -day}, {...workout(noon(1), 90000), id: changed.id}, workout(noon(1)),
    workout(noon(28)), workout(noon(28) + 1), changed, workout(now), workout(now + 1),
  ]
  const race = pastRace(history, 'rail-bike', now, false)
  assert.deepEqual(race.current.workouts.map(w => w.at), [28 * day, now])
  assert.deepEqual(race.earlier.workouts.map(w => w.at), [noon(1), noon(28)])
  assert.equal(race.current.workouts[0].id, undefined)
  changed.sets.back = 12
  changed.other = 99999
  assert.deepEqual(race.current.workouts[0].sets, {back: 1})
  assert.equal(race.current.workouts[0].other, 600)
  checkFrames(race)
})

test('28 local days keep matched partial cutoffs through both daylight saving changes', t => {
  const previous = process.env.TZ
  process.env.TZ = 'America/New_York'
  t.after(() => { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous })
  for (const [month, shift] of [[2, -1], [10, 1]]) {
    const start = new Date(2024, month, 1).getTime()
    const end = new Date(2024, month, 28, 13, 5).getTime()
    const earlierEnd = new Date(2024, month, 0, 13, 5).getTime()
    const race = pastRace([workout(start, 42000), workout(end), workout(end + 1),
      workout(earlierEnd), workout(earlierEnd + 1)], 'rail-bike', end)
    assert.equal(race.current.start, start)
    assert.equal(race.current.end, end)
    assert.equal(race.earlier.end, earlierEnd)
    assert.equal(race.current.partial, true)
    assert.equal(race.earlier.partial, true)
    assert.equal(race.earlier.workouts.length, 1)
    assert.equal(race.current.workouts.length, 2)
    assert.equal(end - start - (earlierEnd - race.earlier.start), shift * 3600000)
    assert.equal(race.current.trip.events[0].at, start + 14 * day)
    assert.equal(race.frames.find(f => f.elapsedMs === 14 * day)!.day, shift === -1 ? 15 : 14)
    checkFrames(race)
  }
})

test('YTD uses equal elapsed time over leap years and caps the longer year before the shorter one rolls over', t => {
  const previous = process.env.TZ
  process.env.TZ = 'UTC'
  t.after(() => { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous })
  const end = Date.UTC(2024, 1, 29, 12)
  const earlierEnd = Date.UTC(2023, 2, 1, 12)
  const race = pastRace([workout(end), workout(earlierEnd), workout(earlierEnd + 1)], 'tram', end, true, 'year')
  assert.equal(race.days, 60)
  assert.equal(race.earlier.end, earlierEnd)
  assert.equal(race.earlier.workouts.length, 1)
  assert.equal(race.current.partial, true)
  assert.equal(race.current.end - race.current.start, race.earlier.end - race.earlier.start)
  const capped = pastRace([], 'tram', Date.UTC(2024, 11, 31, 18), true, 'year')
  assert.equal(capped.current.end, Date.UTC(2024, 11, 31) - 1)
  assert.equal(capped.earlier.end, Date.UTC(2024, 0, 1) - 1)
  assert.equal(capped.current.partial, false)
  checkFrames(race)
})

test('month selection compares equal spans and ranks volume through the shortest shared prefix', () => {
  const jan = new Date(2024, 0, 1).getTime()
  const feb = new Date(2024, 1, 1).getTime()
  const mar = new Date(2024, 2, 1).getTime()
  const end = mar + day / 2
  const history = [workout(jan, 1000), workout(jan + 30 * day, 9000), workout(feb + day / 2, 0, 1500),
    workout(mar, 100), workout(end + 1, 10000)]
  const months = pastMonths(history, end)
  assert.deepEqual(months.map(m => [m.value, m.strongest]), [['2024-03', false], ['2024-02', true], ['2024-01', false]])
  const compare = (current: string, earlier: string) => pastRace(history, 'handcar', end, true, {current, earlier})
  const full = compare('2024-02', '2024-01')
  assert.equal(full.days, 29)
  assert.equal(full.earlier.totalKg, 1000)
  assert.equal(full.current.end - full.current.start, full.earlier.end - full.earlier.start)
  assert.equal(full.current.partial, false)
  const partial = compare('2024-01', '2024-03')
  assert.equal(partial.current.start, mar)
  assert.equal(partial.earlier.end, jan + day / 2)
  assert.equal(partial.days, 1)
  assert.equal(partial.current.partial, true)
  checkFrames(full)
  checkFrames(partial)
})

test('10,000 imported sessions retain every elapsed checkpoint and reopening picks up later imports', () => {
  const history = Array.from({length: 10000}, (_, i) => workout(i < 5000 ? i : 28 * day + i, 1))
  const first = pastRace(history, 'tram', now, false)
  history.push(workout(now))
  const second = pastRace(history, 'tram', now, false)
  assert.equal(first.frames.length, 10002)
  assert.equal(first.winner, 'tie')
  assert.equal(second.winner, 'current')
  assert.equal(second.whyIndex, second.frames.length - 2)
  assert.equal(second.frames[second.whyIndex!].elapsedMs, now - second.current.start)
  assert.equal(second.current.trip.km, 5600 / rollingKgPerKm('tram'))
  assert.equal(first.current.trip.km, 5000 / rollingKgPerKm('tram'))
})
