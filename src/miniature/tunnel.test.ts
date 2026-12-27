import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {masses,type Vehicle} from '../game/engine.ts'
import {makeVehicle} from './models.ts'
import {makeTunnel} from './tunnel.ts'
import {release} from './world.ts'

const regions=[0,1,5]
const ray=(model:T.Group,z:number,height:number,grade=0)=>{
  const origin=new T.Vector3(-3,height-3*grade,z)
  return new T.Raycaster(origin,new T.Vector3(1,grade,0).normalize()).intersectObject(model)[0]
}

test('the arch clears the deck and all four vehicles on level and climbing track',()=>{
  const envelopes=Object.keys(masses).map(key=>{
    const model=makeVehicle(key as Vehicle)
    const bounds=new T.Box3().setFromObject(model)
    release(model)
    return {width:Math.max(-bounds.min.z,bounds.max.z),height:bounds.max.y}
  })
  envelopes.push({width:1.7,height:0})
  for(const region of regions){
    const portal=makeTunnel(region)
    portal.updateMatrixWorld()
    try{
      for(const grade of [0,.155]){
        for(const {width,height} of envelopes){
          for(const z of [-width,0,width]){
            // Above an inclined track, vertical clearance exceeds the normal height.
            const hit=ray(portal,z,height*Math.hypot(1,grade),grade)
            assert.ok(hit && Math.abs(hit.point.x-6.4)<1e-5,'the first hit must be the dark back of the bore')
          }
        }
      }
      assert.ok(ray(portal,0,5.83).point.x>6)
      assert.ok(ray(portal,0,5.91).point.x<0)
      for(const side of [-1,1]){
        assert.ok(ray(portal,side*2.85,2).point.x<0)
        assert.ok(ray(portal,side*2.28,2.5).object instanceof T.InstancedMesh)
      }
    }finally{release(portal)}
  }
})

test('only the Alpine keystone carries a white cross on red enamel',()=>{
  for(const region of regions){
    const portal=makeTunnel(region)
    portal.updateMatrixWorld()
    const tint=(z:number,y:number)=>{
      const hit=ray(portal,z,y)
      assert.ok(hit.object instanceof T.Mesh && hit.face)
      return new T.Color().fromBufferAttribute(hit.object.geometry.attributes.color,hit.face.a).getHex()
    }
    try{
      for(const side of [-1,1]){
        assert.equal(tint(side*.45,7.01)===0xfffdf1,region===0)
        assert.equal(tint(0,7.01+side*.45)===0xfffdf1,region===0)
        assert.equal(tint(side*.43,7.36)===0xdc211d,region===0)
        assert.notEqual(tint(side*2.43,7.22),tint(side*1.62,7.22))
      }
    }finally{release(portal)}
  }
})

test('regional portals have bounded detail and disposable geometry',()=>{
  for(const region of regions){
    const portal=makeTunnel(region)
    const bounds=new T.Box3().setFromObject(portal)
    assert.ok(bounds.min.y<=-17 && bounds.max.y<=12)
    assert.equal(portal.children.length,2)
    let triangles=0,disposed=0
    for(const mesh of portal.children){
      assert.ok(mesh instanceof T.Mesh)
      const {geometry}=mesh
      const {normal,position}=geometry.attributes
      triangles+=(geometry.index?.count??position.count)/3 * (mesh instanceof T.InstancedMesh?mesh.count:1)
      const point=new T.Vector3()
      for(let i=0;i<position.count;i++){
        assert.ok(Number.isFinite(point.fromBufferAttribute(position,i).lengthSq()))
        assert.ok(Math.abs(point.fromBufferAttribute(normal,i).lengthSq()-1)<1e-5)
      }
      geometry.addEventListener('dispose',()=>disposed++)
    }
    assert.ok(triangles<=1100)
    release(portal)
    assert.equal(disposed,2)
  }
})
