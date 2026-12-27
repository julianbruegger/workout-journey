import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {masses, type Vehicle} from '../game/engine.ts'
import {makeMovingVehicle,makeVehicle} from './models.ts'
import {makeGondola} from './gondola.ts'
import {release} from './world.ts'

for(const vehicle of Object.keys(masses) as Vehicle[]){
  test(vehicle+' rolls on both rails, returns to its map pose and releases its mesh',()=>{
    const {group,roll}=makeMovingVehicle(vehicle)
    const map=makeVehicle(vehicle)
    const mesh=group.children[0] as T.Mesh
    const geometry=mesh.geometry
    const points=geometry.getAttribute('position')
    const normal=geometry.getAttribute('normal')
    const rest=(map.children[0] as T.Mesh).geometry.getAttribute('position').array
    const grade=.155
    group.rotation.z=Math.atan(grade)
    group.position.set(-.68,-.68*grade,0)
    group.updateMatrixWorld(true)
    const vertex=new T.Vector3()
    const up=new T.Vector3(-grade,1,0).normalize()
    let disposed=false
    geometry.addEventListener('dispose',()=>{disposed=true})
    try{
      assert.deepEqual(points.array,rest)
      for(const distance of [1.3,2.15,3.5,6,11.9,-2.25,0]){
        roll(distance)
        let left=Infinity,right=Infinity
        for(let i=0;i<points.count;i++){
          vertex.fromBufferAttribute(points,i).applyMatrix4(group.matrixWorld)
          const gap=vertex.dot(up)
          assert.ok(Number.isFinite(gap)&&gap>=-1e-5,'part below the running surface')
          if(Math.abs(vertex.z+.7)<.1)left=Math.min(left,gap)
          if(Math.abs(vertex.z-.7)<.1)right=Math.min(right,gap)
          assert.ok(Math.abs(vertex.fromBufferAttribute(normal,i).lengthSq()-1)<1e-5)
        }
        assert.ok(left<1e-5&&right<1e-5,'a wheel is off the track')
        if(distance===0)assert.deepEqual(points.array,rest)
        else assert.notDeepEqual(points.array,rest)
      }
    }finally{
      release(group)
      release(map)
    }
    assert.ok(disposed)
  })
}

test('the cabin hanger tracks the sloping cable and stays vertical at both limits',()=>{
  const {group,move}=makeGondola()
  const [cable,cabin]=group.children
  const axis=new T.Vector3(0,1,0).applyQuaternion(cable.quaternion)
  try{
    for(const f of [-1,0,.25,.5,.75,1,2]){
      move(f)
      const x=T.MathUtils.clamp(f,0,1)*10-5
      assert.equal(cabin.position.x,x)
      assert.ok(cabin.position.clone().sub(cable.position).cross(axis).length()<1e-6)
      assert.ok(cabin.quaternion.equals(new T.Quaternion()))
    }
  }finally{release(group)}
})
