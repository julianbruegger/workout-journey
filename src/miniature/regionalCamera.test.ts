import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera} from 'three'
import {masses,type Vehicle} from '../game/engine.ts'
import {rideShot} from '../game/regionalRide.ts'
import {frameRegional,rideColours} from './regionalCamera.ts'
import {regionalTerrain} from './regionalTerrain.ts'
import {vehicleCorners} from './reliefTrack.ts'
import {crossingTrain} from './crossing.ts'
import {release} from './world.ts'

test('the camera keeps every vehicle visible on the grade and on either side of each cut',()=>{
  const bytes=readFileSync(new URL('./europe.bin',import.meta.url))
  const {path,ground,group}=regionalTerrain((lat,lon)=>{
    const x=Math.round((lon+6)/40*559),y=Math.round((71.5-lat)/27.5*719)
    return x>=0&&x<560&&y>=0&&y<720?bytes.readInt16LE(2*(y*560+x)):0
  })
  const camera=new PerspectiveCamera(38,1,.08,400)
  for(const v of Object.keys(masses) as Vehicle[]){
    const train=crossingTrain(path,v)
    for(let km=65;km<=3520;km+=2.5){
      const lead=train.pose(km===3520?1:rideShot(km).progress)
      const corners=vehicleCorners(train.group)
      for(const aspect of [.55,.87,1.5,2.4,4.1]){
        frameRegional(camera,aspect,v,km,lead)
        camera.updateMatrixWorld()
        for(const p of corners){
          const clip=p.clone().project(camera)
          assert.ok(Math.abs(clip.x)<1&&Math.abs(clip.y)<1&&Math.abs(clip.z)<1,
            v+' at km '+km+' aspect '+aspect)
          for(let t=.05;t<1;t+=.1){
            const sample=p.clone().lerp(camera.position,t)
            assert.ok(ground(sample.x,sample.z)<sample.y)
          }
        }
      }
    }
    release(train.group)
  }
  release(group)
})

test('the sky changes continuously and seeking back restores all four colours',()=>{
  const sky=rideColours()
  function sample(km:number){
    sky.at(km)
    return [sky.sun,sky.haze,sky.zenith,sky.cloud].map(c=>c.getHexString())
  }
  assert.equal(sample(65)[1],'bfdfef')
  const dawn=sample(257)
  assert.notDeepEqual(sample(2170),dawn)
  assert.equal(sample(3520)[1],'c4e1ec')
  assert.deepEqual(sample(257),dawn)
  for(const km of [140,650,1150,1530,2950])assert.deepEqual(sample(km-.00001),sample(km+.00001))
})
