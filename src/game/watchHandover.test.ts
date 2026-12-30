import test from 'node:test'
import assert from 'node:assert/strict'
import {byUrgency,changes,handover,timing} from '../soc/watch/handover.ts'
import {advance,balance,buy,openIncident} from '../soc/watch/engine.ts'
import {fresh,assignOpen} from '../soc/watch/save.ts'

test('the 30-day handover offers one affordable response and updates after a purchase',()=>{
  const save=fresh(Date.parse('2026-01-05T12:00:00Z'),null,0)
  const s=save.watch
  s.seed=12
  const before=structuredClone(s)
  advance(s,s.day+30)
  assignOpen(save)
  const change=changes(before,s)
  const describe=()=>handover(save,s.open.toSorted(byUrgency),change)
  assert.equal(s.open.length,5)
  assert.equal(balance(s),200)
  assert.match(describe(),/30 days later.+Health −60.+120 credits/)
  assert.doesNotMatch(describe(),/5 affordable/)
  assert.equal(change?.parcel,false)
  assert.ok(buy(s,0))
  assert.match(describe(),/Read for free.+70 more credits/)
  const past=structuredClone(s)
  advance(s,s.day,[{key:'today',day:s.day,volume:0}])
  assignOpen(save)
  const delivery=changes(past,s)
  assert.match(delivery!.text,/1 workout delivered \+140 credits.+Welcome back.+Crew cleared 4.+Health \+30/)
  assert.equal(delivery?.parcel,true)
  assert.match(handover(save,s.open,delivery),/60 credits/)
  assert.equal(changes(s,structuredClone(s)),undefined)
})

test('an unaffordable High does not hide an affordable report',()=>{
  const save=fresh(Date.now(),null,0)
  const s=save.watch
  const high=openIncident(s,'High','routine','Cloud Deck')!
  assignOpen(save)
  assert.ok(buy(s,0))
  const queue=s.open.toSorted(byUrgency)
  assert.equal(queue[0],high)
  assert.match(handover(save,queue),/Mail Gateway fix costs 30 credits/)
  assert.match(timing(s,high),/Spreads to Mail Gateway in 4 days/)
  advance(s,s.day+4)
  assert.match(timing(s,high),/Spread triggered/)
  s.leave=true
  assert.doesNotMatch(handover(save,queue),/needs|costs|lost/)
})

test('deliveries total only new deposits and explain the day count',()=>{
  const s=fresh(Date.now(),null,0).watch
  const before=structuredClone(s)
  const history=Array.from({length:5},(_,n)=>({key:String(n),day:s.day+n,volume:0}))
  advance(s,s.day+4,history)
  assert.match(changes(before,s)!.text,/4 days later. 5 workouts delivered \+600 credits/)
  assert.match(changes(before,s)!.text,/1 reduced reward after 4 full rewards in 7 days/)
  const current=structuredClone(s)
  advance(s,s.day,history)
  assert.equal(changes(current,s),undefined)
})

test('the next full reward follows the oldest of the last four full payments',()=>{
  const s=fresh(Date.now(),null,0).watch
  for(let offset=0;offset<=7;offset++) {
    const day=s.started+offset
    const before=structuredClone(s)
    advance(s,day,[{key:String(offset),day,volume:0}])
    const message=changes(before,s)!.text
    if(offset>=4&&offset<=6) {
      assert.match(message,/delivered \+40 credits/)
      assert.match(message,/Full reward returns on Day 8/)
    } else {
      assert.match(message,/delivered \+140 credits/)
      assert.doesNotMatch(message,/reduced reward|Full reward returns/)
    }
  }
})

test('pending reports stay visible through a pause and arrive separately from fresh reports',()=>{
  const save=fresh(Date.now(),null,0)
  const s=save.watch
  s.open=[]
  s.nextRoutine=1
  s.pending.push({room:'Identity Vault',cause:'follow-up',due:1})
  const note=()=>handover(save,s.open)
  assert.match(note(),/No open reports.+1 follow-up in Identity Vault in 1 day/)
  assert.doesNotMatch(note(),/All clear/)
  s.leave=true
  assert.doesNotMatch(note(),/follow-up|All clear/)
  s.leave=false
  const before=structuredClone(s)
  advance(s,s.day+1)
  assert.match(changes(before,s)!.text,/1 new report. 1 follow-up from earlier incidents/)
})
