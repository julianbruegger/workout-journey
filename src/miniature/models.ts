import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute,
  Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, Quaternion, Vector3,
} from 'three'
import type { Vehicle } from '../game/engine.ts'

type Point = [number, number, number]
const ink = 0x1c2f38, iron = 0x3e5358, steel = 0x91a8a5
const red = 0xe64120, wine = 0x982819, cream = 0xffefd0, gold = 0xffbd32
const pine = 0x17604e, glass = 0x365e71, reflection = 0x88b9be
const sides = [-1, 1]

type Pose = (distance:number)=>{x:number,y:number,angle:number}
type Joint = {start:number,end:number,pose:Pose}

// Rigid parts travel in the XY plane. Only upload their vertex ranges, keeping
// one draw per model even for the twelve axles of the freight train.
function rig(geometry:BufferGeometry,joints:Joint[],moving:boolean) {
  const position=geometry.getAttribute('position') as Float32BufferAttribute
  const normal=geometry.getAttribute('normal') as Float32BufferAttribute
  if(moving){
    position.setUsage(DynamicDrawUsage)
    normal.setUsage(DynamicDrawUsage)
  }
  const parts=joints.map(({start,end,pose})=>({
    start,pose,points:position.array.slice(start,end),normals:normal.array.slice(start,end),
  }))
  let previous:number|undefined
  return (distance:number)=>{
    if(distance===previous)return
    previous=distance
    position.clearUpdateRanges()
    normal.clearUpdateRanges()
    for(const {start,pose,points,normals} of parts){
      const {x,y,angle}=pose(distance)
      const c=Math.cos(angle),s=Math.sin(angle)
      for(let i=0;i<points.length;i+=3){
        position.array[start+i]=x+c*points[i]-s*points[i+1]
        position.array[start+i+1]=y+s*points[i]+c*points[i+1]
        normal.array[start+i]=c*normals[i]-s*normals[i+1]
        normal.array[start+i+1]=s*normals[i]+c*normals[i+1]
      }
      position.addUpdateRange(start,points.length)
      normal.addUpdateRange(start,normals.length)
    }
    position.needsUpdate=normal.needsUpdate=true
  }
}

// The track runs along X. Each model sits on the railheads at y=0, z=±0.7.
// Bake each painted part into the same non-indexed mesh so the little details
// retain their hard edges without adding draw calls or a texture atlas.
export type Livery='current'|'earlier'
function workshop(livery?:Livery) {
  const positions: number[] = [], colors: number[] = []
  const joints:Joint[]=[]
  function joint(pose:Pose,build:()=>void) {
    const start=positions.length
    build()
    joints.push({start,end:positions.length,pose})
  }
  function paint(part: BufferGeometry, color: number, patch?: (x:number,y:number,z:number)=>number) {
    const p = part.getAttribute('position')
    // Keep the same wheels, joints and body. Repaint the rider, cab and trim.
    if(livery==='earlier'){
      if(color===red||color===pine)color=0x007875
      else if(color===wine)color=0x074843
      else if(color===gold)color=cream
    }else if(livery==='current'&&color===pine)color=red
    const tint = new Color(color)
    for (let i=0; i<(part.index?.count ?? p.count); i++) {
      const j = part.index ? part.index.getX(i) : i
      if (patch && i%3===0) {
        const center=new Vector3()
        for(let k=i;k<i+3;k++) center.add(new Vector3().fromBufferAttribute(p,part.index?.getX(k)??k))
        center.multiplyScalar(1/3)
        tint.set(patch(center.x,center.y,center.z))
      }
      positions.push(p.getX(j), p.getY(j), p.getZ(j))
      colors.push(tint.r, tint.g, tint.b)
    }
    part.dispose()
  }
  function box(color:number, x:number, y:number, z:number, length:number, height:number, width:number, tilt=0) {
    paint(new BoxGeometry(length,height,width).rotateZ(tilt).translate(x,y,z),color)
  }
  function oval(color:number, x:number, y:number, z:number, rx:number, ry:number, rz:number, tilt=0) {
    paint(new IcosahedronGeometry(1,1).scale(rx,ry,rz).rotateZ(tilt).translate(x,y,z),color)
  }
  function rod(color:number, from:Point, to:Point, radius:number, end=radius, segments=8) {
    const a=new Vector3(...from), b=new Vector3(...to)
    const axis=b.clone().sub(a)
    const shape=new CylinderGeometry(end,radius,axis.length(),segments)
    shape.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize()))
    paint(shape.translate(...a.lerp(b,0.5).toArray()),color)
  }
  function finish(name:string,moving=false) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
    geometry.computeVertexNormals()
    const roll=rig(geometry,joints,moving)
    roll(0)
    geometry.computeBoundingSphere()
    const body = new Mesh(geometry,new MeshLambertMaterial({vertexColors:true}))
    body.castShadow=true
    body.receiveShadow=true
    const model = new Group()
    model.name=name
    model.add(body)
    return {group:model,roll}
  }
  return {box,oval,rod,paint,joint,finish}
}
type Parts=ReturnType<typeof workshop>

function axle({rod,box,joint}:Parts,x:number,r:number,spokes=false) {
  rod(ink,[x,r,-.77],[x,r,.77],.07)
  for (const s of sides) {
    const disc=(z:number,w:number,radius:number,color:number)=>
      rod(color,[x,r,z*s],[x,r,(z+w)*s],radius,radius,16)
    disc(.61,.18,r,ink)
    disc(.78,.025,r*.79,steel)
    disc(.8,.02,r*.66,spokes?wine:iron)
    disc(.81,.07,r*.27,spokes?cream:gold)
  }
  // The round tread stays tangent to the rail. Rotate the painted face details
  // around its centre so the facets of the low-poly rim never lift off the track.
  joint(d=>({x,y:r,angle:-d/r}),()=>{
    for(const s of sides){
      if(spokes)for(let i=0;i<4;i++)box(gold,0,0,.83*s,r*1.35,.031,.025,i*Math.PI/4)
      box(cream,0,r*.49,.85*s,spokes?.046:.064,r*.48,.035)
    }
  })
}

function headlamp({rod}:Parts,x:number,y:number,z:number,side=1) {
  rod(ink,[x,y,z],[x+.12*side,y,z],.15)
  rod(gold,[x+.12*side,y,z],[x+.15*side,y,z],.119)
  rod(cream,[x+.15*side,y,z],[x+.16*side,y,z],.078)
}

function riderLeg({joint,rod,oval,box}:Parts,side:number,navy:number){
  const hipX=-.36,hipY=1.23,thigh=.413,shin=.34,crank=.158
  // One pedal revolution drives three wheel revolutions. Each ankle follows its
  // pedal, and the forward intersection of two circles gives the bent knee.
  const phase=(d:number)=>-2.25+(side<0?Math.PI:0)-d/(3*.33)
  function foot(d:number){
    const a=phase(d)
    return {x:.01+crank*Math.cos(a),y:.908+crank*Math.sin(a),angle:0}
  }
  function thighPose(d:number){
    const ankle=foot(d)
    const dx=ankle.x-hipX,dy=ankle.y-hipY,r=Math.hypot(dx,dy)
    const angle=Math.atan2(dy,dx)+Math.acos((r*r+thigh*thigh-shin*shin)/(2*r*thigh))
    return {x:hipX,y:hipY,angle}
  }
  joint(d=>({x:.05,y:.84,angle:phase(d)}),()=>{
    rod(iron,[0,0,.19*side],[crank,0,.19*side],.028)
  })
  joint(foot,()=>{
    box(ink,.04,-.068,.24*side,.24,.042,.145)
    oval(0x582e24,.04,0,.24*side,.156,.077,.082,-.09)
  })
  joint(thighPose,()=>{
    rod(navy,[0,0,.106*side],[thigh,0,.225*side],.136,.093)
    oval(navy,thigh,0,.225*side,.106,.108,.095)
  })
  joint(d=>{
    const a=thighPose(d).angle,ankle=foot(d)
    const x=hipX+thigh*Math.cos(a),y=hipY+thigh*Math.sin(a)
    return {x,y,angle:Math.atan2(ankle.y-y,ankle.x-x)}
  },()=>rod(navy,[0,0,.225*side],[shin,0,.24*side],.096,.068))
}

function bike(parts:Parts) {
  const {box,rod,oval}=parts
  for (const x of [-1.08,1.08]) axle(parts,x,.33,true)
  box(wine,0,.41,0,3.12,.19,1.18)
  box(red,0,.545,0,3.2,.13,1.43)
  box(cream,0,.54,0,3.21,.039,1.45)
  box(iron,0,.617,0,1.55,.022,.88)
  // Strapped luggage, handle and brass buckles on the rear rack.
  box(0xb9632e,-1.15,.822,0,.61,.42,.98)
  box(0xe38e48,-1.15,1.015,0,.64,.095,1)
  for(const s of sides){
    box(0x623d29,-1.15,.85,.32*s,.65,.46,.065)
    box(gold,-1.485,.87,.32*s,.02,.08,.1)
  }
  box(ink,-1.15,1.09,0,.075,.095,.26)
  box(red,1.23,.74,0,.49,.26,.81)
  headlamp(parts,1.46,.78,0)
  // Saddle, frame and steering column.
  rod(iron,[-.41,1.04,0],[.06,.72,0],.062)
  rod(red,[.06,.72,0],[.65,1.26,0],.063)
  rod(ink,[.51,.58,0],[.67,1.37,0],.051)
  rod(ink,[-.33,.59,0],[-.38,1.14,0],.076)
  oval(0x50392a,-.4,1.13,0,.27,.083,.2)
  rod(ink,[.67,1.38,-.41],[.67,1.38,.41],.045)
  rod(steel,[.05,.84,-.2],[.05,.84,.2],.094)
  // Rider in a cycling crouch, with the two pedals half a turn apart.
  const skin=0xe79965, navy=0x213d50
  for(const s of sides){
    riderLeg(parts,s,navy)
    const elbow:Point=[.27,1.4,.34*s]
    rod(red,[-.025,1.68,.175*s],elbow,.12,.097)
    oval(red,...elbow,.098,.1,.1)
    rod(red,elbow,[.55,1.39,.334*s],.096,.08)
    rod(cream,[.538,1.39,.334*s],[.59,1.39,.334*s],.085)
    oval(ink,.656,1.395,.334*s,.102,.091,.088)
  }
  oval(navy,-.355,1.25,0,.21,.172,.215)
  oval(red,-.218,1.534,0,.269,.405,.254,-.58)
  box(gold,-.53,1.82,-.06,.83,.139,.124,.095)
  box(gold,-1.06,1.84,-.06,.32,.13,.122,-.37)
  oval(gold,-.028,1.815,0,.247,.106,.265)
  oval(0x493129,.07,2.063,0,.298,.322,.287)
  oval(skin,.192,2.022,0,.236,.235,.264)
  oval(skin,.417,2.01,0,.063,.07,.075)
  for(const s of sides) {
    oval(skin,.038,2.04,.255*s,.059,.082,.047)
    oval(ink,.32,2.067,.164*s,.114,.067,.089)
    oval(reflection,.365,2.093,.2*s,.052,.021,.041)
    rod(ink,[.067,2.095,.262*s],[.304,2.065,.21*s],.02)
  }
  oval(red,.094,2.24,0,.333,.239,.322)
  oval(wine,.315,2.175,0,.247,.043,.31)
  // Follow the crown of the helmet with a cream racing stripe.
  for(let i=0;i<6;i++){
    const angle=Math.PI*i/6
    const at=(a:number):Point=>[.04,2.24+.234*Math.sin(a),.317*Math.cos(a)]
    rod(cream,at(angle),at(angle+Math.PI/6),.026)
  }
}

function handcar(parts:Parts) {
  const {box,rod,joint}=parts
  const pump=(d:number)=>-.26*Math.cos(d/(2*.4))
  for (const x of [-1.23,1.23]) axle(parts,x,.4,true)
  box(wine,0,.484,0,3.56,.24,1.19)
  for(let i=0;i<9;i++) box(i%2?0xab6334:0xc78549,(i-4)*.39,.693,0,.37,.13,1.75)
  for(const s of sides){
    box(red,0,.63,.87*s,3.61,.16,.09)
    box(cream,0,.63,.916*s,3.61,.046,.015)
    box(red,0,1.303,.285*s,.21,1.23,.12)
    for(const end of sides) rod(wine,[.56*end,.764,.285*s],[0,1.86,.285*s],.069)
    // Keep the two halves of each piston nested throughout the stroke.
    box(iron,.8*s,.76,0,.18,.055,.16)
    function link(d:number){
      const a=pump(d),x=1.025*s*Math.cos(a),y=1.86+1.025*s*Math.sin(a)
      return {x,y,angle:Math.atan2(.76-y,.8*s-x)}
    }
    joint(link,()=>rod(steel,[0,0,0],[.76,0,0],.042))
    joint(d=>({x:.8*s,y:.76,angle:link(d).angle}),()=>{
      rod(iron,[0,0,0],[-.71,0,0],.062)
      rod(gold,[-.68,0,0],[-.72,0,0],.071)
    })
    rod(gold,[0,1.86,0],[0,1.86,.42*s],.155)
    rod(ink,[0,1.86,.42*s],[0,1.86,.45*s],.077)
  }
  joint(d=>({x:0,y:1.86,angle:pump(d)}),()=>{
    box(ink,0,0,0,2.68,.156,.175)
    for(const s of sides){
      rod(iron,[1.294*s,0,-.59],[1.294*s,0,.59],.06)
      for(const grip of sides)rod(gold,[1.294*s,0,.3*grip],[1.294*s,0,.62*grip],.081)
    }
  })
  box(red,1.584,.916,0,.311,.32,.46)
  headlamp(parts,1.715,.934,0)
}

function pantograph({box,rod}:Parts,x:number,y:number){
  box(iron,x,y,0,1.46,.15,1.03)
  for(const s of sides){
    rod(ink,[x,y,.32*s],[x+.68*s,y+.388,.32*s],.045)
    rod(ink,[x+.68*s,y+.388,.32*s],[x,y+.785,.32*s],.04)
  }
  box(ink,x,y+.785,0,.13,.084,1.43)
}

function carriage(parts:Parts,x:number,length:number){
  const {box}=parts
  box(ink,x,.53,0,length,.355,1.13)
  box(iron,x,.718,0,length,.17,1.98)
  for (const s of sides){
    const truck=x+(length/2-.984)*s
    axle(parts,truck-.45,.353)
    axle(parts,truck+.45,.353)
    box(ink,x+s*(length/2+.105),.448,0,.29,.188,.205)
  }
}

function windowPane({box}:Parts,x:number,y:number,z:number,w:number,h:number){
  const sign=Math.sign(z)
  box(ink,x,y,z,w+.082,h+.076,.047)
  box(glass,x,y,z+.026*sign,w,h,.035)
  box(reflection,x,y+h*.265,z+.046*sign,w,h*.45,.014)
}

function tram(parts:Parts){
  const {box}=parts
  carriage(parts,0,6.45)
  box(red,0,1.771,0,6.37,2.051,1.94)
  box(cream,0,2.124,0,6.39,1.226,1.955)
  box(cream,0,1.207,0,6.39,.077,1.969)
  box(wine,0,.851,0,6.489,.142,2.021)
  box(iron,0,2.783,0,6.639,.165,2.081)
  box(steel,0,2.891,0,6.179,.126,1.816)
  pantograph(parts,-1.03,3.018)
  for (const s of sides){
    box(red,2.171*s,1.764,0,.921,1.909,1.984)
    for(const i of [-1,0,1]) windowPane(parts,i*1.06,2.121,.981*s,.846,.884)
    for(const end of sides){
      const x=2.17*end
      for(const door of sides){
        box(wine,x+.209*door,1.751,1.002*s,.39,1.818,.042)
        windowPane(parts,x+.209*door,2.071,1.033*s,.269,.881)
      }
      box(iron,x,.784,1.069*s,.908,.092,.272)
      box(gold,x,.802,1.199*s,.906,.062,.026)
    }
    box(cream,0,1.22,.999*s,.12,.405,.022)
    box(cream,0,1.22,.999*s,.405,.122,.022)
    box(ink,3.205*s,2.047,0,.072,.878,1.591)
    for(const z of sides){
      box(glass,3.247*s,2.047,.393*z,.024,.75,.688)
      box(reflection,3.263*s,2.246,.393*z,.012,.348,.688)
      headlamp(parts,3.165*s,1.171,.681*z,s)
    }
    box(ink,3.21*s,2.622,0,.042,.189,.965)
    box(gold,3.236*s,2.619,0,.017,.081,.66)
  }
}

function locomotive(parts:Parts,cab:number){
  const {box}=parts
  carriage(parts,cab,6.45)
  box(pine,cab,1.36,0,6.39,1.201,1.9)
  box(gold,cab,1.265,0,6.42,.188,1.919)
  box(pine,cab+1.453,2.349,0,2.19,1.324,1.992)
  box(cream,cab+1.453,2.984,0,2.444,.155,2.218)
  box(iron,cab+1.453,3.09,0,2.246,.1,1.862)
  box(iron,cab-.178,2.008,0,.22,.448,.496)
  box(ink,cab-.178,2.229,0,.328,.111,.662)
  for(const s of sides){
    windowPane(parts,cab+1.45,2.469,s,.998,.655)
    box(ink,cab+2.567,2.469,.44*s,.06,.779,.789)
    box(reflection,cab+2.602,2.469,.44*s,.024,.642,.655)
    headlamp(parts,cab+3.161,1.344,.665*s)
    for(let i=0;i<10;i++) box(ink,cab-2.785+i*.258,1.655,.952*s,.122,.406,.06)
    for(const x of [cab-2.898,cab+2.883]) box(gold,x,1.311,1.016*s,.065,.984,.063)
    box(gold,cab,.919,1.016*s,6.202,.088,.105)
  }
  box(red,cab+3.203,.894,0,.14,.212,1.96)
}

function wagon(parts:Parts,x:number,color:number){
  const {box}=parts
  carriage(parts,x,5.059)
  box(color,x,1.657,0,4.981,1.738,1.89)
  box(iron,x,.822,0,4.999,.097,1.993)
  box(color,x,2.491,0,5.02,.122,1.973)
  for(let i=0;i<12;i++){
    box(color===red?0xbe351d:0xc98325,x-2.3+i*.418,1.67,0,.135,1.634,1.987)
  }
  for(const s of sides){
    box(cream,x-1.487,1.952,.999*s,.711,.319,.023)
    for(const z of sides) box(iron,x+2.508*s,1.63,.548*z,.062,1.576,.05)
  }
}

const cab=5.43
const containers=[[-.669,red],[-6.156,0xe6a02e]] as const
function freight(parts:Parts){
  locomotive(parts,cab)
  for(const [x,color] of containers)wagon(parts,x,color)
}

// On a tight bend each carriage needs its own heading and grade. Build the
// same rolling stock around individual axle centres for the close camera.
export function makeTrainCars(vehicle:Vehicle){
  if(vehicle!=='freight'){
    const axleSpan={'rail-bike':1.08,handcar:1.23,tram:2.241}
    return [{...makeMovingVehicle(vehicle),offset:0,halfBase:axleSpan[vehicle]}]
  }
  const engine=workshop()
  locomotive(engine,0)
  return [{...engine.finish('locomotive',true),offset:0,halfBase:2.241},
    ...containers.map(([x,color])=>{
      const parts=workshop()
      wagon(parts,0,color)
      return {...parts.finish('wagon',true),offset:x-cab,halfBase:1.5455}
    })]
}

function buildVehicle(vehicle:Vehicle,moving:boolean,livery?:Livery) {
  const parts=workshop(livery)
  const build={'rail-bike':bike,handcar,tram,freight}
  build[vehicle](parts)
  if(livery==='earlier'){
    const [x,y,z,length]={
      'rail-bike':[1.23,.74,.417,.24],handcar:[1.584,.916,.24,.3],
      tram:[0,1.005,.99,.36],freight:[cab+1.86,1.54,.966,.55],
    }[vehicle]
    for(const s of sides)parts.box(gold,x+s*length*.4,y,z,length*.23,length,.025,-.43)
  }
  return parts.finish(vehicle,moving)
}

export function makeVehicle(vehicle:Vehicle):Group {
  return buildVehicle(vehicle,false).group
}

export function makeMovingVehicle(vehicle:Vehicle,livery?:Livery) {
  return buildVehicle(vehicle,true,livery)
}

const brown=0x552e20

// The cow is sculpted facing -X. During the planted three quarters of
// each stride the foot moves back exactly as far as the body advances.
function cowLeg({joint,rod,oval}:Parts,side:number,front:boolean) {
  const hip=front?-.46:.60, z=.312*side, link=.39
  const offset=(front ? .25 : .5)+(side>0 ? .5 : 0)
  function ankle(d:number){
    const phase=(d+offset)%1
    const t=Math.max(0,4*phase-3)
    const lift=Math.sin(Math.PI*t)**2
    return {
      x:hip+phase-.375-t*t*(3-2*t),
      y:.16+.16*lift,
      angle:.32*lift*(1-2*t),
    }
  }
  // Two fixed length segments meet at the knee or hock. The front
  // and back pairs fold in opposite directions as the hoof rises.
  const upper=(d:number)=>{
    const foot=ankle(d)
    const dx=foot.x-hip,dy=foot.y-.83
    const bend=Math.acos(Math.hypot(dx,dy)/(2*link))
    return {x:hip,y:.83,angle:Math.atan2(dy,dx)+(front?-bend:bend)}
  }
  joint(upper,()=>{
    rod(cream,[0,0,.27*side],[link,0,z],.162,.102)
    oval(cream,link,0,z,.106,.106,.106)
  })
  joint(d=>{
    const {angle}=upper(d),foot=ankle(d)
    const x=hip+link*Math.cos(angle),y=.83+link*Math.sin(angle)
    return {x,y,angle:Math.atan2(foot.y-y,foot.x-x)}
  },()=>rod(cream,[0,0,z],[link,0,z],.099,.076))
  joint(ankle,()=>{
    oval(brown,0,0,z,.092,.082,.092)
    rod(brown,[0,-.16,z],[0,0,z],.112,.093)
  })
}

function buildCow(walking:boolean) {
  const parts=workshop()
  const {oval,rod,box,paint,finish}=parts
  const chestnut=0x974620, muzzle=0xf69782
  function pivot(x:number,y:number,wave:(phase:number)=>number,build:()=>void){
    if(!walking)return build()
    parts.joint(d=>{
      const angle=wave(2*Math.PI*d)
      const c=Math.cos(angle),s=Math.sin(angle)
      return {x:x-x*c+y*s,y:y-x*s-y*c,angle}
    },build)
  }
  paint(new IcosahedronGeometry(1,3).scale(.89,.596,.535).translate(.091,.987,0),cream,
    (x,y,z)=>x>.445+.1*Math.cos(9*y) && y>.851 || x>-.42 && x<-.12 && y>1.25 ||
      (x+.088)**2+1.46*(y-.9)**2<.055 && Math.abs(z)>.4 ? chestnut:cream)
  for(const s of sides){
    if(walking){
      cowLeg(parts,s,true)
      cowLeg(parts,s,false)
    }else for(const x of [-.419,.549]){
      const foot:Point=[x+.055*s,.183,.312*s]
      rod(cream,foot,[x,.871,.271*s],.089,.172)
      rod(brown,[foot[0],0,foot[2]],foot,.117,.097)
    }
  }
  pivot(.819,1.188,a=>-.22*Math.sin(a),()=>{
    rod(brown,[.819,1.188,-.025],[1.132,.92,.118],.037)
    rod(brown,[1.132,.92,.118],[1.156,.547,.156],.037)
    oval(chestnut,1.155,.497,.156,.085,.145,.095)
  })
  oval(red,-.581,1.186,.083,.226,.42,.431)
  if(walking){
    // Swing the bell on the outside of the collar, clear of the raised knee.
    rod(wine,[-.664,1.06,.36],[-.723,.857,.49],.064)
    pivot(-.723,.857,a=>.38*Math.sin(2*a-.4),()=>{
      rod(gold,[-.743,.609,.63],[-.723,.857,.49],.165,.077)
    })
  }else rod(gold,[-.743,.609,.318],[-.723,.857,.3],.165,.077)
  pivot(-.58,1.186,a=>.135*Math.sin(2*a),()=>{
    oval(cream,-.811,1.307,.142,.409,.439,.4)
    for(const s of sides){
      const x=-.811+.106*s, z=.142+.229*s
      oval(chestnut,x+.087*s,1.494,z+.17*s,.175,.091,.22,.21*s)
      rod(cream,[x,1.583,z],[x+.099*s,1.882,z+.117*s],.1,.025)
      oval(ink,-1.079+.093*s,1.338,.282+.177*s,.059,.085,.057)
    }
    oval(muzzle,-1.103,1.12,.291,.26,.221,.354)
    for(const s of sides) oval(brown,-1.293+.034*s,1.19,.348+.115*s,.042,.053,.044)
    box(gold,-.553,1.433,.672,.099,.114,.046)
  })
  return finish('cow',walking)
}

export function makeCow():Group {
  return buildCow(false).group
}

export function makeWalkingCow() {
  const {group,roll}=buildCow(true)
  const body=group.children[0] as Mesh
  // Face the finish while keeping the ear tag and bell toward the camera.
  body.scale.x=-1
  // Leave room for the extended heel without recomputing bounds each step.
  body.geometry.boundingSphere!.radius+=.2
  return {group,walk:(distance:number)=>roll(distance-Math.floor(distance))}
}
