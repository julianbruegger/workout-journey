import { test } from 'node:test'
import assert from 'node:assert/strict'
import { combineExercises, previewWorkout, repeatWorkout, type Exercise } from './experiment.ts'
import {day} from './timeline.ts'
import { simulate } from './engine.ts'

const press:Exercise={muscle:'chest',kg:'82.35',reps:'8',sets:'4'}

test('mixed exercises sum same-muscle sets and give zero-load work no distance',()=>{
  assert.deepEqual(combineExercises([press,{...press,kg:'0'},{...press,muscle:'legs',kg:'100'}]),
    {legs:3200,other:2635.2,sets:{chest:8,legs:4}})
})

test('only complete rows with supported precision and whole counts produce a preview',()=>{
  assert.equal(combineExercises([]),null)
  for(const edit of [{kg:''},{kg:'-1'},{kg:'1001'},{kg:'0.005'},{reps:'0'},{reps:'501'},{sets:'2.5'},{sets:'101'}]){
    assert.equal(combineExercises([press,{...press,...edit}]),null)
  }
})

test('exercise order cannot strand the train when one session earns travel and climb fuel',()=>{
  const rows: Exercise[]=[{...press,kg:'100',sets:'42',reps:'10'},{muscle:'legs',kg:'100',sets:'48',reps:'10'}]
  const workout=combineExercises(rows)!
  assert.deepEqual(workout,combineExercises(rows.toReversed()))
  const trip=simulate([{at:0,...workout}],{})
  assert.equal(trip.km,70)
  assert.equal(trip.legKg,0)
  assert.equal(trip.events[0].kind,'cleared')
})

test('a repeat copies only counted volume and sets, even at the same timestamp',()=>{
  const entry={at:0,id:'sample',legs:24500,other:42000,sets:{chest:4,back:0},
    setBreakdown:{warmups:1,loaded:4,setsOnly:0,skipped:0,unmapped:0}}
  const original=structuredClone(entry)
  const repeated=repeatWorkout(entry)
  assert.deepEqual(repeated,{legs:24500,other:42000,sets:{chest:4}})
  const trip=simulate([entry],{})
  const result=previewWorkout([entry],trip,'rail-bike',{},{},0,repeated)
  assert.equal(result.after?.workoutCount,2)
  assert.equal(result.after?.legKg,1000)
  assert.equal(result.after?.recentSets.chest,8)
  assert.deepEqual(result.cards.map(s=>s.name),['Basel'])
  repeated.sets.chest=5
  assert.deepEqual(entry,original)
  assert.deepEqual(trip,simulate([entry],{}))
})

test('a departure on day 15 pays the detour from savings before boarding',()=>{
  const entry={at:0,legs:0,other:42000}
  const trip=simulate([entry],{})
  const run=(at:number)=>previewWorkout([entry],trip,'rail-bike',{},{},at,repeatWorkout(entry))
  const earlier=run(day*14-1)
  assert.equal(earlier.after?.bankedKm,75)
  assert.equal(earlier.after?.km,65)
  assert.deepEqual(earlier.meantime,[])
  const due=run(day*14)
  assert.equal(due.meantime[0].kind,'automatic')
  assert.equal(due.savedTravel,5)
  assert.equal(due.before.detourKm,40)
  assert.equal(due.after?.workoutEffects.at(-1)?.travelKm,70)
  assert.equal(due.after?.km,95)
  assert.deepEqual(due.cards,[])
})

test('the last qualifying set expires before a future repeat at a waiting signal',()=>{
  const entry={at:0,legs:48000,other:144000,sets:{back:6}}
  const choices={240:'wait'} as const
  const trip=simulate([entry],choices)
  const run=(at:number)=>previewWorkout([entry],trip,'rail-bike',choices,{},at,repeatWorkout(entry))
  assert.equal(run(day*14-1).after?.km,480)
  const due=run(day*14)
  assert.deepEqual(due.expired,{back:6})
  assert.equal(due.after?.recentSets.back,6)
  assert.equal(due.after?.blocked?.km,240)
  assert.equal(due.after?.bankedKm,240)
})

test('a scheduled bypass credits only the cards earned by the next workout',()=>{
  const session={at:0,legs:0,other:90000}
  const choices={65:'detour'} as const
  const dates={65:day*3}
  const trip=simulate([session],choices,'rail-bike',0,dates)
  const result=previewWorkout([session],trip,'rail-bike',choices,dates,day*5,repeatWorkout(session))
  assert.equal(result.before.km,105)
  assert.equal(result.savedTravel,85)
  assert.equal(result.meantime[0].at,3*day)
  assert.deepEqual(result.cards.map(s=>s.name),['Freiburg'])
  assert.equal(result.after?.bankedKm,15)
  assert.equal(result.after?.km,240)
})

test('a train that finishes on savings has no extra workout to add',()=>{
  const entry={at:0,legs:463200,other:2232000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}
  const trip=simulate([entry],{})
  assert.equal(trip.blocked?.km,3520)
  const due=previewWorkout([entry],trip,'rail-bike',{},{},14*day,repeatWorkout(entry))
  assert.equal(due.before.arrivedAt,14*day)
  assert.equal(due.after,null)
  assert.deepEqual(due.cards,[])
})
