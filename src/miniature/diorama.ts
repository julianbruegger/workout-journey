import * as T from 'three'
import {landscape} from './landscape.ts'
import {makeCow,makeMovingVehicle,type Livery} from './models.ts'
import {span as bridgeSpan} from './railway.ts'
import {makeStop} from './stops.ts'
import {makeCamp,placeCamp} from './camp.ts'
import type {Camp} from '../game/journeyView.ts'
import {diversionSpan,makeDiversion,placeDiversion} from './diversion.ts'
import {release,renderer} from './world.ts'
import {approach,frameRide,frameValley,valleyStop} from './rideCamera.ts'
import {departureFrame,departureTiming,pastGate} from './gate.ts'
import {routeKm,type Vehicle,type Obstacle} from '../game/engine.ts'

export type View={km:number,travelKm:number,grade:number,speed:number,vehicle:Vehicle,livery?:Livery,inactive:boolean,blocked:Obstacle|null,openClimb?:Obstacle,riding:boolean,detouring?:boolean,transitionMs?:number,camp?:Camp}

const boundaries=[0,140,650,1150,1530,2950,routeKm]
const regionAt=(km:number)=>boundaries.findLastIndex(k=>km>=k)
function backdrop(km:number,region:number){
  return km===routeKm?0:2.5-5*(km-boundaries[region])/(boundaries[region+1]-boundaries[region])
}
type Pose={road:number,grade:number,background:number,km:number}
type Ride={from:Pose,to:Pose,start:number,duration:number,openingMs:number}

export function diorama(canvas:HTMLCanvasElement,ready:()=>void){
  const engine=renderer(canvas)
  engine.shadowMap.enabled=true
  engine.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(32,1,.15,350)
  let region=-1,vehicle:Vehicle|undefined
  let livery:Livery|undefined
  let stage:ReturnType<typeof landscape>,car:ReturnType<typeof makeMovingVehicle>
  let obstruction:ReturnType<typeof makeStop>|undefined
  let open=false,gateDistance=0
  let diversion:T.Group|undefined
  let camp:T.Mesh|undefined
  let stoppedAt:number|undefined
  const cow=makeCow()
  scene.add(cow)
  let yaw=.34,pitch=.052,zoom=1
  let riding=false
  const rear={turn:0,lift:0,close:false}
  let pending=0,travelKm=0,roll=0
  let pose:Pose={road:0,grade:0,background:0,km:0}
  let ride:Ride|undefined
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let firstFrame=true

  function placeTrain(){
    if(!vehicle)return
    const {road,grade,background,km}=pose
    // Translate the repeating deck under the wheels. Shear in Y so the
    // columns stay plumb on an incline, even under the longest locomotive.
    const shift=-(road%bridgeSpan)
    stage.bridge.matrix.set(1,0,0,shift, grade,1,0,grade*shift, 0,0,1,0, 0,0,0,1)
    stage.bridge.matrixWorldNeedsUpdate=true
    stage.group.position.x=background
    stage.forward(riding,grade)
    stage.gondola?.move(.38+.46*km/140)
    const at=(model:T.Group,x:number)=>{
      model.position.set(x,grade*x,0)
      model.rotation.z=Math.atan(grade)
    }
    at(car.group,-.68)
    car.roll(roll)
    const remaining=ride?ride.to.road-road:0
    const marker=(riding?approach[vehicle]:valleyStop[vehicle])+remaining
    if(cow.visible)at(cow,marker)
    if(camp)placeCamp(camp,vehicle,riding,grade)
    if(obstruction)at(obstruction,marker-gateDistance)
    if(diversion)placeDiversion(diversion,vehicle,riding,remaining,grade)
  }

  function advance(){
    if(!ride)return
    const {from,to,start,duration,openingMs}=ride
    const elapsed=reduced.matches?duration:performance.now()-start
    const {lift,motion:ease}=departureFrame(elapsed,duration,openingMs)
    if(openingMs)obstruction?.lift?.(lift)
    const mix=(a:number,b:number)=>a+(b-a)*ease
    const road=mix(from.road,to.road),grade=mix(from.grade,to.grade)
    roll+=(road-pose.road)*Math.hypot(1,(pose.grade+grade)*.5)
    pose={road,grade,background:mix(from.background,to.background),km:mix(from.km,to.km)}
    if(elapsed<duration)redraw()
    else ride=undefined
    placeTrain()
  }
  function draw(){
    pending=0
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!h||!w||!vehicle)return
    advance()
    const aspect=w/h
    camera.aspect=aspect
    if(riding){
      frameRide(camera,vehicle,pose.grade,rear,h)
    }else{
      // Look briefly down into the gorge once the gate has cleared. Keep
      // manual camera settings and return exactly to them at the crest.
      const sweep=ride&&open&&ride.to.road>ride.from.road
        ?Math.sin(Math.PI*(pose.road-ride.from.road)/(ride.to.road-ride.from.road)):0
      const span=diversion?diversionSpan(vehicle,aspect):camp&&vehicle==='freight'?Math.max(37/aspect,12):
        camp&&vehicle==='tram'?Math.max(22/aspect,12):undefined
      frameValley(camera,vehicle,!!obstruction||cow.visible,yaw,pitch,zoom,sweep,span)
    }
    camera.updateProjectionMatrix()
    if(canvas.width!==Math.floor(w*engine.getPixelRatio())||canvas.height!==Math.floor(h*engine.getPixelRatio()))engine.setSize(w,h,false)
    engine.render(scene,camera)
    if(firstFrame){firstFrame=false;ready()}
  }
  function redraw(){if(!pending) pending=requestAnimationFrame(draw)}
  const resize=new ResizeObserver(redraw)
  resize.observe(canvas)
  let drag:{x:number,y:number,yaw:number,pitch:number}|null=null
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,yaw:riding?rear.turn:yaw,pitch:riding?rear.lift:pitch}
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    if(riding){
      rear.turn=T.MathUtils.clamp(drag.yaw+(e.clientX-drag.x)*.0015,-.24,.215)
      rear.lift=T.MathUtils.clamp(drag.pitch+(drag.y-e.clientY)*.001,-.05,.19)
    }else{
      yaw=T.MathUtils.clamp(drag.yaw+(e.clientX-drag.x)*.002,-.57,.62)
      pitch=T.MathUtils.clamp(drag.pitch+(drag.y-e.clientY)*.001,-.018,.36)
    }
    redraw()
  }
  canvas.onlostpointercapture=()=>{drag=null}
  return {
    update(view:View,departure?:View){
      const switched=view.riding!==riding
      if(switched)drag=null
      riding=view.riding
      const next=regionAt(view.km)
      // Start at the last visible position on mount. If the rider already
      // travelled, build only the destination scenery and bridge that gap.
      const early=!vehicle&&departure?.vehicle===view.vehicle&&!view.inactive&&
        (view.travelKm>departure.travelKm||!!departure.blocked&&departure.blocked.km===view.openClimb?.km)
      const fromRegion=early?regionAt(departure.km):region
      if(early)pose={road:0,grade:departure.grade,km:departure.km,background:backdrop(departure.km,fromRegion)}
      const transition=fromRegion!==next
      const delta=early?view.travelKm-departure.travelKm:vehicle===view.vehicle?view.travelKm-travelKm:0
      travelKm=view.travelKm
      if(next!==region){
        if(stage){release(stage.group);release(stage.bridge)}
        stage=landscape(Math.min(5,next),view.km>=routeKm)
        scene.fog=stage.fog
        scene.add(stage.group,stage.bridge)
        region=next
      }
      const replace=vehicle!==view.vehicle
      if(vehicle!==view.vehicle||livery!==view.livery){
        if(car)release(car.group)
        vehicle=view.vehicle
        livery=view.livery
        car=makeMovingVehicle(vehicle,livery)
        scene.add(car.group)
        if(replace)roll=0
      }
      // The cow occupies the same space as the signal during an eight-day break.
      const stop=view.inactive?null:view.blocked??view.openClimb
      const wasOpen=early?!!departure.openClimb:open
      const previous=early?(departure.blocked??departure.openClimb)?.km:stoppedAt
      const previousDistance=early&&departure.openClimb?pastGate(vehicle,departure.km-departure.openClimb.km):gateDistance
      open=!!stop&&stop===view.openClimb
      gateDistance=open?pastGate(vehicle,view.km-stop!.km):0
      const sameStop=!!stop&&previous===stop.km&&(!replace||early)
      const opening=open&&sameStop&&!wasOpen
      if(stoppedAt!==stop?.km){
        if(obstruction)release(obstruction)
        obstruction=stop?makeStop(stop):undefined
        stoppedAt=stop?.km
        if(obstruction)scene.add(obstruction)
      }
      cow.visible=view.inactive
      if(camp?.name!==view.camp||camp&&switched){
        if(camp)release(camp)
        camp=view.camp?makeCamp(view.camp,riding):undefined
        if(camp)scene.add(camp)
      }
      const showDiversion=view.detouring&&!view.inactive&&!stop
      if(showDiversion&&!diversion){
        diversion=makeDiversion()
        scene.add(diversion)
      }else if(!showDiversion&&diversion){
        release(diversion)
        diversion=undefined
      }
      const background=backdrop(view.km,region)
      const target=ride?.to??pose
      if((delta>0||opening&&delta===0)&&!reduced.matches&&view.transitionMs!==0){
        // If a second tap overtakes the approach, start at the actual
        // signal. Keep the sleeper under the post as the train passes.
        const alongGate=open&&sameStop
        const length=alongGate?gateDistance-previousDistance:gateDistance+Math.min(bridgeSpan,1.55*Math.sqrt(delta))
        const from=alongGate?target:transition?{...pose,km:view.km,background:background+Math.min(4,length)}:pose
        const to={km:view.km,grade:view.grade,road:from.road+length,background}
        if(alongGate){
          roll+=(from.road-pose.road)*Math.hypot(1,(pose.grade+from.grade)*.5)
          pose=from
        }
        ride={from,to,start:performance.now(),...departureTiming(length,opening,view.speed,view.transitionMs)}
      }else if(ride&&view.transitionMs===0&&!replace&&delta===0&&view.km===target.km&&view.grade===target.grade){
        // Finish the current shot without jumping the sleepers and wheels back to their origin.
        roll+=(target.road-pose.road)*Math.hypot(1,(pose.grade+target.grade)*.5)
        pose=target
        ride=undefined
      }else if(replace||delta!==0||wasOpen!==open||view.km!==target.km||view.grade!==target.grade||reduced.matches){
        pose={km:view.km,grade:view.grade,road:0,background}
        roll=0
        ride=undefined
      }
      if(!ride?.openingMs)obstruction?.lift?.(open?1:0)
      placeTrain()
      redraw()
    },
    move(action:string){
      if(riding){
        if(action==='reset'){rear.turn=0;rear.lift=0;rear.close=false}
        if(action==='left')rear.turn=Math.max(-.24,rear.turn-.12)
        if(action==='right')rear.turn=Math.min(.215,rear.turn+.12)
        if(action==='zoom')rear.close=!rear.close
        redraw()
        return
      }
      if(action==='reset'){yaw=.34;pitch=.052;zoom=1}
      if(action==='left')yaw=Math.max(-.57,yaw-.2)
      if(action==='right')yaw=Math.min(.62,yaw+.2)
      if(action==='zoom')zoom=zoom===1?.72:1
      redraw()
    },
    dispose(){
      resize.disconnect()
      cancelAnimationFrame(pending)
      canvas.onpointermove=canvas.onpointerdown=canvas.onlostpointercapture=null
      release(scene)
      engine.dispose()
      if(!canvas.isConnected)engine.forceContextLoss()
    },
  }
}
