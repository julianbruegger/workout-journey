import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trainingStats } from './stats.ts'
import { day, tour } from './timeline.ts'

test('training windows include today and compare adjacent complete periods',()=>{
  const history = [0,27,28,55,56].map(i=>({at:i*day,legs:i,other:10,sets:{back:2}}))
  const stats = trainingStats(history,55*day,false,28)
  assert.deepEqual(stats.current,{volume:103,legs:83,workouts:2,sets:4})
  assert.equal(stats.previous?.volume,47)
  assert.deepEqual(stats.bins.map(b=>b.volume),[38,0,0,65])
  assert.equal(stats.best?.legs,55)
  assert.equal(trainingStats(history.slice(1),55*day,false,28).previous,null)
  assert.equal(trainingStats(history,100*day,false,28).current.workouts,0)
})

test('edits replace sessions and unweighted sets count on the same local date',()=>{
  const at = new Date(2026,2,29,1).getTime()
  const now = new Date(2026,2,29,23).getTime()
  const stats = trainingStats([{id:'a',at,legs:100,other:0},
    {id:'a',at,legs:0,other:0,sets:{back:4}},
    {at:now,legs:0,other:0,sets:{back:2,core:3}}],now,true,0)
  assert.equal(stats.days,1)
  assert.equal(stats.best,undefined)
  assert.deepEqual(stats.muscles,[['back',6],['core',3]])
  assert.equal(stats.bins[0].workouts,2)
})

test('all-time bins retain every session and sample totals match',()=>{
  const now = tour.at(-1)!.at
  const stats = trainingStats(tour,now,false,0)
  assert.equal(stats.bins.length,12)
  assert.equal(stats.bins.reduce((n,b)=>n+b.workouts,0),82)
  assert.equal(trainingStats(tour,now,false,84).current.volume,948200)
})
