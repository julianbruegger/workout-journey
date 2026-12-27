import assert from 'node:assert/strict'
import {test} from 'node:test'
import {masses,simulate,type Vehicle} from './engine.ts'
import {tour} from './timeline.ts'
import {firstStop,flatKm,freightRound,raceDistance,raceSamples,raceSources} from './race.ts'

test('the race counts rolling power, including what the journey saves at a pass',()=>{
  const labels=['70 km','10.5 km','350 m','26.25 m']
  const workout={at:0,legs:0,other:42000}
  for(const [index,v] of (Object.keys(masses) as Vehicle[]).entries()){
    const trip=simulate([workout],{},v)
    const km=flatKm(workout.other,v)
    assert.equal(km,trip.km+trip.bankedKm)
    assert.equal(raceDistance(km),labels[index])
  }
  assert.equal(simulate([workout],{}).km,65)
})

test('all three answer slots occur and only one option matches the freight train',()=>{
  const positions=new Set<number>()
  for(const kg of [.01,.05,1,12,100,1600,2400,8703.15,42000,42001,42002,1600000,50000000]){
    const {answers,correct}=freightRound(kg)
    positions.add(correct)
    assert.equal(new Set(answers).size,3)
    assert.equal(answers[correct],raceDistance(kg/1600000))
  }
  assert.equal(positions.size,3)
  assert.equal(raceDistance(flatKm(.01,'freight')),'6.25 µm')
  assert.equal(raceDistance(flatKm(2400,'freight')),'1.5 m')
})

test('only positive rolling work supplies a personal round and no session metadata travels with it',()=>{
  const recent={at:34,legs:48000,other:8700,sets:{arms:10}}
  const older={at:1,legs:0,other:9200}
  const legs={...recent,at:42,other:0}
  const sample=raceSources([],false)
  assert.deepEqual(raceSources([legs],true),sample)
  assert.deepEqual(raceSources([older,recent,legs],true),[
    {name:'Latest rolling workout · Hevy',kg:8700},
    {name:'Most rolling power · Hevy',kg:9200},
    {name:'All workouts · Hevy',kg:17900,workoutCount:3},
    ...raceSamples(),
  ])
  assert.deepEqual(raceSources([recent,legs],false)[1],{name:'All workouts · demo',kg:8700,workoutCount:2})
  assert.equal(raceSources([recent],false).length,sample.length+1)
})

test('the whole tour is playable before a second workout, public links get single samples only',()=>{
  const sources=raceSources([],false)
  assert.deepEqual(sources,[...raceSamples(),{name:'Full tour · 82 workouts',kg:2922000,workoutCount:82,sample:true}])
  assert.equal(raceSamples().length,2)
  assert.equal(raceDistance(flatKm(2922000,'rail-bike')),'4,870 km')
  assert.equal(firstStop(2922000).verdict,'13.17 km to Lucerne')
  assert.equal(firstStop(2922000).fraction,.12175)
})

test('all workouts include rolling power after arrival and keep fractional kilograms',()=>{
  assert.equal(simulate(tour,{}).arrived,true)
  const workout={at:tour.at(-1)!.at+1,legs:35,other:.03}
  const history=[...tour,workout,{...workout,at:workout.at+1,other:.08}]
  assert.equal(raceSources(history,true).find(s=>s.workoutCount)?.kg,2922000.11)
})

test('a rounded freight distance never decides whether the first station was reached',()=>{
  assert.equal(raceDistance(flatKm(23999999.99,'freight')),'15 km')
  assert.equal(firstStop(23999999.99).verdict,'6.25 µm to Lucerne')
  assert.ok(firstStop(23999999.99).fraction<1)
  assert.equal(firstStop(23999999.99).roundsToStation,true)
  assert.equal(firstStop(24000000).roundsToStation,false)
  assert.equal(firstStop(24000000.01).roundsToStation,true)
  assert.equal(firstStop(24000000).verdict,'Lucerne reached')
  assert.equal(firstStop(24000000.01).verdict,'6.25 µm past Lucerne')
  assert.equal(firstStop(24100000).fraction,1)
})
