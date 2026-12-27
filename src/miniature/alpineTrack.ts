import {Group,MathUtils,PerspectiveCamera,Vector3} from 'three'
import {obstacles,type Vehicle} from '../game/engine.ts'
import type {crossingPath} from './crossing.ts'
import {makeDiversion} from './diversion.ts'
import {makeStop} from './stops.ts'
import {makeOpenBore} from './tunnel.ts'

type Path=ReturnType<typeof crossingPath>
const pass=obstacles[0]
const up=new Vector3(0,1,0)

function heading(path:Path,distance:number){
  return path.at(distance+.2).sub(path.at(distance-.2)).normalize()
}

function align(part:Group,path:Path,distance:number){
  const {x,y,z}=heading(path,distance)
  part.position.copy(path.at(distance))
  part.rotation.set(0,-Math.atan2(z,x),Math.atan2(y,Math.hypot(x,z)),'YXZ')
}

export function alpineTrack(path:Path){
  // The straight descent west of the lake holds both portals at the same
  // grade. The closed Journey tunnel stays out of this ride.
  const entrance=path.travel(28/pass.km)
  const tunnel=makeOpenBore()
  align(tunnel,path,entrance)
  const gate=makeStop(pass)
  const diversion=makeDiversion()
  const signal=new Group()
  signal.add(gate,diversion)
  diversion.position.z=1.57
  align(signal,path,path.end+2.15)
  function route(bypass:boolean,lift=0){
    gate.lift?.(lift)
    gate.visible=tunnel.visible=!bypass
    diversion.visible=bypass
  }
  return {entrance,tunnel,signal,route}
}

// Each shot is a function of route distance. Rewinding and switching vehicles
// never inherit orientation, zoom or lighting from the previous frame.
export function frameAlpine(camera:PerspectiveCamera,aspect:number,path:Path,progress:number,
  vehicle:Vehicle,lead:Vector3,bypass:boolean){
  const km=progress*pass.km
  const track=path.travel(progress)
  const big=vehicle==='tram'||vehicle==='freight'
  const freight=vehicle==='freight'
  const target=lead.clone()
  camera.aspect=aspect
  camera.fov=38
  if(km<15){
    const t=MathUtils.smoothstep(km,0,15)
    const range=Math.max(36-11*t,(freight?38:18)/aspect)
    target.y-=1.6
    if(freight)target.addScaledVector(heading(path,track-5),-4)
    camera.position.set(-.98,.18+.29*t,-.16-.18*t).normalize().multiplyScalar(range).add(target)
  }else if(km<22){
    // Track the running gear as the front bogie swings round the lake.
    const across=heading(path,track-(big?2.7:1.1)).cross(up).normalize()
    target.y+=.97
    const distance=Math.max(big?8:5.7,(big?8:5.9)/aspect)
    camera.position.copy(target).addScaledVector(across,-distance)
    camera.position.y+=.45
  }else if(km<49&&!bypass){
    // Follow the small vehicles from behind. Ride above the front cab on
    // the longer trains so the wagons do not obscure the exit.
    const offset=big?2.2:5.7
    const d=track-offset
    const forward=heading(path,d)
    const side=forward.clone().cross(up).normalize()
    const normal=side.clone().cross(forward)
    camera.position.copy(path.at(d)).addScaledVector(normal,big?4.15:3.05)
      .addScaledVector(side,big?.38:1.02)
    target.copy(path.at(track+5)).addScaledVector(normal,big?1.25:1.7)
    camera.fov=61
  }else{
    // Look back down the valley and settle beside the signal.
    const t=MathUtils.smoothstep(km,48,65)
    target.y+=1.05
    target.addScaledVector(heading(path,track),freight?-3:1.15*t)
    const width=freight?38:big?23:17
    const distance=Math.max(29-(freight?3:14)*t,width/aspect)
    camera.position.set(.13+.66*t,.36-.1*t,-.96+.38*t).normalize().multiplyScalar(distance).add(target)
  }
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  return camera.position.distanceTo(target)
}
