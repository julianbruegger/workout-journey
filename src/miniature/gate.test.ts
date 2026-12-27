import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {masses,obstacles,type Vehicle} from '../game/engine.ts'
import {makeStop} from './stops.ts'
import {makeCamp,placeCamp} from './camp.ts'
import {makeVehicle} from './models.ts'
import {departureTiming,departureFrame,pastGate} from './gate.ts'
import {approach,frameRide,frameValley,valleyStop} from './rideCamera.ts'
import {release} from './world.ts'

test('the lookout leaves the track clear and releases its geometry and paint',()=>{
  for(const stage of ['tent','garden'] as const)for(const riding of [false,true]){
    const camp=makeCamp(stage,riding)
    for(const vehicle of Object.keys(masses) as Vehicle[]){
      placeCamp(camp,vehicle,riding,.155)
      const bounds=new T.Box3().setFromObject(camp,true)
      assert.ok(riding?bounds.min.z>1.212:bounds.max.z< -1.212,vehicle)
    }
    let disposed=0
    for(const resource of [camp.geometry,camp.material])resource.addEventListener('dispose',()=>disposed++)
    release(camp)
    assert.equal(disposed,2)
  }
})

test('a lift pivots on the pin, turns green and holds before the wheels turn',()=>{
  const gate=makeStop(obstacles[0])
  const board=gate.getObjectByName('Barrier')!
  const pin=board.position.clone()
  const lamp=gate.getObjectByName('Signal lamp') as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
  const tip=new T.Vector3(0,0,3.6)
  try{
    for(const speed of [1,2,4])for(const shot of [undefined,2200]){
      const {duration,openingMs}=departureTiming(12.5,true,speed,shot)
      for(const fraction of [0,.4,.8,1,1.1]){
        const {lift,motion}=departureFrame(openingMs*fraction,duration,openingMs)
        gate.lift!(lift)
        gate.updateMatrixWorld()
        assert.deepEqual(board.getWorldPosition(new T.Vector3()),pin)
        const end=tip.clone().applyMatrix4(board.matrixWorld)
        assert.ok(Math.abs(end.distanceTo(pin)-3.6)<1e-6)
        assert.ok(Math.abs(end.y-pin.y-3.6*Math.sin(Math.PI*lift/2))<1e-6)
        assert.equal(lamp.material.color.getHex(),fraction<.8?0xeb3b21:0x51fa95)
        assert.equal(motion===0,fraction<=1)
      }
      assert.deepEqual(departureFrame(duration,duration,openingMs),{lift:1,motion:1})
      assert.equal(departureTiming(12.5,false,speed,shot).openingMs,0)
    }
  }finally{release(gate)}
})

test('all ten raised barriers and their fixed hardware clear every vehicle across the full track',()=>{
  let envelope=0
  for(const vehicle of Object.keys(masses) as Vehicle[]){
    const car=makeVehicle(vehicle)
    const bounds=new T.Box3().setFromObject(car,true)
    envelope=Math.max(envelope,bounds.max.z,-bounds.min.z)
    // Five saved kilometres carry the last axle beyond both marker positions.
    const tail=bounds.min.x-.68
    assert.ok(Math.max(approach[vehicle],valleyStop[vehicle])-pastGate(vehicle,5)+1.7<tail,vehicle)
    assert.equal(pastGate(vehicle,0),0)
    release(car)
  }
  const point=new T.Vector3()
  for(const stop of obstacles){
    const gate=makeStop(stop)
    assert.equal(gate.children.length,stop.climb?4:2)
    assert.equal(!!gate.lift,!!stop.climb)
    gate.lift?.(1)
    gate.updateMatrixWorld()
    for(const mesh of gate.children){
      assert.ok(mesh instanceof T.Mesh)
      const {position,normal}=mesh.geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
      for(let i=0;i<normal.count;i++)assert.ok(Math.abs(point.fromBufferAttribute(normal,i).length()-1)<1e-5)
      if(!stop.climb)continue
      // Check whole triangles so a face straddling both rails cannot
      // pass this test just because its corners are outside the train.
      for(let i=0;i<position.count;i+=3){
        const z=[0,1,2].map(j=>point.fromBufferAttribute(position,i+j).applyMatrix4(mesh.matrixWorld).z)
        assert.ok(Math.max(...z)<-envelope||Math.min(...z)>envelope)
      }
    }
    release(gate)
  }
})

test('the stopped train leaves the hinge and green lamp visible above the controls in both default cameras',()=>{
  const gate=makeStop(obstacles[0])
  gate.lift!(1)
  const board=gate.getObjectByName('Barrier')!
  const lamp=gate.getObjectByName('Signal lamp')!
  for(const vehicle of Object.keys(masses) as Vehicle[]){
    const car=makeVehicle(vehicle)
    for(const grade of [.128,.155])for(const riding of [true,false]){
      const x=riding?approach[vehicle]:valleyStop[vehicle]
      gate.position.set(x,grade*x,0)
      car.position.set(-.68,-.68*grade,0)
      gate.rotation.z=car.rotation.z=Math.atan(grade)
      gate.updateMatrixWorld()
      car.updateMatrixWorld()
      for(const [w,h] of [[320,166],[300,145],[390,252],[320,294],[700,266],[1366,335]]){
        const camera=new T.PerspectiveCamera(32,w/h,.15,350)
        if(riding)frameRide(camera,vehicle,grade,{turn:0,lift:0,close:false},h)
        else frameValley(camera,vehicle,true,.34,.052,1)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        for(const part of [board,lamp]){
          const pose=JSON.stringify({vehicle,grade,riding,w,h,part:part.name})
          const target=part.getWorldPosition(new T.Vector3())
          const p=target.clone().project(camera)
          assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&(p.y+1)*h/2>=(w>800?58:41),pose)
          const ray=new T.Raycaster(camera.position,target.sub(camera.position).normalize())
          assert.equal(ray.intersectObject(car,true).length,0,pose)
          if(part===lamp)assert.equal(ray.intersectObject(board,true).length,0,pose)
        }
      }
    }
    release(car)
  }
  release(gate)
})
