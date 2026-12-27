import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {masses,type Vehicle} from '../game/engine.ts'
import {makeHorizon} from './horizon.ts'
import {frameRide} from './rideCamera.ts'
import {release} from './world.ts'

test('the forward ranges have bounded, repeatable geometry across all six regions',()=>{
  for(let region=0;region<6;region++){
    const view=makeHorizon(region)
    const copy=makeHorizon(region)
    let triangles=0,disposed=0
    for(const [i,mesh] of view.children.entries()){
      const duplicate=copy.children[i]
      assert.ok(mesh instanceof T.Mesh && duplicate instanceof T.Mesh)
      assert.equal(mesh.castShadow,false)
      const {position,normal,color}=mesh.geometry.attributes
      assert.deepEqual(position.array,duplicate.geometry.attributes.position.array)
      const trees=mesh instanceof T.InstancedMesh
      if(trees){
        assert.ok(duplicate instanceof T.InstancedMesh)
        assert.ok(mesh.count>0 && mesh.count<=mesh.instanceMatrix.count)
        assert.deepEqual(mesh.instanceMatrix.array,duplicate.instanceMatrix.array)
        assert.deepEqual(mesh.instanceColor!.array,duplicate.instanceColor!.array)
      }else assert.deepEqual(color.array,duplicate.geometry.attributes.color.array)
      triangles+=(mesh.geometry.index?.count??position.count)/3*(trees?mesh.count:1)
      const v=new T.Vector3()
      for(let j=0;j<position.count;j++){
        assert.ok(Math.abs(v.fromBufferAttribute(normal,j).length()-1)<1e-5)
        assert.ok(Number.isFinite(v.fromBufferAttribute(position,j).lengthSq()))
        if(!trees && Math.abs(v.z)<3)assert.ok(v.x>43)
      }
      mesh.geometry.addEventListener('dispose',()=>disposed++)
    }
    const bounds=new T.Box3().setFromObject(view)
    assert.ok(bounds.min.x>35 && bounds.min.z<=-65 && bounds.max.z>=130)
    if(region===3)assert.ok(new T.Box3().setFromObject(view.children[0]).max.y<5)
    assert.ok(view.children.length<=3 && triangles<=6500)
    release(view)
    release(copy)
    assert.equal(disposed,view.children.length)
  }
})

test('a rising bank moves trees with their roots and preserves their height',()=>{
  for(const region of [2,3,4]){
    const view=makeHorizon(region)
    const bank=view.getObjectByName('Far bank')
    const grove=view.getObjectByName('Bank firs')
    assert.ok(bank instanceof T.Mesh && grove instanceof T.InstancedMesh)
    const initial=grove.instanceMatrix.array.slice()
    view.forwardGrade(.155,2.5)
    view.updateMatrixWorld()
    const matrix=new T.Matrix4()
    for(let i=0;i<grove.count;i++){
      grove.getMatrixAt(i,matrix)
      const [x,y,z]=new T.Vector3().setFromMatrixPosition(matrix).toArray()
      const h=new T.Vector3().setFromMatrixScale(matrix).y
      assert.equal(h,initial[i*16+5])
      assert.ok(y>initial[i*16+13])
      const ray=new T.Raycaster(new T.Vector3(x,40,z),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(bank)[0]
      assert.ok(hit && Math.abs(hit.point.y-(y-h/2+.46))<.001)
    }
    view.forwardGrade(0,-2.5)
    assert.deepEqual(grove.instanceMatrix.array,initial)
    release(view)
  }
})

test('the Alpine and Arctic crowns stay in frame on the default ride camera',()=>{
  for(const region of [0,5]){
    const view=makeHorizon(region)
    const mesh=view.children[0]
    assert.ok(mesh instanceof T.Mesh)
    const peak=new T.Vector3(86,24.5,-26)
    const p=new T.Vector3()
    const {position}=mesh.geometry.attributes
    let found=false
    for(let i=0;i<position.count;i++)if(p.fromBufferAttribute(position,i).equals(peak))found=true
    assert.ok(found)
    for(const aspect of [1.55,4.7])for(const grade of [0,.155])for(const offset of [-2.5,2.5]){
      const camera=new T.PerspectiveCamera(40,aspect,.15,350)
      frameRide(camera,'rail-bike',grade,{turn:0,lift:0,close:false})
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const ndc=peak.clone().add(new T.Vector3(offset,0,0)).project(camera)
      assert.ok(Math.abs(ndc.x)<.4 && ndc.y>0 && ndc.y<1 && ndc.z<1)
    }
    release(view)
  }
})

test('the lowland bank covers the bridge ends on level and rising track without moving the skyline',()=>{
  const camera=new T.PerspectiveCamera(40,1.55,.15,350)
  for(const region of [2,3,4]){
    const view=makeHorizon(region)
    const bank=view.getObjectByName('Far bank')
    assert.ok(bank instanceof T.Mesh)
    const initial=view.children[0].matrix.clone()
    for(const grade of [0,.155])for(const offset of [-2.5,2.5]){
      view.position.x=offset
      view.forwardGrade(grade,offset)
      view.updateMatrixWorld()
      assert.ok(view.children[0].matrix.equals(initial))
      for(const vehicle of Object.keys(masses) as Vehicle[])for(const turn of [-.24,.215])for(const lift of [-.05,.19]){
        frameRide(camera,vehicle,grade,{turn,lift,close:false})
        // Repeating spans can bring the far end twelve units closer.
        for(const x of [78,90])for(const z of [-1.7,1.7]){
          const line=new T.Vector3(x,x*grade,z).sub(camera.position)
          const ray=new T.Raycaster(camera.position,line.clone().normalize(),0,line.length())
          assert.ok(ray.intersectObject(bank).length,`uncovered bridge end in region ${region}, ${vehicle}`)
        }
      }
    }
    release(view)
  }
})
