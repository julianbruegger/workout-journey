import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simulate,type Workout} from './engine.ts'
import {journalEntry,journalWeeks,type JournalSource} from './journal.ts'
import {day} from './timeline.ts'

function source(workouts:Workout[],now:number,live=false):JournalSource{
  return {workouts,now,live,vehicle:'rail-bike',trip:simulate(workouts,{},'rail-bike',now),choices:{},detourTimes:{}}
}

test('demo pages use relative weeks and count a stationary workout and a savings release separately',()=>{
  const book=source([{at:0,legs:0,other:42000},{at:7*day,legs:48000,other:0,sets:{legs:8}},
    {at:7*day,legs:1500,other:0,sets:{legs:2}}],8*day)
  const weeks=journalWeeks(book)
  assert.deepEqual(weeks,[{start:7*day,end:8*day},{start:0,end:7*day-1}])
  const recent=journalEntry(book,weeks[0])
  assert.equal(recent.count,2)
  assert.equal(recent.earnedKm,0)
  assert.equal(recent.travelKm,5)
  assert.equal(recent.releasedKm,5)
  assert.equal(recent.sets,10)
  assert.equal(recent.ascent,160)
  assert.equal(recent.after.legKg,1500)
  assert.equal(journalEntry(book,weeks[1]).after.bankedKm,5)
})

test('an automatic bypass has its own page between workouts, including the exact payment from savings',()=>{
  const book=source([{at:0,other:42000,legs:0},{at:21*day,other:27000,legs:0}],21*day)
  const weeks=journalWeeks(book)
  assert.deepEqual(weeks.map(w=>w.start),[21*day,14*day,0])
  const timed=journalEntry(book,weeks[1])
  assert.equal(timed.count,0)
  assert.equal(timed.detourKm,5)
  assert.equal(timed.releasedKm,5)
  assert.equal(timed.events[0].kind,'automatic')
  const final=journalEntry(book,weeks[0])
  assert.equal(final.travelKm,45)
  assert.equal(final.detourKm,40)
  assert.equal(final.after.km,70)
})

test('linked weeks use local Monday midnight on both sides of the March clock change',()=>{
  const start=new Date(2026,2,23).getTime()
  const monday=new Date(2026,2,30).getTime()
  const book=source([{at:monday-1,other:6000,legs:0},{at:monday,other:12000,legs:0}],monday+500,true)
  const weeks=journalWeeks(book)
  assert.deepEqual(weeks,[{start:monday,end:monday+500},{start,end:monday-1}])
  assert.equal(journalEntry(book,weeks[0]).travelKm,20)
  assert.equal(journalEntry(book,weeks[1]).travelKm,10)
})

test('arrival limits the last page and prevents later workouts reopening the journal',()=>{
  const book=source([{at:day,other:2160000,legs:600000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}},
    {at:8*day,other:42000,legs:0}],8*day)
  assert.deepEqual(journalWeeks(book),[{start:0,end:day}])
  assert.equal(journalEntry(book,journalWeeks(book)[0]).count,1)
  assert.deepEqual(journalWeeks(source([],0)),[])
})
