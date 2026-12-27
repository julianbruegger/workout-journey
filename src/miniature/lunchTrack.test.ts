import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {raceStage} from './raceScene.ts'
import {release} from './world.ts'
import {lunchRace} from '../game/berta.ts'

function bounds(model:T.Group,camera:T.PerspectiveCamera){
  const box=new T.Box3(),p=new T.Vector3()
  const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  model.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const matrix=view.clone().multiply(mesh.matrixWorld)
    const points=mesh.geometry.attributes.position
    for(let i=0;i<points.count;i++)box.expandByPoint(p.fromBufferAttribute(points,i).applyMatrix4(matrix))
  })
  return box
}

test('the finish stripes line up with the leading nose and the lanes stay separate',()=>{
  const stage=raceStage()
  const {scene,camera,freight,bike,near,place}=stage
  try{
    assert.equal(stage.lunch,undefined)
    for(const [w,h] of [[280,162],[301,122],[366,191],[680,245],[680,106]]){
      for(const kg of [2400,8000,42000]){
        const race=lunchRace(kg)
        for(let i=0;i<=12;i++){
          const t=i/12
          place(t,w/h,{train:race.train*t,cow:race.cow*t})
          scene.updateMatrixWorld()
          const track=stage.lunch!
          assert.ok(!bike.visible && !near.visible && track.group.visible)
          const [meadow,bridge]=track.lines.map(line=>line.position.clone().project(camera))
          assert.ok(Math.abs(meadow.x-bridge.x)<1e-6)
          assert.ok(meadow.y>-.97 && meadow.x<.9)
          const cow=bounds(track.cow,camera),train=bounds(freight,camera)
          assert.ok(cow.min.x>-.98 && cow.min.y>-.98 && train.max.y<.98)
          assert.ok((train.min.y-cow.max.y)*h/2>1)
          if(!i||race.winner==='tie')assert.ok(Math.abs(train.max.x-cow.max.x)*w/2<5)
          if(i===12){
            assert.ok(Math.abs(Math.max(train.max.x,cow.max.x)-meadow.x)*w/2<4)
            if(race.winner==='train')assert.ok(train.max.x>cow.max.x)
            if(race.winner==='cow')assert.ok(cow.max.x>train.max.x)
          }
        }
      }
    }
    place(0,2)
    assert.ok(bike.visible && near.visible)
    assert.equal(stage.lunch!.group.visible,false)
    let freed=0
    stage.lunch!.cow.traverse(obj=>{if(obj instanceof T.Mesh)obj.geometry.addEventListener('dispose',()=>freed++)})
    release(scene)
    assert.equal(freed,1)
  }catch(error){release(scene);throw error}
})
