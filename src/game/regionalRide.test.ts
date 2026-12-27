import {test} from 'node:test'
import assert from 'node:assert/strict'
import {routeKm} from './engine.ts'
import {stations} from './stations.ts'
import {chapterAt,chapters,rideDuration,rideTime,rideDistance,rideShot,rideStops} from './regionalRide.ts'

test('every kilometre can be sought forward and back with no hole in the through ride',()=>{
  assert.equal(rideDuration,124000)
  for(let km=0;km<=routeKm;km+=.25){
    assert.ok(Math.abs(rideDistance(rideTime(km))-km)<1e-8)
    if(km)assert.ok(rideTime(km)>rideTime(km-.25))
    const {progress}=rideShot(km)
    assert.ok(progress>=0&&progress<=1)
  }
  assert.equal(rideDistance(-1),0)
  assert.equal(rideDistance(rideDuration+100),routeKm)
})

test('the train reaches both detailed crossings at their original pace',()=>{
  assert.equal(rideTime(65),18000)
  assert.equal(rideDuration-rideTime(3520),12000)
  assert.deepEqual(rideShot(32.5),{index:0,progress:.5})
  assert.deepEqual(rideShot(65),{index:1,progress:0})
  assert.deepEqual(rideShot(3520),{index:2,progress:0})
  assert.deepEqual(rideShot(3560),{index:2,progress:.5})
  assert.deepEqual(rideShot(3600),{index:2,progress:1})
})

test('all six regional starts and the final pass belong to the new chapter at the join',()=>{
  assert.deepEqual(chapters.map(c=>c.km),[0,140,650,1150,1530,2950,3520])
  chapters.forEach(({km},i)=>{
    assert.equal(chapterAt(rideDistance(rideTime(km))),i)
    if(i)assert.equal(chapterAt(rideDistance(rideTime(km)-1)),i-1)
  })
  assert.equal(chapterAt(routeKm),6)
})

test('the playhead visits all stations in order and includes both pass shortcuts',()=>{
  assert.deepEqual(rideStops.filter(s=>'lat' in s),stations)
  assert.deepEqual(rideStops.filter(s=>'climb' in s).map(s=>s.km),[65,3520])
  assert.equal(new Set(rideStops.map(s=>s.km)).size,stations.length+2)
  for(let i=1;i<rideStops.length;i++)assert.ok(rideStops[i].km>rideStops[i-1].km)
})
