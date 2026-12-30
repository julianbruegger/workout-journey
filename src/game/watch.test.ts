import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,balance,buy,civilDay,cost,openIncident,respond,startWatch,volumeBonus} from '../soc/watch/engine.ts'
import {connections,prices,rooms,rules,type Room} from '../soc/watch/rules.ts'

const lift=(day:number,volume=100,key=String(day))=>({day,volume,key})
const clean=()=>{
  const s=startWatch(0,12)
  s.open=[]
  s.nextRoutine=100
  s.nextMajor=100
  return s
}

test('first connection grants 200 and volume never rewards absolute weight',()=>{
  assert.equal(balance(startWatch(1,0)),200)
  for(const scale of [1,50,1000]) {
    const history=[60,90,110,300].map(v=>v*scale)
    assert.deepEqual([0,20,50,75,100,125,150,240].map(v=>volumeBonus(v*scale,history)),[20,0,0,10,20,30,40,40])
  }
  assert.equal(volumeBonus(500,[100,100,100]),20)
  assert.equal(volumeBonus(500,[0,0,0,0]),20)
})

test('8-week history, duplicate IDs, edit, deletion, same-day import and rollback',()=>{
  const s=startWatch(60,1)
  const old=[lift(3,1),lift(4,100),lift(7,100),lift(9,200),lift(13,200)]
  advance(s,60,old)
  assert.equal(balance(s),200)
  advance(s,60,[...old,old[1],lift(60,150),lift(60,900,'extra')])
  assert.equal(balance(s),340)
  const previous=structuredClone(s)
  advance(s,59,[lift(58)])
  assert.deepEqual(s,previous)
  advance(s,61,[lift(61,500,'60'),lift(61,900,'extra'),lift(61,30,'4')])
  advance(s,62,[])
  assert.deepEqual(s.ledger,previous.ledger)
  assert.equal(s.lastWorkout,60)
})

test('four full rewards per rolling week, reduced rewards never extend the cap',()=>{
  const s=startWatch(0,1)
  advance(s,7,Array.from({length:8},(_,day)=>lift(day)).reverse())
  assert.deepEqual(s.ledger.map(t=>t.amount),[200,140,140,140,140,40,40,40,140])
  const late=startWatch(0,1)
  advance(late,5,[1,2,3,4].map(day=>lift(day)))
  advance(late,5,[lift(0)])
  assert.equal(late.ledger.at(-1)?.kind,'reduced')
})

test('calendar days cross both US DST boundaries despite 23 and 25 hour days',()=>{
  const before=process.env.TZ
  try {
    process.env.TZ='America/New_York'
    for(const [month,d,h] of [[2,8,23],[10,1,25]]) {
      const a=new Date(2026,month,d), b=new Date(2026,month,d+1)
      assert.equal((+b-+a)/3600000,h)
      assert.equal(civilDay(b)-civilDay(a),1)
    }
  } finally {
    if(before===undefined) delete process.env.TZ
    else process.env.TZ=before
  }
})

test('two safe days and only completed inactive days count',()=>{
  const s=clean()
  advance(s,3,[lift(0)])
  assert.equal(s.open.length,0)
  const trained=structuredClone(s)
  advance(trained,4,[lift(3)])
  assert.equal(trained.open.length,0)
  advance(s,4)
  assert.equal(s.open[0].cause,'absence')
  advance(s,6)
  assert.equal(s.open.length,2)
})

test('escalation on duty days 4 and 8 and exactly one spread after four high days',()=>{
  const s=clean()
  const incident=openIncident(s,'Low','routine','Mail Gateway')!
  for(let day=1;day<=16;day++) {
    advance(s,day,[lift(day)])
    assert.equal(incident.level,day<4?'Low':day<8?'Medium':'High')
    assert.equal(s.open.length,day<12?1:2)
  }
  assert.equal(s.open[1].cause,'spread')
  assert.equal(s.open[1].room,'Identity Vault')
})

test('routine drain caps at four plus five for a major, leave freezes all timers',()=>{
  const s=clean()
  for(const room of rooms.slice(0,4)) openIncident(s,'High','routine',room)
  openIncident(s,'Major','major','Cloud Deck')
  assert.equal(openIncident(s,'Low','routine','Mail Gateway'),undefined)
  advance(s,1)
  assert.equal(s.health,71)
  s.leave=true
  assert.equal(respond(s,s.open[0].id,'best'),false)
  const copy=structuredClone(s)
  advance(s,91)
  assert.deepEqual(s,{...copy,day:91})
  advance(s,91,[lift(91)])
  assert.equal(s.leave,false)
  assert.equal(balance(s),340)
  assert.deepEqual(s.open.map(i=>i.level),['Major'])
  const empty=clean()
  empty.leave=true
  advance(empty,90)
  assert.equal(empty.health,80)
})

test('majors require a workout within the last seven completed days and cost 240 over 3 stages',()=>{
  for(const day of [0,1]) {
    const s=clean()
    s.nextMajor=8
    advance(s,8,[lift(day)])
    const major=s.open.find(i=>i.level==='Major')
    if(day===0) {assert.equal(major,undefined); continue}
    assert.ok(major)
    for(let stage=1;stage<=3;stage++) {
      const target:Room=major.target
      assert.equal(major.stage,stage)
      assert.equal(cost(major),80)
      assert.ok(respond(s,major.id,'best'))
      if(stage<3) assert.equal(major.room,target)
    }
    assert.equal(balance(s),100)
    assert.equal(s.majors,1)
    assert.equal(respond(s,major.id,'best'),false)
  }
})

test('colleagues repair oldest routine cases once every seven days and never resolve the major',()=>{
  const s=clean()
  const add=()=>openIncident(s,'Low','routine','Network Core')!
  add()
  const major=openIncident(s,'Major','major','Cloud Deck')!
  const recent=[add(),add()]
  advance(s,0,[lift(0)])
  assert.deepEqual(s.open,[major,...recent])
  assert.equal(s.health,85)
  assert.equal(s.helped,1)
  add()
  advance(s,6,[lift(3),lift(6)])
  assert.equal(s.helped,1)
  advance(s,7,[lift(7)])
  assert.equal(s.helped,2)
  assert.ok(s.open.includes(major))
  assert.equal(s.open.length,3)
})

test('a 90-day absence cannot erase equipment or bury a returning player',()=>{
  const s=startWatch(0,9)
  advance(s,0,[lift(0)])
  assert.ok(buy(s,0))
  assert.equal(buy(s,0),false)
  advance(s,90)
  assert.equal(s.health,20)
  assert.equal(s.open.length,5)
  advance(s,90,[lift(90)])
  assert.equal(s.health,50)
  assert.equal(s.comebacks,1)
  assert.deepEqual(s.open.map(i=>i.level),['Medium'])
  assert.deepEqual(s.equipment,[0])
})

test('wrong spends a quarter, acceptable schedules a connected consequence with no health gift',()=>{
  for(let seed=0;seed<100;seed++) {
    const s=startWatch(0,seed)
    s.nextRoutine=100
    const i=s.open[0]
    assert.ok(respond(s,i.id,'wrong'))
    assert.equal(balance(s),192.5)
    assert.equal(s.open[0].attempts,1)
    assert.ok(respond(s,i.id,'acceptable'))
    assert.equal(s.health,80)
    assert.equal(balance(s),162.5)
    const due=s.pending[0].due
    assert.ok(due>=3&&due<=6)
    advance(s,due-1,[lift(2)])
    assert.equal(s.open.length,0)
    advance(s,due,[lift(due-1)])
    assert.equal(s.open[0].room,i.target)
    assert.equal(s.open[0].level,'Low')
  }
})

test('seeded histories and choices reproduce every entry and preserve invariants',()=>{
  function play(seed:number) {
    const s=startWatch(0,seed)
    for(let d=0;d<128;d++) {
      const len=s.ledger.length
      const prev=s.ledger[len-1]
      const workout=lift(d,100,'workout-'+Math.floor(d/3))
      advance(s,d,[workout,workout])
      assert.ok(s.open.length<=5)
      for(const i of s.open.slice()) {
        assert.ok((connections[i.room] as readonly string[]).includes(i.target))
        const before=balance(s)
        const success=respond(s,i.id,(['wrong','acceptable','best'] as const)[(d+seed+i.id)%3])
        if(!success) assert.equal(balance(s),before)
      }
      buy(s,d%prices.length)
      assert.ok(s.health>=rules.minHealth&&s.health<=rules.maxHealth)
      assert.equal(s.ledger[len-1],prev)
      assert.ok(balance(s)>=0)
    }
    assert.equal(s.ledger.filter(t=>t.kind==='full'||t.kind==='reduced').length,43)
    return s
  }
  for(let seed=0;seed<64;seed++) assert.deepEqual(play(seed),play(seed))
})

test('a comeback clears overdue work for good, including after resolving the survivor',()=>{
  for(const day of [14,21,28,90]) for(let seed=0;seed<500;seed++) {
    const s=startWatch(0,seed)
    advance(s,day)
    const waiting=s.pending.length
    assert.ok(waiting>0)
    advance(s,day,[lift(day)])
    assert.equal(s.covered,waiting)
    assert.deepEqual(s.pending,[])
    assert.equal(s.helped,4)
    assert.equal(s.open.length,1)
    assert.equal(s.open[0].level,'Medium')
    const serial=s.serial
    const due=s.nextRoutine===s.duty+1
    if(seed%2===0) assert.ok(respond(s,s.open[0].id,'best'))
    const retained=structuredClone(s.open)
    advance(s,day+1)
    assert.deepEqual(s.open.filter(i=>i.id<=serial),retained)
    const arrivals=s.open.filter(i=>i.id>serial)
    assert.ok(arrivals.every(i=>i.cause==='routine'))
    assert.equal(arrivals.length,Number(due))
    assert.equal(s.open.length,Number(due)+seed%2)
  }
})

test('a comeback preserves future consequences and never lets a survivor spread twice',()=>{
  const s=clean()
  const prior=openIncident(s,'Low','routine','Cloud Deck')!
  assert.ok(respond(s,prior.id,'acceptable'))
  const future=structuredClone(s.pending)
  const survivor=openIncident(s,'High','routine','Mail Gateway')!
  survivor.spread=true
  s.leave=true
  advance(s,14,[lift(14)])
  assert.equal(survivor.level,'Medium')
  assert.deepEqual(s.pending,future)
  advance(s,22,[lift(17),lift(20)])
  assert.equal(survivor.level,'High')
  assert.equal(s.open.length,2)
  assert.equal(s.open[1].cause,'follow-up')
  assert.equal(s.open[1].room,prior.target)
})
