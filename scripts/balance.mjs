import assert from 'node:assert/strict'
import { masses, obstacles, routeKm, routeVersion, simulate } from '../src/game/engine.ts'

// Synthetic weekly totals, never training targets. Each profile repeats two equal sessions.
const profiles = [
  ['Beginner', 2_000, 3_000, [4, 4, 2, 2, 2]],
  ['Regular', 6_000, 10_000, [6, 6, 4, 6, 6]],
  ['Bodybuilding', 12_000, 24_000, [12, 10, 6, 10, 8]],
  ['Powerlifting', 18_000, 8_000, [6, 8, 2, 2, 2]],
  ['Upper only', 0, 15_000, [8, 8, 4, 8, 6]],
  ['Bodyweight', 0, 0, [8, 6, 8, 8, 6]],
]

const day = 86_400_000
const wait = Object.fromEntries(obstacles.map(o => [o.km, 'wait']))
const detour = Object.fromEntries(obstacles.map(o => [o.km, 'detour']))
const policies = { wait, automatic: {}, detour }
const years = 5
const sessionsPerYear = 104
const results = []
const bike = []
const km = n => Number(n.toFixed(4))

function firstArrival(history, choices) {
  let lo = 0
  let hi = history.length
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (simulate(history, choices, 'rail-bike', history[mid].at).arrived) hi = mid
    else lo = mid + 1
  }
  return lo === history.length ? '—' : Math.floor(lo / 2) + 1
}

for (const [name, legs, other, totals] of profiles) {
  const sets = Object.fromEntries(['back', 'chest', 'core', 'arms', 'shoulders']
    .map((group, i) => [group, totals[i] / 2]))
  const history = Array.from({ length: years * sessionsPerYear }, (_, i) => ({
    at: (Math.floor(i / 2) * 7 + (i % 2) * 3) * day, legs: legs / 2, other: other / 2, sets,
  }))
  for (const vehicle of Object.keys(masses)) {
    const row = { name, vehicle }
    for (const [policy, choices] of Object.entries(policies)) {
      const trip = simulate(history, choices, vehicle, 364 * day - 1)
      assert.ok(trip.km >= 0 && trip.km <= routeKm)
      assert.ok(trip.legKg >= 0 && trip.bankedKm >= 0 && trip.detourKm >= 0)
      assert.ok(trip.km + trip.bankedKm <= other * 52 / (4 * masses[vehicle]) + 1e-8)
      if (!other) assert.equal(trip.km, 0)
      if (policy === 'detour') assert.equal(trip.blocked, null)
      if (policy === 'wait') assert.equal(trip.detourKm, 0)
      row[policy] = km(trip.km)
      if (policy === 'wait') row.stop = trip.blocked?.name ?? '—'
    }
    results.push(row)
  }
  const first = history.find(w => simulate(history, wait, 'rail-bike', w.at).km >= 65)
  const climb = first && simulate(history, wait, 'rail-bike', first.at)
  if (name === 'Upper only') {
    assert.equal(climb.blocked.km, 65)
    assert.equal(climb.bankedKm, 10)
    assert.equal(simulate(history, detour, 'rail-bike', first.at).detourKm, 35)
    assert.equal(simulate(history, {}, 'rail-bike', first.at + 14 * day - 1).blocked.km, 65)
    assert.equal(simulate(history, {}, 'rail-bike', first.at + 14 * day).km, 80)
  }
  if (name === 'Powerlifting') {
    assert.equal(climb.blocked, null)
    assert.equal(climb.legKg, 42_000)
  }
  const row = { name, firstWeek: first ? Math.floor(first.at / (7 * day)) + 1 : '—',
    Hauenstein: !climb ? 'unreached' : climb.blocked ? 'stop' : 'pass' }
  for (const [policy, choices] of Object.entries(policies)) row[policy] = firstArrival(history, choices)
  bike.push(row)
}

assert.equal(results.length, 24)
assert.ok(bike.some(row => row.Hauenstein === 'pass'))
assert.ok(bike.some(row => row.Hauenstein === 'stop'))
const upper = results.find(row => row.name === 'Upper only' && row.vehicle === 'rail-bike')
assert.equal(upper.wait, 65)
assert.ok(upper.detour > upper.wait && upper.automatic > upper.wait)
console.log('Route version', routeVersion, '· main-line km after 52 weeks · stop applies to Wait')
console.table(results)
console.log('Rail bike · first climb and arrival weeks by policy · dash means beyond 260 weeks')
console.table(bike)
