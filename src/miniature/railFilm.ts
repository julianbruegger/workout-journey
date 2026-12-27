import type {PerspectiveCamera,Scene,Vector3} from 'three'
import type {Vehicle} from '../game/engine.ts'
import {crossingTrain,type crossingPath} from './crossing.ts'
import {release,renderer} from './world.ts'

export type RailShot={
  scene:Scene
  camera:PerspectiveCamera
  path:ReturnType<typeof crossingPath>
  frame:(aspect:number,progress:number,vehicle:Vehicle,lead:Vector3,bypass:boolean)=>void
}
type Reel=RailShot & {train?:ReturnType<typeof crossingTrain>,selected?:Vehicle}
type Cue={index:number,progress:number}

// The short previews and the full journey share the same shots. Build each
// once on first use and keep one renderer for the entire screening.
export function railFilm(canvas:HTMLCanvasElement,build:(()=>RailShot)[],
  cue:(value:number)=>Cue=progress=>({index:0,progress})){
  const engine=renderer(canvas)
  const shots:Reel[]=[]
  function draw(value:number,vehicle:Vehicle,bypass:boolean){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const ratio=engine.getPixelRatio()
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))engine.setSize(w,h,false)
    const {index,progress}=cue(value)
    const shot=shots[index]??=build[index]()
    if(!shot.train||vehicle!==shot.selected){
      if(shot.train)release(shot.train.group)
      shot.train=crossingTrain(shot.path,vehicle)
      shot.scene.add(shot.train.group)
      shot.selected=vehicle
    }
    const lead=shot.train.pose(progress)
    shot.frame(w/h,progress,vehicle,lead,bypass)
    engine.render(shot.scene,shot.camera)
  }
  return {draw,dispose(){
    for(const shot of shots)if(shot)release(shot.scene)
    shots.length=0
    engine.dispose()
    if(!engine.getContext().isContextLost())engine.forceContextLoss()
  }}
}
