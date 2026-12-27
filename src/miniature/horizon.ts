import * as T from 'three'
import {Faces,rng} from './world.ts'

// Z and height of the main divide, seen along the positive X axis. The
// narrow crown and the shelf on its right make the high point asymmetric.
const divide=[
  [-104,13],[-73,19],[-62,12],[-52,17],[-46,15],[-42,17],[-36,11],
  [-33,15],[-31,16],[-29,21],[-26,24.5],[-24,23],[-21,15],[-17,13],
  [-14,14],[-10,10],[-4,15],[2,18],[5,14],[9,16],[16,10],[23,15],
  [28,21],[31,20],[35,15],[42,13],[54,22],[58,18],[63,19],[69,13],
  [73,12],[80,17],[86,12],[94,15],[108,21],[129,10],[146,19],[170,13],
]

const woodland=['#2d5746','#1e4e43','#537147','#628350','#67562d','#294766']
const slopes=['#66944f','#558149','#d2b158','#92b85d','#b28441','#b4d3ea']
const water=['#26888a','#529790','#378597','#23889e','#458d91','#356482']

// In the lowlands a fold in the land hides the end of the bridge. Its
// footprint and buried base stay fixed as the deck rises towards the crest.
function makeBank(group:T.Group,region:number){
  const rand=rng(117+region)
  const faces=new Faces()
  const grove=new T.InstancedMesh(
    new T.ConeGeometry(1,1,5,1,true),new T.MeshLambertMaterial({flatShading:true}),180)
  grove.name='Bank firs'
  grove.count=0
  const roots:number[]=[]
  const offsets:number[]=[]
  const tree=new T.Object3D()
  function plant(p:T.Vector3){
    const h=1.6+rand()*2.5
    const r=h*.245
    tree.position.set(p.x,h*.5-.46-8,p.z)
    tree.rotation.y=rand()*Math.PI
    tree.scale.set(r,h,r)
    tree.updateMatrix()
    grove.setMatrixAt(grove.count,tree.matrix)
    const tint=rand()<.48?'#285a44':region===4?'#654826':'#42683d'
    grove.setColorAt(grove.count++,new T.Color(tint).multiplyScalar(.73+.45*rand()))
    roots.push(p.y)
    offsets.push(tree.position.y)
  }
  function patch(a:T.Vector3,b:T.Vector3,c:T.Vector3){
    const mid=a.clone().add(b).add(c).multiplyScalar(1/3)
    const {x,y,z}=mid
    const band=Math.sin(z*.31+x*.09)+Math.cos(z*.16-x*.23)
    const shade=region===4?'#8c803b':region===2?'#8eab52':'#649351'
    const hex=y<4?'#73856b':band>.25?slopes[region]:shade
    faces.add(a,b,c,new T.Color(hex).multiplyScalar(.86+rand()*.23))
    if(x>72 || y<5 || Math.abs(z)<3 || (band>1 && rand()<.82))return
    if(rand()<(region===3?.38:.74))plant(mid)
    if(band<.3 && rand()<.7)plant(mid.clone().lerp(a,.56))
  }
  let last:T.Vector3[]|undefined
  // A shallow cutting between two unequal spurs frames the rails.
  for(const [z,top] of [[-42,0],[-33,.41],[-27,.54],[-22,.82],[-18,.78],[-15,.95],[-11,1],
    [-8,1.08],[-5,1.07],[-3,1.03],[0,1],[3,1.03],[6,1.05],[9,1.12],[13,1.17],[16,1.09],
    [20,.97],[24,1.02],[28,.85],[32,.79],[37,.53],[45,.37],[51,0]]){
    const shoulder=4*Math.sin(z*.29)-2
    const column=[[46,0],[51,.37],[56,.61],[60,.8],[64,.91],[69,1],[75,.88],[81,.51],[87,0]]
      .map(([x,h])=>new T.Vector3(x===69?69:x+shoulder*h+rand()*1.8,11.5*h*top*(.97+rand()*.06),z))
    if(last)for(let i=1;i<column.length;i++){
      patch(last[i-1],last[i],column[i-1])
      patch(column[i-1],last[i],column[i])
    }
    last=column
  }
  const bank=faces.mesh()
  bank.name='Far bank'
  bank.position.y=-8
  bank.receiveShadow=false
  group.add(bank,grove)
  // Move only the root of each tree, keeping its crown the same height.
  let previous=0
  return (scale:number)=>{
    if(scale===previous)return
    previous=bank.scale.y=scale
    for(let i=0;i<grove.count;i++){
      // Matrix4 stores the Y translation in element 13 of each instance.
      grove.instanceMatrix.array[i*16+13]=offsets[i]+scale*roots[i]
    }
    grove.instanceMatrix.needsUpdate=true
    grove.boundingSphere=null
  }
}

export function makeHorizon(region:number){
  const group=new T.Group()
  group.name='Forward ranges'
  const night=region===5,alpine=region===0||night
  const rand=rng(779+region)
  const faces=new Faces()
  const {sin,cos}=Math
  const point=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
  const colour=(hex:string,brightness=1)=>new T.Color(hex).multiplyScalar(brightness)

  // Extend the lake beyond the end of the side view on the right.
  const lake=colour(water[region])
  const edge=(x:number,z:number)=>point(x,-5.45,z)
  faces.add(edge(36,51),edge(36,175),edge(150,51),lake)
  faces.add(edge(36,175),edge(150,175),edge(150,51),lake)

  // Each fir grows from an actual triangle on the near ridge. Its underside
  // stays buried and its four faces share the terrain's single draw call.
  function fir(p:T.Vector3){
    const h=(.65+rand()*1.7)*(region===1?1.45:1)
    const r=h*.22
    const crown=point(p.x,p.y+h,p.z)
    const tint=colour(night && rand()<.32?'#d0e5f2':woodland[region],.48+rand()*.53)
    const base=[[-r,0],[0,r],[r,0],[0,-r]].map(([x,z])=>point(p.x+x,p.y-.23,p.z+z))
    for(let i=0;i<4;i++)faces.add(crown,base[i],base[(i+1)%4],tint)
  }

  // Three overlapping, individually folded slopes give the mountains
  // depth when the camera moves. The furthest layer fades into scene fog.
  function ridge(layer:number,z:number,high:number){
    const wave=sin(z*.087+region)+.6*cos(z*.18-.8)+.3*sin(z*.39)
    const near=layer===2
    let y=near ? 4+wave*2 : layer===0 ? 18+wave*5 : high
    if(!alpine){
      const height=[0,6,1.5,-1,4][region]
      y=height+(near?-2:layer===0?3:1)+wave*(region===3?1:2.2)
    }
    const x=near?65+4*cos(z*.12):layer===0?128+8*sin(z*.14):86+6*sin((z+26)*.093)
    const depth=near?19:layer===0?32:29
    const spur=(rand()-.5)*depth*.48
    const column=[]
    for(const f of [0,.12,.25,.42,.62,.82,1]){
      // Keep the crest intact and flare the buttresses into the valley.
      const fold=sin(f*Math.PI)
      const dx=depth*f+fold*(spur+rand()*1.4)
      const rise=(y+8)*Math.pow(1-f,near?1:1.3)
      const rough=fold*((rand()-.5)*(alpine&&!near?3.8:1.4))
      column.push(point(Math.max(46,x-dx),rise-8+rough,z+fold*(rand()-.5)))
    }
    return column
  }

  function facet(a:T.Vector3,b:T.Vector3,c:T.Vector3,layer:number){
    const mid=a.clone().add(b).add(c).multiplyScalar(1/3)
    const {y,z}=mid
    const near=layer===2
    let hex=near?slopes[region]:woodland[region]
    if(alpine&&!near){
      // Deep gullies on the shaded side of each spur carry snow lower.
      const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      const snowline=(night?6:12)+2*sin(z*.46)+2*normal.z+(rand()-.5)*2
      if(y>snowline && normal.y>.32){
        hex=night?'#d9e8ff':normal.z<-.32?'#b9d3e5':'#fffbee'
      }else if(y>snowline-8){
        hex=night?'#4e6383':normal.z<-.32?'#43556b':'#6a7b85'
      }
    }else if(!near && layer===0)hex='#50767a'
    else if(near && region===2 && sin(z*.18+mid.x*.26)>.2)hex='#8ea54f'
    faces.add(a,b,c,colour(hex,.91+rand()*.17))
    if(near && y>-4.6 && Math.abs(z)>4 && rand()<[.45,.8,.16,.08,.55,.4][region])fir(mid)
  }

  for(let layer=0;layer<3;layer++){
    let last:T.Vector3[]|undefined
    for(let i=1;i<divide.length;i++){
      const [z1,y1]=divide[i-1], [z2,y2]=divide[i]
      const steps=Math.ceil((z2-z1)/3.5)
      for(let j=i===1?0:1;j<=steps;j++){
        const z=z1+(z2-z1)*j/steps, y=y1+(y2-y1)*j/steps
        const next=ridge(layer,z,y)
        if(last)for(let n=1;n<next.length;n++){
          const a=last[n-1],b=last[n],c=next[n-1],d=next[n]
          if(rand()<.5){facet(a,b,c,layer);facet(c,b,d,layer)}
          else{facet(a,b,d,layer);facet(a,d,c,layer)}
        }
        last=next
      }
    }
  }
  const range=faces.mesh()
  range.receiveShadow=false
  group.add(range)
  const raise=region>=2&&region<=4?makeBank(group,region):null
  raise?.(1)
  return Object.assign(group,{
    forwardGrade(grade:number,background:number){
      raise?.(1+(69+background)*grade/11.5)
    },
  })
}
