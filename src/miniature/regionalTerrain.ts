import {BufferAttribute,Color,Group,MathUtils,Mesh,Vector3} from 'three'
import {obstacles,routeKm} from '../game/engine.ts'
import {locationAt} from '../game/stations.ts'
import {crossingPath} from './crossing.ts'
import {reliefSurface} from './reliefSurface.ts'
import {makeReliefTrack,surveyRailway} from './reliefTrack.ts'
import {Faces,rng} from './world.ts'

type Sample=(lat:number,lon:number)=>number
export async function regionalSample():Promise<Sample>{
  const {europeanHeights}=await import('./relief.ts')
  return europeanHeights()
}

const {clamp,smoothstep,lerp}=MathUtils
const first=obstacles[0].km,last=obstacles.at(-1)!.km
const kmPerUnit=4,mid=routeKm/kmPerUnit/2
const width=mid+120,depth=126,dx=2.5,dz=3
const columns=2*width/dx,rows=2*depth/dz
const bend=(x:number)=>3.8*Math.sin(x*.083)+1.95*Math.sin(x*.159+.1)+1.05*Math.sin(x*.041-1)

// Unroll the line along X. Each column samples a transect across the route,
// averaging its heading over several bends so the coastline turns gradually.
function transect(x:number,sample:Sample){
  const km=x*kmPerUnit
  const centre=locationAt(km)
  const a=locationAt(km-80),b=locationAt(km+80)
  const cosine=Math.cos(centre.lat*Math.PI/180)
  const heading=Math.atan2((b.lon-a.lon)*cosine,b.lat-a.lat)
  const north=Math.sin(heading)*2/111,east=-Math.cos(heading)*2/(111*cosine)
  const axis=bend(x)
  return (z:number)=>{
    const side=z-axis
    const metres=sample(centre.lat+side*north,centre.lon+side*east)
    // Widen the straits, inlets and lakes that occupy only one or two
    // cells on the continental grid. Give water and boats a common datum.
    const inlet=side+2*Math.sin(x*.51)
    const strait=(km>=1380&&km<=1440)||(km>=1520&&km<=1540)
    const lake=(km>=1800&&km<=1890)||(km>=2160&&km<=2230)||(km>=2420&&km<=2640)
    if(metres<=0||(strait&&Math.abs(inlet)<30)||(lake&&inlet<-10&&inlet>-43))return 0
    const ridge=smoothstep(-side,9,60)
    const arctic=smoothstep(km,2950,3430)
    const waves=Math.sin(.13*x+.24*z)+Math.cos(.23*x-.14*z)
    const y=.85+.24*waves+metres*(.011+ridge*.012)
    // Suppress tall foreground spikes which would block a low camera.
    return Math.min(y+ridge*(arctic*5+1.4),lerp(8,24,ridge))*(1-.55*smoothstep(side,3,24))
  }
}

const crops=['#d6ae58','#95b555','#afb44d','#649658','#e2bf62','#8ba53e'].map(c=>new Color(c))
const snow=new Color('#e6f5fa'),granite=new Color('#718794'),pine=new Color('#38715a')
const meadow=new Color('#94b65f'),sand=new Color('#e3cd8c')
const sea=new Color('#319ead'),lake=new Color('#377a9a')
function tint(x:number,z:number,a:number,b:number,c:number){
  const km=x*kmPerUnit,y=(a+b+c)/3
  const winter=smoothstep(km,2840,3110)
  if(!y)return sea.clone().lerp(lake,smoothstep(km,1510,2150))
  const hill=Math.max(a,b,c)-Math.min(a,b,c)
  const grass=meadow.clone().lerp(pine,smoothstep(y,1.3,8))
  if(km>=650&&km<1150){
    const field=Math.floor((x+.38*z)/12)+7*Math.floor(z/9)
    const intensity=smoothstep(km,650,730)*(1-smoothstep(km,1090,1150))
    grass.lerp(crops[Math.abs(field)%crops.length],intensity)
  }
  if(Math.min(a,b,c)===0)grass.lerp(sand,.64)
  return grass.lerp(granite,Math.max(winter,smoothstep(hill,2,6)))
    .lerp(snow,Math.max(winter*(1-.72*smoothstep(hill,1.2,5)),smoothstep(y,14,20)))
}

// The mesh and the detector use the same NW–SE diagonal in every cell.
// Batches share their boundary vertices, allowing off-camera strips to be
// culled while keeping a single elevation grid under all six landscapes.
function panorama(group:Group,sample:Sample){
  const heights=Array.from({length:rows+1},()=>new Array<number>(columns+1))
  const random=rng(2345)
  const foam=new Color('#acdddb')
  let previous:Vector3[]=[]
  let faces=new Faces()
  for(let i=0;i<=columns;i++){
    const x=mid-width+i*dx,read=transect(x,sample)
    const strip:Vector3[]=[]
    for(let j=0;j<=rows;j++){
      const z=j*dz-depth
      const y=heights[j][i]=read(z)
      const d=strip[j]=new Vector3(x,y,z)
      if(!i||!j)continue
      const a=previous[j-1],b=strip[j-1],c=previous[j]
      for(const p of [b,c]){
        const color=tint(x-dx/2,z-dz/2,a.y,d.y,p.y).multiplyScalar(.94+random()*.12)
        if(p===b)faces.add(a,d,b,color)
        else faces.add(a,c,d,color)
      }
      if(!a.y&&!b.y&&!c.y&&!d.y&&random()<.4){
        const v=z-.5-random()*2
        faces.add(new Vector3(x-2.2,.025,v),new Vector3(x-1.5,.025,v+.1),
          new Vector3(x-.15,.025,v),foam)
      }
    }
    previous=strip
    if(i>0&&(i%32===0||i===columns)){
      group.add(faces.mesh())
      faces=new Faces()
    }
  }
  const surface=reliefSurface(heights,width,depth)
  return (x:number,z:number)=>Math.abs(surface(clamp(x-mid,-width,width),clamp(z,-depth,depth))!)
}

// The geometry is static. Keep rail and terrain positions at full precision
// while using one byte per component for flat normals and painted colours.
function pack(mesh:Mesh){
  const geometry=mesh.geometry
  for(const key of ['normal','color']){
    const original=geometry.getAttribute(key)
    const normal=key==='normal'
    const data=normal?new Int8Array(original.array.length):new Uint8ClampedArray(original.array.length)
    for(let i=0;i<data.length;i++)data[i]=Math.round(original.array[i]*(normal?127:255))
    geometry.setAttribute(key,new BufferAttribute(data,3,true))
  }
}

export function regionalTerrain(sample:Sample){
  const group=new Group()
  const ground=panorama(group,sample)
  const water=(x:number,z:number)=>ground(x,z)===0
  const approach=120*kmPerUnit
  // The relief survey samples at half-unit intervals. Use blocks of five
  // route kilometres to give the central film 0.625 model units per sample.
  const block=5
  const {sections}=surveyRailway((routeKm+approach)/block,n=>{
    const x=n*block/kmPerUnit
    return {x,z:bend(x)}
  },(x,z)=>(ground(x,z)||1.7)+1.1,-approach/block)
  group.add(makeReliefTrack(sections,Number.NEGATIVE_INFINITY))
  group.traverse(o=>{if(o instanceof Mesh&&o.geometry.hasAttribute('color'))pack(o)})
  const path=crossingPath(sections,first/block,last/block)
  const at=(km:number)=>path.at(path.travel((km-first)/(last-first)))
  return {group,path,at,ground,water}
}
