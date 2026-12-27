import * as T from 'three'
import {routeKm,type Vehicle} from '../game/engine.ts'
import {landscape} from './landscape.ts'
import {makeVehicle} from './models.ts'
import {frameRide} from './rideCamera.ts'
import {release} from './world.ts'

// Pick an angle for each stop so a tower, a skyline or the track ahead
// can fill the space left by the vehicle in the wide postcard crop.
type Shot={region:number,yaw:number,pitch:number}&({aim:number,height:number}|{ride:true})
const shots:Record<number,Shot>={
  15:   {region:0,yaw:.35,aim:-2.8,height:8.1,pitch:.038},
  100:  {region:0,yaw:.04,pitch:-.02,ride:true},
  175:  {region:1,yaw:.42,aim:-2.5,height:8,pitch:.045},
  320:  {region:1,yaw:-.4,aim:2,height:7.5,pitch:.048},
  450:  {region:1,yaw:.09,aim:-4.3,height:7,pitch:.045},
  620:  {region:1,yaw:.19,pitch:-.015,ride:true},
  790:  {region:2,yaw:.09,aim:-4.4,height:8.6,pitch:.015},
  960:  {region:2,yaw:.58,aim:1.25,height:8.2,pitch:.078},
  1170: {region:3,yaw:.2,aim:-2.1,height:7.6,pitch:.045},
  1340: {region:3,yaw:-.23,aim:3.5,height:8.4,pitch:.044},
  1510: {region:3,yaw:.55,aim:-1.1,height:10,pitch:.093},
  1550: {region:4,yaw:.42,aim:-1.8,height:8.5,pitch:.075},
  1980: {region:4,yaw:-.6,aim:-1.7,height:7.3,pitch:.08},
  2170: {region:4,yaw:.65,aim:2.9,height:9.4,pitch:.095},
  2250: {region:4,yaw:.08,aim:-4.4,height:7.5,pitch:.03},
  2580: {region:4,yaw:-.2,pitch:.037,ride:true},
  2820: {region:4,yaw:-.68,aim:.85,height:8.2,pitch:.093},
  3060: {region:5,yaw:.435,aim:-1.7,height:8.4,pitch:.018},
  3390: {region:5,yaw:-.14,pitch:-.025,ride:true},
  [routeKm]:{region:5,yaw:-.32,aim:2.7,height:10.6,pitch:.043},
}

export function stationView(km:number,vehicle:Vehicle){
  const shot=shots[km]
  if(!shot)throw Error('Unknown postcard station')
  const {region,yaw,pitch}=shot
  const ride='ride' in shot
  const camera=new T.PerspectiveCamera(32,1200/360,.15,350)
  if(ride){
    frameRide(camera,vehicle,0,{turn:yaw,lift:pitch,close:true},360)
  }else{
    const freight=vehicle==='freight'
    // Centre the long train inside the phone's 2.4:1 crop. Bias the aim
    // towards the closer end to account for perspective on oblique views.
    const aim=freight ? shot.aim*.2-2*yaw : shot.aim
    const height=freight?Math.max(shot.height,9.6):shot.height
    const target=km===routeKm?2.4:freight?1.55:1.35
    const distance=height/(2*Math.tan(camera.fov*Math.PI/360))
    camera.position.set(aim-Math.sin(yaw)*distance,target+pitch*distance,Math.cos(yaw)*distance)
    camera.lookAt(aim,target,0)
  }
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const train=makeVehicle(vehicle)
  train.position.x=-.68
  return {camera,region,ride,train}
}

export function drawStation(ctx:CanvasRenderingContext2D,km:number,vehicle:Vehicle):void{
  const canvas=document.createElement('canvas')
  canvas.width=1200
  canvas.height=360
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})
  if(!gl || gl.isContextLost())throw Error('Station photography requires WebGL 2')
  const scene=new T.Scene()
  let engine:T.WebGLRenderer|undefined
  try{
    const {camera,region,ride,train}=stationView(km,vehicle)
    scene.add(train)
    engine=new T.WebGLRenderer({canvas,context:gl})
    engine.shadowMap.enabled=true
    engine.shadowMap.type=T.PCFShadowMap
    const valley=landscape(region,km===routeKm)
    scene.add(valley.group,valley.bridge)
    scene.fog=valley.fog
    valley.forward(ride,0)
    // Lead the cable up and away from the rider's helmet at Lucerne.
    if(valley.gondola)valley.gondola.group.rotation.y=0
    engine.render(scene,camera)
    // Read before returning control to the browser so no drawing buffer
    // or graphics context needs to survive between card selections.
    if(gl.isContextLost())throw Error('Station photo context lost')
    ctx.drawImage(canvas,0,0)
  }finally{
    release(scene)
    engine?.dispose()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
