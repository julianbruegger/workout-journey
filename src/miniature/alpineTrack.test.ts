import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Raycaster,Vector3} from 'three'
import {masses,obstacles,type Vehicle} from '../game/engine.ts'
import {alpineTrack,frameAlpine} from './alpineTrack.ts'
import {crossingPath,crossingTrain} from './crossing.ts'
import {surveyRailway,vehicleCorners} from './reliefTrack.ts'
import {boreLength} from './tunnel.ts'
import {release} from './world.ts'

const vehicles=Object.keys(masses) as Vehicle[]
const pass=obstacles[0].km
// The Alpine cutaway starts before the first station to support both wagons.
const rail=surveyRailway(100,km=>km<15?{x:(km-15)*.287,z:(15-km)*.525}:
  {x:(15-km)*.64,z:(15-km)*.65},(_,z)=>10+.12*z,-34)
const path=crossingPath(rail.sections,0,pass)

test('Alpine distance follows the surveyed rails from Pilatus to Hauenstein and stops short of the gate',()=>{
  assert.ok(path.start>18)
  for(let km=0;km<=pass;km+=.25){
    assert.ok(path.at(path.travel(km/pass)).distanceTo(rail.at(km)!)<1e-8)
  }
  const {tunnel,signal,route}=alpineTrack(path)
  assert.ok(signal.position.distanceTo(rail.at(pass)!)>2)
  const [gate,sign]=signal.children
  for(const bypass of [false,true,false]){
    route(bypass)
    assert.equal(tunnel.visible,!bypass)
    assert.equal(gate.visible,!bypass)
    assert.equal(sign.visible,bypass)
  }
  release(tunnel)
  release(signal)
})

test('the illuminated bore is open in both directions and clears the camera, pantograph and last wagon',()=>{
  const {tunnel,signal}=alpineTrack(path)
  tunnel.updateMatrixWorld()
  const inverse=tunnel.matrixWorld.clone().invert()
  const along=new Vector3(1,0,0).transformDirection(tunnel.matrixWorld)
  for(const side of [-1,1]){
    const origin=new Vector3(side===1?-1:boreLength+1,4.2,side).applyMatrix4(tunnel.matrixWorld)
    const ray=new Raycaster(origin,along.clone().multiplyScalar(side))
    assert.equal(ray.intersectObject(tunnel).length,0)
  }
  const camera=new PerspectiveCamera()
  let corners=0,inside=0
  for(const vehicle of vehicles){
    const train=crossingTrain(path,vehicle)
    for(let km=22;km<=pass;km+=.5){
      const lead=train.pose(km/pass)
      frameAlpine(camera,1.5,path,km/pass,vehicle,lead,false)
      const eye=camera.position.clone().applyMatrix4(inverse)
      if(km<49&&eye.x>=-.7&&eye.x<=boreLength+.7){
        assert.ok(Math.abs(eye.z)<1.5&&eye.y<5&&eye.y>2)
        inside++
      }
      for(const vertex of vehicleCorners(train.group)){
        const p=vertex.applyMatrix4(inverse)
        if(p.x<-.7||p.x>boreLength+.7)continue
        assert.ok(Math.abs(p.z)<1.5&&p.y<4.2&&p.y>-.3,vehicle+' at '+km)
        corners++
      }
    }
    release(train.group)
  }
  assert.ok(corners>1000&&inside>80)
  release(signal)
  release(tunnel)
})

test('reversing the playhead reproduces each camera shot and car pose with or without the bore',()=>{
  for(const vehicle of vehicles){
    const train=crossingTrain(path,vehicle)
    const camera=new PerspectiveCamera(38,1,.05,450)
    for(const bypass of [false,true])for(const aspect of [.55,1,2,4]){
      function frame(km:number){
        const progress=km/pass
        const lead=train.pose(progress)
        frameAlpine(camera,aspect,path,progress,vehicle,lead,bypass)
        camera.updateMatrixWorld()
        const hull=vehicleCorners(train.group).map(v=>v.project(camera))
        if(km===0||km===pass)for(const {x,y,z} of hull){
          assert.ok(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<1,vehicle+' at '+km+' on '+aspect)
        }
        return hull
      }
      const shots=[0,12,16,24,34,45,52,pass]
      const positions=shots.map(frame)
      assert.deepEqual(shots.toReversed().map(frame),positions.toReversed())
    }
    release(train.group)
  }
})
