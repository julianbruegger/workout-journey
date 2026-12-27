import assert from 'node:assert/strict'
import { test } from 'node:test'
import { obstacles, simulate } from './engine.ts'
import { obstacleInfo } from './obstacleInfo.ts'
import { day } from './timeline.ts'

const [hill, fir, ridge] = obstacles
const first = { at: 0, other: 42_000, legs: 0 }

test('handcar at km 125 sees a ready fir, a fuel deficit and later affordable climbs', () => {
  const trip = simulate([{ at: 0, other: 680_000, legs: 210_000, sets: { back: 30 } }], { 65: 'detour' }, 'handcar')
  assert.equal(trip.km, 125)
  assert.deepEqual(obstacleInfo(trip, 'handcar', fir, false), {
    state: 'next', aheadKm: 115, ready: true, haveSets: 30, missingSets: 0, requiredKg: 0, missingKg: 0,
  })
  assert.deepEqual(obstacleInfo(trip, 'handcar', ridge, false), {
    state: 'ahead', aheadKm: 395, ready: false, haveSets: 0, missingSets: 0, requiredKg: 360_000, missingKg: 150_000,
  })
  assert.equal(obstacleInfo(trip, 'handcar', obstacles[5], false).ready, true)
})

test('a stop keeps saved travel separate and only its own status changes on Wait', () => {
  const trip = simulate([first], {})
  assert.equal(obstacleInfo(trip, 'rail-bike', { ...hill }, false).state, 'blocked')
  const held = simulate([first], { 65: 'wait' })
  assert.deepEqual(obstacleInfo(held, 'rail-bike', hill, true), {
    state: 'waiting', aheadKm: 0, ready: false, requiredKg: 48_000, missingKg: 48_000, haveSets: 0, missingSets: 0,
  })
  assert.equal(obstacleInfo(held, 'rail-bike', fir, true).state, 'ahead')
  assert.equal(obstacleInfo(held, 'rail-bike', fir, true).aheadKm, 175)
  assert.equal(held.bankedKm, 5)
})

test('partial, paid and automatic bypasses distinguish detour travel from main-line position', () => {
  const partial = simulate([first], { 65: 'detour' })
  assert.equal(obstacleInfo(partial, 'rail-bike', hill, false).state, 'detour')
  assert.equal(obstacleInfo(partial, 'rail-bike', hill, false).aheadKm, 0)
  assert.equal(obstacleInfo(partial, 'rail-bike', fir, false).state, 'next')
  assert.equal(obstacleInfo(partial, 'rail-bike', fir, false).aheadKm, 215)
  assert.equal(obstacleInfo(partial, 'rail-bike', ridge, false).aheadKm, 495)
  const history = [{ ...first, other: 66_000 }]
  for (const paid of [simulate(history, { 65: 'detour' }), simulate(history, {}, 'rail-bike', 14 * day)]) {
    assert.equal(paid.km, 65)
    assert.equal(obstacleInfo(paid, 'rail-bike', hill, false).state, 'bypassed')
    assert.equal(obstacleInfo(paid, 'rail-bike', fir, false).aheadKm, 175)
  }
})

test('a directly cleared climb stays passed at the same marker with its tank emptied', () => {
  const trip = simulate([{ at: 0, other: 39_000, legs: 48_000 }], {})
  assert.equal(trip.km, 65)
  const info = obstacleInfo(trip, 'rail-bike', hill, false)
  assert.equal(info.state, 'passed')
  assert.equal(info.aheadKm, 0)
  assert.equal(info.ready, false)
  assert.equal(info.missingKg, 48_000)
})

test('set readiness uses the simulation clock including the exact fourteen-day expiry', () => {
  const history = [
    { ...first, legs: 48_000, sets: { back: 8 } },
    { at: day, other: 0, legs: 0, sets: { back: 4 } },
  ]
  const at = (now: number) => obstacleInfo(simulate(history, {}, 'rail-bike', now), 'rail-bike', fir, false)
  assert.equal(at(14 * day - 1).ready, true)
  assert.deepEqual(at(14 * day), {
    state: 'next', aheadKm: 170, ready: false, haveSets: 4, missingSets: 8, requiredKg: 0, missingKg: 0,
  })
})
