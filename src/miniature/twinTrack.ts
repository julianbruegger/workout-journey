import * as T from 'three'
import type {Vehicle} from '../game/engine.ts'
import {makeMovingVehicle} from './models.ts'

export type Duel={
  vehicle:Vehicle
  current:number
  earlier:number
  currentTravel:number
  earlierTravel:number
}

// Both lanes use the same fraction of the frame for the same main-line km.
// Bypass travel turns the wheels without gaining ground along the route.
export function twinTrack(vehicle:Vehicle){
  const group=new T.Group()
  function racer(livery:'earlier'|'current'){
    const model=makeMovingVehicle(vehicle,livery)
    const front=new T.Box3().setFromObject(model.group,true).max.x
    group.add(model.group)
    return {...model,front}
  }
  const earlier=racer('earlier'),current=racer('current')
  function place(camera:T.PerspectiveCamera,aspect:number,duel:Duel,near:{y:number,z:number},farZ:number){
    const large=vehicle==='tram'||vehicle==='freight'
    const height=large?Math.max(14,27/aspect):Math.max(10.5,17/aspect)
    const z=near.z+height/(2*Math.tan(camera.fov*Math.PI/360))
    const y=near.y+.34*height
    camera.position.set(0,y,z)
    camera.lookAt(0,y,0)
    function lane(model:typeof current,level:number,depth:number,progress:number,travel:number){
      const width=height*aspect*(z-depth)/(z-near.z)
      model.group.position.set((-.075+.505*progress)*width-model.front,level,depth)
      model.roll(travel*width*.505)
    }
    lane(current,near.y,near.z,duel.current,duel.currentTravel)
    lane(earlier,y,farZ,duel.earlier,duel.earlierTravel)
    return y
  }
  return {vehicle,group,place,current:current.group,earlier:earlier.group}
}
