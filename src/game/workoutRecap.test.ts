import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from './engine.ts'
import {day} from './timeline.ts'
import {recapTotals,workoutChanges} from './workoutRecap.ts'

const first={recapKey:'a',at:day,legs:0,other:42000,sets:{back:2,chest:3}}
const second={recapKey:'b',at:day,legs:48000,other:0}
const third={recapKey:'c',at:day*2,legs:0,other:30000}

test('a later publication or reordered muscle fields alone never invent a session',()=>{
  const repeated={...first,sets:{chest:3,back:2}}
  assert.equal(workoutChanges([first,second],[repeated,{...second}]),null)
  assert.equal(workoutChanges([],[]),null)
  assert.deepEqual(workoutChanges([first],[repeated,second]),{items:[{index:1,kind:'new'}],removed:0})
})

test('an older correction, deletion and same-count replacement keep their own identities',()=>{
  assert.deepEqual(workoutChanges([first,second],[{...second,at:0},{...first,recapKey:'z'}]),
    {items:[{index:0,kind:'updated'},{index:1,kind:'new'}],removed:1})
  assert.deepEqual(workoutChanges([first,second],[second]),{items:[],removed:1})
  assert.deepEqual(workoutChanges([first,second],[]),{items:[],removed:2})
  const setBreakdown={loaded:5,setsOnly:0,warmups:2,unmapped:0,skipped:0}
  for(const edit of [{legs:1},{other:30000},{sets:{back:1,chest:3}},{setBreakdown}]){
    assert.deepEqual(workoutChanges([first,second],[{...first,...edit},second]),
      {items:[{index:0,kind:'updated'}],removed:0})
  }
})

test('only added workouts contribute to group travel, even when an edit changes the route',()=>{
  const workouts=[first,second,third]
  const changes=workoutChanges([{...first,other:30000}],workouts)!
  assert.deepEqual(recapTotals(changes,simulate(workouts,{})),
    {added:2,updated:1,travelKm:55,detourKm:0,ascent:160,afterArrival:0})
  assert.deepEqual(recapTotals(changes,simulate(workouts,{},'handcar')),
    {added:2,updated:1,travelKm:7.5,detourKm:0,ascent:0,afterArrival:0})
})

test('an automatic detour at the same instant spends savings outside the workout',()=>{
  const workouts=[first,{...third,at:first.at+14*day}]
  const changes=workoutChanges([first],workouts)!
  const trip=simulate(workouts,{})
  assert.equal(trip.detourTravelKm,45)
  assert.deepEqual(recapTotals(changes,trip),
    {added:1,updated:0,travelKm:50,detourKm:40,ascent:0,afterArrival:0})
})

test('after arrival the next workout is a Stats addition, even with a tied time',()=>{
  const finish={...first,other:2160000,legs:600000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}
  const workouts=[finish,second]
  const changes=workoutChanges([finish],workouts)!
  assert.deepEqual(recapTotals(changes,simulate(workouts,{})),
    {added:1,updated:0,travelKm:0,detourKm:0,ascent:0,afterArrival:1})
})
