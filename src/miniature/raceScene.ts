import * as T from 'three'
import {lunchTrack,type Finish} from './lunchTrack.ts'
import {twinTrack,type Duel} from './twinTrack.ts'
import {landscape} from './landscape.ts'
import {makeMovingVehicle} from './models.ts'
import {instances,release,renderer} from './world.ts'

const bikeTrack={y:-1.62,z:3.2}
const freightTrack={y:1.1,z:-2.4}
const start=0

// Wrap a checkered ribbon over the outer edge of each viaduct at the same X.
function startingLine(scene:T.Group){
  const tile=instances(scene,new T.BoxGeometry(),24,false)
  for(const {y,z} of [bikeTrack,freightTrack]){
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      tile(start+(col-1.5)*.24,y-.225-row*.24,z+1.7,.241,.241,.1,(col+row)%2?'#183037':'#fff9e3')
    }
  }
}

// Stage the launch in model units. The parallel tracks are stepped vertically
// so neither the freight wagons nor the rider mask the other vehicle.
export function raceStage(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(23,1,.15,350)
  const valley=landscape(0,false)
  // Move the near pines behind the tracks while keeping sunlight on the stone.
  valley.group.position.z=-13
  for(const item of valley.group.children)if(item instanceof T.DirectionalLight)item.position.z+=13
  valley.gondola?.group.position.set(12,11.7,-27)
  scene.fog=valley.fog
  const near=valley.bridge,far=near.clone()
  const bike=makeMovingVehicle('rail-bike')
  const freight=makeMovingVehicle('freight')
  near.matrix.makeTranslation(0,bikeTrack.y,bikeTrack.z)
  far.matrix.makeTranslation(0,freightTrack.y,freightTrack.z)
  scene.add(valley.group,near,far,bike.group,freight.group)
  const startMarkers=new T.Group()
  scene.add(startMarkers)
  startingLine(startMarkers)
  let lunch:ReturnType<typeof lunchTrack>|undefined
  let twins:ReturnType<typeof twinTrack>|undefined
  const nose=(model:T.Group)=>new T.Box3().setFromObject(model,true).max.x
  const bikeFront=nose(bike.group),freightFront=nose(freight.group)
  function place(progress:number,aspect:number,finish?:Finish,duel?:Duel){
    if(finish&&!lunch){
      lunch=lunchTrack(bikeTrack,freightTrack)
      scene.add(lunch.group)
    }
    near.visible=!finish
    bike.group.visible=startMarkers.visible=!finish&&!duel
    freight.group.visible=!duel
    if(twins)twins.group.visible=!!duel
    if(lunch)lunch.group.visible=!!finish
    const t=T.MathUtils.clamp(progress,0,1)
    const eased=t*t*(3-2*t)
    valley.gondola?.move(.51-.40*eased)
    if(duel){
      if(!twins||twins.vehicle!==duel.vehicle){
        if(twins)release(twins.group)
        twins=twinTrack(duel.vehicle)
        scene.add(twins.group)
      }
      const y=twins.place(camera,aspect,duel,bikeTrack,freightTrack.z)
      far.matrix.makeTranslation(0,y,freightTrack.z)
    }else if(finish && lunch){
      const {nose,travel}=lunch.place(camera,aspect,finish)
      freight.group.position.set(nose-freightFront,freightTrack.y,freightTrack.z)
      freight.roll(travel)
    }else{
      // The locomotive coasts to a stop while the bike keeps pedalling.
      const pedal=15*eased,roll=4*T.MathUtils.smoothstep(t,0,.59)
      bike.group.position.set(start-bikeFront+pedal,bikeTrack.y,bikeTrack.z)
      freight.group.position.set(start-freightFront+roll,freightTrack.y,freightTrack.z)
      bike.roll(pedal)
      freight.roll(roll)
      const height=Math.max(11.8,21/aspect)
      const distance=height/(2*Math.tan(camera.fov*Math.PI/360))
      const target=-1.6+8.65*eased
      const yaw=.055-.18*eased
      camera.position.set(target+Math.sin(yaw)*distance,2.4,Math.cos(yaw)*distance)
      camera.lookAt(target,2,0)
    }
    if(!duel)far.matrix.makeTranslation(0,freightTrack.y,freightTrack.z)
    far.matrixWorldNeedsUpdate=true
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return {scene,camera,bike:bike.group,freight:freight.group,near,far,place,get lunch(){return lunch},get twins(){return twins}}
}

export function raceScene(canvas:HTMLCanvasElement){
  const engine=renderer(canvas)
  engine.shadowMap.enabled=true
  engine.shadowMap.type=T.PCFShadowMap
  const stage=raceStage()
  return {
    draw(progress:number,finish?:Finish,duel?:Duel){
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      const pixelRatio=engine.getPixelRatio()
      if(canvas.width!==Math.floor(w*pixelRatio)||canvas.height!==Math.floor(h*pixelRatio))engine.setSize(w,h,false)
      stage.place(progress,w/h,finish,duel)
      engine.render(stage.scene,stage.camera)
    },
    dispose(){
      release(stage.scene)
      engine.dispose()
      if(!canvas.isConnected)engine.forceContextLoss()
    }
  }
}
