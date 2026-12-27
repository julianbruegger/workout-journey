import * as T from 'three'
import {Faces,instances,rng} from './world.ts'

// X follows the track. The portal face is at zero, looking back towards the rider.
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const radius=2.6,spring=3.25,depth=6.4,segments=15

export function makeTunnel(region:number,open=false):T.Group{
  const group=new T.Group()
  group.name='Mountain tunnel'
  const snow=region===5,forest=region===1
  const wall=snow?'#718497':forest?'#b07053':'#c99169'
  const trim=snow?['#b3c5d2','#edf8fa','#9faebf']:forest?['#d79365','#e2b17d','#c5835c']:['#e4b789','#f4ce9a','#d8a07a']
  const mortar=snow?'#41546d':'#764a39'
  const body=new Faces()
  function quad(color:string,a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3){
    const tint=new T.Color(color)
    body.add(a,b,c,tint)
    body.add(a,c,d,tint)
  }
  // Extrude a quadrilateral in the YZ plane. Wedges, buttresses and coping
  // share a single mesh so individual stones do not cost extra draw calls.
  function block(color:string,x0:number,x1:number,points:[number,number][]){
    const front=points.map(([z,y])=>v(x0,y,z))
    const back=points.map(([z,y])=>v(x1,y,z))
    quad(color,front[0],front[1],front[2],front[3])
    quad(color,back[3],back[2],back[1],back[0])
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      quad(color,front[i],back[i],back[j],front[j])
    }
  }
  function box(color:string,x0:number,x1:number,y0:number,y1:number,z0:number,z1:number){
    block(color,x0,x1,[[z0,y0],[z0,y1],[z1,y1],[z1,y0]])
  }

  // The dark barrel clears the pantograph even when the deck rises through
  // the bore. The far cap occludes the remainder of the repeating bridge.
  const arc=(i:number,r:number):[number,number]=>{
    const a=(i/segments-.5)*Math.PI
    return [r*Math.sin(a),spring+r*Math.cos(a)]
  }
  const shell=(x:number,i:number)=>{
    const [z,y]=arc(i,radius)
    return v(x,y,z)
  }
  for(let i=0;i<segments;i++){
    const [z0,y0]=arc(i,radius),[z1,y1]=arc(i+1,radius)
    quad(wall,v(0,y0,z0),v(0,y1,z1),v(0,6.7,z1),v(0,6.7,z0))
    quad(open?'#3e4955':'#0d1321',shell(.06,i),shell(.06,i+1),shell(depth,i+1),shell(depth,i))
    if(!open)body.add(v(depth,spring,0),shell(depth,i),shell(depth,i+1),new T.Color('#050a13'))
    const key=i===Math.floor(segments/2)
    const rim=key?3.48:3.2
    block(trim[key?1:i%3],key?-.46:-.28,.06,[
      arc(i,radius),arc(i+.02,rim),arc(i+.98,rim),arc(i+1,radius),
    ])
  }
  if(!open)quad('#050a13',v(depth,-1,-radius),v(depth,spring,-radius),v(depth,spring,radius),v(depth,-1,radius))
  box(mortar,0,open?depth:3,-17,-.48,-4.4,4.4)
  box(mortar,-.31,.8,6.68,6.84,-4.42,4.42)
  // A band of projecting capstones sits between two narrower ledges.
  box(trim[1],-.48,1,6.84,7,-4.55,4.55)
  box(mortar,-.32,.95,7,7.36,-4.44,4.44)
  for(let i=-5;i<=5;i++){
    const z=i*.81,tint=trim[i%2?2:0]
    quad(tint,v(-.45,7,z-.38),v(-.45,7.36,z-.38),v(-.45,7.36,z+.38),v(-.45,7,z+.38))
    for(const edge of [z-.38,z+.38]){
      quad(tint,v(-.45,7,edge),v(-.32,7,edge),v(-.32,7.36,edge),v(-.45,7.36,edge))
    }
  }
  box(trim[1],-.57,1,7.36,7.53,-4.58,4.58)
  if(region===0){
    // Enamel and a brass lip on the Swiss keystone. Keep the bottom tip
    // above the crown even at the centre of the arch.
    const outline=[[0,-1.05],[-.61,-.68],[-.84,-.23],[-.84,.79],[.84,.79],[.84,-.23],[.61,-.68]]
    const point=(i:number,x:number,r:number)=>v(x,7+r*outline[i][1],r*outline[i][0])
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length
      quad('#633e21',point(i,-.3,1),point(j,-.3,1),point(j,-.7,1),point(i,-.7,1))
      quad('#ffcc62',point(i,-.7,1),point(j,-.7,1),point(j,-.76,.88),point(i,-.76,.88))
      body.add(v(-.76,7,0),point(i,-.76,.88),point(j,-.76,.88),new T.Color('#dc211d'))
    }
    const white='#fffdf1'
    quad(white,v(-.78,6.85,-.55),v(-.78,7.18,-.55),v(-.78,7.18,.55),v(-.78,6.85,.55))
    for(const y of [6.465,7.18]){
      quad(white,v(-.78,y,-.165),v(-.78,y+.385,-.165),v(-.78,y+.385,.165),v(-.78,y,.165))
    }
  }
  const lamp=instances(group,new T.BoxGeometry(),4,false,'#ffac39')
  for(const side of [-1,1]){
    const s=(z:number)=>side*z
    box(wall,0,1,-.5,6.7,s(radius),s(4.3))
    quad(open?'#525059':'#141b27',v(1,-.5,s(radius)),v(1,spring,s(radius)),v(depth,spring,s(radius)),v(depth,-.5,s(radius)))
    if(open)for(let i=0;i<6;i++){
      box('#343947',1,depth,.5*i,.5*i+.035,s(radius-.02),s(radius))
    }
    for(let i=0;i<5;i++)box(trim[i%3],-.28,.04,i*.65,(i+1)*.65-.025,s(radius),s(3.2))
    block(wall,-.64,.4,[[s(3.36),-12],[s(3.61),6.4],[s(4.19),6.4],[s(5.55),-12]])
    box(trim[0],-.77,.36,2.96,3.26,s(3.39),s(4.6))
    box(trim[1],-.76,.4,6.24,6.57,s(3.48),s(4.31))
    box(trim[0],-.6,.99,7.53,7.72,s(3.55),s(4.31))
    for(const x of [.44,4.3]){
      const y=2.46+x*.1
      const z=x<1?2.28:2.1
      box('#272934',x-.19,x+.19,y+.2,y+.35,s(z-.2),s(2.61))
      lamp(x,y,s(z),.29,.45,.31,'#ffcd60')
    }
  }

  // A saddle of angular rock wraps over the barrel. Leave the centre of
  // the first row open for the masonry instead of covering it with terrain.
  const random=rng(2301+region)
  const rock=snow?['#5c728f','#475e7a','#6d859e']:['#465c58','#526560','#626c67']
  const turf=snow?'#e4f5f5':forest?'#608545':'#82a953'
  const lip=[v(4,-5,-13),v(1,.6,-10),v(-1,3.3,-7.6),v(-.3,5.2,-5.6),v(.5,6.9,-4.2),
    v(.68,7,-1),v(.63,6.9,4.2),v(-.6,4.5,5.7),v(-1.2,1.6,8),v(1,.15,10),v(4,-5,12)]
  // Open portals meet at a symmetric ridge half way through the bore.
  const crest=lip.map((p,i)=>open?v(depth,[-1,3,6,8,9,10,9,8,6,3,-1][i],(i-5)*2.4):
    v(5+random()*2,[-1,3,6.8,8,8.6,9.8,7.7,6,5,2,-1][i],p.z))
  const rear=lip.map(p=>v(13+random(),p.y-1.5,p.z))
  const foot=(row:T.Vector3[])=>row.map(p=>v(p.x,-17,p.z))
  function ribbon(a:T.Vector3[],b:T.Vector3[],face=false){
    for(let i=0;i<a.length-1;i++){
      if(face && (i===4 || i===5))continue
      const tint=()=>new T.Color(!face && random()<.55?turf:rock[Math.floor(random()*3)])
      body.add(a[i],a[i+1],b[i],tint())
      body.add(a[i+1],b[i+1],b[i],tint())
    }
  }
  ribbon(foot(lip),lip,true)
  ribbon(lip,crest)
  if(!open){
    ribbon(crest,rear)
    ribbon(rear,foot(rear))
  }
  for(const i of [0,lip.length-1]){
    for(const [a,b] of open?[[lip[i],crest[i]]]:[[lip[i],crest[i]],[crest[i],rear[i]]]){
      quad(rock[1],a,b,v(b.x,-17,b.z),v(a.x,-17,a.z))
    }
  }
  for(const row of open?[lip]:[lip,crest]){
    for(const i of [1,2,3,7,8,9]){
      const p=row[i],h=1.7+random()*1.8
      for(let k=0;k<3;k++){
        const b=p.y-.34+k*h*.24
        const r=(.26-k*.04)*h
        const point=(n:number)=>v(p.x+r*Math.cos(n*Math.PI/3),b,p.z+r*Math.sin(n*Math.PI/3))
        const tint=new T.Color(snow&&k===2?'#deeff5':k===0?'#123f37':'#225942')
        for(let j=0;j<6;j++)body.add(point(j),point(j+1),v(p.x,b+h*.54,p.z),tint)
      }
    }
  }
  const mesh=body.mesh()
  mesh.castShadow=true
  group.add(mesh)
  return group
}

export const boreLength=2*depth

export function makeOpenBore(){
  const bore=new T.Group()
  const exit=makeTunnel(0,true)
  exit.rotation.y=Math.PI
  exit.position.x=boreLength
  bore.add(makeTunnel(0,true),exit)
  for(const x of [4.3,boreLength-4.3]){
    const lantern=new T.PointLight('#ffba56',13,6.3)
    lantern.position.set(x,3.15,0)
    bore.add(lantern)
  }
  return bore
}
