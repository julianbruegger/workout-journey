import {test} from 'node:test'
import assert from 'node:assert/strict'
import {radio} from '../soc/watch/radio.ts'
import {sprites} from '../soc/watch/sprites.ts'

test('radio story has three voices, sixty distinct lines, twelve events and a ten-visit quiet period',()=>{
  const visits=Array.from({length:60},(_,i)=>radio(i))
  assert.equal(new Set(visits.map(v=>v.line)).size,60)
  assert.equal(new Set(visits.map(v=>v.speaker)).size,3)
  const props=new Set(visits.map(v=>v.prop).filter(Boolean))
  assert.equal(props.size,12)
  for(const prop of props) assert.ok(sprites[prop],prop)
  for(let day=10;day<135;day++) for(let offset=1;offset<=10;offset++)
    assert.notEqual(radio(day-offset).line,radio(day).line)
})

test('Pip varies both pet replies and quiet desk remarks for ten visits',()=>{
  for(const field of ['cache','quiet'] as const) {
    for(let visit=10;visit<135;visit++) {
      assert.ok(radio(visit)[field])
      for(let gap=1;gap<=10;gap++) assert.notEqual(radio(visit-gap)[field],radio(visit)[field])
    }
  }
})
