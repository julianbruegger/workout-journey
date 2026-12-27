import { PerspectiveCamera } from 'three'
import type {Vehicle} from '../game/engine.ts'

type Angle={turn:number,lift:number,close:boolean}

// Perspective foreshortens the last stretch. Leave enough open rail beyond
// the cab for the barrier, cow and signal to clear the vehicle silhouette.
export const approach={ 'rail-bike':8.8, handcar:8.8, tram:13.5, freight:18 }
export const valleyStop={'rail-bike':5.6,handcar:5.6,tram:6,freight:12.4}

// The far hinge must clear the freight cab. Widen the view during a
// departure so the arch and river stay visible below the moving deck.
export function frameValley(camera:PerspectiveCamera,vehicle:Vehicle,stopped:boolean,
  yaw:number,pitch:number,zoom:number,sweep=0,spanOverride?:number){
  camera.fov=32
  const aspect=camera.aspect
  const span=spanOverride??(vehicle==='freight'?Math.max((stopped?30:20)/aspect,12):
    vehicle==='tram'?Math.max((stopped?17:9)/aspect,12):Math.max(stopped?16/aspect:0,10.3))
  const d=span/(2*Math.tan(camera.fov*Math.PI/360))*zoom*(1+.18*sweep)
  const target=(vehicle==='freight'?1.05:1.4)-.68*sweep
  camera.position.set(-Math.sin(yaw)*d,target+(pitch+.095*sweep)*d,Math.cos(yaw)*d)
  camera.lookAt(0,target,0)
}

// Follow the vehicle from its right rear quarter. Looking a little farther
// up the track keeps the signal beside the vehicle even on portrait screens.
export function frameRide(camera:PerspectiveCamera,vehicle:Vehicle,grade:number,angle:Angle,height=320){
  const long=vehicle==='freight',tram=vehicle==='tram'
  const narrow=Math.max(0,1.55-camera.aspect)
  const zoom=long ? .89 : tram ? .85 : .76
  const d=(long?24:tram?15:12.3)*(angle.close?zoom:1)*(1+narrow*(long||tram ? .38 : .14))
  const elevation=.10-.46*grade+angle.lift
  const orbit=.49-angle.turn*((tram||long)&&angle.turn>0 ? .52 : 1)
  const lead=Math.min(.125,.095*camera.aspect)*(long?Math.max(.08,.68-narrow):1)
  const x=-.68-d*Math.cos(orbit)
  const z=d*Math.sin(orbit)
  // Short phone banners need room below the wheels for the camera bar.
  const inset=Math.max(0,42/height-.16)
  const tail=long?6:tram?2:1
  const y=(long?1.32:tram?1.54:1.27)+(d-tail)*(elevation+.03-inset*.71)-grade*tail*.22
  camera.fov=40
  camera.position.set(x,y,z)
  camera.lookAt(x+Math.cos(orbit-lead),y-elevation,z-Math.sin(orbit-lead))
}
