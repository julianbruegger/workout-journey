import * as T from 'three'
import type {Vehicle} from '../game/engine.ts'
import {Faces} from './world.ts'

// Leave room beyond the cab for the post on the near edge of the bridge.
const placement:Record<Vehicle,{valley:number,ride:number,width:number,height:number,scale:number}>={
  'rail-bike':{valley:3.55,ride:1.8,width:14,height:10.3,scale:.74},
  handcar:{valley:3.55,ride:2,width:14,height:10.3,scale:.74},
  tram:{valley:4.85,ride:3.65,width:16,height:12,scale:.8},
  freight:{valley:9.95,ride:9.05,width:32,height:12,scale:.96},
}

export function diversionSpan(vehicle:Vehicle,aspect:number){
  const {width,height}=placement[vehicle]
  return Math.max(width/aspect,height)
}

const ink='#102b2d',gold='#ffbe23',red='#de3924',ivory='#fff4d5'
const postZ=1.57

export function makeDiversion(){
  const faces=new Faces()
  function add(color:string,shape:T.BufferGeometry){
    const attr=shape.getAttribute('position'),indices=shape.index
    const tint=new T.Color(color)
    const point=(i:number)=>new T.Vector3().fromBufferAttribute(attr,indices?indices.getX(i):i)
    for(let i=0;i<(indices?.count??attr.count);i+=3){
      faces.add(point(i),point(i+1),point(i+2),tint)
    }
    shape.dispose()
  }
  // The socket sits on the raised kerb. The panel extends away from the rails.
  const socket=(color:string,base:number,top:number,radius:number,cap=radius)=>{
    add(color,new T.CylinderGeometry(cap,radius,top-base,8).translate(0,(base+top)/2,0))
  }
  socket(ink,-.14,.12,.24)
  socket('#849893',.12,.28,.21,.15)
  socket(ivory,.28,3.28,.125)
  for(const y of [.28,.9,1.52])socket(red,y,y+.31,.13)
  socket(ink,1.66,1.75,.15)

  // A raised rim catches the light. Keep the bend and arrowhead broad enough
  // to read when the frame also has to fit a full freight train.
  const panel=(color:string,inset:number,depth:number,z:number)=>{
    const w=1.26-inset,h=.91-inset,r=.16-inset*.4
    const path=new T.Shape()
    path.moveTo(-w+r,-h)
    path.lineTo(w-r,-h)
    path.lineTo(w,-h+r)
    path.lineTo(w,h-r)
    path.lineTo(w-r,h)
    path.lineTo(-w+r,h)
    path.lineTo(-w,h-r)
    path.lineTo(-w,-h+r)
    path.closePath()
    add(color,new T.ExtrudeGeometry(path,{depth,bevelEnabled:false}).translate(1.015,2.61,z))
  }
  panel(ink,0,.125,.105)
  panel('#ffed9c',.065,.014,.23)
  panel(gold,.095,.015,.244)
  const arrow=new T.Shape([
    [-.99,-.52],[-.38,-.52],[.14,.02],[.35,.02],[.35,-.29],
    [1.03,.2],[.35,.69],[.35,.38],[-.02,.38],[-.54,-.16],[-.99,-.16],
  ].map(([x,y])=>new T.Vector2(x,y)))
  add(ink,new T.ShapeGeometry(arrow).translate(1.015,2.61,.268))
  for(const x of [-1.03,1.03])for(const y of [-.68,.68]){
    add(ink,new T.CircleGeometry(.035,6).translate(1.015+x,2.61+y,.267))
  }
  const board=faces.mesh()
  board.castShadow=true
  const group=new T.Group()
  group.name='Diversion'
  group.add(board)
  return group
}

export function placeDiversion(group:T.Group,vehicle:Vehicle,riding:boolean,remaining:number,grade:number){
  // In Ride a closer board keeps the tunnel mouth visible behind the arrow.
  const {valley,ride,scale}=placement[vehicle]
  const x=(riding?ride:valley)+remaining
  group.scale.setScalar(scale)
  group.position.set(x,x*grade,postZ)
  group.rotation.set(0,riding?-1.1:-.24,0)
}
