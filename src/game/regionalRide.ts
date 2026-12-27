import {obstacles,routeKm} from './engine.ts'
import {finalPass} from './finish.ts'
import {stations} from './stations.ts'

// Scene.tsx and the railway use the same six boundaries. The last pass is
// an extra chapter within the Arctic, so it can be selected independently.
export const regions=[
  {km:0,name:'The Alps'},
  {km:140,name:'Black Forest'},
  {km:650,name:'Northern Germany'},
  {km:1150,name:'Denmark'},
  {km:1530,name:'Sweden'},
  {km:2950,name:'The Arctic'},
]
export const chapters=[...regions,{km:finalPass.km,name:'Arctic finish'}]
export const rideStops=[...stations,obstacles[0],finalPass].sort((a,b)=>a.km-b.km)
export const alpineEnd=obstacles[0].km

// Keep both original crossings at their normal pace, then give the longer
// regions more screen time. A seek always specifies a main-line kilometre.
const keys=[0,alpineEnd,...chapters.slice(1).map(c=>c.km),routeKm]
const times=[0,18,22,36,50,62,96,112,124].map(seconds=>seconds*1000)
export const rideDuration=times.at(-1)!

function interpolate(value:number,input:number[],output:number[]){
  if(value<=0)return 0
  const i=input.findIndex(n=>n>=value)
  if(i<0)return output.at(-1)!
  const t=(value-input[i-1])/(input[i]-input[i-1])
  return output[i-1]+(output[i]-output[i-1])*t
}
export const rideTime=(km:number)=>interpolate(km,keys,times)
export const rideDistance=(ms:number)=>interpolate(ms,times,keys)
export const chapterAt=(km:number)=>chapters.findLastIndex(c=>km>=c.km)
export function rideShot(km:number){
  if(km<alpineEnd)return {index:0,progress:km/alpineEnd}
  if(km<finalPass.km)return {index:1,progress:(km-alpineEnd)/(finalPass.km-alpineEnd)}
  return {index:2,progress:(km-finalPass.km)/(routeKm-finalPass.km)}
}
