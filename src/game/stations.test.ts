import assert from 'node:assert/strict'
import { test } from 'node:test'
import { obstacles, routeKm } from './engine.ts'
import { line, pointAt, project, stations } from './stations.ts'

test('the 21 stations and their postcards follow the main line', () => {
  assert.equal(stations.length, 21)
  assert.equal(stations[0].km, 0)
  assert.equal(stations.at(-1)?.km, routeKm)
  assert.equal(new Set(stations.map(s => s.joke)).size, 21)
  stations.forEach((s,i) => {
    if (i) assert.ok(s.km > stations[i - 1].km)
    assert.deepEqual(pointAt(s.km), project(s))
  })
})

test('all bends and obstacles stay within the map extent', () => {
  for (const {km} of [...line, ...obstacles]) {
    const {x,y} = pointAt(km)
    assert.ok(x > 0 && x < 390)
    assert.ok(y > 0 && y < 460)
  }
})

test('route distance interpolates within each leg and clamps to endpoints', () => {
  const a = project(stations[1])
  const b = project(stations[2])
  const middle = pointAt(57.5)
  assert.ok(Math.abs(middle.x - (a.x + b.x) / 2) < 1e-9)
  assert.ok(Math.abs(middle.y - (a.y + b.y) / 2) < 1e-9)
  assert.deepEqual(pointAt(-1), pointAt(0))
  assert.deepEqual(pointAt(4000), pointAt(3600))
})
