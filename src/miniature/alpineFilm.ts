import * as T from 'three'
import {obstacles} from '../game/engine.ts'
import {alpineTrack,frameAlpine} from './alpineTrack.ts'
import {crossingPath} from './crossing.ts'
import {buildRelief,terrainData} from './relief.ts'
import {railFilm,type RailShot} from './railFilm.ts'
import {Faces} from './world.ts'

// A short cascade descends from the eastern ledge into the lake. Calculate
// each streak's fall from the playhead, including after a backwards seek.
function waterfall(scene:T.Scene){
  const falls=new T.Group()
  falls.rotation.y=Math.PI/2
  falls.position.set(2.15,0,3.5)
  scene.add(falls)
  const cliff=new Faces()
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
  const top=[v(.4,6,9),v(1,10,9),v(1.8,13,9.8),v(3,13.6,9.8),v(5,10,10),v(6,7,11)]
  const foot=[v(.2,4,7),v(.2,4,6.5),v(1.2,4,6.5),v(2.6,4,6.5),v(4,4,7.6),v(6,4,8)]
  for(let i=1;i<top.length;i++){
    const crest=top[i].clone().add(v(0,0,2))
    cliff.add(top[i-1],top[i],foot[i],new T.Color(i%2?'#526364':'#435755'))
    cliff.add(foot[i-1],foot[i],top[i-1],new T.Color(i%2?'#738078':'#566661'))
    cliff.add(top[i-1],top[i],crest,new T.Color('#90ae67'))
    cliff.add(top[i-1],top[i-1].clone().add(v(0,0,2)),crest,new T.Color('#729352'))
  }
  const start=v(2.36,13.5,9.65),end=v(1.73,4.73,5.5)
  const edge=(t:number,side:number)=>v(
    start.x+(end.x-start.x)*t+side*(.38+t*.38),
    start.y+(end.y-start.y)*t*t,start.z+(end.z-start.z)*t)
  for(let i=0;i<12;i++){
    const t=i/12,u=(i+1)/12
    const tint=new T.Color(i%2?'#78d5e2':'#87e1e6')
    cliff.add(edge(t,-1),edge(t,1),edge(u,1),tint)
    cliff.add(edge(t,-1),edge(u,-1),edge(u,1),tint)
  }
  falls.add(cliff.mesh())
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:'#edffff'}),31)
  const drop=new T.Object3D()
  falls.add(spray)
  return (progress:number)=>{
    for(let i=0;i<spray.count;i++){
      const t=(progress*11+i*.618)%1
      drop.position.copy(edge(t,Math.sin(i*7.31)))
      drop.position.z-=.11
      drop.scale.set(.075,.09+.8*t,.115)
      drop.rotation.x=.25
      drop.updateMatrix()
      spray.setMatrixAt(i,drop.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
  }
}

function morning(scene:T.Scene,land:T.Mesh){
  const phase={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(310,36,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{phase},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 direction;
      uniform float phase;
      void main(){
        vec3 ray=normalize(direction);
        vec3 dawn=mix(vec3(1.,.58,.32),vec3(.68,.85,.92),phase);
        vec3 blue=mix(vec3(.17,.35,.60),vec3(.09,.40,.74),phase);
        vec3 sky=mix(dawn,blue,smoothstep(-.02,.52,ray.y));
        float sun=distance(ray,normalize(vec3(1.,.145+.36*phase,.27)));
        sky+=vec3(1.,.72,.32)*(.57*exp(-8.*sun)+1.-smoothstep(.043,.047,sun));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }))
  scene.add(sky)
  // The relief already includes altitude-dependent snow and rock. Drift
  // cool shadows over that baked light without rebuilding the terrain.
  const paint=land.material as T.MeshBasicMaterial
  paint.onBeforeCompile=shader=>{
    shader.uniforms.ride=phase
    shader.vertexShader='varying vec3 hill;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhill=position;')
    shader.fragmentShader='varying vec3 hill; uniform float ride;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=hill.xz*.13+vec2(ride*3.,ride*1.4);
      float cloud=smoothstep(.48,1.36,sin(uv.x)+cos(uv.y)*.7+.18*sin(2.7*uv.y));
      diffuseColor.rgb*=mix(vec3(1.15,.8,.68),vec3(1.),ride);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.74,.91),cloud);
    `)
  }
  const sunrise=new T.Color('#f9c6a0'),daylight=new T.Color('#bfdfef')
  const haze=new T.Fog(sunrise,34,135)
  scene.fog=haze
  return (progress:number,camera:T.Vector3,range:number)=>{
    phase.value=T.MathUtils.smoothstep(progress,0,.84)
    sky.position.copy(camera)
    haze.color.copy(sunrise).lerp(daylight,phase.value)
    haze.near=range+7
    haze.far=range+98
  }
}

export async function alpineShot(through=false){
  const field=await terrainData(15,false)
  return ():RailShot=>{
    const {scene,land,local}=buildRelief(field,0,true)
    const path=crossingPath(local!.sections,0,obstacles[0].km)
    const {tunnel,signal,route}=alpineTrack(path)
    scene.add(tunnel,signal)
    const light=morning(scene,land)
    const cascade=waterfall(scene)
    const camera=new T.PerspectiveCamera(38,1,.05,450)
    return {scene,camera,path,frame(aspect,progress,vehicle,lead,bypass){
      route(bypass,through?T.MathUtils.smoothstep(progress,.9,.97):0)
      const range=frameAlpine(camera,aspect,path,progress,vehicle,lead,bypass)
      light(progress,camera.position,range)
      cascade(progress)
    }}
  }
}

export async function prepareAlpine(){
  const shot=await alpineShot()
  return (canvas:HTMLCanvasElement)=>railFilm(canvas,[shot])
}
