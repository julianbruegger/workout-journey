import {test} from 'node:test'
import assert from 'node:assert/strict'
import {finishDistance,lunchKg,lunchKm,lunchRace,lunchRecord,lunchSources} from './berta.ts'
import {lunchInvite} from './freightChallenge.ts'
import {raceDistance,raceSamples,raceSources} from './race.ts'
import {simulate} from './engine.ts'

test('the first nose across the line freezes both racers on the same clock',()=>{
  assert.equal(lunchKg,8000)
  assert.equal(lunchKm,.005)
  for(const other of [.01,2400,7999.99,8000,8000.01,42000,24000000]){
    const trip=simulate([{other,at:0,legs:0}],{},'freight')
    const {train,cow,margin,winner}=lunchRace(other)
    assert.equal(Math.max(train,cow),1)
    assert.ok(Math.abs(train*lunchKm-trip.km*cow)<1e-14)
    assert.ok(Math.abs(margin-Math.abs(train-cow)*lunchKm)<1e-14)
    assert.equal(winner,other>8000?'train':other<8000?'cow':'tie')
  }
  assert.equal(finishDistance(lunchRace(42000).cow),'95.24 cm')
  assert.equal(raceDistance(lunchRace(2400).margin),'3.5 m')
  assert.equal(lunchRace(8000).title,'Dead heat!')
})

test('the close finish label distinguishes a tiny lead from a tie in either lane',()=>{
  for(const kg of [7999.99,8000.01]){
    const round=lunchRace(kg)
    assert.equal(raceDistance(round.margin),'6.25 µm')
    assert.equal(round.range,'≈5 m')
    assert.equal(finishDistance(Math.min(round.train,round.cow)),'≈5 m')
  }
  assert.equal(lunchRace(8000).range,'5 m')
  assert.equal(lunchRace(7999.999999999999).winner,'tie')
})

test('a private series counts each rolling session once and keeps just the latest five volumes',()=>{
  const workouts=[44000,8000,7000,8000,9000,2400,11000,0].map((other,at)=>({id:'private',at,legs:15000,other}))
  const record=lunchRecord(workouts,true)
  assert.deepEqual(record,{totals:{train:3,tie:2,cow:2},recent:[11000,2400,9000,8000,7000],source:'Hevy'})
  const choices=lunchSources(raceSources(workouts,true),record)
  assert.deepEqual(choices.map(s=>s.kg),[11000,2400,9000,8000,7000,44000,42000,2400,8000])
  assert.equal(choices.some(s=>s.workoutCount!==undefined),false)
  assert.deepEqual(choices.map(s=>!!s.sample),[false,false,false,false,false,false,true,true,true])
  workouts[6].other=0
  assert.equal(record.recent[0],11000)
  assert.equal(choices[0].kg,11000)
})

test('Berta accepts only a fixed invitation and the public selector has three individual samples',()=>{
  const invite=lunchInvite('https://example.invalid/rider?source=personal#score=2')
  assert.equal(invite.url,'https://example.invalid/berta')
  const choices=lunchSources(raceSamples())
  assert.deepEqual(choices.map(s=>lunchRace(s.kg).winner),['train','cow','tie'])
  assert.ok(choices.every(s=>s.sample))
  assert.deepEqual(lunchSources(raceSources([],false),lunchRecord([],false)),choices)
})
