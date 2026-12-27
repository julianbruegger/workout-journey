import {Box3, BoxGeometry, Color, Euler, Group, Mesh, Quaternion, Vector3} from 'three'
import {Faces,instances} from './world.ts'

type Point={x:number,z:number}
type Height=(x:number,z:number)=>number|undefined
type Sample=Point & {km:number,run:number}
type Rail=Sample & {y:number,side:Vector3}
const interval=.5
const maxSlope=.24
const halfWidth=1.4

function measure(points:Sample[]){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    b.run=a.run+Math.hypot(b.x-a.x,b.z-a.z)
  }
}

function between<P extends Sample>(points:P[],key:'km'|'run',value:number){
  let lo=0,hi=points.length-1
  while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(points[mid][key]<=value)lo=mid
    else hi=mid
  }
  const a=points[lo],b=points[hi]
  const t=Math.max(0,Math.min(1,(value-a[key])/(b[key]-a[key]||1)))
  return {a,b,t}
}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

function profile(samples:Sample[],ground:Height){
  measure(samples)
  // Average a short length of the alignment on either side of a corner.
  // Shorten both arms equally near an endpoint so it stays fixed.
  const end=samples.at(-1)!.run
  const path=samples.map(p=>{
    const reach=Math.min(5,p.run,end-p.run)
    let x=p.x,z=p.z
    for(let i=-5;i<=5;i++){
      if(!i)continue
      const {a,b,t}=between(samples,'run',p.run+reach*i/5)
      x+=mix(a.x,b.x,t)
      z+=mix(a.z,b.z,t)
    }
    return {km:p.km,x:x/11,z:z/11,run:0}
  })
  measure(path)
  const track=path.map((p,i)=>{
    const a=path[i-1]??p,b=path[i+1]??p
    const side=new Vector3(b.z-a.z,0,a.x-b.x).normalize()
    // The shoulders need clearance too. Negative samples are lakes.
    let high=0
    for(let j=-5;j<=5;j++){
      const w=halfWidth*j/5
      high=Math.max(high,Math.abs(ground(p.x+side.x*w,p.z+side.z*w)??0))
    }
    return {...p,side,y:high+1.65}
  })
  // Raise the approaches to each crest in both directions. The bound uses
  // distance on the model, independent of route km and elevation exaggeration.
  function approach(a:Rail,b:Rail){
    b.y=Math.max(b.y,a.y-maxSlope*Math.abs(b.run-a.run))
  }
  for(let i=1;i<track.length;i++)approach(track[i-1],track[i])
  for(let i=track.length-1;i>0;i--)approach(track[i],track[i-1])
  // Soften grade transitions. Five taps at two-unit spacing can lower the
  // envelope by at most .24 * (4+2+0+2+4) / 5 model units.
  return track.map(p=>{
    let y=0
    for(let d=-4;d<=4;d+=2){
      const {a,b,t}=between(track,'run',p.run+d)
      y+=mix(a.y,b.y,t)
    }
    return {...p,y:y/5}
  })
}

export function surveyRailway(lastKm:number,project:(km:number)=>Point,ground:Height,firstKm=0){
  const sections:Rail[][]=[]
  let points:Sample[]=[]
  function finish(){
    if(points.length>=2)sections.push(profile(points,ground))
    points=[]
  }
  for(let km=firstKm;km<=lastKm;km+=interval){
    const {x,z}=project(km)
    if(ground(x,z)===undefined){
      if(points.length)finish()
    }else points.push({km,x,z,run:0})
  }
  finish()
  function segment(km:number){
    const section=sections.find(s=>s[0].km<=km && s.at(-1)!.km>=km)
    if(section)return between(section,'km',km)
  }
  function at(km:number){
    const pair=segment(km)
    if(!pair)return
    const {a,b,t}=pair
    return new Vector3(mix(a.x,b.x,t),mix(a.y,b.y,t),mix(a.z,b.z,t))
  }
  function orientation(km:number){
    const pair=segment(km)
    if(!pair)return new Quaternion()
    const {a,b}=pair
    return alignment(a,b)
  }
  return {sections,at,orientation}
}

// The track runs along local +Z. Pitch the ties and station platforms with it.
function alignment(a:Rail,b:Rail){
  const pitch=-Math.atan2(b.y-a.y,b.run-a.run)
  return new Quaternion().setFromEuler(new Euler(pitch,Math.atan2(b.x-a.x,b.z-a.z),0,'YXZ'))
}

// Project the eight corners per mesh on each camera change, avoiding a
// full scan of all model vertices when the user drags the map.
export function vehicleCorners(train:Group){
  const corners:Vector3[]=[]
  train.updateMatrixWorld(true)
  train.traverse(child=>{
    if(!(child instanceof Mesh))return
    const {min,max}=new Box3().setFromBufferAttribute(child.geometry.attributes.position)
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
      corners.push(new Vector3(x,y,z).applyMatrix4(child.matrixWorld))
    }
  })
  return corners
}

export function makeReliefTrack(sections:Rail[][],completed:number){
  const group=new Group()
  const faces=new Faces()
  const stone=new Color('#aa8460'),soffit=new Color('#785941'),trim=new Color('#ffe8bb')
  const fresh=new Color('#173d36'),spent=new Color('#e34821'),steel=new Color('#c0c8b9')
  const length=sections.reduce((total,s)=>total+s.at(-1)!.run,0)
  const place=instances(group,new BoxGeometry(),Math.ceil(length*1.5)+sections.length*8,false)
  for(const track of sections){
    const end=track.at(-1)!.run
    if(end===0)continue
    const spans=Math.max(1,Math.round(end/7.5))
    const span=end/spans
    // A half arch on each side of the pier. The squared ends of the arches
    // meet the pier caps, and the terrain itself hides shallow spans.
    function arch(p:Rail){
      const u=Math.min(1,Math.abs(2*(p.run%span)/span-1)/.84)
      return -1.04-Math.min(2.9,span*.41)*(1-Math.sqrt(1-u*u))
    }
    const vertex=(p:Rail,w:number,h:number)=>new Vector3(p.x+p.side.x*w,p.y+h,p.z+p.side.z*w)
    for(let i=1;i<track.length;i++){
      const a=track[i-1],b=track[i]
      const ha=arch(a),hb=arch(b)
      function strip(u:number,v:number,c:Color,left=0,right=left,otherLeft=left,otherRight=right){
        const p=vertex(a,u,left),q=vertex(a,v,right)
        const r=vertex(b,u,otherLeft),s=vertex(b,v,otherRight)
        faces.add(p,r,q,c)
        faces.add(q,r,s,c)
      }
      strip(-halfWidth,halfWidth,trim,-.23)
      strip(-1.02,1.02,a.km<completed?spent:fresh,-.19)
      for(const sign of [-1,1]){
        strip(.63*sign,.79*sign,steel)
        strip(halfWidth*sign,halfWidth*sign,trim,-.23,-.58)
        strip(1.23*sign,halfWidth*sign,soffit,-.58)
        strip(1.23*sign,1.23*sign,stone,-.58,ha,-.58,hb)
      }
      strip(-1.23,1.23,soffit,ha,ha,hb,hb)
    }
    for(let i=0;i<=spans;i++){
      const {a,b,t}=between(track,'run',i*span)
      const x=mix(a.x,b.x,t),z=mix(a.z,b.z,t)
      const yaw=Math.atan2(b.x-a.x,b.z-a.z)
      const y=mix(a.y,b.y,t)-.65
      place(x,y/2-1,z,2.2,y+2,1.48,'#a57b54',yaw)
      place(x,y-1.35,z,2.55,2.72,1.82,'#bd956d',yaw)
      place(x,y-2.8,z,2.67,.4,1.94,'#e6c99b',yaw)
    }
    for(let d=.7;d<end;d+=1.4){
      const {a,b,t}=between(track,'run',d)
      place(mix(a.x,b.x,t),mix(a.y,b.y,t)-.105,mix(a.z,b.z,t),1.9,.09,.31,
        '#deb27e',alignment(a,b))
    }
  }
  group.add(faces.mesh())
  return group
}
