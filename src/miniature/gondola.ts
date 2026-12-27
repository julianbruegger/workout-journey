import * as T from 'three'
import {Faces} from './world.ts'

const slope=.32, tilt=Math.atan(slope)
const iron='#24353c', red='#ec311f', ivory='#fff9df'

// Each point on the rope has local coordinates (x, slope*x, 0).
export function makeGondola(){
  const group=new T.Group()
  group.name='Alpine cable car'
  const rope=new T.Mesh(
    new T.CylinderGeometry(.043,.043,120/Math.cos(tilt),8),
    new T.MeshLambertMaterial({color:iron}),
  )
  rope.rotation.z=tilt-Math.PI/2
  group.add(rope)

  const body=new Faces()
  function paint(color:string,part:T.BufferGeometry){
    const p=part.getAttribute('position'),index=part.index
    const vertex=(i:number)=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i)
    const tint=new T.Color(color)
    for(let i=0;i<(index?.count??p.count);i+=3)body.add(vertex(i),vertex(i+1),vertex(i+2),tint)
    part.dispose()
  }
  function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
    paint(color,new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z))
  }

  // Octagonal sections give the sill, wraparound glass and roof a common outline.
  const rings:[number,number,number,string][]=[
    [-3.08,.86,.60,iron],[-2.96,1,.72,'#99201a'],[-2.16,1.07,.72,red],
    [-2.09,1.07,.72,ivory],[-1.52,1.07,.72,'#1e4658'],[-1.34,1.07,.72,'#70b6c0'],
    [-1.29,1.12,.77,red],[-1.18,1.12,.77,red],[-1.06,.87,.58,ivory],
  ]
  let previous:T.Vector3[]=[]
  for(const [y,w,d,color] of rings){
    const ring=[[-w+.2,d],[w-.2,d],[w,d-.2],[w,-d+.2],[w-.2,-d],[-w+.2,-d],[-w,-d+.2],[-w,d-.2]]
      .map(([x,z])=>new T.Vector3(x,y,z))
    const tint=new T.Color(color)
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length
      if(previous.length){
        body.add(previous[i],previous[j],ring[j],tint)
        body.add(previous[i],ring[j],ring[i],tint)
      }else body.add(ring[j],ring[i],new T.Vector3(0,y,0),tint)
    }
    previous=ring
  }
  for(let i=1;i<previous.length-1;i++)body.add(previous[0],previous[i],previous[i+1],new T.Color(ivory))

  for(const side of [-1,1]){
    // Narrow mullions between the windows. Put the cross on both broad sides.
    for(const x of [-.83,0,.83])box(ivory,x,-1.715,side*.72,.086,.78,.045)
    box(ivory,0,-2.56,side*.73,.62,.19,.034)
    box(ivory,0,-2.56,side*.74,.19,.62,.034)
    // The two rollers follow the incline while the hanger stays vertical.
    const x=side*.42
    paint(iron,new T.CylinderGeometry(.15,.15,.28,12).rotateX(Math.PI/2).translate(x,x*slope+.2,0))
    box(iron,0,.11,side*.16,1.16,.17,.086,tilt)
    box(iron,0,-.11,side*.16,.18,.62,.086)
  }
  box(iron,0,-.69,0,.16,.72,.38)
  box(iron,0,-1.04,0,.76,.16,.65)
  const cabin=body.mesh()
  cabin.castShadow=true
  group.add(cabin)
  function move(fraction:number){
    const x=10*T.MathUtils.clamp(fraction,0,1)-5
    cabin.position.set(x,x*slope,0)
  }
  return {group,move}
}
