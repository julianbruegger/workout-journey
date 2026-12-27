import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from './engine.ts'
import { day, forecast, tour } from './timeline.ts'

test('sample replay has a choice, an inactivity gap and a reachable finish', () => {
  assert.equal(simulate(tour,{},'rail-bike',0).blocked?.km,65)
  assert.ok(simulate(tour,{},'rail-bike',32*day).inactive)
  assert.equal(simulate(tour,{}).arrived,true)
})
test('forecast needs enough data, expires old volume and accounts for unpaid hills', () => {
  const w = [{at:0,other:1000000,legs:0},{at:day*90,other:6000,legs:0},{at:day*91,other:12000,legs:0}]
  const asOf=(at:number)=>forecast(w,simulate(w,{},'rail-bike',at),'rail-bike',at)
  assert.equal(asOf(day),null)
  assert.equal(asOf(200*day),null)
  const result=asOf(91*day)!
  assert.equal(result.weeklyKm,30*7/90)
  const current=simulate(w,{},'rail-bike',91*day)
  const minimumKm=3600-current.km-current.bankedKm+current.detourKm
  assert.ok(result.weeks!==null&&result.weeks>minimumKm/result.weeklyKm)
  assert.equal(forecast(tour,simulate(tour,{}),'rail-bike',tour.at(-1)!.at),null)
})

test('two recent sessions qualify on day 14, excluding a session exactly 90 days old',()=>{
  const history=[0,77,90].map(n=>({at:n*day,other:600,legs:n?0:70000}))
  const recent=history.slice(1)
  assert.equal(forecast(recent,simulate(recent,{}),'rail-bike',90*day)!.span,14)
  const all=forecast(history,simulate(history,{}),'rail-bike',90*day)!
  assert.equal(all.span,90)
  assert.equal(all.weeklyLegs,0)
  assert.equal(all.weeklyKm,2*7/90)
  assert.equal(forecast(history,simulate(history,{}),'rail-bike',167*day),null)
  const legOnly=history.map(w=>({...w,other:0}))
  assert.equal(forecast(legOnly,simulate(legOnly,{}),'rail-bike',90*day),null)
})

test('an explicit wait can hold a train indefinitely, even with the whole trip banked',()=>{
  const history=[42000,2000000,2000000].map((other,i)=>({at:i*14*day,other,legs:0}))
  const choices={65:'wait'} as const
  const trip=simulate(history,choices)
  assert.ok(trip.bankedKm>3600)
  const saved=structuredClone(history)
  const current=forecast(history,trip,'rail-bike',28*day,choices)!
  assert.equal(current.weeks,null)
  assert.equal(current.hold?.km,65)
  assert.ok(current.stops.every(s=>s.arrival===null))
  const alternate=forecast(history,trip,'rail-bike',28*day,choices,{},'detour')!
  assert.deepEqual(alternate.stops[0].arrival,{at:28*day,workouts:0})
  assert.ok(alternate.weeks!>0)
  assert.deepEqual(history,saved)
  assert.deepEqual(choices,{65:'wait'})
  assert.equal(trip.km,65)
})

test('the sample fir checks real back sets and ignores unrevealed workouts in a replay',()=>{
  const history=tour.slice(0,5).map((w,i)=>({...w,id:'test-'+i}))
  const choices={65:'wait'} as const
  const trip=simulate(history,choices)
  const current=forecast(history,trip,'rail-bike',16*day,choices)!
  const later={at:17*day,other:4000000,legs:4000000}
  assert.deepEqual(forecast([...history,later],trip,'rail-bike',16*day,choices),current)
  assert.equal(current.event?.kind,'automatic')
  assert.equal(current.stops[0].name,'Karlsruhe')
  assert.deepEqual(current.stops[0].arrival,{at:30*day,workouts:4})
  assert.deepEqual(current.stops.at(-1)?.arrival,{at:250*day,workouts:69})
  const detour=forecast(history,trip,'rail-bike',16*day,choices,{},'detour')!
  assert.deepEqual(detour.stops[0].arrival,{at:25*day,workouts:3})
  assert.deepEqual(detour.stops.at(-1),current.stops.at(-1))
  const wait=forecast(history,trip,'rail-bike',16*day,choices,{},'wait')!
  assert.equal(wait.hold?.km,240)
  assert.equal(wait.weeks,null)
})

test('a timed or automatic final detour counts no later workout, including one due at the same time',()=>{
  const sets={back:14,chest:10,core:8,arms:12,shoulders:9}
  const history=[{at:0,legs:463200,other:2232000,sets},{at:13*day,legs:0,other:0}]
  const trip=simulate(history,{})
  const due=forecast(history,trip,'rail-bike',13*day)!
  assert.deepEqual(due.stops.map(s=>s.arrival),[{at:14*day,workouts:0}])
  const chosen={3520:'detour'} as const
  const dates={3520:13.5*day}
  const scheduled=forecast(history,trip,'rail-bike',13*day,chosen,dates)!
  assert.deepEqual(scheduled.stops[0].arrival,{at:dates[3520],workouts:0})
  const waiting=forecast(history,trip,'rail-bike',13*day,chosen,dates,'wait')!
  assert.deepEqual(waiting.stops[0].arrival,{at:14*day,workouts:1})
  assert.equal(waiting.event?.kind,'cleared')
  assert.equal(dates[3520],13.5*day)
})

test('a repeated workout keeps its place among ties and a partial detour gets paid first',()=>{
  const history=[{at:0,legs:0,other:42000},{at:0,legs:0,other:3000},{at:13*day,legs:0,other:0}]
  const choices={65:'detour'} as const
  const trip=simulate(history,choices)
  assert.equal(trip.detourKm,35)
  const result=forecast(history,trip,'rail-bike',13*day,choices)!
  assert.deepEqual(result.stops[0].arrival,{at:14*day,workouts:1})
})

test('heavy trains respect both limits and never fabricate an arrival',()=>{
  const sparse=[{at:0,legs:0,other:10},{at:89*day,legs:0,other:10}]
  const long=forecast(sparse,simulate(sparse,{},'freight'),'freight',89*day)!
  assert.equal(long.limited,false)
  assert.equal(long.weeks,null)
  const dense=Array.from({length:100},(_,i)=>({at:i*day,legs:0,other:1}))
  const result=forecast(dense,simulate(dense,{},'freight'),'freight',99*day)!
  assert.equal(result.limited,true)
  assert.equal(result.weeks,null)
  assert.equal(result.stops[0].arrival,null)
})
