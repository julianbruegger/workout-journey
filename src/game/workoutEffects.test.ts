import assert from 'node:assert/strict'
import { test } from 'node:test'
import { simulate, type WorkoutEffect } from './engine.ts'

const day = 86_400_000
const start = { at: 0, other: 42_000, legs: 0 }
const stop: WorkoutEffect = {
  km: 65, travelKm: 65, detourKm: 0, savedKm: 5, legKg: 0, ascent: 0, spentKg: 0,
}
const finish = {
  at: 0, other: 2_160_600, legs: 517_201,
  sets: { back: 14, chest: 10, core: 8, arms: 12, shoulders: 9 },
}

test('tied sessions separately save travel, release the bank and replenish the tank', () => {
  const history = [start, { at: 0, other: 0, legs: 48_000 }, { at: 0, other: 0, legs: 400 }]
  const trip = simulate(history, { 65: 'wait' })
  assert.deepEqual(trip.workoutEffects, [
    stop,
    { km: 70, travelKm: 5, detourKm: 0, savedKm: 0, legKg: 0, ascent: 160, spentKg: 48_000 },
    { km: 70, travelKm: 0, detourKm: 0, savedKm: 0, legKg: 400, ascent: 0, spentKg: 0 },
  ])
  assert.deepEqual(simulate(history, {}, 'rail-bike', day, {}, 'next-decision').workoutEffects, [stop])
})

test('partial and final detour payments count toward session travel, even with a stationary marker', () => {
  const trip = simulate([start, { at: day, other: 27_000, legs: 48_000 }], { 65: 'detour' })
  assert.deepEqual(trip.workoutEffects, [
    { ...stop, travelKm: 70, detourKm: 5, savedKm: 0 },
    { km: 70, travelKm: 45, detourKm: 40, savedKm: 0, legKg: 48_000, ascent: 0, spentKg: 0 },
  ])
})

test('a dated or automatic bypass can spend savings and clear a climb before a tied session', () => {
  const ride = { at: 0, other: 360_000, legs: 102_000 }
  for (const at of [day, 14 * day]) {
    const history = [ride, { at, other: 6_000, legs: 1_000 }]
    const trip = at === day
      ? simulate(history, { 240: 'detour' }, 'rail-bike', at, { 240: at })
      : simulate(history, {})
    assert.equal(trip.detourTravelKm, 30)
    assert.deepEqual(trip.workoutEffects, [
      { km: 240, travelKm: 240, detourKm: 0, savedKm: 360, legKg: 54_000, ascent: 160, spentKg: 48_000 },
      { km: 580, travelKm: 10, detourKm: 0, savedKm: 0, legKg: 1_000, ascent: 0, spentKg: 0 },
    ])
  }
})

test('arrival counts all cleared climbs but excludes overshoot, tied and later workouts', () => {
  const trip = simulate([finish, start, { ...start, at: day }], {})
  assert.equal(trip.bankedKm, 1)
  assert.deepEqual(trip.workoutEffects, [
    { km: 3_600, travelKm: 3_600, detourKm: 0, savedKm: 0, legKg: 1, ascent: 1_724, spentKg: 517_200 },
  ])
})

test('arrival by dated detour preserves the last workout at the pass with its original savings', () => {
  const approach = { ...finish, other: 2_232_000, legs: 463_200 }
  const trip = simulate([approach, { ...start, at: day }], { 3520: 'detour' }, 'rail-bike', day, { 3520: day })
  assert.equal(trip.arrivedAt, day)
  assert.deepEqual(trip.workoutEffects, [
    { km: 3_520, travelKm: 3_520, detourKm: 0, savedKm: 200, legKg: 0, ascent: 1_544, spentKg: 463_200 },
  ])
})

test('a stationary clearance belongs to the exact workout, including tied sets at the same signal', () => {
  const first = { at: 0, other: 144_000, legs: 48_000, sets: {back: 11} }
  const lastSet = { at: 0, other: 0, legs: 0, sets: {back: 1} }
  const trip = simulate([first,lastSet,lastSet], {240:'wait'})
  assert.deepEqual(trip.workoutEffects.map(e=>[e.km,e.clearedInPlace]), [
    [240,undefined], [240,'Fallen Black Forest fir'], [240,undefined],
  ])
  const crest = simulate([{...start,other:39_000}, {at:day,legs:48_000,other:0}], {65:'wait'})
  assert.equal(crest.workoutEffects[1].clearedInPlace,'Hauenstein')
  assert.equal(crest.workoutEffects[1].ascent,160)
})

test('effects follow edited, time-filtered history and preserve tiny distances on heavy vehicles', () => {
  const history = [{ ...start, at: day }, { ...start, id: 'edited' }, { ...start, id: 'edited', other: 0.01 }]
  const trip = simulate(history, {}, 'freight', 0)
  const km = 0.01 / 1_600_000
  assert.deepEqual(trip.workoutEffects, [
    { km, travelKm: km, detourKm: 0, savedKm: 0, legKg: 0, ascent: 0, spentKg: 0 },
  ])
  assert.deepEqual(simulate([], {}).workoutEffects, [])
})
