import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simulate,type Workout} from './engine.ts'
import {day,tour} from './timeline.ts'
import {tripHighlights} from './tripHighlights.ts'
import {workoutRide} from './workoutRide.ts'

const start={at:0,other:42_000,legs:0}
const legDay={at:day,other:0,legs:48_000}
const wait={65:'wait'} as const
const bike='rail-bike'
const picks=(rows:Workout[])=>tripHighlights(simulate(rows,wait),rows,bike)

test('the sample film covers four distinct sessions, in order, through first arrival',()=>{
  const choices={...wait,240:'detour',680:'detour',2980:'detour'} as const
  const rows=[...tour,{at:500*day,other:3_000_000,legs:2_000_000}]
  const trip=simulate(rows,choices)
  const clips=tripHighlights(trip,rows,bike)
  assert.equal(trip.workoutCount,64)
  assert.deepEqual(clips,[
    {index:0,title:'Longest ride'},
    {index:1,title:'Savings at work'},
    {index:57,title:'Biggest climb'},
    {index:63,title:'Last stop'},
  ])
  const rides=clips.map(({index})=>workoutRide(rows,index,choices,bike)!)
  assert.equal(rides[0].effect.travelKm,65)
  assert.equal(rides[1].releasedKm,5)
  assert.equal(rides[2].effect.ascent,350)
  assert.equal(rides[3].after.arrived,true)
})

test('one standout never becomes a playlist by repeating it or including empty sessions',()=>{
  const empty={at:0,other:0,legs:0}
  for(const rows of [[],[start],[empty,legDay],[empty,start,empty],[empty,{...empty,sets:{core:10}}]]){
    assert.deepEqual(picks(rows),[])
  }
})

test('records belong to their actual workouts, even on ties or a stationary climb',()=>{
  const rows=[{...start,other:39_000},{...legDay,at:0},{...start,at:0,other:39_000}]
  assert.deepEqual(picks(rows),[
    {index:0,title:'Longest ride'}, {index:1,title:'Biggest climb'}, {index:2,title:'Latest ride'},
  ])
  assert.equal(workoutRide(rows,1,wait,bike)!.effect.travelKm,0)
  const tied=[{...start,other:1_200},{...start,legs:48_000,other:72_000}]
  assert.deepEqual(picks(tied),[{index:0,title:'First departure'},{index:1,title:'Biggest climb'}])
})

test('a detour paid between sessions is never credited to the following workout',()=>{
  const rows=[{...start,other:84_000},{at:14*day,other:600,legs:0}]
  const trip=simulate(rows,{})
  assert.equal(trip.detourTravelKm,45)
  assert.equal(trip.workoutEffects[1].travelKm,1)
  assert.deepEqual(tripHighlights(trip,rows,bike),[
    {index:0,title:'Longest ride'},{index:1,title:'Latest ride'},
  ])
  const paying=[start,{...legDay,other:18_000,legs:0}]
  assert.deepEqual(tripHighlights(simulate(paying,{65:'detour'}),paying,bike),[
    {index:0,title:'Longest ride'},{index:1,title:'Most detour travel'},
  ])
})

test('the last pass can be bypassed between sessions without an arrival workout',()=>{
  const rows=[start,{...legDay,other:2_190_000,legs:463_200,
    sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}]
  const trip=simulate(rows,wait,bike,15*day)
  assert.equal(trip.arrived,true)
  assert.equal(trip.workoutEffects.at(-1)!.km,3520)
  assert.deepEqual(tripHighlights(trip,rows,bike),[
    {index:0,title:'First departure'},{index:1,title:'Biggest climb'},
  ])
})

test('short replays and heavy vehicles get their own highlights without looking forward',()=>{
  const prefix=simulate(tour,wait,bike,4*day)
  assert.deepEqual(tripHighlights(prefix,tour,bike),[
    {index:0,title:'Longest ride'},{index:1,title:'Biggest climb'},
  ])
  const rows=[{...start,other:0.01},legDay,{...start,at:2*day,other:0.01}]
  assert.deepEqual(tripHighlights(simulate(rows,{},'freight'),rows,'freight'),[
    {index:0,title:'Longest ride'}, {index:1,title:'Biggest refill'}, {index:2,title:'Latest ride'},
  ])
})
