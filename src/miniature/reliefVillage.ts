import {Color,Group,Vector3} from 'three'
import {Faces} from './world.ts'

type Surface=(x:number,z:number)=>number|undefined
type Place={x:number,z:number}
type Plot=Place & {floor:number,base:number,angle:number,house:number}
const distance2=(a:Place,b:Place)=>(a.x-b.x)**2+(a.z-b.z)**2
const halfWall=1.38
const eave=1.65,ridge=1.5
const offsets=(edge:number)=>[-edge,-halfWall,-.85,0,.85,halfWall,edge]
const across=offsets(eave),along=offsets(ridge)

// The widest roof is 3.3 × 3 units. Reserve the whole site, including the
// overhang, before deciding where its level floor and stone footings go.
function survey(x:number,z:number,angle:number,surface:Surface) {
  const c=Math.cos(angle),s=Math.sin(angle)
  let low=Infinity,high=-Infinity
  for(const u of across)for(const v of along){
    const y=surface(x+u*c+v*s,z+v*c-u*s)
    if(y===undefined||!Number.isFinite(y)||y<=0)return
    low=Math.min(low,y)
    high=Math.max(high,y)
    if(high-low>2)return
  }
  return {floor:high+.08,base:low-.35}
}

function plotsFor(stations:Vector3[],rail:Vector3[],surface:Surface) {
  const plots:Plot[]=[]
  for(const station of stations){
    const nearby=rail.filter(p=>distance2(station,p)<30**2)
    const sites=[]
    // Five units between rings and at least 4.78 along a ring leave room
    // for both eaves, regardless of which way the gables face.
    for(let ring=0;ring<3;ring++){
      const radius=11.5+ring*5,count=15+ring*6
      for(let i=0;i<count;i++){
        const azimuth=2*Math.PI*(i+ring*.4)/count
        const x=station.x+radius*Math.cos(azimuth),z=station.z+radius*Math.sin(azimuth)
        const p={x,z}
        if(nearby.some(r=>distance2(r,p)<6.5**2)||stations.some(r=>distance2(r,p)<11**2))continue
        if(plots.some(r=>distance2(r,p)<4.8**2))continue
        const angle=Math.round((-azimuth-Math.PI/2)*2/Math.PI)*Math.PI/2+.18*Math.sin(i*4+ring)
        const site=survey(x,z,angle,surface)
        if(site)sites.push({...p,...site,angle,score:ring*1.5+(site.floor-site.base)*3})
      }
    }
    // Set a chapel on the gentlest nearby plot, then cluster chalets around
    // that site. Avoid scattering individual roofs across separate valleys.
    sites.sort((a,b)=>a.score-b.score)
    const chapel=sites[0]
    if(!chapel)continue
    const rank=(p:typeof chapel)=>p.score+distance2(p,chapel)/18
    const cluster=sites.filter(p=>distance2(p,chapel)<=11**2)
    cluster.sort((a,b)=>rank(a)-rank(b))
    for(const [house,site] of cluster.slice(0,6).entries())plots.push({...site,house})
  }
  return plots
}

// The map needs clear silhouettes at pin scale. Batch every roof, window
// and spire in the cutaway into one mesh, keeping each foundation separate.
function build(faces:Faces,plot:Plot,arctic:boolean){
  const {x,z,angle,base,floor,house}=plot
  const c=Math.cos(angle),s=Math.sin(angle)
  const at=(u:number,y:number,v:number)=>new Vector3(x+u*c+v*s,floor+y,z+v*c-u*s)
  function quad(color:Color,a:Vector3,b:Vector3,c:Vector3,d:Vector3){
    faces.add(a,b,c,color)
    faces.add(a,c,d,color)
  }
  function block(color:Color,r:number,d:number,bottom:number,top:number){
    const corners=(y:number)=>[at(-r,y,d),at(r,y,d),at(r,y,-d),at(-r,y,-d)]
    const lower=corners(bottom),upper=corners(top)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      quad(color,lower[i],lower[j],upper[j],upper[i])
    }
    quad(color,upper[0],upper[1],upper[2],upper[3])
  }
  const plaster=new Color('#ffe1ad'),slate=new Color('#254955'),tile=new Color('#bd422a')
  const snow=new Color('#fff8e5'),wood=new Color('#663826'),glow=new Color('#ffb93d')
  const height=house?1.8+.25*(house%3):4
  const radius=house?halfWall:1
  block(new Color('#907866'),radius+.08,radius+.08,base-floor,.14)
  block(house===0?plaster:arctic?tile:house%2?plaster:new Color('#e49747'),radius,radius,.14,height)
  if(!house){
    block(slate,1.17,1.17,height,height+.25)
    const tip=at(0,height+2.65,0)
    for(const side of [-1,1]){
      faces.add(at(-1.16*side,height+.25,1.16*side),at(1.16*side,height+.25,1.16*side),tip,slate)
      faces.add(at(1.16*side,height+.25,1.16*side),at(1.16*side,height+.25,-1.16*side),tip,arctic?snow:slate)
      quad(slate,at(-.32,2.55,1.01*side),at(.32,2.55,1.01*side),at(.32,3.65,1.01*side),at(-.32,3.65,1.01*side))
    }
    block(glow,.09,.09,height+2.5,height+2.95)
    return
  }
  const peak=height+1.05
  for(const side of [-1,1]){
    const front=side*radius
    faces.add(at(-radius,height,front),at(radius,height,front),at(0,peak,front),wood)
    quad(arctic?snow:tile,at(side*eave,height-.2,ridge),at(side*eave,height-.2,-ridge),at(0,peak,-ridge),at(0,peak,ridge))
    for(const u of [-.72,.72]){
      const v=front+side*.01
      quad(glow,at(u-.23,.78,v),at(u+.23,.78,v),at(u+.23,1.37,v),at(u-.23,1.37,v))
    }
  }
}

export function makeReliefVillages(stations:Vector3[],rail:Vector3[],surface:Surface,arctic:boolean){
  const group=new Group()
  group.name='Station villages'
  const faces=new Faces()
  const plots=plotsFor(stations,rail,surface).filter(plot=>{
    const start=faces.points.length
    build(faces,plot,arctic)
    // A shoreline triangle can pass between the survey points. Check the
    // final Float32 vertices and omit a building if any part fails to fit.
    for(let i=start;i<faces.points.length;i+=3){
      const y=Math.fround(faces.points[i+1])
      const h=surface(Math.fround(faces.points[i]),Math.fround(faces.points[i+2]))
      const footing=Math.abs(y-plot.base)<1e-5
      if(h!==undefined&&h>0&&(footing?y<h:y>h))continue
      faces.points.length=faces.colors.length=start
      return false
    }
    return true
  })
  if(plots.length)group.add(faces.mesh())
  return Object.assign(group,{
    contains(x:number,z:number){return plots.some(p=>(p.x-x)**2+(p.z-z)**2<3.1**2)},
  })
}
