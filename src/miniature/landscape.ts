import * as T from 'three'
import {Faces,instances,rng} from './world.ts'
import {makeRailway,makeVillage} from './railway.ts'
import {makeLandmark} from './landmarks.ts'
import {terminus} from './terminus.ts'
import {makeGondola} from './gondola.ts'
import {makeHorizon} from './horizon.ts'
import {makeTunnel} from './tunnel.ts'

// The camera looks north across the gorge. The mountain ridges run along X.
const palettes=[
  ['#62b5d4','#ffedc8','#f8fbef','#789773','#98b95c','#26888a'],
  ['#f8bf84','#ffdfac','#c2aca4','#5a815e','#99ac50','#529790'],
  ['#79bfda','#f8f1cf','#9cb9a3','#bec568','#ddb853','#378597'],
  ['#6fbfda','#fff1ce','#a2c7ad','#8ab47d','#c2ce80','#23889e'],
  ['#f09a80','#ffe3ad','#d4b399','#997c49','#d69b3c','#458d91'],
  ['#182c56','#85c4cb','#c2e5fa','#9db7c8','#dcf0ee','#356482'],
]

function peakHeight(x:number,z:number,region:number){
  // Slender summits with intersecting spurs and asymmetric saddles.
  let summit=-50
  for(const [cx,cz,h,w] of [
    [-100,-60,17,42],[-70,-83,23,31],[-47,-59,12,29],[-24,-74,18,24],[-9,-65,9,25],
    [8,-77,18,21],[30,-77,10,29],[51,-65,16,25],[63,-72,12,25],[85,-82,21,39],
    [103,-63,14,28],[147,-70,18,44],[194,-72,22,40],
  ]){
    const u=x-cx+(z-cz)*.21,v=z-cz
    const d=Math.hypot(u,v)
    const theta=Math.atan2(u,v)
    const ridges=1+.17*Math.sin(5*theta+cx)+.11*Math.sin(9*theta+z*.05)
    summit=Math.max(summit,h-d*(h+6)/w*ridges)
  }
  const rough=.82*Math.sin(.71*x+.1*z)*Math.cos(z*.37)+.4*Math.cos(x*1.3-z*.92)
  return (summit+rough)*[1,.54,.18,.09,.33,1][region]-[0,1,3,5,1,0][region]
}

export function landscape(region:number,arrived:boolean){
  const group=new T.Group()
  const rand=rng(1907+region)
  const night=region===5, high=region===0||night
  const [sky,haze,snow,grass,meadow,water]=palettes[region]
  const fog=night?'#6893ae':haze
  const dome=new T.Mesh(new T.SphereGeometry(245,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{top:{value:new T.Color(sky)},bottom:{value:new T.Color(haze)},night:{value:night?1:0}},
    vertexShader:'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform vec3 top;uniform vec3 bottom;uniform float night;
      void main(){
        vec3 ray=normalize(p);
        float angle=atan(ray.x,-ray.z);
        vec3 col=mix(bottom,top,smoothstep(-.08,.24,ray.y));
        float sun=distance(ray,normalize(vec3(.31,.165,-1.)));
        col+=vec3(.75,.41,.09)*exp(-sun*10.);
        col=mix(col,vec3(1.,.94,.7),1.-smoothstep(.034,.035,sun));
        if(night>0.){
          float band=ray.y-.135-.045*sin(6.*angle)-.038*sin(angle*14.);
          col+=vec3(.02,.49,.27)*exp(-abs(band)*26.)*(.8+.2*sin(angle*170.));
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`}))
  group.add(dome)
  const terrain=new Faces()
  function grid(x0:number,z0:number,w:number,d:number,step:number,height:(x:number,z:number)=>number,paint:(x:number,y:number,z:number)=>string){
    let previous:T.Vector3[]=[]
    for(let j=0;j<=d;j++){
      const row:T.Vector3[]=[]
      for(let i=0;i<=w;i++){
        const x=x0+(i+.65*rand())*step,z=z0+(j+.65*rand())*step
        const a=new T.Vector3(x,height(x,z),z)
        row.push(a)
        if(!i||!j)continue
        const b=row[i-1],c=previous[i-1],e=previous[i]
        const face=(p:T.Vector3,q:T.Vector3,r:T.Vector3)=>{
          const col=new T.Color(paint(x,(p.y+q.y+r.y)/3,z)).multiplyScalar(.90+.18*rand())
          terrain.add(p,q,r,col)
        }
        if(rand()<.5){face(a,e,c);face(c,b,a)}else{face(b,a,e);face(e,c,b)}
      }
      previous=row
    }
  }
  grid(-143,-100,183,34,2,(x,z)=>peakHeight(x,z,region),(x,y,z)=>{
    const edge=y+1.4*Math.sin(x*.78+z*.34)+rand()*2.5
    if(high && edge>(night?5:10))return snow
    if(high && edge>(night?1:5))return night?'#61789a':'#667884'
    return high?'#466763':'#416e65'
  })

  // A lake winds between the two nearer hills. Keep a flat ledge for the village.
  const villageX=region%2?19:region===0?-6:-1
  const landmarkX=region%2?-2:18
  const landmarkDistance=(x:number,z:number)=>high?Infinity:Math.hypot(x-landmarkX,z+21)
  function slope(x:number,z:number){
    const river=9-15*Math.sin(z*.095)
    const bank=Math.min(1,Math.max(0,(Math.abs(x-river)-7)/24))
    const foothills=bank*(8+3*Math.cos(x*.22+z*.13)+1.8*Math.sin(z*.47))*(region===3?.42:1)
    const y=-8+foothills+(Math.sin(x*1.9)*.18+Math.sin(z*.29)*.8)
    const blend=T.MathUtils.clamp(Math.max(Math.abs(x-villageX)-7,Math.abs(z+17)-4)/5,0,1)
    const hill=T.MathUtils.clamp((11-landmarkDistance(x,z))/6,0,1)
    return (y*blend-.72*(1-blend))*(1-hill)+hill*.16
  }
  grid(-82,-58,148,35,1.5,slope,(_x,y,z)=>y< -5.1?'#afac83':z< -38?grass:meadow)
  const sea=new T.Mesh(new T.PlaneGeometry(420,180),new T.MeshLambertMaterial({color:water}))
  sea.rotation.x=-Math.PI/2
  sea.position.set(0,-5.45,-39)
  group.add(sea)
  const fleck=instances(group,new T.BoxGeometry(),420,false)
  for(let i=0;i<420;i++)fleck(rand()*85-35,-5.43,-rand()*50,rand()*2+.35,.012,rand()*.15+.04,'#90cebe')
  const addTree=instances(group,new T.ConeGeometry(1,1,6),7200)
  const forest=night?['#2b4c59','#28414b','#275762']:['#124c43','#21593d','#32643d','#407244']
  function pine(x:number,y:number,z:number,h:number,plant=addTree){
    const color=forest[Math.floor(rand()*forest.length)]
    for(let k=0;k<3;k++){
      const radius=h*(.23-.035*k)
      plant(x,y+h*(.25+.245*k),z,radius,.56*h,radius,night&&k===2?'#d5edec':color,rand()*3)
    }
  }
  for(let i=0;i<2050;i++){
    const x=rand()*163-66,z=-7-rand()*45,y=slope(x,z)
    if(y< -5.1 || Math.abs(x-villageX)<9 && Math.abs(z+17)<9 || (z> -16&&Math.abs(x)<10) || landmarkDistance(x,z)<7)continue
    if(region===3 && rand()<.8)continue
    pine(x,y-.38,z,(rand()*2.9+1.7)*(region===1?1.5:1))
  }
  const village=makeVillage(region)
  village.scale.setScalar(.58)
  village.position.set(villageX,-.62,-17)
  village.rotation.y=-.24
  group.add(village)
  if(!high){
    const landmark=makeLandmark(region)
    landmark.position.set(landmarkX,.16,-21)
    landmark.rotation.y=-.32
    group.add(landmark)
  }
  if(arrived)group.add(terminus())
  // Near banks frame the central opening below the train.
  const banks=(x:number,z:number)=>-12+Math.min(10,Math.max(0,(Math.abs(x+z*.32)-6)*1.45))+Math.sin(x+z)*.65
  grid(-47,-7,96,22,1,banks,(_,y)=>y< -3.6?'#50655b':grass)
  const near=new T.Group()
  group.add(near)
  const edgeTree=instances(near,new T.ConeGeometry(1,1,6),465)
  for(let i=0;i<155;i++){
    const z=rand()*9+1.9,x=(rand()<.5?-1:1)*(11+rand()*18)-z*.32
    pine(x,banks(x,z)-.2,z,2+rand()*4,edgeTree)
  }
  group.add(terrain.mesh())
  const gondola=region===0?makeGondola():null
  if(gondola){
    gondola.group.position.set(-4.7,10.1,-27)
    gondola.group.rotation.y=Math.PI
    group.add(gondola.group)
  }
  const bridge=makeRailway(region)
  bridge.matrixAutoUpdate=false
  const fill=new T.HemisphereLight(night?'#c4e0ff':'#fffeff',night?'#767dab':'#b8c5d4',night?1.28:1.72)
  const sun=new T.DirectionalLight(night?'#bbd9ff':'#fff0cf',night?1.9:2.35)
  sun.position.set(-34,35,14)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:105})
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.bias=-.0003
  sun.shadow.normalBias=.045
  group.add(fill,sun)
  // The bridge runs east beyond the valley camera's field of view. Build
  // its far bank only when someone looks along the rails.
  let horizon:ReturnType<typeof makeHorizon>|undefined,tunnel:T.Group|undefined
  function forward(active:boolean,grade:number){
    if(active&&!horizon){
      horizon=makeHorizon(region)
      group.add(horizon)
      // Keep the viaduct clear of foreground trees. A second stand on
      // the far bank gives the approaching train a sense of scale.
      const stand=instances(horizon,new T.ConeGeometry(1,1,6),330)
      for(let i=0;i<110;i++){
        const x=6+rand()*36,z=4.1+rand()*10
        const h=1.8+rand()*3.4
        if(region===3&&rand()<.85)continue
        pine(x,banks(x,z)-.45,z,h,stand)
      }
      const glint=instances(horizon,new T.BoxGeometry(),210,false)
      for(let i=0;i<210;i++)glint(10+rand()*42,-5.43,15+rand()*33,rand()*.22+.05,.012,rand()*1.45+.28,night?'#5a96b1':'#90cebe')
      if(high||region===1){
        tunnel=makeTunnel(region)
        group.add(tunnel)
      }
    }
    near.visible=!active
    if(gondola)gondola.group.visible=!active
    dome.rotation.y=active?-.68:0
    if(horizon){
      horizon.visible=active
      if(active)horizon.forwardGrade(grade,group.position.x)
    }
    if(tunnel){
      tunnel.visible=active
      tunnel.position.set(34,(34+group.position.x)*grade,0)
    }
  }
  return {group,bridge,gondola,forward,fog:new T.FogExp2(fog,night?.006:.0055)}
}
