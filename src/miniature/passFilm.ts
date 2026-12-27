import {Color,Fog,PerspectiveCamera,Vector3} from 'three'
import {obstacles} from '../game/engine.ts'
import {buildRelief,terrainData} from './relief.ts'
import {crossingPath,frameCrossing} from './crossing.ts'
import {nightAtNarvik} from './aurora.ts'
import {terminus} from './terminus.ts'
import {railFilm,type RailShot} from './railFilm.ts'

const pass=obstacles.at(-1)!.km
export async function passShot(night=false){
  const field=await terrainData(pass,false)
  return ():RailShot=>{
    const {scene,local,land}=buildRelief(field,0)
    const path=crossingPath(local!.sections)
    const end=path.at(path.end)
    const station=terminus(end.y+2)
    station.position.copy(end).add(new Vector3(-1.8,.23,-5.36))
    scene.add(station)
    const light=night?nightAtNarvik(scene,land,station.position):undefined
    const horizon=night?0x365a77:0xc4e1ec
    scene.background=new Color(horizon)
    const haze=new Fog(horizon,32,127)
    scene.fog=haze
    const camera=new PerspectiveCamera(35,1,.1,450)
    return {scene,camera,path,frame(aspect,progress,vehicle,lead){
      const range=frameCrossing(camera,aspect,vehicle,progress,lead,station.position,night)
      light?.(progress,camera.position,lead)
      // Keep the train in clear air when a portrait view pulls back.
      haze.near=range+9
      haze.far=range+104
    }}
  }
}

export async function preparePass(night=false){
  const shot=await passShot(night)
  return (canvas:HTMLCanvasElement)=>railFilm(canvas,[shot])
}
