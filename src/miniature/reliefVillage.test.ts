import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Color,Mesh,Vector3} from 'three'
import {makeReliefVillages} from './reliefVillage.ts'
import {release} from './world.ts'

const stops=[new Vector3(-4,20,0),new Vector3(4,20,0)]
const track=Array.from({length:141},(_,i)=>new Vector3(i/2-35,3,0))

test('stone footings straddle sloping land and clear the track, water and cutaway edge',()=>{
  const ground=(x:number,z:number)=>{
    if(Math.abs(x)>20||Math.abs(z)>19)return
    if(z<0)return -4
    if(x< -11)return 0
    return 7+x*.15+z*.22
  }
  const village=makeReliefVillages(stops,track,ground,false)
  const mesh=village.children[0]
  assert.ok(mesh instanceof Mesh)
  const {position,color}=mesh.geometry.attributes
  const stone=new Color('#907866')
  const foundations:Box3[]=[]
  let block:Box3|undefined
  for(let i=0;i<position.count;i++){
    const p=new Vector3().fromBufferAttribute(position,i)
    const y=ground(p.x,p.z)
    assert.ok(y!==undefined&&y>0)
    assert.ok(Math.abs(p.z)>4)
    assert.ok(village.contains(p.x,p.z))
    if(new Color().fromBufferAttribute(color,i).getHex()===stone.getHex()){
      if(!block)foundations.push(block=new Box3())
      block.expandByPoint(p)
    }else{
      assert.ok(p.y>y)
      block=undefined
    }
  }
  assert.ok(foundations.length>=2)
  for(const [index,box] of foundations.entries()){
    const center=box.getCenter(new Vector3())
    const y=ground(center.x,center.z)!
    assert.ok(box.min.y<y&&box.max.y>y)
    assert.ok(village.contains(center.x,center.z))
    for(const other of foundations.slice(0,index)){
      const previous=other.getCenter(new Vector3())
      assert.ok(Math.hypot(center.x-previous.x,center.z-previous.z)>4.7)
    }
  }
  assert.equal(village.contains(0,0),false)
  release(village)
})

test('steep cliffs, flooded plots and empty maps leave no floating scenery',()=>{
  for(const ground of [()=>0,()=>-3,()=>undefined,()=>NaN,(x:number)=>100+x*2]){
    const village=makeReliefVillages(stops,track,ground,true)
    assert.equal(village.children.length,0)
    assert.equal(village.contains(0,0),false)
    release(village)
  }
  assert.equal(makeReliefVillages([],[],()=>4,false).children.length,0)
})

test('a narrow shore between survey samples drops only the affected house',()=>{
  const dry=makeReliefVillages(stops,track,()=>3,false)
  const mesh=dry.children[0]
  assert.ok(mesh instanceof Mesh)
  const {position}=mesh.geometry.attributes
  // The final vertex is on a lit window, between the regular survey points.
  const corner=new Vector3().fromBufferAttribute(position,position.count-1)
  const shore=(x:number,z:number)=>Math.hypot(x-corner.x,z-corner.z)<.04?0:3
  const coast=makeReliefVillages(stops,track,shore,false)
  const remaining=coast.children[0]
  assert.ok(remaining instanceof Mesh)
  const next=remaining.geometry.attributes.position
  assert.ok(next.count<position.count&&next.count>position.count*.8)
  assert.equal(next.count,remaining.geometry.attributes.color.count)
  for(let i=0;i<next.count;i++)assert.ok(shore(next.getX(i),next.getZ(i))>0)
  release(dry)
  release(coast)
})

test('one deterministic village mesh uses seasonal colours and releases its resources',()=>{
  const create=(winter:boolean)=>makeReliefVillages(stops,track,()=>3,winter)
  const warm=create(false),repeat=create(false),winter=create(true)
  const mesh=warm.children[0],same=repeat.children[0],snow=winter.children[0]
  assert.ok(mesh instanceof Mesh&&same instanceof Mesh&&snow instanceof Mesh)
  assert.equal(warm.children.length,1)
  const {position,color,normal}=mesh.geometry.attributes
  assert.equal(position.count/3,stops.length*218)
  assert.deepEqual(position.array,same.geometry.attributes.position.array)
  assert.deepEqual(color.array,same.geometry.attributes.color.array)
  assert.deepEqual(position.array,snow.geometry.attributes.position.array)
  assert.notDeepEqual(color.array,snow.geometry.attributes.color.array)
  for(let i=0;i<position.count;i++){
    assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal,i).length()-1)<1e-5)
  }
  let released=0
  mesh.geometry.addEventListener('dispose',()=>released++)
  mesh.material.addEventListener('dispose',()=>released++)
  release(warm)
  assert.equal(released,2)
  release(repeat)
  release(winter)
})
