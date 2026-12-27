import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {masses,type Vehicle} from '../game/engine.ts'
import {stations} from '../game/stations.ts'
import {stationView} from './stationPhoto.ts'
import {release} from './world.ts'

test('each reached station frames its own landscape and the whole selected vehicle',()=>{
  for(const vehicle of Object.keys(masses) as Vehicle[]){
    const views=new Set<string>()
    for(const {name,km} of stations.slice(1)){
      const {camera,region,train}=stationView(km,vehicle)
      try{
        const label=name+' '+vehicle
        assert.equal(region,[0,140,650,1150,1530,2950].findLastIndex(start=>km>=start),label)
        views.add(camera.matrixWorld.toArray().join())
        train.updateMatrixWorld()
        const bounds=new T.Box3(),point=new T.Vector3()
        const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
        train.traverse(mesh=>{
          if(!(mesh instanceof T.Mesh))return
          const position=mesh.geometry.attributes.position
          const projected=view.clone().multiply(mesh.matrixWorld)
          for(let i=0;i<position.count;i++){
            bounds.expandByPoint(point.fromBufferAttribute(position,i).applyMatrix4(projected))
          }
        })
        const {min,max}=bounds
        assert.ok(min.z>-1 && max.z<1,label)
        // The narrow preview crops the 1200 px original to its middle 864 px.
        assert.ok(min.x>-.68 && max.x<.68 && min.y>-.85 && max.y<.85,label)
        assert.ok((max.x-min.x)*600>=110 && (max.y-min.y)*180>=80,label)
      }finally{release(train)}
    }
    assert.equal(views.size,stations.length-1)
  }
})
