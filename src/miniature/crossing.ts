import {Group,Vector3,type PerspectiveCamera} from 'three'
import {obstacles,routeKm,type Vehicle} from '../game/engine.ts'
import {makeTrainCars} from './models.ts'
import type {surveyRailway} from './reliefTrack.ts'

type Section=ReturnType<typeof surveyRailway>['sections'][number]
const pass=obstacles.at(-1)!.km

// Distances between axles are physical distances along the model. The route
// kilometres are compressed unevenly, especially on the last bend.
export function crossingPath(sections:Section[],fromKm=pass,toKm=routeKm){
  const section=sections.find(r=>r[0].km<=fromKm && r.at(-1)!.km>=toKm)
  if(!section)throw Error('The crossing is outside the terrain')
  const rail=section
  const points=rail.map(p=>new Vector3(p.x,p.y,p.z))
  const lengths=[0]
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]))
  const index=rail.findIndex(p=>p.km===fromKm)
  const finish=rail.findIndex(p=>p.km===toKm)
  const start=lengths[index]
  const end=lengths[finish]
  if(!(start>=18 && end>start))throw Error('The train needs a longer approach')
  function at(d:number){
    let lo=0,hi=lengths.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(lengths[mid]<d)lo=mid
      else hi=mid
    }
    return points[lo].clone().lerp(points[hi],(d-lengths[lo])/(lengths[hi]-lengths[lo]))
  }
  function travel(progress:number){
    // Samples are uniformly spaced in route km, not model distance.
    const position=index+(finish-index)*progress
    const i=Math.min(Math.floor(position),rail.length-2)
    return lengths[i]+(position-i)*(lengths[i+1]-lengths[i])
  }
  return {at,start,end,travel}
}

export function crossingTrain(path:ReturnType<typeof crossingPath>,vehicle:Vehicle){
  const group=new Group()
  const cars=makeTrainCars(vehicle)
  const nose=cars[0].halfBase+(vehicle==='tram'||vehicle==='freight'?.45:0)
  for(const car of cars)group.add(car.group)
  function pose(progress:number){
    const track=path.travel(progress)
    for(const car of cars){
      const centre=track-nose+car.offset
      const a=path.at(centre-car.halfBase),b=path.at(centre+car.halfBase)
      car.group.position.lerpVectors(a,b,.5)
      const {x,y,z}=b.sub(a)
      car.group.rotation.set(0,-Math.atan2(z,x),Math.atan2(y,Math.hypot(x,z)),'YXZ')
      car.roll(track-path.start)
    }
    return cars[0].group.position
  }
  return {group,pose}
}

export function frameCrossing(camera:PerspectiveCamera,aspect:number,vehicle:Vehicle,
  progress:number,lead:Vector3,station:Vector3,night=false){
  // Follow the bend, move in beside the driver, then pull back for Narvik.
  const swing=Math.sin(Math.PI*progress)
  const yaw=.62-1.14*progress
  const arrival=progress*progress*progress
  const tilt=night?.23-.12*swing-.07*arrival-.055*(1-progress)**2:.49-.14*swing-.13*arrival
  const freight=vehicle==='freight'
  const target=lead.clone()
  target.x+=freight?5.3:-1.1+1.3*progress
  target.y+=.3+arrival*1.65
  target.lerp(station,(freight?.16:.42)*arrival).y+=arrival*.65
  if(night)target.y+=1.35
  camera.aspect=aspect
  const width=freight?43:vehicle==='tram'?25:18+8*arrival
  const range=Math.max(34-(freight?12:17)*swing-5*arrival,width/aspect)
  const direction=new Vector3(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
  camera.position.copy(target).addScaledVector(direction,range)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  return range
}
