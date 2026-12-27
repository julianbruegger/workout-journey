import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mapTargets} from './mapTargets.ts'
import type {Marker} from './relief.ts'

test('a dense group of rotated station pins leaves the train in place and the camera controls free',()=>{
  const controls={x:197,y:286,w:87,h:26}
  for(let angle=0;angle<360;angle+=15){
    const theta=angle*Math.PI/180
    const original:Marker[]=[0,1,3,10,22,41].map((d,index)=>({
      kind:'station',index,x:132+d*Math.sin(theta),y:216+d*Math.cos(theta),
    }))
    original.push({kind:'here',index:-1,x:132,y:216})
    const targets=mapTargets(original,288,315,[controls])
    assert.equal(targets.length,original.length)
    const used=[controls]
    for(const pin of targets){
      const source=original.find(m=>m.index===pin.index)!
      assert.ok(Math.abs(pin.x-pin.dx-source.x)<1e-8)
      assert.ok(Math.abs(pin.y-pin.dy-source.y)<1e-8)
      if(pin.kind==='here')assert.deepEqual([pin.dx,pin.dy],[0,0])
      const r=pin.kind==='here'?11:13
      assert.ok(pin.x>=r && pin.x<=288-r && pin.y>=r && pin.y<=315-r)
      for(const other of used){
        assert.ok(Math.abs(pin.x-other.x)>=r+other.w || Math.abs(pin.y-other.y)>=r+other.h)
      }
      used.push({x:pin.x,y:pin.y,w:r,h:r})
    }
  }
})

test('zooming does not bring off-screen markers into the visible route',()=>{
  const markers:Marker[]=[-1,0,288,289].map((x,index)=>({kind:'obstacle',index,x,y:145}))
  const visible=mapTargets(markers,288,315,[])
  assert.deepEqual(visible.map(pin=>pin.index),[1,2])
  assert.deepEqual(visible.map(pin=>pin.x-pin.dx),[0,288])
  assert.deepEqual(mapTargets(markers,288,315,[{x:144,y:158,w:144,h:158}]),[])
})

test('a local stop sharing the train position leaves the wheels and reading clear',()=>{
  const pins=mapTargets([
    {kind:'here',x:144,y:100,train:{x:144,y:134,w:12,h:9},index:-1},
    {kind:'station',x:144,y:133,index:0},
    {kind:'obstacle',x:146,y:138,index:1},
  ],288,315,[{x:127,y:144,w:9,h:9}])
  assert.equal(pins.length,3)
  for(const pin of pins.slice(1)){
    assert.ok(Math.abs(pin.x-144)>=25 || Math.abs(pin.y-134)>=22)
    assert.ok(Math.abs(pin.x-127)>=22 || Math.abs(pin.y-144)>=22)
  }
})

test('a zoomed freight train leaves a reachable signal and leader outside the whole train',()=>{
  const train={x:380,y:270,w:225,h:160}
  const targets=mapTargets([{kind:'here',index:-1,x:380,y:80,train},
    {kind:'obstacle',index:0,x:380,y:270}],760,540,[])
  assert.equal(targets.length,2)
  const signal=targets[1]
  assert.ok(Math.abs(signal.y-train.y)>=173)
  assert.deepEqual([signal.x-signal.dx,signal.y-signal.dy],[380,270])
})
