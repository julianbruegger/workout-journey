import {BackSide,Color,DirectionalLight,HemisphereLight,Mesh,PointLight,ShaderMaterial,SphereGeometry,
  type Scene,type Vector3} from 'three'

// Only the earned finish receives this palette. The route map and hypothetical
// daytime player keep their own geometry and materials.
export function nightAtNarvik(scene:Scene,land:Mesh,station:Vector3){
  const sky=new Mesh(new SphereGeometry(300,40,24),new ShaderMaterial({
    side:BackSide,depthWrite:false,
    uniforms:{phase:{value:0}},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 direction;
      uniform float phase;
      float randomCell(vec2 p){return fract(sin(dot(p,vec2(39.21,72.765)))*31415.93);}
      // A crisp lower fold beneath soft shafts that taper toward the zenith.
      float curtain(float a,float y,float edge){
        float t=y-edge;
        float folds=.71+.18*sin(85.*a+phase)+.11*cos(152.*a-phase);
        return folds*(.58*exp(-abs(t)*140.)+.52*exp(-max(0.,t)*16.)*smoothstep(-.015,.02,t));
      }
      void main(){
        vec3 ray=normalize(direction);
        float a=atan(ray.x,-ray.z),y=ray.y;
        vec3 ink=mix(vec3(.037,.102,.184),vec3(.004,.013,.066),smoothstep(-.10,.145,y));
        vec2 grid=vec2(a,y)*85.;
        float seed=randomCell(floor(grid));
        float star=smoothstep(.93,1.,seed)*(1.-smoothstep(.005,.085,length(fract(grid)-.5)));
        ink+=star*vec3(.74,.91,1.)*smoothstep(-.04,.08,y);
        float bend=.035*sin(a*5.+phase)+.022*sin(a*13.-phase);
        float band=curtain(a,y,.05+bend);
        float veil=curtain(a+.14,y,.14+.061*sin(a*7.+phase*1.6));
        ink+=vec3(.014,.65,.41)*band+vec3(.11,.19,.45)*veil;
        gl_FragColor=vec4(ink,1.);
        #include <colorspace_fragment>
      }`,
  }))
  scene.add(sky)
  // The terrain stores daylight in linear vertex colours. Preserve relief
  // contrast and tint the sheltered faces more strongly than the snow line.
  const colours=land.geometry.getAttribute('color')
  const dark=new Color('#122744'),moon=new Color('#98c4eb')
  const tint=new Color()
  for(let i=0;i<colours.count;i++){
    const brightness=.22*colours.getX(i)+.66*colours.getY(i)+.12*colours.getZ(i)
    tint.copy(dark).lerp(moon,Math.min(1,brightness*.8))
    colours.setXYZ(i,tint.r,tint.g,tint.b)
  }
  for(const light of scene.children){
    if(light instanceof DirectionalLight){
      light.color.set('#b0d4ff')
      light.intensity=1.55
    }else if(light instanceof HemisphereLight){
      light.color.set('#96beeb')
      light.groundColor.set('#334878')
      light.intensity=1.2
    }
  }
  const platform=new PointLight('#ffbd6c',48,10)
  platform.position.copy(station)
  platform.position.y+=3.7
  platform.position.z+=5
  const lamp=new PointLight('#ffda94',42,9)
  scene.add(platform,lamp)
  return (progress:number,camera:Vector3,lead:Vector3)=>{
    sky.position.copy(camera)
    sky.material.uniforms.phase.value=progress*1.8
    lamp.position.copy(lead)
    lamp.position.y+=3.8
    lamp.position.z+=2.9
  }
}
