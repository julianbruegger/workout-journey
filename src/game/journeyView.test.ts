import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from './engine.ts'
import {journeyView,waitingCamp} from './journeyView.ts'
import {day} from './timeline.ts'

const first={at:0,legs:0,other:42000}
const legDay={at:day,legs:48000,other:0}

test('only a continuing explicit wait earns a camp on day 19 and a garden one week later',()=>{
  const wait={65:'wait'} as const
  const at=(now:number)=>waitingCamp(simulate([first],wait,'rail-bike',now),wait,now)
  assert.equal(at(18*day-1),undefined)
  assert.equal(at(18*day),'tent')
  assert.equal(at(25*day-1),'tent')
  assert.equal(at(25*day),'garden')
  const now=26*day
  const late={65:'detour'} as const
  const automatic=simulate([first],{},'rail-bike',now)
  assert.equal(automatic.detour?.km,65)
  assert.equal(waitingCamp(automatic,{},now),undefined)
  const future=simulate([first],late,'rail-bike',now,{65:now+day})
  assert.equal(future.blocked?.km,65)
  assert.equal(waitingCamp(future,late,now),undefined)
  assert.equal(waitingCamp(simulate([first,{...legDay,at:now}],wait),wait,now),undefined)
  const stillWaiting=simulate([first,{...first,at:now}],wait)
  assert.equal(stillWaiting.inactive,false)
  assert.equal(waitingCamp(stillWaiting,wait,now),'garden')
})

test('the signal and crest share an uphill track, but only a cleared climb shows fuel use',()=>{
  const waiting=journeyView(simulate([first],{65:'wait'}))
  assert.equal(waiting.travelKm,65)
  assert.ok(waiting.grade>0)
  assert.equal(waiting.spentKg,0)
  const over=journeyView(simulate([first,legDay],{65:'wait'}))
  assert.equal(over.climbName,'Hauenstein')
  assert.equal(over.ascent,160)
  assert.equal(over.spentKg,48000)
  assert.equal(over.travelKm,70)
  assert.ok(over.grade>0&&over.grade<waiting.grade)
  const beyond=journeyView(simulate([first,legDay,{...first,at:2*day}],{}))
  assert.equal(beyond.grade,0)
  assert.equal(beyond.ascent,0)
})

test('the gate follows a real clearance through the crest, including a direct arrival or no savings',()=>{
  const held=simulate([first],{65:'wait'})
  assert.equal(journeyView(held).openClimb,undefined)
  const direct=simulate([{...first,legs:48000}],{})
  const saved=simulate([first,legDay],{})
  const stationary=simulate([{...first,other:39000},legDay],{65:'wait'})
  assert.equal(direct.stops.length,0)
  assert.equal(stationary.km,65)
  assert.equal(stationary.workoutEffects.at(-1)?.travelKm,0)
  for(const trip of [direct,saved,stationary]){
    assert.equal(journeyView(trip).openClimb,held.blocked)
  }
  assert.equal(journeyView(simulate([first],{65:'detour'})).openClimb,undefined)
  assert.equal(journeyView(simulate([first,legDay],{},'rail-bike',9*day)).openClimb,undefined)
  assert.equal(journeyView(simulate([first,legDay],{},'tram')).openClimb,undefined)
  assert.equal(journeyView(simulate([first,legDay,{at:day*2,legs:0,other:15000}],{})).openClimb,undefined)
})

test('a bypass uses travel, a bodyweight obstacle and a rest day add no ascent',()=>{
  const detour=journeyView(simulate([first],{65:'detour'}))
  assert.equal(detour.travelKm,70)
  assert.equal(detour.grade,0)
  assert.equal(detour.spentKg,0)
  const atFir={at:0,legs:48000,other:240*600}
  const sets={at:day,legs:0,other:0,sets:{back:12}}
  const cleared=journeyView(simulate([atFir,sets],{},'rail-bike',10*day))
  assert.equal(cleared.travelKm,240)
  assert.equal(cleared.grade,0)
  assert.equal(cleared.spentKg,0)
  assert.equal(cleared.totalAscent,160)
})

test('all climbs crossed together use the selected vehicle mass, excluding earlier workouts',()=>{
  const firstDay={at:0,legs:320000,other:100*4000}
  const secondDay={at:day,legs:720000,other:580*4000,sets:{back:12}}
  const route=simulate([firstDay,secondDay],{},'handcar')
  const view=journeyView(route)
  assert.equal(view.travelKm,680)
  assert.equal(view.ascent,360)
  assert.equal(view.totalAscent,520)
  assert.equal(view.spentKg,720000)
  assert.equal(view.climbName,undefined)
  assert.ok(view.grade>0)
})

test('a workout at the same time as an earlier climb does not get credit for it',()=>{
  const view=journeyView(simulate([first,legDay,{at:day,legs:100,other:0}],{}))
  assert.equal(view.ascent,0)
  assert.equal(view.spentKg,0)
  assert.equal(view.climbName,undefined)
  assert.equal(view.totalAscent,160)
})
