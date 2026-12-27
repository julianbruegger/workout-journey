import {
  BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type XY = [number, number]
type XYZ = [number, number, number]

// One flat normal per triangle keeps the facets of the stonework legible in shadow.
class Builder {
  positions: number[] = []
  colors: number[] = []
  tint = new Color()

  triangle(color: number, a: XYZ, b: XYZ, c: XYZ) {
    this.positions.push(...a, ...b, ...c)
    const {r,g,b:blue} = this.tint.setHex(color)
    this.colors.push(r,g,blue,r,g,blue,r,g,blue)
  }

  // The points describe a convex outline, counter-clockwise as seen from +Z.
  solid(color: number, z: number, depth: number, points: XY[], sideCount=points.length) {
    const front = points.map(([x,y]): XYZ => [x,y,z + depth/2])
    const back = points.map(([x,y]): XYZ => [x,y,z - depth/2])
    for (let i=1; i<points.length-1; i++) {
      this.triangle(color,front[0],front[i],front[i+1])
      this.triangle(color,back[0],back[i+1],back[i])
    }
    for (let i=0; i<sideCount; i++) {
      const j=(i+1)%points.length
      this.triangle(color,front[i],back[i],back[j])
      this.triangle(color,front[i],back[j],front[j])
    }
  }

  box(color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
    this.solid(color,z,d,[
      [x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2],
    ])
  }

  beam(color:number, [x,y]:XY, [u,v]:XY, z:number, width:number, depth:number) {
    const scale=width/(2*Math.hypot(u-x,v-y))
    const dx=(y-v)*scale, dy=(u-x)*scale
    this.solid(color,z,depth,[
      [x-dx,y-dy],[u-dx,v-dy],[u+dx,v+dy],[x+dx,y+dy],
    ])
  }

  geometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions,3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors,3))
    geometry.computeVertexNormals()
    return geometry
  }
}

function assemble(name:string,parts:BufferGeometry[]) {
  const merged=mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const mesh=new Mesh(merged,new MeshLambertMaterial({vertexColors:true}))
  mesh.castShadow=true
  mesh.receiveShadow=true
  const group=new Group()
  group.name=name
  group.add(mesh)
  return group
}

const iron=0x26383e
const steel=0x879397
const snow=0xfff7e5
export const span=12

function masonry(b:Builder,forest:boolean) {
  const stone=forest ? 0xb07053 : 0xc99169
  const edges=forest ? [0xd79365,0xe2b17d,0xc5835c] : [0xe4b789,0xf4ce9a,0xd8a07a]
  const center=-6.5
  const radius=5
  const top=-0.5
  // Separate projecting voussoirs surround an actual opening through the viaduct.
  const segments=17
  const arc=(i:number,r:number):XY=>{
    const angle=(i/segments-0.5)*Math.PI
    return [r*Math.sin(angle),center+r*Math.cos(angle)]
  }
  for(let i=0;i<segments;i++){
    const a=arc(i,radius), c=arc(i+1,radius)
    // Only the lower face is exposed. Internal edges would leave vertical seams.
    b.solid(stone,0,2.92,[a,c,[c[0],top],[a[0],top]],1)
    const key=i===8
    const outer=key?5.82:5.47
    const inner=key?4.78:4.94
    b.solid(edges[key?1:(i*2)%3],0,key?3.24:3.08,[
      arc(i,inner),arc(i+1,inner),arc(i+1,outer),arc(i,outer),
    ])
  }
  for(const sign of [-1,1]){
    b.box(stone,sign*5.5,(top+center)/2,0,1,top-center,2.92)
    b.box(edges[0],sign*5.4,-3.1,1.475,0.18,4.8,0.1)
  }
}

function pier(b:Builder,x:number,forest:boolean) {
  const stone=forest?0xac654b:0xbe865e
  b.solid(stone,0,3.02,[[x-1.45,-18],[x+1.45,-18],[x+1,-6.5],[x-1,-6.5]])
  b.box(0x986947,x,-6.93,0,2.14,0.35,3.18)
  b.box(0xefa975,x,-6.55,0,2.44,0.42,3.36)
  b.box(0x926048,x,-17.4,0,3.38,1.2,3.66)
}

function truss(b:Builder,region:number) {
  const strut=region===3?0xd94729:region===5?0x597b85:0x287073
  b.box(iron,0,-0.63,0,span,0.24,2.92)
  for(const z of [-1.31,1.31]){
    b.box(iron,0,-3.52,z,span,0.23,0.35)
    for(let i=0;i<4;i++){
      const x=i*3-6
      b.beam(strut,[x,i%2?-3.5:-0.65],[x+3,i%2?-0.65:-3.5],z,0.25,0.2)
      b.box(steel,x,-2.08,z,0.12,2.86,0.14)
      b.box(strut,x,-2.08,z,0.3,0.26,0.25)
    }
  }
}

/** Straight 1.4-unit gauge. The centre of the middle span is beneath the rider. */
export function makeRailway(region:number):Group {
  const stone=region<=1
  const spanModel=new Builder()
  if(stone) masonry(spanModel,region===1)
  else truss(spanModel,region)
  const track=new Builder()
  const length=span*15
  track.box(stone?0x945939:iron,0,-0.455,0,length,0.22,3.22)
  track.box(0x68554a,0,-0.3,0,length,0.12,3.08)
  for (const side of [-1,1]){
    track.box(region===5?snow:stone?0xe9bb8a:steel,0,-0.235,1.58*side,length,0.23,0.24)
    track.box(iron,0,-0.085,0.7*side,length,0.09,0.12)
    track.box(0xc1c8ba,0,-0.025,0.7*side,length,0.05,0.16)
  }
  for(let i=0;i<15;i++){
    spanModel.box(i%3?0x9b6c45:0xad8056,i*0.8-5.6,-0.185,0,0.31,0.11,2.54)
  }
  for(let x=-90;x<=90;x+=span){
    if(stone) pier(track,x,region===1)
    else {
      track.box(steel,x,-10.8,0,1.33,14.4,2.3)
      track.box(iron,x,-3.83,0,2.28,0.43,3.33)
    }
  }
  const section=spanModel.geometry()
  const parts=[track.geometry(),section]
  for(let i=1;i<=7;i++){
    parts.push(section.clone().translate(i*span,0,0),section.clone().translate(-i*span,0,0))
  }
  return assemble(stone?'Stone viaduct':'Girder bridge',parts)
}

const wood=0x653529
const plaster=0xffe1ad
const roof=0xc14328
const windowFrame=0x422a27

function pitchedRoof(b:Builder,top:number,half:number,depth:number,rise:number,color:number,winter:boolean) {
  const step=rise/half
  for(const side of [-1,1]){
    const outside:XY=[(half+0.25)*side,top-0.25*step]
    b.beam(color,[0,top+rise],outside,0,0.21,depth+0.52)
    if(winter) b.beam(snow,[0,top+rise+0.18],[outside[0],outside[1]+0.18],0,0.19,depth+0.6)
  }
  b.box(winter?snow:color,0,top+rise+(winter?0.18:0),0,0.18,0.2,depth+0.55)
}

function house(w:number,d:number,h:number,wall:number,tile:number,winter:boolean,balcony:boolean) {
  const b=new Builder()
  const rise=w*0.29
  const glass=winter?0xffc243:0xffd783
  const shutter=wall===plaster?0x285952:0x843d2e
  const front=d/2
  b.box(0x8e7764,0,-0.55,0,w+0.1,1.5,d+0.1)
  b.box(wall,0,(h+0.17)/2,0,w,h-0.17,d)
  b.solid(wood,0,d,[[-w/2,h],[w/2,h],[0,h+rise]])
  pitchedRoof(b,h,w/2,d,rise,tile,winter)
  b.box(0x9b513d,w*0.26,h+0.62,-d*0.23,0.38,1.75,0.52)
  b.box(winter?snow:0x482c27,w*0.26,h+1.49,-d*0.23,0.47,0.17,0.62)
  b.box(wood,0,0.69,front,0.66,1.37,0.1)
  b.box(0xa15f39,0,0.67,front+0.05,0.48,1.17,0.08)
  b.box(glass,0,h+rise*0.33,front,0.4,0.4,0.06)
  for(const sign of [-1,1]){
    for(const y of balcony?[0.95,h-0.58]:[h*0.55]){
      b.box(windowFrame,sign*w*0.29,y,front,0.67,0.82,0.12)
      b.box(glass,sign*w*0.29,y,front+0.064,0.45,0.58,0.05)
      b.box(wood,sign*w*0.29,y,front+0.09,0.052,0.61,0.03)
      b.box(wood,sign*w*0.29,y-0.4,front+0.11,0.82,0.08,0.16)
      for(const side of [-1,1]){
        b.box(shutter,sign*w*0.29+side*0.43,y,front+0.035,0.17,0.78,0.07)
        b.box(windowFrame,side*w/2,y,sign*d*0.22,0.13,0.8,0.62)
        b.box(glass,side*(w/2+0.065),y,sign*d*0.22,0.05,0.58,0.42)
      }
    }
    b.box(wood,sign*(w/2-0.06),h/2,front,0.13,h,0.11)
  }
  if(balcony){
    b.box(wood,0,h-1.3,front+0.31,w+0.24,0.17,0.74)
    b.box(wood,0,h-0.83,front+0.64,w+0.24,0.11,0.12)
    for(let i=-5;i<=5;i++) b.box(wood,w*i/10,h-1.07,front+0.64,0.11,0.5,0.1)
  }
  return b.geometry()
}

function chapel(winter:boolean) {
  const b=new Builder()
  const slate=0x254955
  b.box(plaster,0,0.94,0,3.2,4.26,4.9)
  b.solid(plaster,0,4.9,[[-1.6,3.07],[1.6,3.07],[0,5.07]])
  pitchedRoof(b,3.07,1.6,4.9,2,slate,winter)
  for(const side of [-1,1]){
    for(const z of [-1.45,0,1.45]){
      b.box(slate,side*1.6,1.68,z,0.1,1.42,0.54)
      b.box(0xffb729,side*1.655,1.68,z,0.05,1.14,0.33)
    }
  }
  b.box(0xfff1d1,0,2.45,2.36,1.78,7.3,1.68)
  b.box(wood,0,0.87,3.2,0.79,1.74,0.17)
  b.box(slate,0,4.6,2.36,1.9,0.15,1.87)
  for(const side of [-1,1]) {
    b.box(iron,side*0.89,5.34,2.36,0.09,0.96,0.59)
    b.box(iron,0,5.34,2.36+side*0.84,0.61,0.96,0.08)
  }
  b.box(slate,0,6.1,2.36,2.17,0.25,2.17)
  const tip:XYZ=[0,9.1,2.36]
  const rim:XYZ[]=[[-1.08,6.2,3.44],[1.08,6.2,3.44],[1.08,6.2,1.28],[-1.08,6.2,1.28]]
  for(let i=0;i<4;i++) b.triangle(winter && i%2?snow:slate,rim[i],rim[(i+1)%4],tip)
  b.box(0xffae32,0,9.2,2.36,0.14,0.9,0.14)
  b.box(0xffae32,0,9.35,2.36,0.59,0.14,0.14)
  return b.geometry()
}

/** Local origin is ground level. Foundations extend slightly into the terrain. */
export function makeVillage(region:number):Group {
  const winter=region===5
  const north=region>=4
  const barn=north?0xca3323:0xe1974b
  return assemble('Hillside village',[
    chapel(winter).rotateY(-0.27).translate(-2,0,-2.65),
    house(3.8,3.16,3.4,barn,roof,winter,true).rotateY(0.17).translate(-7.5,0,-2.6),
    house(3.1,3.36,2.38,plaster,0x963021,winter,false).rotateY(-0.3).translate(-8.15,0,2.87),
    house(4.17,3.43,2.15,north?0xb33421:plaster,roof,winter,false).rotateY(-0.15).translate(-2,0,3.79),
    house(4.5,3.59,3.35,plaster,roof,winter,true).rotateY(-0.32).translate(3.68,0,-2.66),
    house(3.1,3.28,2.64,barn,0x92322a,winter,false).rotateY(0.08).translate(3.54,0,2.9),
    house(3.54,3.16,3.16,north?0xcb3527:0xebbf7a,0xb8422a,winter,true).rotateY(-0.37).translate(8.34,0,0.1),
  ])
}
