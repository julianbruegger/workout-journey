import {after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Mesh,Vector3} from 'three'
import {masses,obstacles,type Vehicle} from '../game/engine.ts'
import {line,locationAt,pointAt,project} from '../game/stations.ts'
import {crossingTrain} from './crossing.ts'
import {vehicleCorners} from './reliefTrack.ts'
import {regionalTerrain} from './regionalTerrain.ts'
import {release} from './world.ts'

// Read the same signed grid as the browser without a bundler or fetch.
const file=readFileSync(new URL('./europe.bin',import.meta.url))
function sample(lat:number,lon:number){
  const x=Math.round((lon+6)/40*559),y=Math.round((71.5-lat)/27.5*719)
  return x>=0&&x<560&&y>=0&&y<720?file.readInt16LE((560*y+x)*2):0
}
const {group,path,ground,water,at}=regionalTerrain(sample)
const first=obstacles[0].km,last=obstacles.at(-1)!.km
after(()=>release(group))

test('the unrolled route and the atlas share stations, intermediate bends and endpoints',()=>{
  for(const p of line)assert.deepEqual(pointAt(p.km),project(p))
  assert.deepEqual(pointAt(-100),project(line[0]))
  assert.deepEqual(pointAt(4000),project(line.at(-1)!))
  const {lat,lon}=locationAt(115)
  assert.ok(Math.abs(lat-47.64)<1e-8&&Math.abs(lon-7.642)<1e-8)
  for(const [km,dz] of [[1410,0],[1530,0],[1840,-22],[2170,-20],[2480,-20]]){
    const {x,z}=at(km)
    assert.ok(water(x,z+dz))
    assert.equal(ground(x,z+dz),0)
  }
  assert.ok(at(3520).y>at(1410).y+5)
})

test('both shoulders of the uninterrupted viaduct clear the surface on every quarter kilometre',()=>{
  assert.equal(path.travel(0),path.start)
  assert.equal(path.travel(1),path.end)
  assert.ok(path.start>18)
  for(let km=first;km<last;km+=.25){
    const p=at(km),delta=at(km+.25).sub(p)
    const run=Math.hypot(delta.x,delta.z)
    assert.ok(delta.x>0&&Math.abs(p.x-km/4)<.1&&Math.abs(p.z)<7)
    assert.ok(Math.abs(delta.y)<=run*.24+1e-8)
    for(const d of [-1.4,-.7,0,.7,1.4]){
      const y=ground(p.x+d*delta.z/run,p.z-d*delta.x/run)
      assert.ok(p.y>y+1.5)
    }
  }
})

test('rewinding across each region restores every carriage and both ends clear the ground',()=>{
  for(const vehicle of Object.keys(masses) as Vehicle[]){
    const train=crossingTrain(path,vehicle)
    for(const km of [first,140,650,1150,1530,2950,last]){
      const progress=(km-first)/(last-first)
      train.pose(progress)
      const corners=vehicleCorners(train.group)
      for(const p of corners)assert.ok(p.y>ground(p.x,p.z))
      train.pose(progress<.5?1:0)
      train.pose(progress)
      assert.deepEqual(vehicleCorners(train.group),corners)
    }
    release(train.group)
  }
})

test('adjacent landscape batches share identical edge coordinates',()=>{
  let edge:Vector3[]=[]
  for(const part of group.children){
    if(!(part instanceof Mesh))continue
    const positions=part.geometry.attributes.position
    part.geometry.computeBoundingBox()
    const {min,max}=part.geometry.boundingBox!
    const byZ=(a:Vector3,b:Vector3)=>a.z-b.z
    const start=new Map<number,Vector3>(),end=new Map<number,Vector3>()
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i)
      if(x!==min.x&&x!==max.x)continue
      const p=new Vector3().fromBufferAttribute(positions,i)
      assert.ok(Math.abs(ground(x,p.z)-p.y)<1e-5)
      const boundary=x===min.x?start:end
      boundary.set(p.z,p)
    }
    if(edge.length)assert.deepEqual([...start.values()].sort(byZ),edge)
    edge=[...end.values()].sort(byZ)
  }
  assert.ok(edge.length>50)
})

test('repeat builds keep the same terrain colours and bounded, disposable vertex buffers',()=>{
  const second=regionalTerrain(sample)
  let bytes=0,meshes=0,disposed=0
  second.group.traverse(o=>{
    if(!(o instanceof Mesh))return
    meshes++
    o.geometry.addEventListener('dispose',()=>disposed++)
    for(const key of Object.keys(o.geometry.attributes))bytes+=o.geometry.getAttribute(key).array.byteLength
  })
  assert.ok(meshes<25&&bytes<7_000_000)
  for(const [i,part] of group.children.entries()){
    const copy=second.group.children[i]
    if(part instanceof Mesh&&copy instanceof Mesh){
      assert.deepEqual(part.geometry.attributes.color.array,copy.geometry.attributes.color.array)
    }
  }
  release(second.group)
  assert.equal(disposed,meshes)
})
