import * as T from 'three'
import {makeWalkingCow} from './models.ts'
import {instances} from './world.ts'

type Lane={y:number,z:number}
export type Finish={cow:number,train:number}

// The meadow and viaduct sit at different depths. Project the two finish
// stripes to the same screen X as the noses, even on a narrow phone.
export function lunchTrack(near:Lane,far:Lane){
  const group=new T.Group()
  const berta=makeWalkingCow()
  const scale=1.5
  const run=6*scale
  const center=3.35
  const front=new T.Box3().setFromObject(berta.group,true).max.x*scale
  berta.group.scale.setScalar(scale)
  const level=near.y-.73
  const meadow=new T.Group()
  const grass=instances(meadow,new T.BoxGeometry(),84)
  grass(3,level-5,near.z,62,9.9,3.6,'#52743d')
  grass(3,level-5.55,near.z+.03,62,9.7,3.6,'#476334')
  grass(3,level-.12,near.z,62,.24,3.62,'#8eaf45')
  for(let i=-14;i<=19;i++){
    const x=i*.84
    if(x>8 && x<11)continue
    grass(x,level-.066,near.z+1.83,.26,.09,.07,i%3?'#aecc57':'#688c36')
    if(i%2===0){
      grass(x,level+.055,near.z+1.24,.046,.16,.04,'#497438')
      grass(x,level+.17,near.z+1.24,.13,.12,.1,i%4?'#fff4d2':'#ffc130')
    }
  }
  // A small bale sits beyond the line, clear of her muzzle.
  grass(run+1.28,level+.46,near.z,1.75,.92,1.46,'#eaa338')
  grass(run+1.28,level+.86,near.z,1.71,.24,1.44,'#ffca52')
  for(const x of [.8,1.76])grass(run+x,level+.49,near.z,.073,1.02,1.5,'#91562d')
  const lines=[new T.Group(),new T.Group()]
  for(const [index,line] of lines.entries()){
    const tile=instances(line,new T.BoxGeometry(),12,false)
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      tile((col-1.5)*.26,-.135-row*.26,0,.261,.261,.07,(col+row)%2?'#183037':'#fff9e3')
    }
    line.position.set(run,index?far.y-.09:level,index?far.z+1.7:near.z+1.85)
  }
  group.add(meadow,berta.group,...lines)
  function place(camera:T.PerspectiveCamera,aspect:number,finish:Finish){
    const height=Math.max(11.75,18.75/aspect)
    const z=near.z+height/(2*Math.tan(camera.fov*Math.PI/360))
    camera.position.set(center,1.82,z)
    camera.lookAt(center,1.82,0)
    const project=(x:number,depth:number)=>center+(x-center)*(z-depth)/(z-near.z)
    for(const line of lines)line.position.x=project(run,line.position.z)
    const distance=run*finish.cow
    berta.walk(distance/scale)
    berta.group.position.set(distance-front,level,near.z)
    return {nose:project(run*finish.train,far.z),travel:run*finish.train*(z-far.z)/(z-near.z)}
  }
  return {group,place,cow:berta.group,lines,level}
}
