import * as T from 'three'
import type {Obstacle} from '../game/engine.ts'
import {Faces} from './world.ts'

type Point=[number,number,number]
const iron='#23383f',steel='#82969c',red='#eb3b21',cream='#fff2d3',gold='#ffbf3e'
const bark='#763e23',cut='#ffc476'

// The train approaches from -X. Angle the crossing boards across the rails
// so the broad side and the stripes are visible from the valley.
export function makeStop(obstacle:Obstacle){
  const group=new T.Group()
  group.name=obstacle.name
  const fixed=new Faces(),arm=new Faces(),gate=new Faces()
  // The climb has two moving parts. Bake each part around its own pivot.
  const climb=!!obstacle.climb
  let body=fixed
  function paint(tint:string,geometry:T.BufferGeometry){
    const p=geometry.getAttribute('position'),ix=geometry.index
    const color=new T.Color(tint)
    const vertex=(i:number)=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i):i)
    for(let i=0;i<(ix?.count??p.count);i+=3)body.add(vertex(i),vertex(i+1),vertex(i+2),color)
    geometry.dispose()
  }
  function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
    paint(color,new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z))
  }
  function rod(color:string,start:Point,end:Point,r:number,tip=r){
    const a=new T.Vector3(...start),b=new T.Vector3(...end)
    const axis=b.clone().sub(a)
    const shape=new T.CylinderGeometry(tip,r,axis.length(),10)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
    paint(color,shape.translate(...a.lerp(b,.5).toArray()))
  }
  function stripedBoard(){
    if(climb){
      body=gate
      for(let i=0;i<7;i++){
        const panel=new T.BoxGeometry(.16,.43,.52)
        panel.applyMatrix4(new T.Matrix4().makeShear(0,0,0,.55,0,0))
        paint(i%2?cream:red,panel.translate(0,0,i*.52+.16))
      }
      body=fixed
      for(const side of [-1,1]){
        box(iron,.92*side,.43,1.62*side,.19,1.12,.19)
        box(steel,.92*side,.04,1.62*side,.32,.32,.32)
      }
      // The pin runs across the board's local X axis and stays fixed
      // as the stripes turn. Its gold cap projects clear of both faces.
      rod(iron,[-1.14,1,-1.495],[-.70,1,-1.745],.195)
      rod(gold,[-1.18,1,-1.472],[-.66,1,-1.768],.14)
      return
    }
    // Shear each section equally to keep the painted stripes flush.
    for(let i=-3;i<=3;i++){
      const panel=new T.BoxGeometry(.16,.45,.43)
      panel.applyMatrix4(new T.Matrix4().makeShear(0,0,0,.55,0,0))
      paint(i%2?red:cream,panel.translate(0,.97,i*.43).rotateY(.61))
    }
    for(const side of [-1,1]){
      box(iron,.76*side,.46,1.09*side,.24,1.17,.24)
      box(steel,.76*side,.04,1.09*side,.4,.32,.39)
    }
  }

  // A lit signal is visible over the obstruction even at night.
  const wind=obstacle.km===1230
  const signalY=wind?2.03:2.59
  const post=climb?-1.82:-1.15
  const postX=climb?1.24:.72
  box(iron,postX,.09,climb?-1.68:post,.48,.46,.46)
  box(cream,postX,1.86,post,.17,3.57,.17)
  for(const y of [.62,1.45,2.27,3.12])box(red,postX,y,post,.19,.38,.19)
  // Point the lantern diagonally toward the approaching cab so the lit
  // face reads clearly from both the valley and the track.
  const face=(d:number):Point=>[postX-d*Math.sin(.62),signalY,post+d*Math.cos(.62)]
  rod(iron,face(-.21),face(.24),.43)
  rod(cream,face(.23),face(.26),.345)
  const lamp=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({color:red,emissive:'#fa1809'}))
  lamp.name='Signal lamp'
  lamp.position.set(...face(.26))
  lamp.rotation.y=-.62
  lamp.scale.set(.28,.28,.18)
  group.add(lamp)
  if(!wind){
    if(climb)body=arm
    box(red,postX-.76,3.45,post+.17,1.96,.39,.16)
    rod(red,[postX-1.74,3.45,post+.09],[postX-1.74,3.45,post+.25],.28)
    box(cream,postX-1.34,3.45,post+.17,.29,.4,.17)
    body=fixed
    rod(iron,[postX,3.45,post+.24],[postX,3.45,post+.35],.126)
  }

  switch(obstacle.km){
    case 240: { // Fallen fir with exposed heartwood and layered boughs
      rod(bark,[.92,.5,1.53],[-.93,.64,-1.55],.32,.12)
      rod(cut,[.92,.5,1.53],[.95,.5,1.58],.25)
      for(let i=0;i<3;i++){
        const x=.46-i*.5,z=.77-i*.84
        rod(['#103e32','#16614a','#37804f'][i],[x,.71,z],[x-.79,.78,z-1.31],.8-i*.11,.05)
      }
      break
    }
    case 900: { // Timber gate with braces and a heavy brass padlock
      const gate=(color:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0)=>{
        paint(color,new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z).rotateY(-.92))
      }
      for(const side of [-1,1]){
        gate(bark,1.36*side,.96,0,.23,2.15,.26)
        gate(iron,1.36*side,2.04,0,.29,.16,.32)
        gate('#c87d42',0,1.11+.61*side,0,2.65,.27,.15)
        gate('#a9572d',0,1.11,.14*side,2.82,.21,.13,.46*side)
      }
      gate(iron,0,1.15,.27,.36,.54,.18)
      gate(gold,0,1.03,.32,.52,.41,.22)
      break
    }
    case 1230: { // Windsock streams towards the oncoming vehicle
      stripedBoard()
      rod(iron,[.72,3.47,-1.15],[.6,3.47,-.49],.067)
      const cuff=(i:number):Point=>[.6-i*.36,3.47-i*i*.016,-.49+i*.048]
      for(let i=0;i<5;i++)rod(i%2?cream:red,cuff(i),cuff(i+1),.43-i*.052,.378-i*.052)
      break
    }
    case 2130: { // Handwheel and crank on the bridge winch
      box(iron,0,.37,0,1.3,.96,1.64)
      box(steel,0,.79,0,1.5,.19,1.76)
      box(iron,0,1.17,.26,.46,.63,.5)
      rod(steel,[0,1.46,0],[0,1.46,1.1],.2)
      paint(red,new T.TorusGeometry(.79,.107,6,18).translate(0,1.46,.94))
      for(let i=0;i<3;i++)box(red,0,1.46,.94,1.54,.11,.11,i*Math.PI/3)
      box(gold,.3,1.46,1.12,.8,.17,.16)
      rod(iron,[.63,1.46,1.16],[.63,1.46,1.54],.119)
      break
    }
    case 2400: { // Pyramid of cut logs
      for(let row=0;row<3;row++){
        for(let i=0;i<3-row;i++){
          const x=(i-1+row*.5)*.63,y=.3+.53*row
          const z=1.34-(i%2)*.13
          rod(bark,[x-.39,y,-1.35],[x+.39,y,z],.308)
          rod(cut,[x+.39,y,z],[x+.4,y,z+.035],.256)
          rod('#b37443',[x+.4,y,z+.035],[x+.403,y,z+.048],.103)
        }
      }
      break
    }
    case 2980: { // Wind-packed snow and a striped depth marker
      for(const [x,y,z,size] of [[0,.34,-.53,1.26],[-.62,.29,.4,.73],[.3,.45,.64,.97],[.72,.18,1.03,.55]]){
        const drift=new T.IcosahedronGeometry(size,1).scale(.98,1.16,.85).translate(x,y,z)
        // Compress the underside so it stays inside the girder deck.
        const p=drift.getAttribute('position')
        for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setY(i,p.getY(i)*.12)
        paint('#dff6ff',drift)
      }
      for(let i=0;i<6;i++)box(i%2?red:cream,-.87,.29+i*.32,.84,.14,.32,.15)
      break
    }
    default: stripedBoard()
  }
  function part(faces:Faces){
    const mesh=faces.mesh()
    mesh.castShadow=true
    group.add(mesh)
    return mesh
  }
  part(fixed)
  if(!climb)return Object.assign(group,{lift:undefined})

  const semaphore=part(arm),board=part(gate)
  semaphore.name='Semaphore'
  semaphore.position.set(postX,3.45,post+.17)
  semaphore.geometry.translate(-postX,-3.45,-post-.17)
  board.name='Barrier'
  board.position.set(-.92,1,-1.62)
  board.rotation.set(0,Math.atan2(.92,1.62),0,'YXZ')
  function lift(fraction:number){
    const raised=T.MathUtils.clamp(fraction,0,1)
    semaphore.rotation.z=-raised*Math.PI*.3
    board.rotation.x=-raised*Math.PI/2
    lamp.material.color.set(raised===1?'#51fa95':red)
    lamp.material.emissive.set(raised===1?'#07d85e':'#fa1809')
  }
  return Object.assign(group,{lift})
}
