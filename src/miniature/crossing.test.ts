import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,PerspectiveCamera,Vector3} from 'three'
import {masses,obstacles,readiness,rollingKgPerKm,routeKm,type Vehicle} from '../game/engine.ts'
import {flatKm} from '../game/race.ts'
import {crossingPath,crossingTrain,frameCrossing} from './crossing.ts'
import {surveyRailway,vehicleCorners} from './reliefTrack.ts'
import {release} from './world.ts'

const pass=obstacles.at(-1)!
const names=Object.keys(masses) as Vehicle[]
const rail=surveyRailway(routeKm,km=>({
  x:(pass.km-km)*(km<pass.km?.65:.35),
  z:(pass.km-km)*(km<pass.km?.48:.014),
}),(x,z)=>x<40?14+.18*x+.04*z:undefined)
const path=crossingPath(rail.sections)

test('the front of the train follows the model distance at each kilometre of the last section',()=>{
  assert.equal(path.travel(0),path.start)
  assert.equal(path.travel(1),path.end)
  for(let km=pass.km;km<=routeKm;km+=.25){
    const distance=path.travel((km-pass.km)/(routeKm-pass.km))
    assert.ok(path.at(distance).distanceTo(rail.at(km)!)<1e-8)
  }
  assert.throws(()=>crossingPath([]),/outside/)
  assert.throws(()=>crossingPath([rail.sections[0].slice(-170)]),/approach/)
})

test('the freight wagons turn independently and seeking backward restores the train',()=>{
  const train=crossingTrain(path,'freight')
  const [lead,middle,last]=train.group.children
  assert.equal(train.group.children.length,3)
  train.pose(.25)
  assert.ok(lead.quaternion.angleTo(last.quaternion)>.15)
  assert.ok(Math.abs(lead.position.distanceTo(middle.position)-6.099)<.16)
  assert.ok(Math.abs(middle.position.distanceTo(last.position)-5.487)<.16)
  const pose=vehicleCorners(train.group)
  train.pose(1)
  // The line straightens but the locomotive reaches the gentler grade first.
  assert.ok(Math.abs(lead.rotation.y-last.rotation.y)<.01)
  assert.ok(Math.abs(lead.rotation.z)<Math.abs(last.rotation.z))
  train.pose(.25)
  assert.deepEqual(vehicleCorners(train.group),pose)
  let disposed=0
  train.group.traverse(part=>{
    if(part instanceof Mesh)part.geometry.addEventListener('dispose',()=>disposed++)
  })
  release(train.group)
  assert.equal(disposed,3)
})

test('day and night cameras keep the train in frame on narrow phones and in landscape',()=>{
  const camera=new PerspectiveCamera(35,1,.1,450)
  const station=path.at(path.end).add(new Vector3(-1.8,.23,-5.36))
  for(const vehicle of names){
    const train=crossingTrain(path,vehicle)
    for(const step of [0,.25,.5,.75,1]){
      const lead=train.pose(step)
      const corners=vehicleCorners(train.group)
      for(const aspect of [.42,1,1.5,2,4.15])for(const night of [false,true]){
        frameCrossing(camera,aspect,vehicle,step,lead,station,night)
        camera.updateMatrixWorld()
        for(const p of corners){
          const {x,y,z}=p.clone().project(camera)
          assert.ok(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<1,vehicle+' clipped at '+aspect)
        }
      }
    }
    release(train.group)
  }
})

test('the pass and ride costs buy one direct crossing on each vehicle',()=>{
  assert.equal(routeKm-pass.km,80)
  for(const vehicle of names){
    const fuel=readiness(pass,vehicle,0,{}).requiredKg
    const work=(routeKm-pass.km)*rollingKgPerKm(vehicle)
    assert.equal(readiness(pass,vehicle,fuel,{}).ready,true)
    assert.equal(readiness(pass,vehicle,fuel-1,{}).ready,false)
    assert.equal(flatKm(work,vehicle),80)
    assert.equal(flatKm(work-1,vehicle)<80,true)
  }
})
