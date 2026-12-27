import * as T from 'three'
import {finalPass} from '../game/finish.ts'
import {alpineEnd} from '../game/regionalRide.ts'
import {stations} from '../game/stations.ts'
import {makeLandmark} from './landmarks.ts'
import {makeVillage} from './railway.ts'
import {Faces,instances,rng} from './world.ts'

type Terrain={
  at:(km:number)=>T.Vector3
  ground:(x:number,z:number)=>number
  water:(x:number,z:number)=>boolean
}

const ivory='#fff5d9', iron='#304655', red='#cf3729', honey='#ffb439'
const roll=(radians:number)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),radians)

// The three blades of each turbine turn together around the hub. They
// narrow towards their painted tips. Bake the entire rotating part once.
function rotor(){
  const faces=new Faces()
  for(let i=0;i<3;i++){
    const angle=i*2*Math.PI/3,c=Math.cos(angle),s=Math.sin(angle)
    const p=(x:number,y:number)=>new T.Vector3(x*c-y*s,x*s+y*c,0)
    const root=p(0,0),front=p(-.28,.54),back=p(.15,.73)
    const a=p(-.13,2.76),b=p(.06,2.76),tipA=p(-.11,3.16),tipB=p(.035,3.16)
    faces.add(root,back,front,new T.Color(ivory))
    faces.add(front,back,a,new T.Color(ivory))
    faces.add(a,back,b,new T.Color(ivory))
    faces.add(a,b,tipA,new T.Color(red))
    faces.add(tipA,b,tipB,new T.Color(red))
  }
  return faces.mesh()
}

function sailboat(){
  const hull=new Faces()
  const at=(x:number,y:number,z=0)=>new T.Vector3(x,y,z)
  for(const side of [-1,1]){
    const bow=at(1.82,.56),stern=at(-1.67,.54)
    const rail=at(.18,.45,.63*side),keel=at(.18,-.21,.32*side)
    const paint=new T.Color('#263d53')
    hull.add(stern,rail,keel,paint)
    hull.add(rail,bow,keel,paint)
    hull.add(keel,bow,at(1.3,-.14),paint)
    hull.add(stern,keel,at(-1.27,-.14),paint)
    hull.add(stern,bow,rail,new T.Color('#bd7b42'))
  }
  const peak=at(-.21,4.95),belly=at(-.66,1.61,.31)
  const foot=at(-.21,.88),sheet=at(-1.78,.88)
  hull.add(sheet,foot,belly,new T.Color('#ffd9a9'))
  hull.add(foot,peak,belly,new T.Color(ivory))
  hull.add(belly,peak,sheet,new T.Color('#fffbed'))
  hull.add(at(.02,4.23),at(.02,1),at(1.7,1),new T.Color('#ff683a'))
  hull.add(at(-.28,5.24),at(-.28,4.95),at(-1.1,5.13),new T.Color(red))
  const boat=hull.mesh()
  const mast=new T.Mesh(new T.CylinderGeometry(.035,.05,4.94,5),new T.MeshLambertMaterial({color:iron}))
  mast.position.set(-.17,2.8,0)
  boat.add(mast)
  return boat
}

// Keep the sight line to each feature clear from the front of the diorama.
// The train drives along +X, with the camera on the +Z side of the bridge.
export function regionalScenery({at,ground,water}:Terrain){
  const group=new T.Group()
  group.name='Regional landmarks'
  const random=rng(9028)
  const details=instances(group,new T.BoxGeometry(),720,false)
  const sights:{x:number,z:number,radius:number}[]=[]
  const rotors:T.Mesh[]=[],boats:T.Mesh[]=[]
  function site(km:number,offset:number,radius:number){
    const {x,z}=at(km)
    const y=ground(x,z-offset)
    sights.push({x,z:z-offset,radius})
    return new T.Vector3(x,y,z-offset)
  }

  // Choose a gentle terrace near the railway. Even small stone footings
  // can float at a cliff. Reject water and extend below the lowest sample.
  function terrace(km:number,width:number,depth:number,elevated=false){
    let best:{x:number,y:number,z:number,low:number,score:number}|undefined
    for(const offset of [10,14,18,23]){
      for(const shift of [0,-12,12,-22,22]){
        const {x,z:rail}=at(km+shift),z=rail-offset
        // One unit along X spans four kilometres in this panorama.
        const edge=(sign:number)=>T.MathUtils.clamp(km+shift+sign*width*2,alpineEnd,finalPass.km)
        if([-1,1].some(sign=>at(edge(sign)).z-z<depth/2+4.4))continue
        if(sights.some(s=>Math.abs(s.x-x)<width/2+s.radius&&Math.abs(s.z-z)<depth/2+s.radius))continue
        let high=-Infinity,low=Infinity
        for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
          const a=x+i*width/6,b=z+j*depth/4
          const h=ground(a,b)
          low=Math.min(low,water(a,b)?-Infinity:h)
          high=Math.max(high,h)
        }
        const score=high-low+.03*(offset+Math.abs(shift))-(elevated?.48*high:0)
        if(high-low<2.8&&(!best||score<best.score))best={x,z,y:high+.04,low,score}
      }
    }
    if(!best)return
    const {x,y,z,low}=best
    sights.push({x,z,radius:width/2+.5})
    const base=low-.42
    details(x,(y+base)/2,z,width,y-base,depth,'#796f60')
    details(x,y-.07,z,width+.07,.18,depth+.07,'#b6a88a')
    return new T.Vector3(x,y,z)
  }

  const models=new Map<number,T.Group>()
  function landmark(region:number){
    const model=models.get(region)?.clone()??makeLandmark(region)
    models.set(region,model)
    return model
  }
  for(const [region,km,size] of [[1,245,.97],[1,553,.75],[3,1362,1],[3,1486,.72]]){
    const plot=terrace(km,8.6*size,4.9*size,region===1)
    if(!plot)continue
    const building=landmark(region)
    building.name=region===1?'Forest castle':'Coastal lighthouse'
    building.scale.setScalar(size)
    building.position.copy(plot)
    group.add(building)
  }
  // The red boathouse stands on piles over the edge of a lake.
  for(const km of [1840,2200,2500,2610]){
    const p=at(km)
    const depth=[18,21,24].find(d=>water(p.x,p.z-d))
    if(depth===undefined)continue
    const house=landmark(4)
    house.name='Timber jetty'
    house.position.copy(site(km,depth,4.1))
    house.scale.setScalar(.81)
    house.rotation.y=km===2200?.18:-.2
    group.add(house)
  }

  for(const [km,d,size] of [[712,17,.67],[755,11,1.15],[791,15,.87],[825,26,.75],[1040,11,.92],[1090,16,1.11]]){
    const {x,y,z}=site(km,d,3.9*size)
    const hub=y+5.9*size
    details(x,(y+hub)/2-.5,z,.34*size,5.9*size+1,.34*size,ivory)
    details(x,y+1.65*size,z,.365*size,.44*size,.365*size,red)
    details(x,hub,z,.7*size,.62*size,1.35*size,ivory)
    details(x,hub,z+.87*size,.39*size,.39*size,.52*size,iron)
    const blades=rotors[0]?.clone()??rotor()
    blades.name='Wind turbine'
    blades.position.set(x,hub,z+.77*size)
    blades.scale.setScalar(size)
    rotors.push(blades)
    group.add(blades)
  }
  // Hamburg cranes and the snowbound ore works at Kiruna share a riveted
  // frame. The dock hoists have counterweights and suspended cargo.
  for(const km of [943,981,3379]){
    const mine=km>3000
    const p=terrace(km,6,4)
    if(!p)continue
    const {x,y,z}=p
    const paint=mine?red:'#e29432'
    for(const dz of [-1.3,1.3]){
      for(const side of [-1,1]){
        details(x+side*1.33,y+3.4,z+dz,.29,7.2,.29,paint,roll(side*.18))
        details(x,y+2.24,z+dz,.17,5.5,.17,iron,roll(side*.76))
      }
      details(x,y+4.3,z+dz,3.2,.33,.33,paint)
    }
    details(x,y+7,z,3.3,.4,3.45,iron)
    details(x,y+7.96,z,2.28,1.58,2.6,paint)
    details(x,y+8.25,z+.04,2.34,.5,2.61,iron)
    details(x,y+8.86,z,2.65,.25,3.1,mine?ivory:iron)
    if(mine){
      for(const side of [-1,1]){
        details(x+side*3.58,y+3,z,.41,10.6,1.93,iron,roll(side*.8))
        details(x+side*3.49,y+3.2,z,.29,10.5,2,ivory,roll(side*.8))
      }
    }else{
      details(x+2,y+6.92,z,12,.5,.74,paint)
      details(x-3,y+6.38,z,1.72,1.23,1.29,iron)
      details(x+4,y+7.74,z,8,.086,.11,iron,roll(-.2))
      details(x+6,y+5.52,z,.085,2.9,.11,iron)
      details(x+6,y+3.6,z,2.64,1.16,1.02,km<960?red:'#25918c')
    }
  }

  // Broadside of a coastal steamer, with two rows of portholes. Keep the
  // full hull in the water even where the simplified shoreline curves.
  for(const km of [1250,2690]){
    const p=at(km)
    const depth=[17,22,27].find(d=>[-6,-3,0,3,6].every(dx=>
      water(p.x+dx,p.z-d-1.6)&&water(p.x+dx,p.z-d+1.6)))
    if(depth===undefined)continue
    const {x,y,z}=site(km,depth,7)
    const band=km<1500?red:'#006ba7',cross=km<1500?ivory:'#ffcb42'
    details(x,y+.47,z,10.85,1.56,2.81,iron)
    details(x,y+1.24,z,11.14,.32,2.84,band)
    details(x,y+1.53,z,11.28,.31,2.95,ivory)
    for(const side of [-1,1]){
      details(x+side*5.33,y+.64,z,.75,1.93,2.73,iron,roll(-side*.49))
      details(x+side*1.72,y+4.61,z,1.1,1.92,1.2,band,roll(.16))
      details(x+side*1.72-.14,y+5.39,z,1.15,.41,1.22,iron,roll(.16))
    }
    for(const level of [0,1]){
      const h=y+2.1+level*1.1
      details(x,h,z,8.54-level,1.12,2.47,ivory)
      details(x,h+.59,z,8.9-level,.15,2.72,iron)
      for(let i=-5+level;i<=5-level;i++){
        details(x+i*.74,h,z+1.24,.45,.48,.08,iron)
      }
    }
    details(x+3.15,y+4.86,z,.075,3.82,.075,iron)
    details(x+2.46,y+6.39,z,1.38,.74,.055,band)
    details(x+2.46,y+6.39,z,1.38,.14,.075,cross)
    details(x+2.68,y+6.39,z,.14,.74,.075,cross)
  }
  for(const km of [1170,1396,1424,1527,1810,1870,2174,2440,2542,2760,2850,2930]){
    const p=at(km)
    const depth=[18,22,26,14].find(d=>water(p.x,p.z-d))
    if(depth===undefined)continue
    const boat=boats[0]?.clone()??sailboat()
    boat.name='Cutter'
    boat.position.copy(site(km,depth,2))
    boat.rotation.y=(random()-.5)*.8
    boat.scale.setScalar(.69+random()*.5)
    boats.push(boat)
    group.add(boat)
  }

  const villages=new Map<number,T.Group>()
  for(const station of stations){
    const km=station.km
    if(km<alpineEnd||km>=finalPass.km||km===960)continue
    const region=km<1530?0:km<2950?4:5
    const scale=.4+random()*.16
    const plot=terrace(km,22*scale,13*scale)
    if(!plot)continue
    const village=villages.get(region)?.clone()??makeVillage(region)
    village.position.copy(plot)
    village.scale.setScalar(scale)
    village.name=station.name+' village'
    group.add(village)
    villages.set(region,village)
  }

  // Smaller cabins punctuate stretches between stations. Tops of the
  // pitched roofs turn white north of the snow line.
  for(const km of [373,865,1130,1650,1690,1750,2060,2340,2390,3130,3200,3250,3325,3480]){
    const plot=terrace(km,4.95,3.98)
    if(!plot)continue
    const {x,y,z}=plot
    const winter=km>=2950
    const timber=km<1150?'#a9582f':'#b33326'
    details(x,y+1.41,z,4.25,2.92,3.47,timber)
    details(x,y+2.79,z,2.95,2.95,3.47,timber,roll(Math.PI/4))
    details(x,y+1,z+1.75,.91,2.1,.1,iron)
    details(x,y+3.18,z+1.76,.67,.73,.1,honey)
    details(x+1.37,y+4.1,z-.74,.55,2,.6,iron)
    for(const sign of [-1,1]){
      details(x+sign*1.21,y+3.72,z,3.49,.25,4.12,winter?ivory:iron,roll(-sign*.78))
      details(x+sign*2,y+1.41,z+1.77,.19,2.92,.12,ivory)
      details(x+sign*1.21,y+1.5,z+1.77,.91,1.14,.13,ivory)
      details(x+sign*1.21,y+1.5,z+1.85,.65,.91,.06,honey)
    }
  }

  // Short batches let the renderer cull distant forests. One set of
  // geometries serves every stand of spruce, birch and snowy crowns.
  const needles=new T.ConeGeometry(1,1,5,1,true)
  const crown=new T.IcosahedronGeometry(1,0)
  const wood=new T.BoxGeometry()
  const forest=['#144539','#185549','#255b3c','#437246']
  const autumn=['#d98132','#feb43c','#cc582b','#f9ce5a']
  for(let start=alpineEnd;start<finalPass.km;start+=240){
    const count=600
    const grove=instances(group,needles,2*count,false)
    const leaves=instances(group,crown,count,false)
    const trunks=instances(group,wood,count,false)
    for(let i=0;i<count;i++){
      const km=start+random()*Math.min(240,finalPass.km-start)
      const {x,z:rail}=at(km)
      const d=4.9+random()*39
      const z=rail-d,y=ground(x,z)
      const plain=km>=650&&km<1530,winter=km>=2950,forestEdge=km<650
      const near=d<9
      if(water(x,z)){
        if(i%5===0)trunks(x,y+.035,z,.3+random()*1.33,.034,.1,'#a2dfde')
        continue
      }
      const patch=Math.sin(x*.68+z*.3)+Math.sin(z*.46-x*.34)
      if(plain&&patch<.85||!plain&&patch<-.97)continue
      if(sights.some(s=>Math.abs(x-s.x)<s.radius+1&&z>=s.z-s.radius-1))continue
      const h=(1.6+random()*3.48)*(near?.6:forestEdge?1.22:1)
      const tint=forest[Math.floor(random()*4)]
      if(!winter&&random()<(plain?.8:forestEdge?.07:.38)){
        const color=plain?'#819846':autumn[Math.floor(random()*4)]
        trunks(x,y+h*.24-.14,z,.13,h*.66,.13,'#644134')
        leaves(x,y+h*.63,z,.27*h,.38*h,.27*h,color,random()*3)
      }else{
        grove(x,y+.245*h,z,.238*h,.72*h,.238*h,tint,random()*3)
        grove(x,y+.61*h,z,.182*h,.78*h,.182*h,winter?'#e6f5f3':tint,random()*3)
      }
    }
  }
  // The number of trees that survive the water and sight line checks is
  // known only now. Upload and retain just the populated part of each batch.
  for(const batch of group.children){
    if(!(batch instanceof T.InstancedMesh))continue
    batch.instanceMatrix=new T.InstancedBufferAttribute(batch.instanceMatrix.array.slice(0,batch.count*16),16)
    if(batch.instanceColor)batch.instanceColor=new T.InstancedBufferAttribute(batch.instanceColor.array.slice(0,batch.count*3),3)
  }
  function pose(km:number){
    rotors.forEach((blades,i)=>{blades.rotation.z=i*1.26-km*(.028+.003*(i%3))})
    boats.forEach((boat,i)=>{boat.rotation.z=.066*Math.sin(km*.18+i)})
  }
  return {group,pose}
}
