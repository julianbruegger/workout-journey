import assert from 'node:assert/strict'
import {test} from 'node:test'
import {masses,obstacles,simulate,type Vehicle} from './engine.ts'
import {finishStory,rideAt} from './finish.ts'
import {day,tour} from './timeline.ts'

const sets={back:14,chest:10,core:8,arms:12,shoulders:9}
const bike='rail-bike'
const stopped={at:0,legs:463200,other:2232000,sets}

test('the night ride stays locked before, at and beyond the last pass until Narvik',()=>{
  for(const workouts of [[],[stopped],[{...stopped,legs:517200,other:2159999}]]){
    assert.equal(finishStory(simulate(workouts,{},bike),bike),undefined)
  }
})

test('one workout can reach Narvik at time zero on any train',()=>{
  for(const vehicle of Object.keys(masses) as Vehicle[]){
    const mass=masses[vehicle]
    const trip=simulate([{at:0,legs:3448*mass,other:14400*mass,sets}],{},vehicle)
    assert.deepEqual(finishStory(trip,vehicle),{
      rides:[{from:0,to:80,at:0,workout:1}],vehicle,arrivedAt:0,travelled:3600,
      crossing:{kind:'cleared',legKg:360*mass},
    })
  }
})

test('the sample finish credits only the last 80 km and counts earlier detours once',()=>{
  const choices=Object.fromEntries(obstacles.map(o=>[o.km,o.km===65?'wait':'detour'] as const))
  const finish=finishStory(simulate(tour,choices,bike),bike)!
  assert.equal(finish.travelled,3740)
  assert.equal(finish.arrivedAt,261*day)
  assert.deepEqual(finish.rides.map(r=>[r.workout,r.at/day,Number((r.to-r.from).toFixed(2))]),[
    [62,253,10],[63,257,61.67],[64,261,8.33],
  ])
  for(const [km,index] of [[0,0],[9.99,0],[10,1],[71,1],[72,2],[80,2]]){
    assert.equal(rideAt(finish.rides,km),index)
  }
})

test('a detour paid between workouts can finish the ride without another lift',()=>{
  for(const automatic of [false,true]){
    const at=(automatic?14:3)*day
    const trip=simulate([stopped,{at:at+day,other:3000,legs:0}],automatic?{}:{3520:'detour'},bike,at+day,automatic?{}:{3520:at})
    const finish=finishStory(trip,bike)!
    assert.deepEqual(finish.crossing,{kind:automatic?'automatic':'detour',detourKm:120})
    assert.equal(finish.travelled,3720)
    assert.equal(finish.arrivedAt,at)
    assert.deepEqual(finish.rides,[{from:0,to:80,at,workout:null}])
  }
})

test('a deadline and workout at the same instant get separate credit',()=>{
  const trip=simulate([{...stopped,other:3650*600},{at:day,legs:0,other:70*600}],
    {3520:'detour'},bike,day,{3520:day})
  assert.deepEqual(finishStory(trip,bike)!.rides,[
    {from:0,to:10,at:day,workout:null},
    {from:10,to:80,at:day,workout:2},
  ])
})

test('sub-kilometre rides remain selectable even with tied timestamps and stationary sessions',()=>{
  const trip=simulate([
    {at:0,legs:517200,other:3520*600+6,sets},
    {at:0,legs:0,other:0},
    {at:0,legs:0,other:6},
    {at:0,legs:0,other:47988},
  ],{},bike)
  const {rides}=finishStory(trip,bike)!
  assert.deepEqual(rides.map(r=>r.workout),[1,3,4])
  for(const [index,ride] of rides.entries()){
    const elapsed=ride.from*12000/80
    assert.equal(rideAt(rides,elapsed/12000*80),index)
  }
})
