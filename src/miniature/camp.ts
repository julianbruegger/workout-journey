import * as T from 'three'
import type {Vehicle} from '../game/engine.ts'
import type {Camp} from '../game/journeyView.ts'
import {Faces} from './world.ts'

// A removable lookout attached to the side of the viaduct. The tent,
// conductor and planter share one flat-shaded mesh and need no clock.
export function makeCamp(stage:Camp,riding:boolean){
  const faces=new Faces()
  const timber='#8d462a',plank='#edac67',navy='#12304b',gold='#ffc12c',red='#d93619'
  function add(hex:string,shape:T.BufferGeometry){
    const points=shape.attributes.position,index=shape.index
    const color=new T.Color(hex)
    const vertex=(i:number)=>new T.Vector3().fromBufferAttribute(points,index?index.getX(i):i)
    for(let i=0;i<(index?.count??points.count);i+=3)faces.add(vertex(i),vertex(i+1),vertex(i+2),color)
    shape.dispose()
  }
  function box(hex:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
    add(hex,new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z))
  }
  function ball(hex:string,x:number,y:number,z:number,r:number){
    add(hex,new T.IcosahedronGeometry(r).translate(x,y,z))
  }
  box(timber,0,-.16,0,5,.32,2.6)
  for(let i=-2;i<=2;i++)box(plank,0,.025,i*.51,5,.08,.48)
  for(const side of [-1,1]){
    if(riding){
      box(navy,0,-.44,side*.97,5.3,.24,.18)
      box(navy,-.12,-1.46,side*.97,5.3,.18,.18,.4)
    }else{
      box(navy,1.65*side,-.44,0,.18,.24,2.9)
      add(navy,new T.BoxGeometry(.18,.18,3.3).rotateX(.62).translate(1.65*side,-1.35,0))
    }
  }
  // A-frame canvas with a vermilion flysheet and an open door.
  const centre=-.85
  for(const side of [-1,1]){
    box(gold,centre+.63*side,1.18,-.26,2.7,.17,1.86,-side*Math.PI/3)
    box(red,centre+.63*side,1.18,.72,2.7,.2,.16,-side*Math.PI/3)
  }
  function flap(hex:string,half:number,top:number,z:number){
    faces.add(new T.Vector3(centre-half,.07,z),new T.Vector3(centre+half,.07,z),
      new T.Vector3(centre,top,z),new T.Color(hex))
  }
  flap('#fff0bd',1.28,2.32,.64)
  flap(navy,.8,1.8,.66)
  box(timber,centre,2.27,-.2,.14,.14,2.36)
  // Uniform, cap, brass buttons and a raised hand.
  for(const sign of [-1,1])box(navy,1.26+.15*sign,.38,-.35,.21,.66,.27)
  box(navy,1.26,1,-.35,.66,.8,.43)
  box('#fff4ce',1.26,1.28,-.12,.28,.2,.05)
  for(const y of [.86,1.07])ball(gold,1.26,y,-.1,.06)
  ball('#e9995b',1.26,1.65,-.35,.37)
  box(navy,1.26,1.99,-.35,.86,.3,.73)
  box(red,1.26,1.91,-.35,.91,.15,.79)
  box(navy,1.26,1.81,.04,.91,.09,.32)
  ball(gold,1.26,1.95,.06,.115)
  box(navy,1.78,1.32,-.35,.23,.77,.22,-.63)
  ball('#e9995b',2.04,1.67,-.35,.17)
  if(stage==='garden'){
    box(timber,1.29,.27,.84,2.24,.44,.77)
    box('#683a22',1.29,.48,.84,2.04,.08,.6)
    for(const x of [.6,1.29,1.98]){
      ball('#f36a0e',x,.64,.84,.31)
      for(const side of [-1,1])box('#59a72d',x+side*.13,.98,.84,.19,.47,.23,-.76*side)
    }
  }
  const tent=faces.mesh()
  tent.name=stage
  tent.castShadow=true
  return tent
}

export function placeCamp(tent:T.Mesh,vehicle:Vehicle,riding:boolean,grade:number){
  const freight=vehicle==='freight',tram=vehicle==='tram'
  const x=riding?(freight?11:tram?6:3.6):freight?-12.35:tram?-6.5:-4.5
  // From behind the train use the near kerb and turn the doorway toward
  // the rider. Leave the sight line to the signal on the opposite side.
  tent.position.set(x,grade*x-.14,riding?4.18:-2.97)
  tent.rotation.y=riding?-Math.PI/2:0
}
