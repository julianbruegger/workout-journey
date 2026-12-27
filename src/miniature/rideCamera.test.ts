import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {obstacles,type Vehicle} from '../game/engine.ts'
import {makeMovingVehicle} from './models.ts'
import {approach,frameRide} from './rideCamera.ts'
import {landscape} from './landscape.ts'
import {makeStop} from './stops.ts'
import {release} from './world.ts'

test('switching perspectives reuses the scenery and releases the hidden horizon on exit',()=>{
  for(let region=0;region<6;region++){
    const {group,bridge,forward}=landscape(region,false)
    const visible=()=>{
      const meshes:string[]=[]
      group.traverseVisible(o=>{if(o instanceof T.Mesh)meshes.push(o.uuid)})
      return meshes
    }
    const valley=visible()
    assert.equal(group.getObjectByName('Forward ranges'),undefined)
    forward(true,0)
    const rear=visible()
    assert.notDeepEqual(rear,valley)
    const allocated=new Set<T.BufferGeometry>()
    const disposed=new Set<T.BufferGeometry>()
    group.traverse(o=>{
      if(!(o instanceof T.Mesh || o instanceof T.Line))return
      allocated.add(o.geometry)
      o.geometry.addEventListener('dispose',()=>disposed.add(o.geometry))
    })
    const tunnel=group.getObjectByName('Mountain tunnel')
    assert.equal(!!tunnel,region===0 || region===1 || region===5)
    for(const grade of [0,.155,.068,0]){
      group.position.x=grade*20-1.5
      forward(true,grade)
      assert.deepEqual(visible(),rear)
      if(tunnel)assert.equal(tunnel.position.y,(tunnel.position.x+group.position.x)*grade)
      forward(false,grade)
      assert.deepEqual(visible(),valley)
      assert.equal(disposed.size,0)
    }
    release(group)
    release(bridge)
    assert.deepEqual(disposed,allocated)
  }
})

function projectedBounds(model:T.Group,camera:T.PerspectiveCamera){
  const result=new T.Box3(),p=new T.Vector3()
  const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  model.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const points=mesh.geometry.attributes.position
    const matrix=view.clone().multiply(mesh.matrixWorld)
    for(let i=0;i<points.count;i++)result.expandByPoint(p.fromBufferAttribute(points,i).applyMatrix4(matrix))
  })
  return result
}

for(const vehicle of Object.keys(approach) as Vehicle[])test(vehicle+' stays in the Ride frame with a clear view of the signal',()=>{
  const {group}=makeMovingVehicle(vehicle)
  const stops=[65,1230].map(km=>makeStop(obstacles.find(o=>o.km===km)!))
  try{
    for(const grade of [0,.155]){
      for(const model of [group,...stops]){
        const x=model===group?-.68:approach[vehicle]
        model.position.set(x,x*grade,0)
        model.rotation.z=Math.atan(grade)
        model.updateMatrixWorld(true)
      }
      for(const [w,h] of [[320,166],[390,252],[320,294],[601,240],[1366,340]]){
        const camera=new T.PerspectiveCamera(40,w/h,.15,350)
        for(const turn of [-.24,0,.215])for(const lift of [-.05,0,.19])for(const close of [false,true]){
          const pose=JSON.stringify({grade,w,h,turn,lift,close})
          frameRide(camera,vehicle,grade,{turn,lift,close},h)
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
          const {min,max}=projectedBounds(group,camera)
          assert.ok(min.x>-1 && max.x<1 && min.y>-1 && max.y<1 && min.z>-1 && max.z<1,pose)
          assert.ok((1+min.y)*h/2>=(w>800?58:40),'camera buttons cover the wheels '+pose)
          for(const stop of stops){
            const lens=stop.children.find(child=>child instanceof T.Mesh && child.material.emissive.getHex()!==0)
            assert.ok(lens)
            const lamp=lens.getWorldPosition(new T.Vector3())
            const light=lamp.clone().project(camera)
            assert.ok(Math.abs(light.x)<1 && Math.abs(light.y)<1,pose)
            const ray=new T.Raycaster(camera.position,lamp.sub(camera.position).normalize())
            assert.equal(ray.intersectObject(group,true).length,0,'hidden signal '+pose)
          }
        }
      }
    }
  }finally{
    for(const model of [group,...stops])release(model)
  }
})
