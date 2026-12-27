import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trainingStats } from './stats.ts'
import { breakStats, average } from './breaks.ts'
import { day, tour } from './timeline.ts'

test('training days share a date, count muscles once and compare complete periods',()=>{
  const rows = [
    {at:0,legs:0,other:0,sets:{back:2}},
    {at:28*day,legs:0,other:10,sets:{back:3}},
    {at:28*day+1,legs:100,other:0,sets:{back:4}},
    {at:55*day,legs:0,other:20,sets:{chest:2}},
    {at:56*day,legs:999,other:0,sets:{back:100}},
  ]
  const stats = trainingStats(rows.reverse(),55*day,false,28)
  assert.equal(stats.days,2)
  assert.equal(stats.daily[1].volume,110)
  assert.equal(stats.daily[1].groups.get('back'),7)
  assert.deepEqual(stats.groups.get('back'),{prior:2,days:1,bins:[7,0,0,0],last:28})
  assert.equal(stats.groups.get('chest')?.last,55)
  assert.equal(stats.current.workouts,3)
  assert.equal(stats.best?.legs,100)
})

test('break windows stop at other breaks and compare known outcomes with and without an increase',()=>{
  const indexes=[0,1,2,3,4,5,6,14,15,23,24]
  const rows=indexes.map((d,i)=>({at:d*day,legs:0,other:i<4?50:100,sets:{arms:2}}))
  const {daily,end}=trainingStats(rows,24*day,false,28)
  const {gaps,rising,steady}=breakStats(daily,end,7,'volume')
  assert.deepEqual(gaps.map(g=>g.length),[7,7])
  assert.equal(gaps[1].after.length,2)
  assert.equal(gaps[0].before.length,2)
  assert.equal(gaps[0].earlier.length,0)
  assert.equal(average(gaps[1].earlier,'volume'),50)
  assert.equal(average(gaps[1].before,'volume'),100)
  assert.deepEqual(rising,{total:2,breaks:1})
  assert.deepEqual(steady,{total:0,breaks:0})
  assert.deepEqual(breakStats(daily,end,7,'sets').steady,{total:2,breaks:1})
  assert.equal(breakStats(daily,end,14,'volume').gaps.length,0)
})

test('a current break needs seven full days and a return is never inferred',()=>{
  const rows=Array.from({length:6},(_,i)=>({at:i*day,legs:0,other:0}))
  const {daily}=trainingStats(rows,13*day,false,0)
  const pending=breakStats(daily,12,7,'volume')
  assert.equal(pending.gaps.length,0)
  assert.equal(pending.steady.total,0)
  const current=breakStats(daily,13,7,'volume')
  assert.equal(current.gaps[0].resumed,undefined)
  assert.equal(average(current.gaps[0].after,'sets'),null)
  assert.equal(current.steady.breaks,1)
  assert.equal(breakStats([],13,7,'sets').gaps.length,0)
})

test('the full trip break is available even outside the overview period',()=>{
  const {daily,end}=trainingStats(tour,tour.at(-1)!.at,false,28)
  const {gaps}=breakStats(daily,end,7,'volume')
  assert.equal(gaps.length,1)
  assert.equal(gaps[0].length,12)
  assert.equal(average(gaps[0].before,'volume'),44200)
  assert.equal(gaps[0].after[0].volume-gaps[0].before.at(-1)!.volume,2000)
})
