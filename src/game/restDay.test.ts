import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from './engine.ts'
import {earnedRestDay} from './restDay.ts'
import {day} from './timeline.ts'

const start={at:0,legs:0,other:42000}
const stop={at:0,legs:463200,other:2232000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}

test('a pass needs a first workout and eight complete days off',()=>{
  assert.equal(earnedRestDay(simulate([],{},'rail-bike',50*day),[]),false)
  for(const now of [0,8*day-1,8*day,14*day]){
    const trip=simulate([start],{},'rail-bike',now)
    assert.equal(earnedRestDay(trip,[start]),now>=8*day)
    assert.equal(trip.inactive,now>=8*day)
  }
})

test('the log keeps a completed break even if the returning workout is at the exact threshold',()=>{
  for(const gap of [8*day-1,8*day,9*day]){
    const workouts=[start,{at:gap,legs:48000,other:0},{at:gap,legs:0,other:0}]
    const trip=simulate(workouts,{65:'wait'})
    assert.equal(trip.inactive,false)
    assert.equal(earnedRestDay(trip,workouts),gap>=8*day)
  }
})

test('a first arrival by saved distance caps the last interval without requiring a workout',()=>{
  for(const gap of [3*day,8*day,14*day]){
    const workouts=[stop,{...start,at:25*day}]
    const trip=simulate(workouts,{3520:'detour'},'rail-bike',25*day,{3520:gap})
    assert.equal(trip.arrivedAt,gap)
    assert.equal(trip.inactive,false)
    assert.equal(earnedRestDay(trip,workouts),gap>=8*day)
  }
})

test('later training and gaps outside the selected vehicle’s trip unlock nothing',()=>{
  const workouts=[{...stop,legs:517200},{...start,at:18*day}]
  assert.equal(earnedRestDay(simulate(workouts,{}),workouts),false)
  assert.equal(earnedRestDay(simulate(workouts,{},'tram'),workouts),true)
  assert.equal(earnedRestDay(simulate(workouts,{},'tram',day),workouts),false)
})
