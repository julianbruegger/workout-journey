import {Color,MathUtils,PerspectiveCamera,Vector3} from 'three'
import type {Vehicle} from '../game/engine.ts'

// Distance, camera yaw and elevation. Ease through the landmarks without
// cutting at a region boundary or carrying over motion from an earlier seek.
const shots=[
  [65,20,.38,.18],[165,24,-.22,.25],[245,21,.13,.14],[400,15,.42,.19],
  [556,22,-.24,.15],[675,25,-.54,.37],[775,22,.12,.16],[875,16,.35,.2],
  [960,23,-.12,.19],[1120,27,.47,.36],[1230,17,-.43,.23],[1360,21,.08,.16],
  [1450,24,.36,.33],[1530,21,-.32,.25],[1700,18,.25,.15],[1840,27,-.29,.44],
  [1970,28,.42,.39],[2170,25,.18,.37],[2320,15,-.5,.18],[2500,26,-.12,.39],
  [2680,29,-.47,.36],[2830,17,.26,.14],[3060,24,-.08,.18],[3250,25,-.54,.32],
  [3380,23,.1,.15],[3520,32,-1.56,.49],
]

function segment(values:number[][],km:number){
  const i=Math.max(0,Math.min(values.length-2,values.findLastIndex(v=>km>=v[0])))
  const a=values[i],b=values[i+1]
  const t=MathUtils.smoothstep(km,a[0],b[0])
  return (column:number)=>MathUtils.lerp(a[column],b[column],t)
}

export function frameRegional(camera:PerspectiveCamera,aspect:number,vehicle:Vehicle,km:number,lead:Vector3){
  const sample=segment(shots,km)
  const freight=vehicle==='freight'
  const width=freight?33:vehicle==='tram'?21:14
  const range=Math.max(width/aspect,sample(1)+(freight?6:vehicle==='tram'?2:0))
  const yaw=sample(2),tilt=sample(3)
  const target=lead.clone()
  target.x+=freight?-5.4:.55
  target.y+=1.72
  camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
    .multiplyScalar(range).add(target)
  camera.aspect=aspect
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  return range
}

// Direct light, horizon, upper sky, cloud colour.
const daylight=[
  [65,0xffefce,0xbfdfef,0x599dcc,0xfff2cf],
  [260,0xffd2a4,0xffdcc0,0x7585bd,0xfff1d6],
  [800,0xffefcb,0xf7efd4,0x5ca1c8,0xfff7e6],
  [1320,0xfff4db,0xbce4ed,0x2786c3,0xfffcf0],
  [1740,0xffdfbc,0xffdfaf,0x619ccc,0xffebce],
  [2430,0xffc696,0xffbc97,0x8067a4,0xffdbce],
  [3020,0xfce2db,0xf5dae0,0x5d87b7,0xf9e9ed],
  [3520,0xfff2ce,0xc4e1ec,0x659bc0,0xf7faff],
]
export function rideColours(){
  const colours=daylight.map(([start,...row])=>({start,row:row.map(hex=>new Color(hex))}))
  const sun=new Color(),haze=new Color(),zenith=new Color(),cloud=new Color()
  const targets=[sun,haze,zenith,cloud]
  function at(km:number){
    const i=Math.min(colours.length-2,Math.max(0,colours.findLastIndex(c=>km>=c.start)))
    const a=colours[i],b=colours[i+1]
    const t=MathUtils.smoothstep(km,a.start,b.start)
    for(let j=0;j<targets.length;j++)targets[j].copy(a.row[j]).lerp(b.row[j],t)
  }
  return {sun,haze,zenith,cloud,at}
}
