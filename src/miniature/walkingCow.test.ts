import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makeCow,makeWalkingCow} from './models.ts'
import {release} from './world.ts'

test('Berta takes four steps per stride and each planted hoof stays put',()=>{
  const {group,walk}=makeWalkingCow()
  const mesh=group.children[0] as T.Mesh
  const {position,normal}=mesh.geometry.attributes
  const p=new T.Vector3()
  const order=['near front','far hind','far front','near hind']
  let previous=new Map<string,number>()
  try{
    for(let frame=0;frame<=96;frame++){
      const distance=frame/96
      group.position.x=distance
      walk(distance)
      group.updateMatrixWorld()
      const planted=new Map<string,number>()
      for(let i=0;i<position.count;i++){
        assert.ok(Math.abs(p.fromBufferAttribute(normal,i).lengthSq()-1)<1e-5)
        p.fromBufferAttribute(position,i)
        assert.ok(mesh.geometry.boundingSphere!.containsPoint(p))
        p.applyMatrix4(mesh.matrixWorld)
        assert.ok(p.y>=-1e-6)
        if(p.y>1e-6)continue
        // Group contact points by leg and follow the toe in world space.
        const foot=(p.z>0?'near':'far')+(p.x-distance>-.07?' front':' hind')
        planted.set(foot,Math.max(planted.get(foot)??-Infinity,p.x))
      }
      const lifted=order.filter(name=>!planted.has(name))
      assert.deepEqual(lifted,frame%24?[order[Math.floor(frame/24)]]:[])
      for(const [foot,x] of planted){
        const last=previous.get(foot)
        if(last!==undefined)assert.ok(Math.abs(last-x)<1e-6,foot+' slid')
      }
      previous=planted
    }
  }finally{release(group)}
})

test('Berta faces the finish, rewinds and settles on all four hooves at whole strides',()=>{
  const resting=makeCow()
  const {group,walk}=makeWalkingCow()
  assert.equal(group.children.length,1)
  const mesh=group.children[0] as T.Mesh
  const points=mesh.geometry.attributes.position
  const start=points.array.slice()
  const original=new T.Box3().setFromObject(resting,true)
  const turned=new T.Box3().setFromObject(group,true)
  let disposed=0
  mesh.geometry.addEventListener('dispose',()=>disposed++)
  try{
    assert.equal(turned.max.x,-original.min.x)
    assert.equal(turned.min.x,-original.max.x)
    assert.equal(turned.max.y,original.max.y)
    walk(.375)
    const step=points.array.slice()
    assert.notDeepEqual(step,start)
    for(const distance of [5,6,0]){
      walk(distance)
      assert.deepEqual(points.array,start)
      walk(distance+.375)
      assert.deepEqual(points.array,step)
    }
  }finally{
    release(group)
    release(resting)
  }
  assert.equal(disposed,1)
})
