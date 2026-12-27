import {test} from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera,Vector3} from 'three'
import {mapBounds,modelHeight,reliefSurface} from './reliefSurface.ts'

test('the railway follows both triangles of a cell and its outer rim',()=>{
  const at=reliefSurface([[1,3],[7,9]],2,1)
  assert.equal(at(-2,-1),1)
  assert.equal(at(2,1),9)
  assert.equal(at(2,-1),3)
  assert.equal(at(-2,1),7)
  assert.equal(at(0,0),5)
  assert.equal(at(-1,.5),6)
  assert.equal(at(1,-.5),4)
  assert.equal(at(2.01,1),undefined)
  assert.equal(at(2,-1.01),undefined)
})

test('shoreline signs follow each face without folding a lake below ground',()=>{
  const at=reliefSurface([[4,-4], [10,-4]],1,1)
  assert.equal(at(0,-.5),-4)
  assert.equal(at(-.5,0),5.5)
  assert.equal(Math.abs(at(.4,.4)!),4)
  assert.equal(modelHeight(4,.01),400)
  assert.equal(modelHeight(10.09,.011),920)
  assert.equal(modelHeight(0,.006),0)
})

test('extra ridge clearance only widens a landscape local view',()=>{
  const lens={zoom:1,x:0,y:0}
  // Map bounds inside the page gutters and in the full-screen dialog.
  for(const [w,h] of [[288,284],[338,334],[320,494],[375,738]]){
    assert.deepEqual(mapBounds(w,h,false,lens,240),mapBounds(w,h,false,lens))
  }
  assert.equal(mapBounds(667,325,false,lens,240).top,120)
  assert.deepEqual(mapBounds(667,325,true,lens,240),mapBounds(667,325,true,lens))
})

test('the projection uses viewport fractions for pan on both map scales',()=>{
  for(const [width,height] of [[320,710],[812,300],[840,600]])for(const all of [true,false]){
    const camera=new OrthographicCamera()
    const span=mapBounds(width,height,all,{x:0,y:0,zoom:1})
    const moved=mapBounds(width,height,all,{x:.12,y:-.18,zoom:2})
    assert.ok(Math.abs(span.top-(moved.top-moved.bottom))<1e-9)
    Object.assign(camera,moved)
    camera.updateProjectionMatrix()
    const p=new Vector3(0,0,-5).project(camera)
    assert.ok(Math.abs(p.x/2-.12)<1e-9)
    assert.ok(Math.abs(-p.y/2+.18)<1e-9)
    const back=p.unproject(camera)
    assert.ok(back.distanceTo(new Vector3(0,0,-5))<1e-9)
  }
})
