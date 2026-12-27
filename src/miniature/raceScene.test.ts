import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {raceStage} from './raceScene.ts'
import {release} from './world.ts'

function projected(model:T.Group,camera:T.PerspectiveCamera,cabOnly=false){
  const box=new T.Box3(),vertex=new T.Vector3()
  const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  model.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const points=mesh.geometry.attributes.position
    const matrix=view.clone().multiply(mesh.matrixWorld)
    for(let i=0;i<points.count;i++){
      // On a phone the two freight wagons may trail off the left of the frame.
      if(cabOnly && points.getX(i)<2)continue
      box.expandByPoint(vertex.fromBufferAttribute(points,i).applyMatrix4(matrix))
    }
  })
  return box
}

test('the race starts level and keeps the bike and locomotive apart throughout the camera move',()=>{
  const {scene,camera,bike,freight,place}=raceStage()
  try{
    const nose=(model:T.Group)=>new T.Box3().setFromObject(model,true).max.x
    for(const [w,h] of [[280,180],[320,180],[375,190],[480,215],[680,245]]){
      let lead=0
      for(let frame=0;frame<=32;frame++){
        place(frame/32,w/h)
        scene.updateMatrixWorld()
        const cyclist=projected(bike,camera)
        const train=projected(freight,camera,true)
        const label=JSON.stringify({w,h,frame})
        for(const {min,max} of [cyclist,train]){
          assert.ok(min.x>-.98 && max.x<.98 && min.y>-.98 && max.y<.98,label)
          assert.ok((max.x-min.x)*w/2>35,label)
        }
        assert.ok((train.min.y-cyclist.max.y)*h/2>2,label)
        const separation=nose(bike)-nose(freight)
        if(!frame){
          assert.ok(Math.abs(separation)<1e-6,label)
          assert.ok(Math.abs(cyclist.max.x-train.max.x)*w/2<6,label)
        }
        assert.ok(separation>=lead,label)
        lead=separation
      }
      assert.ok(lead>10)
    }
  }finally{release(scene)}
})

test('restarting restores the same pose and shared bridge geometry is released once',()=>{
  const {scene,camera,bike,freight,near,far,place}=raceStage()
  const front=near.children[0],rear=far.children[0]
  assert.ok(front instanceof T.Mesh && rear instanceof T.Mesh)
  assert.equal(front.geometry,rear.geometry)
  let disposed=0
  front.geometry.addEventListener('dispose',()=>disposed++)
  const pose=()=>{
    scene.updateMatrixWorld()
    return [camera.matrixWorld.toArray(),projected(bike,camera),projected(freight,camera)]
  }
  place(0,1.8)
  const first=pose()
  place(1,2.7)
  assert.notDeepEqual(pose(),first)
  place(0,1.8)
  assert.deepEqual(pose(),first)
  release(scene)
  assert.equal(disposed,1)
})
