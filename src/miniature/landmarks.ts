import * as T from 'three'
import {Faces} from './world.ts'

const cream='#fff1cd', slate='#273f49', red='#d43826', golden='#ffbd42', wood='#77452d'

// Bake the painted parts into a single shadow-casting mesh per landmark.
class Model extends Faces {
  part(color:string,shape:T.BufferGeometry,x:number,y:number,z:number,angle=0) {
    shape.rotateZ(angle).translate(x,y,z)
    const tint=new T.Color(color)
    const position=shape.getAttribute('position'),index=shape.index
    const vertex=(i:number)=>new T.Vector3().fromBufferAttribute(position,index?index.getX(i):i)
    for(let i=0;i<(index?.count??position.count);i+=3){
      this.add(vertex(i),vertex(i+1),vertex(i+2),tint)
    }
    shape.dispose()
  }

  box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
    this.part(color,new T.BoxGeometry(w,h,d),x,y,z,angle)
  }

  tower(color:string,x:number,y:number,z:number,base:number,top:number,h:number){
    this.part(color,new T.CylinderGeometry(top,base,h,12),x,y,z)
  }

  prism(color:string,x:number,y:number,z:number,outline:[number,number][],depth:number,angle=0){
    const shape=new T.Shape(outline.map(([u,v])=>new T.Vector2(u,v)))
    this.part(color,new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth}),x,y,z-depth/2,angle)
  }
}

function castle(m:Model){
  const stone='#e8bb87', brick='#a45e40'
  m.box(brick,0,.4,0,7.4,4.4,3.3)
  m.box(stone,0,2.75,0,7.6,.4,3.5)
  for(let i=-4;i<=4;i++)m.box(stone,i*.7,3.2,1.43,.4,.52,.48)
  m.box(wood,0,.8,1.68,1.3,1.8,.1)
  m.prism(wood,0,1.68,1.68,[[-.65,0],[-.46,.45],[0,.64],[.46,.45],[.65,0]],.1)
  for(const [x,z,height,radius] of [[-2.9,.88,4.2,1],[2.9,.88,3.7,.96],[.55,-.57,5.65,1.46]]){
    m.tower(stone,x,height/2-1,z,radius,radius,height+2)
    m.tower(brick,x,height-.3,z,radius+.12,radius+.15,.24)
    m.tower(slate,x,height+radius*.82,z,radius*1.22,0,radius*1.68)
    for(const angle of [-1.05,-.15,.76]){
      m.box(slate,x+Math.sin(angle)*radius,height-1,z+Math.cos(angle)*radius,.24,.72,.25)
    }
  }
  m.box(wood,.55,8.32,-.57,.08,.94,.08)
  m.prism(red,.55,8.79,-.57,[[0,0],[1.36,-.29],[0,-.56]],.07)
}

function turbines(m:Model){
  for(const [x,z,scale,phase] of [[-2.06,.55,1,.21],[2.39,-1.45,.76,2.04]]){
    const hub=5.7*scale
    m.tower('#9aa999',x,-.66,z,.72,.55,2)
    m.tower(cream,x,hub/2,z,.34*scale,.15*scale,hub)
    m.tower(red,x,hub*.38,z,.295*scale,.29*scale,.32*scale)
    m.box(cream,x,hub,z,.52,.53,1.28)
    // Broad blade roots and vermilion tips keep the rotors legible against the sky.
    for(let i=0;i<3;i++){
      const angle=phase+i*Math.PI*2/3
      m.prism(cream,x,hub,z+.74,[[0,0],[-.24,.65],[-.13,2.86],[.03,2.86],[.16,.48],[.08,0]]
        .map(([u,v])=>[u*scale,v*scale]),.12,angle)
      m.box(red,x-2.78*scale*Math.sin(angle),hub+2.78*scale*Math.cos(angle),z+.74,.19*scale,.36*scale,.14,angle)
    }
    m.part('#66868b',new T.SphereGeometry(.32,10,6),x,hub,z+.84)
  }
}

function lighthouse(m:Model){
  m.tower('#726d66',-.88,-.72,0,2,1.58,2.12)
  for(let i=0;i<5;i++){
    m.tower(i%2?red:cream,-.88,.9+i*1.2,0,1.47-.15*i,1.32-.15*i,1.2)
  }
  m.box(slate,-.88,1.03,1.36,.66,1.49,.22)
  for(let i=1;i<=4;i++)m.box(slate,-.88,.95+i*1.2,1.42-.15*i,.32,.53,.19)
  m.tower(slate,-.88,6.41,0,1.03,1.28,.33)
  m.tower('#ffdb69',-.88,7.06,0,.84,.84,1.04)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    m.tower(slate,-.88+.83*Math.cos(a),7.08,.83*Math.sin(a),.07,.07,1.09)
  }
  m.tower(red,-.88,8.04,0,1.14,0,1.03)
  m.tower(slate,-.88,8.58,0,.06,.06,.68)
  // The keeper's cottage sits on the same rocky shelf.
  m.prism(cream,2.15,0,-.34,[[-1.9,-1.76],[1.9,-1.76],[1.9,2],[0,3.12],[-1.9,2]],2.28)
  for(const side of [-1,1]){
    m.box(red,2.15+side*1.02,2.59,-.34,2.56,.22,2.78,-side*.53)
    m.box(slate,2.15+side*.94,1.17,.83,.72,.92,.09)
  }
}

function boathouse(m:Model){
  for(const x of [-3.4,0,3.4]){
    for(const z of [-2.1,2.9])m.tower(wood,x,-.47,z,.24,.24,2.88)
  }
  m.box(wood,0,.58,.4,7.64,.42,5.54)
  m.prism('#bb3024',0,.76,0,[[-3,0],[3,0],[3,3.59],[0,5.98],[-3,3.59]],4.2)
  for(let i=-6;i<=6;i++){
    const height=5.68-Math.abs(i)*.35
    m.box('#d7543b',i*.44,.77+height/2,2.12,.074,height,.1)
  }
  for(const side of [-1,1]){
    const slope=-side*.68
    m.box(slate,1.61*side,5.54,0,4.46,.32,4.9,slope)
    m.box(cream,1.61*side,5.54,2.49,4.46,.32,.12,slope)
    m.box(cream,side*2.94,2.54,2.13,.23,3.57,.2)
    m.box(cream,side*1.48,2.12,2.24,.19,2.68,.17)
    m.box(wood,side*.7,2.07,2.21,1.35,2.58,.11)
    m.box(cream,side*.74,2.08,2.29,.16,2.79,.11,side*.48)
    m.box(cream,side*2.21,2.76,2.2,.95,1.21,.12)
    m.box(golden,side*2.21,2.76,2.28,.73,.96,.12)
    m.box(cream,side*2.21,2.76,2.36,.1,.98,.1)
  }
  m.box(cream,0,3.5,2.25,3.24,.22,.16)
  m.box(cream,0,4.96,2.2,1.14,1.25,.15)
  m.box(slate,0,4.96,2.3,.9,1,.1)
  m.box(cream,0,4.96,2.37,.1,1,.1)
  m.box(wood,1.55,6.06,-.98,.69,2.41,.7)
  m.box(slate,1.55,7.28,-.98,.86,.28,.89)
}

export function makeLandmark(region:number):T.Group {
  const group=new T.Group()
  const build=[undefined,castle,turbines,lighthouse,boathouse][region]
  if(build){
    const model=new Model()
    build(model)
    const mesh=model.mesh()
    mesh.castShadow=true
    group.add(mesh)
    group.name=build.name
  }
  return group
}
