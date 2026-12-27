import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {masses,type Vehicle} from '../game/engine.ts'
import {raceStage} from './raceScene.ts'
import {release} from './world.ts'

test('equal positions project to the same finish, regardless of lane depth or vehicle',()=>{
  const stage=raceStage()
  try{
    for(const vehicle of Object.keys(masses) as Vehicle[]){
      for(const aspect of [1.4,1.8,2.4,3,4]){
        for(const progress of [0,.5,1]){
          const duel={vehicle,current:progress,earlier:progress,currentTravel:progress,earlierTravel:progress*2}
          stage.place(progress,aspect,undefined,duel)
          stage.scene.updateMatrixWorld()
          const {current,earlier}=stage.twins!
          const edges=[current,earlier].map(group=>{
            const {max,min}=new T.Box3().setFromObject(group,true)
            const front=new T.Vector3(max.x,min.y,group.position.z).project(stage.camera)
            assert.ok(front.x<.9&&front.x>-.2)
            return {front:front.x,top:max.project(stage.camera).y,bottom:front.y}
          })
          assert.ok(Math.abs(edges[0].front-edges[1].front)<1e-5)
          assert.ok(edges[1].bottom>edges[0].top)
          assert.ok(edges[0].bottom>-.99&&edges[1].top<.99)
        }
      }
    }
    stage.place(0,2)
    assert.equal(stage.twins!.group.visible,false)
    assert.equal(stage.bike.visible,true)
    assert.equal(stage.freight.visible,true)
  }finally{release(stage.scene)}
})

test('the gold bypass turns wheels in place and seeking back restores both riders',()=>{
  const stage=raceStage()
  try{
    const pose=(payment:number)=>{
      stage.place(.5,2,undefined,{vehicle:'rail-bike',current:.7,earlier:.65,currentTravel:.7,earlierTravel:.65+payment})
      const {current,earlier}=stage.twins!
      return [current,earlier].map(group=>({
        x:group.position.x,
        vertices:(group.children[0] as T.Mesh).geometry.getAttribute('position').array.slice(),
      }))
    }
    const start=pose(0),fork=pose(.05)
    assert.deepEqual(start[0],fork[0])
    assert.equal(start[1].x,fork[1].x)
    assert.notDeepEqual(start[1].vertices,fork[1].vertices)
    assert.deepEqual(start,pose(0))
  }finally{release(stage.scene)}
})
