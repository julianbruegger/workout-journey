import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import type {Vehicle} from '../game/engine.ts'
import {diversionSpan,makeDiversion,placeDiversion} from './diversion.ts'
import {makeVehicle} from './models.ts'
import {approach,frameRide} from './rideCamera.ts'
import {release} from './world.ts'

test('the sign stands on the kerb, follows the moving deck and releases a single mesh',()=>{
  const sign=makeDiversion()
  new T.Scene().add(sign)
  const [mesh]=sign.children
  assert.equal(sign.children.length,1)
  assert.ok(mesh instanceof T.Mesh && mesh.castShadow && mesh.receiveShadow)
  const {position,normal,color}=mesh.geometry.attributes
  assert.ok(position.count/3<400)
  for(const attribute of [position,normal,color])assert.ok(attribute.array.every(Number.isFinite))
  const vector=new T.Vector3()
  for(let i=0;i<normal.count;i++)assert.ok(Math.abs(vector.fromBufferAttribute(normal,i).length()-1)<1e-5)
  placeDiversion(sign,'rail-bike',false,0,0)
  const origin=sign.position.clone()
  assert.equal(origin.z,1.57)
  assert.ok(Math.abs(new T.Box3().setFromObject(sign,true).min.y+.14*sign.scale.y)<1e-5)
  placeDiversion(sign,'rail-bike',false,3.2,.155)
  assert.equal(sign.position.x,origin.x+3.2)
  assert.equal(sign.position.y,sign.position.x*.155)
  let disposed=0
  for(const resource of [mesh.geometry,mesh.material])resource.addEventListener('dispose',()=>disposed++)
  release(sign)
  assert.equal(sign.parent,null)
  assert.equal(disposed,2)
})

function project(model:T.Group,camera:T.PerspectiveCamera,faceOnly=false){
  const box=new T.Box3(),point=new T.Vector3()
  const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  model.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const points=mesh.geometry.attributes.position
    const matrix=view.clone().multiply(mesh.matrixWorld)
    for(let i=0;i<points.count;i++){
      if(faceOnly && points.getZ(i)<.24)continue
      box.expandByPoint(point.fromBufferAttribute(points,i).applyMatrix4(matrix))
    }
  })
  return box
}

for(const vehicle of Object.keys(approach) as Vehicle[])test(vehicle+' leaves the diversion arrow visible in both cameras',()=>{
  const train=makeVehicle(vehicle),sign=makeDiversion()
  train.position.x=-.68
  train.updateMatrixWorld()
  try{
    for(const riding of [true,false]){
      placeDiversion(sign,vehicle,riding,0,0)
      sign.updateMatrixWorld()
      const limits=new T.Box3().setFromObject(sign,true)
      const car=new T.Box3().setFromObject(train,true)
      assert.ok(limits.min.z>car.max.z && limits.min.x>car.max.x)
      for(const [w,h] of [[320,166],[390,252],[320,294],[601,240],[1366,340],[1920,525]]){
        const camera=new T.PerspectiveCamera(32,w/h,.15,350)
        const turns=riding?[-.24,0,.215]:[-.57,.34,.62]
        const lifts=riding?[-.05,0,.19]:[-.018,.052,.36]
        for(const turn of turns)for(const lift of lifts){
          if(riding)frameRide(camera,vehicle,0,{turn,lift,close:false},h)
          else{
            const d=diversionSpan(vehicle,camera.aspect)/(2*Math.tan(camera.fov*Math.PI/360))
            const target=vehicle==='freight'?1.05:1.4
            camera.position.set(-Math.sin(turn)*d,target+lift*d,Math.cos(turn)*d)
            camera.lookAt(0,target,0)
          }
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
          const {min,max}=project(sign,camera)
          const plate=project(sign,camera,true)
          const pose=JSON.stringify({w,h,riding,turn,lift})
          assert.ok(min.x>-1 && max.x<1 && min.y>-1 && max.y<1 && min.z>-1 && max.z<1,pose)
          assert.ok(min.x>project(train,camera).max.x,pose)
          assert.ok((plate.max.x-plate.min.x)*w/2>15,pose)
          assert.ok((plate.min.y+1)*h/2>(w>800?58:40),pose)
        }
      }
    }
  }finally{
    release(train)
    release(sign)
  }
})
