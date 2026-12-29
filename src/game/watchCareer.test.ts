import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,balance,buy,openIncident,respond,startWatch} from '../soc/watch/engine.ts'
import {awards,effectText,position} from '../soc/watch/career.ts'
import {career,gear,prices,rooms} from '../soc/watch/rules.ts'
import {sprites} from '../soc/watch/sprites.ts'

function stocked() {
  const watch=startWatch(0,42)
  watch.ledger.push({kind:'full',amount:8000,day:0})
  for(const n of gear.keys()) {
    assert.ok(buy(watch,n))
    assert.ok(sprites[gear[n].sprite])
    assert.ok(effectText(gear[n]).includes('+'))
  }
  return watch
}

test('the shelf spends 6000 once and cannot buy rank or response badges',()=>{
  const s=stocked()
  assert.equal(prices.reduce<number>((a,b)=>a+b,0),6000)
  assert.equal(Math.min(...prices),150)
  assert.equal(Math.max(...prices),950)
  assert.equal(new Set(gear.map(g=>g.sprite)).size,12)
  assert.equal(balance(s),2200)
  for(const n of gear.keys()) assert.equal(buy(s,n),false)
  assert.equal(position(s).points,0)
  assert.equal(position(s).title,'Night Shift Trainee')
  assert.equal(awards(s).filter(a=>a.earned).length,3)
  assert.equal(buy(startWatch(0,1),11),false)
})

test('the six room tools, beacon and globe add health only on best, never change price',()=>{
  for(const room of rooms) {
    const s=stocked()
    const i=openIncident(s,'High','routine',room)!
    assert.ok(respond(s,i.id,'wrong'))
    assert.equal(s.health,80)
    assert.equal(position(s).points,0)
    assert.ok(respond(s,i.id,'best'))
    assert.equal(s.health,88)
    assert.equal(balance(s),2050)
    assert.equal(position(s).points,4)
    assert.ok(awards(s).find(a=>a.name==='Fresh eyes')?.earned)
    assert.ok(respond(s,1,'acceptable'))
    assert.equal(s.health,88)
    assert.equal(position(s).points,6)
  }
})

test('fern and crew radio add a point when their own conditions apply',()=>{
  const s=stocked()
  assert.ok(respond(s,1,'best'))
  assert.equal(s.health,87)
  advance(s,1)
  assert.equal(s.health,91)
  for(let n=0;n<3;n++) openIncident(s,'Low','absence','Server Room')
  advance(s,1,[{day:1,key:'support',volume:0}])
  assert.equal(s.helped,1)
  assert.equal(s.health,97)
  s.leave=true
  advance(s,8)
  assert.equal(s.health,97)
})

test('all ranks, equipment and twenty achievements persist through a second long absence',()=>{
  const s=startWatch(0,34)
  const ranks=new Set([position(s).rank])
  const earned=new Set<string>()
  let rescued=false
  // This player saves for the rescue kit before the long absence.
  const order=[9,...Array.from(prices.keys()).filter(n=>n!==9)]
  for(let day=0;day<364;day++) {
    if(day>=90&&day<180) continue
    advance(s,day,day%2===0?[{day,key:'workout'+day,volume:0}]:[])
    if(day===180) {
      assert.ok(s.equipment.includes(9))
      assert.equal(s.health,52)
      rescued=true
    }
    while(s.open.length) {
      const i=s.open[0]
      if(day===0) assert.ok(respond(s,i.id,'wrong'))
      assert.ok(respond(s,i.id,'best'))
      ranks.add(position(s).rank)
    }
    while(s.equipment.length<prices.length&&balance(s)>=prices[order[s.equipment.length]]+500) {
      const before=position(s).points
      assert.ok(buy(s,order[s.equipment.length]))
      assert.equal(position(s).points,before)
    }
    const latest=awards(s)
    assert.equal(latest.length,20)
    for(const a of latest) {
      if(earned.has(a.name)) assert.ok(a.earned,a.name)
      if(a.earned) earned.add(a.name)
    }
  }
  assert.ok(rescued)
  assert.equal(ranks.size,career.ranks.length)
  assert.equal(ranks.size,8)
  assert.equal(earned.size,20)
  advance(s,500)
  assert.equal(s.health,20)
  assert.equal(position(s).title,'Head of Security')
  assert.equal(awards(s).filter(a=>a.earned).length,20)
  assert.equal(s.equipment.length,12)
})
