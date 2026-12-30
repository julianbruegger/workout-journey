import assert from 'node:assert/strict'
import test from 'node:test'
import {balance,buy,advance,respond} from '../soc/watch/engine.ts'
import {changes} from '../soc/watch/handover.ts'
import {assignOpen,fresh,parseSave,sync,type Save} from '../soc/watch/save.ts'

const now=Date.parse('2026-05-12T12:00:00Z')
const reload=(save:Save)=>parseSave(JSON.stringify(save))

test('a new same-day workout ends leave once, without a second reward or an extra day',()=>{
  const save=fresh(now,null,0)
  const s=save.watch
  const today=s.day
  const first={key:'one',volume:50,at:now+1000}
  const second={key:'two',volume:55,at:now+2000}
  const read=(lifts:typeof first[])=>sync(save,today,{scope:'linked',lifts})
  read([first])
  s.leave=true
  const before=structuredClone(s)
  read([first,{...first,volume:100}])
  assert.deepEqual(s,before)
  read([first,second])
  assert.equal(s.leave,false)
  assert.equal(s.duty,0)
  assert.equal(balance(s),340)
  assert.deepEqual(s.ledger,before.ledger)
  assert.match(changes(before,s)!.text,/Leave ended.+already paid/)
  s.leave=true
  read([second])
  assert.equal(s.leave,true)
  assert.deepEqual(reload(save),save)
})

test('nested save damage cannot turn into a broken shift or duplicate deposits',()=>{
  const save=fresh(now,null,0)
  const s=save.watch
  advance(s,s.day,[{day:s.day,key:'lift',volume:0}])
  const damaged:Array<(data:Save)=>void>=[
    data=>Object.assign(data.watch,{seen:[]}),
    data=>Object.assign(data,{counts:'broken'}),
    data=>Object.assign(data.counts,{[data.cases[1].brief]:'broken'}),
    data=>Object.assign(data.watch,{pending:[null]}),
    data=>Object.assign(data.watch,{pending:[{due:1,room:'missing',cause:'spread'}]}),
    data=>Object.assign(data.watch.open[0],{level:'Major',stage:4}),
    data=>Object.assign(data.watch.open[0],{since:42}),
    data=>Object.assign(data.cases[1],{variant:2}),
    data=>data.watch.ledger.push(s.ledger[0]),
    data=>data.watch.ledger.push(s.ledger[1]),
    data=>data.watch.ledger.push({kind:'best',ref:1,room:'Cloud Deck',amount:20,day:s.day}),
    data=>data.watch.ledger.push({kind:'equipment',ref:0,amount:-150,day:s.day}),
  ]
  for(const damage of damaged) {
    const bad=structuredClone(save)
    damage(bad)
    assert.equal(reload(bad),undefined,String(damage))
  }
})

test('a valid shift round-trips late deposits, half credits, pending work and a long absence',()=>{
  const save=fresh(now,null,0)
  const s=save.watch
  const id=s.open[0].id
  assert.ok(respond(s,id,'wrong'))
  assert.ok(respond(s,id,'acceptable'))
  assert.ok(buy(s,0))
  assignOpen(save)
  assert.equal(balance(s),12.5)
  assert.equal(s.pending.length,1)
  assert.deepEqual(reload(save),save)
  for(const offset of [1,2,3,4,0,5,90,200,365]) {
    const day=s.started+offset
    advance(s,Math.max(day,s.day),[{day,key:String(day),volume:100}])
    assignOpen(save)
    assert.deepEqual(reload(save),save)
  }
})
