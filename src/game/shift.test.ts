import assert from 'node:assert/strict'
import test from 'node:test'
import {advanceShift, answerCall, callChoices, callFinding, dayOf, newShift, parseShift} from './shift.ts'

const live=(day:number)=>({day,demo:0,live:true})
const demo=(demo:number,day=10)=>({day,demo,live:false})
const lift=(day:number)=>({at:day*86400000,legs:1000,other:0})

test('a new shift starts fresh, with two UTC rest days and at most three calls',()=>{
  assert.equal(dayOf(86400000-1),0)
  assert.equal(dayOf(86400000),1)
  const first=advanceShift(undefined,live(10),[])
  assert.deepEqual(first,newShift(live(10)))
  const second=advanceShift(first,live(12),[])
  assert.deepEqual(second.pending,[])
  const third=advanceShift(second,live(13),[])
  assert.deepEqual(third.pending,[1])
  assert.equal(advanceShift(third,live(13),[]),third)
  assert.deepEqual(advanceShift(third,live(90),[]).pending,[1,2,3])
  assert.deepEqual(advanceShift(undefined,live(15),[lift(10)]).pending,[1,2,3])
})

test('workouts break gaps even while away, and never erase calls already due',()=>{
  const base=newShift(live(10))
  const history=[lift(14),lift(16),lift(17)]
  const next=advanceShift(base,live(20),history)
  assert.equal(next.quiet,3)
  assert.deepEqual(next.pending,[1,2])
  const synced=advanceShift(next,live(20),[...history,lift(20)])
  assert.equal(synced.quiet,0)
  assert.deepEqual(synced.pending,[1,2])
  assert.equal(advanceShift(synced,live(22),history).pending.length,2)
  assert.equal(advanceShift(synced,live(23),history).pending.length,3)
  const empty={...lift(12),legs:0}
  assert.equal(advanceShift(base,live(13),[empty]).pending.length,1)
  assert.equal(advanceShift(base,live(13),[{...empty,sets:{legs:1}}]).pending.length,0)
})

test('first demo workout, skipped days, source changes and clock rollback preserve outstanding calls',()=>{
  const idle=advanceShift(newShift(demo(-1)),demo(-1,13),[])
  assert.equal(idle.pending.length,1)
  const started=advanceShift(idle,demo(0,13),[lift(0)])
  assert.equal(started.quiet,0)
  const returned=advanceShift(started,demo(1,17),[lift(0),lift(1)])
  assert.equal(returned.quiet,0)
  assert.deepEqual(returned.pending,[1,2])
  const skipped=advanceShift(started,demo(8,13),[lift(0)])
  assert.deepEqual(skipped.pending,[1,2,3])
  assert.equal(advanceShift(skipped,demo(8,13),[lift(0)]),skipped)
  assert.equal(advanceShift(skipped,demo(9,13),[lift(0),lift(9)]).quiet,0)
  assert.deepEqual(advanceShift(skipped,demo(-1,13),[]).pending,skipped.pending)
  const linked=advanceShift(idle,live(22),[lift(1)])
  assert.equal(linked.quiet,0)
  assert.equal(advanceShift(linked,live(21),[]),linked)
  assert.deepEqual(advanceShift(linked,live(23),[]).pending,[1])
})

test('calls rotate without repeating a pending report, charging or replaying the backlog',()=>{
  let s=advanceShift(undefined,live(40),[lift(10)])
  for(let day=40;day<53;day++) {
    const cases=s.pending.map(callFinding)
    assert.equal(new Set(cases.map(f=>f.title)).size,3)
    const f=cases[2]
    assert.equal(f.cost,0)
    assert.equal(new Set(callChoices(f)).size,3)
    assert.ok(callChoices(f).includes(f.fix))
    assert.equal(answerCall(s,f,'wrong'),s)
    s=answerCall(s,f,f.fix)
    assert.equal(answerCall(s,f,f.fix),s)
    assert.deepEqual(s.pending,[1,2])
    assert.deepEqual(parseShift(JSON.stringify(s)),s)
    assert.equal(advanceShift(s,live(day),[]),s)
    s=advanceShift(s,live(day+1),[])
  }
  assert.equal(s.answered,13)
})

test('malformed shift data is ignored',()=>{
  const base={...newShift(live(50)),serial:4}
  for(const v of [null,'{','{}',...[{pending:[1,1]},{pending:[1,2,3,4]},{pending:[5]},{quiet:-1},{demo:-4},{day:1.1}].map(s=>JSON.stringify({...base,...s}))]) {
    assert.equal(parseShift(v),undefined)
  }
})
