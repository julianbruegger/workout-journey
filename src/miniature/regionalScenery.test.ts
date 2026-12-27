import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {BufferGeometry,InstancedMesh,Matrix4,Mesh,Vector3} from 'three'
import {regionalTerrain} from './regionalTerrain.ts'
import {regionalScenery} from './regionalScenery.ts'
import {release} from './world.ts'

function europeanRoute(){
  const grid=readFileSync(new URL('./europe.bin',import.meta.url))
  return regionalTerrain((lat,lon)=>{
    const x=Math.round((lon+6)/40*559),y=Math.round((71.5-lat)/27.5*719)
    return x>=0&&x<560&&y>=0&&y<720?grid.readInt16LE(2*(x+560*y)):0
  })
}

test('the regional film keeps its landmarks behind the rails and over suitable terrain',()=>{
  const terrain=europeanRoute()
  const {group,pose}=regionalScenery(terrain)
  try{
    pose(1410)
    group.updateMatrixWorld()
    for(const [name,a,b] of [
      ['Basel village',65,140],['Forest castle',140,650],['Wind turbine',650,1150],
      ['Coastal lighthouse',1150,1530],['Timber jetty',1530,2950],['Boden village',2950,3520],
    ] as const){
      const feature=group.getObjectByName(name)
      assert.ok(feature,name)
      const {x,z}=feature.position
      assert.ok(x*4>a&&x*4<b)
      assert.equal(terrain.water(x,z),name==='Timber jetty')
    }
    const m=new Matrix4(),v=new Vector3()
    let triangles=0,clearance=Infinity
    group.traverse(o=>{
      if(!(o instanceof Mesh))return
      const points=o.geometry.attributes.position
      const count=o instanceof InstancedMesh?o.count:1
      triangles+=count*(o.geometry.index?.count??points.count)/3
      for(let i=0;i<count;i++){
        if(o instanceof InstancedMesh)o.getMatrixAt(i,m)
        else m.identity()
        for(let j=0;j<points.count;j++){
          v.fromBufferAttribute(points,j).applyMatrix4(m).applyMatrix4(o.matrixWorld)
          assert.ok(Number.isFinite(v.x+v.y+v.z))
          clearance=Math.min(clearance,terrain.at(4*v.x).z-v.z)
        }
      }
    })
    assert.ok(clearance>3.5)
    assert.ok(triangles<130000)
  }finally{
    release(group)
    release(terrain.group)
  }
})

test('the film rewinds its sailing boats and rotors and disposes shared models just once',()=>{
  const {group,pose}=regionalScenery({
    at:km=>new Vector3(km/4,4,0),
    water:(x,z)=>x>345&&x<700&&z< -9,
    ground:(x,z)=>x>345&&x<700&&z< -9?0:2,
  })
  const wind=group.getObjectByName('Wind turbine')!,boat=group.getObjectByName('Cutter')!
  pose(750)
  const blades=wind.rotation.z,sails=boat.rotation.z
  pose(1420)
  assert.notEqual(wind.rotation.z,blades)
  assert.notEqual(boat.rotation.z,sails)
  pose(750)
  assert.equal(wind.rotation.z,blades)
  assert.equal(boat.rotation.z,sails)

  const shapes=new Set<BufferGeometry>()
  let batches=0,disposed=0,cleared=0
  group.traverse(o=>{
    if(o instanceof Mesh)shapes.add(o.geometry)
    if(o instanceof InstancedMesh){
      assert.equal(o.instanceMatrix.count,o.count)
      if(o.count)assert.equal(o.instanceColor?.count,o.count)
      batches++
      o.addEventListener('dispose',()=>cleared++)
    }
  })
  assert.ok(shapes.size<20)
  assert.ok(batches>0)
  for(const g of shapes)g.addEventListener('dispose',()=>disposed++)
  release(group)
  assert.equal(disposed,shapes.size)
  assert.equal(cleared,batches)
})
