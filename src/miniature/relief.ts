import * as T from 'three'
import {locationAt,stations} from '../game/stations.ts'
import {obstacles,routeKm,type Vehicle} from '../game/engine.ts'
import {Faces,instances,rng,renderer,release} from './world.ts'
import {makeVehicle} from './models.ts'
import {reliefCamera} from './reliefCamera.ts'
import {reliefLight} from './reliefLight.ts'
import {mapBounds,modelHeight,reliefSurface} from './reliefSurface.ts'
import {makeReliefVillages} from './reliefVillage.ts'
import {makeReliefTrack,surveyRailway,vehicleCorners} from './reliefTrack.ts'
import type {Space} from './mapTargets.ts'
import europe from './europe.bin?url'
import alps from './alps.bin?url'
import arctic from './arctic.bin?url'

type Grid={url:string,w:number,h:number,west:number,east:number,north:number,south:number}
const world={url:europe,w:560,h:720,west:-6,east:34,north:71.5,south:44}
const swiss={url:alps,w:576,h:432,west:5.5,east:11.5,north:48.5,south:45.5}
const norway={url:arctic,w:576,h:432,west:12,east:25,north:70,south:66}
const data=new Map<string,Promise<Int16Array>>()
async function heights(grid:Grid){
  if(!data.has(grid.url)){
    data.set(grid.url,fetch(grid.url).then(async response=>{
      const raw=await response.arrayBuffer()
      if(!response.ok||raw.byteLength!==grid.w*grid.h*2)throw Error('Missing relief grid')
      return new Int16Array(raw)
    }).catch(error=>{data.delete(grid.url);throw error}))
  }
  const cells=await data.get(grid.url)!
  return (lat:number,lon:number)=>{
    const x=Math.round((lon-grid.west)/(grid.east-grid.west)*(grid.w-1))
    const y=Math.round((grid.north-lat)/(grid.north-grid.south)*(grid.h-1))
    return x>=0 && x<grid.w && y>=0 && y<grid.h?cells[y*grid.w+x]:0
  }
}
// The moving panorama and the map share one validated European grid.
export const europeanHeights=()=>heights(world)

export type Marker={kind:'station'|'obstacle'|'here',index:number,x:number,y:number,train?:Space}
export type TerrainReading={x:number,y:number,metres:number}
function overviewColor(a:number,b:number,c:number,vertical:number,noise:number){
  const height=(Math.abs(a)+Math.abs(b)+Math.abs(c))/3/vertical
  const lake=Number(a<=0)+Number(b<=0)+Number(c<=0)>=2
  const level=height*1.45
  const color=lake?(height<1?'#4696a7':'#38abb9'):
    level>2280?'#f9f9eb':level>1870?'#abafa4':level>1550?'#798783':
    level>1180?'#6c916a':level>800?'#487955':level>570?'#699354':level>240?'#90af60':'#b8c982'
  return new T.Color(color).multiplyScalar(lake?.98+.035*noise:.94+.12*noise)
}
type Location={lat:number,lon:number}
export async function terrainData(focus:number,all:boolean){
  const center=all?{lat:57.65,lon:14.6}:locationAt(focus)
  const grid=all?world:center.lat<48.2?swiss:center.lat>66.7?norway:world
  const [sample,coarse]=await Promise.all([heights(grid),heights(world)])
  const scale=all?13.7:grid===world?1.85:1
  const xScale=111*Math.cos(center.lat*Math.PI/180)/scale
  const zScale=111/scale
  const vertical=all?.006:grid===swiss?.011:grid===norway?.017:.018
  const width=all?87:108,depth=all?104:94
  const point=(p:Location)=>({x:(p.lon-center.lon)*xScale,z:(center.lat-p.lat)*zScale})
  function sampleAt(x:number,z:number){
    const lat=center.lat-z/zScale,lon=center.lon+x/xScale
    if(lat<grid.south || lat>grid.north || lon<grid.west || lon>grid.east)return coarse(lat,lon)
    const h=sample(lat,lon)
    if(all||h<=0)return h
    // Smooth the very narrow peaks while preserving the water mask.
    const dx=1.4/xScale,dz=1.4/zScale
    return (4*h+Math.abs(sample(lat+dz,lon))+Math.abs(sample(lat-dz,lon))+
      Math.abs(sample(lat,lon+dx))+Math.abs(sample(lat,lon-dx)))/8
  }
  return {point,sampleAt,width,depth,vertical,all,focus,arctic:grid===norway,alpine:grid===swiss}
}

type Field=Awaited<ReturnType<typeof terrainData>>

export function buildRelief(field:Field,km:number,approach=false){
  const {point,sampleAt,width,depth,vertical,all,focus,arctic,alpine}=field
  const scene=new T.Scene()
  scene.background=new T.Color('#d7e4df')
  // A soft contact shadow anchors the cutaway on the table, even at steep tilts.
  const shade=new T.Mesh(new T.PlaneGeometry(width*2+40,depth*2+40),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{size:{value:new T.Vector2(width,depth)}},
    vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p; uniform vec2 size;
      void main(){
        float d=length(max(abs(p)-size+3.,vec2(0.)));
        gl_FragColor=vec4(.012,.048,.035,.4*exp(-d*d/82.));
        #include <colorspace_fragment>
      }`,
  }))
  shade.rotation.x=-Math.PI/2
  shade.position.set(2,-10.2,-2)
  scene.add(shade)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.5,1300)
  const random=rng(72)
  const ground=new Faces()
  const rim=new Faces()
  const pines=instances(scene,new T.ConeGeometry(1,1,5),2800)
  const rock=new T.Color('#847560'),base=new T.Color('#234c44'),light=new T.Color('#c3a880')
  function edge(a:T.Vector3,b:T.Vector3){
    for(const [hi,lo,color] of [[null,-3,rock],[-3,-4,light],[-4,-10,base]] as const){
      const p=new T.Vector3(a.x,hi??a.y,a.z),q=new T.Vector3(b.x,hi??b.y,b.z)
      const r=new T.Vector3(a.x,lo,a.z),s=new T.Vector3(b.x,lo,b.z)
      rim.add(p,r,q,color);rim.add(r,s,q,color)
    }
  }
  const step=all?1:1.25
  const columns=Math.round(width*2/step),rows=Math.round(depth*2/step)
  const dx=2*width/columns,dz=2*depth/rows
  const elevation=Array.from({length:rows+1},(_,j)=>Array.from({length:columns+1},
    (_,i)=>sampleAt(dx*i-width,dz*j-depth)*vertical))
  const lightAt=all?undefined:reliefLight(elevation,vertical,dx,dz,arctic?'arctic':alpine?'alpine':'temperate',alpine)
  const heightAt=reliefSurface(elevation,width,depth)
  let previous:T.Vector3[]=[]
  for(let j=0;j<=rows;j++){
    const row:T.Vector3[]=[]
    for(let i=0;i<=columns;i++){
      const v=new T.Vector3(dx*i-width,Math.abs(elevation[j][i]),dz*j-depth)
      row.push(v)
      if((j===0||j===rows)&&i)edge(row[i-1],v)
      if((i===0||i===columns)&&j)edge(v,previous[i])
      if(!i||!j)continue
      const left=row[i-1],top=previous[i],corner=previous[i-1]
      if(lightAt){
        ground.add(v,top,corner,lightAt(i,j,0))
        ground.add(corner,left,v,lightAt(i,j,1))
      }else{
        const a=elevation[j-1][i-1],d=elevation[j][i]
        ground.add(v,top,corner,overviewColor(a,elevation[j-1][i],d,vertical,random()))
        ground.add(corner,left,v,overviewColor(a,elevation[j][i-1],d,vertical,random()))
      }
    }
    previous=row
  }
  const land=lightAt?new T.Mesh(ground.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})):ground.mesh()
  scene.add(land,rim.mesh())
  const inside=(x:number,z:number)=>Math.abs(x)<=width&&Math.abs(z)<=depth
  function surface(at:number){
    const {x,z}=point(locationAt(at))
    return new T.Vector3(x,Math.abs(heightAt(x,z)??0),z)
  }
  // Provide enough track behind the starting line for both freight wagons.
  // This extension appears only in the Alpine film, never on the route map.
  const origin=point(locationAt(0)),ahead=point(locationAt(1))
  const local=all?undefined:surveyRailway(routeKm,n=>n<0
    ? {x:origin.x+n*(ahead.x-origin.x),z:origin.z+n*(ahead.z-origin.z)}
    : point(locationAt(n)),heightAt,approach?-34:0)
  const railway=(n:number)=>local?.at(n)??surface(n)
  if(local){
    scene.add(makeReliefTrack(local.sections,approach?Number.NEGATIVE_INFINITY:km))
  }else{
    // At continent scale the line is a simple two-colour route marker.
    const path=instances(scene,new T.BoxGeometry(),2*routeKm/5,false)
    for(let n=0;n<routeKm;n+=5){
      const a=surface(n),b=surface(n+5)
      if(!inside(a.x,a.z)||!inside(b.x,b.z))continue
      const delta=b.clone().sub(a),center=a.clone().lerp(b,.5)
      const rot=new T.Quaternion().setFromEuler(new T.Euler(-Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),Math.atan2(delta.x,delta.z),0,'YXZ'))
      path(center.x,center.y+.65,center.z,2.4,.55,delta.length()+.55,'#fff2d1',rot)
      path(center.x,center.y+1.14,center.z,1.45,.55,delta.length()+.55,n<km?'#e94823':'#193c36',rot)
    }
  }
  const posts=instances(scene,new T.CylinderGeometry(1,1,1,12),100)
  const points:{kind:Marker['kind'],index:number,at:T.Vector3}[]=[]
  const sites:T.Vector3[]=[]
  for(let i=0;i<stations.length;i++){
    const station=stations[i],v=railway(station.km)
    if(!inside(v.x,v.z))continue
    const active=station.km===focus && !all
    if(local){
      const slope=local.orientation(station.km)
      const size=active?3.3:2.35
      posts(v.x,v.y-.89,v.z,size,.95,size,'#15372e',slope)
      posts(v.x,v.y-.41,v.z,size*.86,.28,size*.86,active?'#ffc453':'#fff9da',slope)
    }else{
      posts(v.x,v.y+2,v.z,1.95,2.4,1.95,'#15372e')
      posts(v.x,v.y+3.4,v.z,1.44,.7,1.44,'#fff9da')
    }
    sites.push(v)
    points.push({kind:'station',index:i,at:local?v:v.clone().add(new T.Vector3(0,4,0))})
  }
  if(local){
    const rail=local.sections.flat().map(p=>new T.Vector3(p.x,p.y,p.z))
    const village=makeReliefVillages(sites,rail,heightAt,arctic)
    scene.add(village)
    const treeLine=vertical*1750/(arctic?2.3:alpine?1:1.45)
    for(let j=1;j<rows;j++)for(let i=1;i<columns;i++){
      const y=elevation[j][i]
      if(y<=0||y>=treeLine||random()>.05)continue
      const x=i*dx-width,z=j*dz-depth
      if(village.contains(x,z)||rail.some(p=>(p.x-x)**2+(p.z-z)**2<7))continue
      const size=1+random()*2.4
      pines(x,y+size*.29,z,size*.24,size,size*.24,random()<.6?'#17513b':'#306144')
    }
  }
  for(const [index,obstacle] of obstacles.entries()){
    const v=railway(obstacle.km)
    if(!inside(v.x,v.z))continue
    points.push({kind:'obstacle',index,at:v.add(new T.Vector3(0,2,0))})
  }
  const sun=new T.DirectionalLight('#fff2ce',2.2)
  sun.position.set(alpine?110:-110,132,65)
  scene.add(sun,new T.HemisphereLight('#f9ffff','#bacac6',1.46))
  return {scene,camera,land,local,railway,inside,points}
}

export function relief(canvas:HTMLCanvasElement,field:Field,km:number,vehicle:Vehicle,
  onFrame:(markers:Marker[],north:number,reading?:TerrainReading)=>void){
  const engine=renderer(canvas)
  const {all,focus,alpine,vertical}=field
  const {scene,camera,land,local,railway,inside,points}=buildRelief(field,km)
  let hull:T.Vector3[]=[]
  const here=railway(km)
  if(inside(here.x,here.z)){
    if(local){
      const train=makeVehicle(vehicle)
      train.position.copy(here)
      // Vehicle models face +X. Bring the nose round to the track's +Z.
      train.quaternion.copy(local.orientation(km))
      train.rotateY(-Math.PI/2)
      train.scale.setScalar(vehicle==='freight'?1.15:vehicle==='tram'?2.4:4)
      hull=vehicleCorners(train)
      scene.add(train)
    }
    points.push({kind:'here',index:-1,at:here.clone().add(new T.Vector3(0,all?4:22,0))})
  }
  // From Hauenstein towards Basel, look back along the railway so that
  // the snow line stays above the station labels and the first climb.
  const firstPass=alpine&&focus>=obstacles[0].km&&focus<stations[2].km
  const original=all?-.12:firstPass?Math.PI+.63:alpine?Math.PI-.94:.48
  const initialTilt=all?1.04:firstPass?.70:.60
  let frame=0
  let sample:T.Vector3|undefined
  const ray=new T.Raycaster()
  function read(x:number,y:number){
    ray.setFromCamera(new T.Vector2(x,y),camera)
    sample=ray.intersectObject(land,false)[0]?.point
    redraw()
  }
  const lens=reliefCamera(canvas,original,initialTilt,redraw,(x,y)=>{
    const box=canvas.getBoundingClientRect()
    read(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height)
  })
  function draw(){
    frame=0
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const {yaw,pitch}=lens
    // The Alpine skyline is taller from this angle. Leave headroom on wide
    // screens without making a narrow portrait map any smaller.
    Object.assign(camera,mapBounds(w,h,all,lens,firstPass?240:undefined))
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*450,Math.sin(pitch)*450,Math.cos(yaw)*Math.cos(pitch)*450)
    camera.lookAt(0,3,0)
    camera.updateProjectionMatrix()
    if(canvas.width!==Math.floor(w*engine.getPixelRatio())||canvas.height!==Math.floor(h*engine.getPixelRatio()))engine.setSize(w,h,false)
    engine.render(scene,camera)
    const screen=(p:T.Vector3)=>{
      const coords=p.clone().project(camera)
      return {x:(coords.x+1)*w/2,y:(1-coords.y)*h/2}
    }
    const reading=sample&&{...screen(sample),metres:modelHeight(sample.y,vertical)}
    let train:Space|undefined
    if(hull.length){
      const image=hull.map(screen)
      const xs=image.map(p=>p.x),ys=image.map(p=>p.y)
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
      train={x:(left+right)/2,y:(top+bottom)/2,w:(right-left)/2+2,h:(bottom-top)/2+2}
    }
    onFrame(points.map(p=>({kind:p.kind,index:p.index,...screen(p.at),
      train:p.kind==='here'?train:undefined})),
      Math.atan2(Math.sin(yaw),Math.cos(yaw)*Math.sin(pitch)),reading)
  }
  function redraw(){if(!frame)frame=requestAnimationFrame(draw)}
  let expandedZoom:number|undefined
  function fit(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(expandedZoom!==undefined&&w&&h){
      // Reframe on orientation changes until the player pans or zooms.
      if(lens.zoom!==expandedZoom||lens.x||lens.y)expandedZoom=undefined
      else{
        const target=T.MathUtils.clamp(.64+.73*h/w,1,2.15)
        if(Math.abs(target-lens.zoom)>.001)lens.zoomBy(target/lens.zoom)
        expandedZoom=lens.zoom
      }
    }
    redraw()
  }
  const observer=new ResizeObserver(fit)
  observer.observe(canvas)
  draw()
  return {
    resize(expanded:boolean){
      // Open a closer local view the first time. Preserve a deliberate zoom
      // or pan and restore the original framing if the scale stayed untouched.
      if(expanded && !all && lens.zoom===1 && !lens.x && !lens.y){
        expandedZoom=1
      }else if(!expanded && expandedZoom){
        if(lens.zoom===expandedZoom)lens.zoomBy(1/expandedZoom)
        expandedZoom=undefined
      }
      fit()
    },
    move(action:string){
      if(action==='read')return read(0,0)
      if(action==='clear'||action==='reset'){
        sample=undefined
        redraw()
        if(action==='clear')return
        expandedZoom=undefined
      }
      lens.move(action)
    },
    destroy(){
      cancelAnimationFrame(frame)
      observer.disconnect()
      lens.destroy()
      release(scene)
      engine.dispose()
      if(!canvas.isConnected)engine.forceContextLoss()
    },
  }
}
