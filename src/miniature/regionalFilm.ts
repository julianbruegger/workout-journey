import * as T from 'three'
import {alpineEnd,rideShot} from '../game/regionalRide.ts'
import {finalPass} from '../game/finish.ts'
import {alpineShot} from './alpineFilm.ts'
import {passShot} from './passFilm.ts'
import {railFilm,type RailShot} from './railFilm.ts'
import {regionalSample,regionalTerrain} from './regionalTerrain.ts'
import {regionalScenery} from './regionalScenery.ts'
import {frameRegional,rideColours} from './regionalCamera.ts'

function regionalShot(sample:Awaited<ReturnType<typeof regionalSample>>):RailShot{
  const scene=new T.Scene()
  const terrain=regionalTerrain(sample)
  const scenery=regionalScenery(terrain)
  const camera=new T.PerspectiveCamera(38,1,.08,400)
  const palette=rideColours()
  const sun=new T.DirectionalLight(0xffefcf,2.04)
  const fill=new T.HemisphereLight(0xfffffa,0xa4bfc0,1.6)
  const fog=new T.Fog(0xbfdfef,30,105)
  scene.fog=fog
  const phase={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(240,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{phase,horizon:{value:palette.haze},high:{value:palette.zenith},cream:{value:palette.cloud}},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 direction;
      uniform float phase;
      uniform vec3 horizon,high,cream;
      void main(){
        vec3 ray=normalize(direction);
        vec3 sky=mix(horizon,high,smoothstep(.0,.36,ray.y));
        vec2 uv=ray.xz/(max(ray.y,.02)+.15)+vec2(phase*.3,-phase*.05);
        float v=cos(3.*uv.x+uv.y)+.61*sin(10.*uv.y)+.39*sin(5.*uv.x+7.*uv.y);
        float clouds=smoothstep(.78,1.02,v)*smoothstep(.01,.16,ray.y);
        sky=mix(sky,cream,clouds*.63);
        float disk=distance(ray,normalize(vec3(-.34+.045*phase,.11+.06*cos(phase),-1.)));
        sky+=vec3(1.,.82,.48)*(.51*exp(-7.*disk)+1.-smoothstep(.047,.051,disk));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }))
  scene.add(terrain.group,scenery.group,sky,sun,fill)
  return {scene,camera,path:terrain.path,frame(aspect,progress,vehicle,lead){
    const km=alpineEnd+progress*(finalPass.km-alpineEnd)
    const range=frameRegional(camera,aspect,vehicle,km,lead)
    palette.at(km)
    sun.color.copy(palette.sun)
    sun.position.set(-58+95*progress,90,54)
    sky.position.copy(camera.position)
    phase.value=km/470
    fog.color.copy(palette.haze)
    fog.near=range+8
    fog.far=range+88
    scenery.pose(km)
  }}
}

export async function prepareRegional(){
  const [alpine,sample,arctic]=await Promise.all([alpineShot(true),regionalSample(),passShot()])
  return (canvas:HTMLCanvasElement)=>railFilm(canvas,[alpine,()=>regionalShot(sample),arctic],rideShot)
}
