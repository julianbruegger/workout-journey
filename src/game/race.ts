import {addKg,rollingKgPerKm,routeKm,type Vehicle,type Workout} from './engine.ts'
import {tour} from './timeline.ts'
import {stations} from './stations.ts'

export type RaceSource={name:string,kg:number,startsTour?:boolean,workoutCount?:number,sample?:true}

export function raceSamples():RaceSource[]{
  return [{name:'Sample workout · 42 t',kg:tour[0].other,startsTour:true,sample:true},{name:'Sample workout · 2.4 t',kg:2400,sample:true}]
}

// Freeze only the quantities the round needs. No IDs, dates or decisions.
export function raceSources(workouts:readonly Workout[],live:boolean):RaceSource[]{
  const source=live?'Hevy':'demo'
  let last=0,best=0,total=0
  for(const {other} of workouts){
    if(other>0 && Number.isFinite(other)){
      last=other
      best=Math.max(best,other)
      total=addKg(total,other)
    }
  }
  const sources:RaceSource[]=[]
  if(last) sources.push({name:'Latest rolling workout · '+source,kg:last})
  if(best>last) sources.push({name:'Most rolling power · '+source,kg:best})
  if(last && workouts.length>1){
    sources.push({name:'All workouts · '+source,kg:total,workoutCount:workouts.length})
  }
  sources.push(...raceSamples())
  if(!last || workouts.length<2){
    sources.push({name:'Full tour · '+tour.length+' workouts',kg:tour.reduce((sum,w)=>addKg(sum,w.other),0),workoutCount:tour.length,sample:true})
  }
  return sources
}

// Flat track isolates the game's rolling power from savings and climb costs.
export function flatKm(kg:number,vehicle:Vehicle){
  return kg/rollingKgPerKm(vehicle)
}

const format=new Intl.NumberFormat('en-US',{maximumSignificantDigits:4})
export function raceDistance(km:number){
  if(km===0)return '0 m'
  if(km>=1)return format.format(km)+' km'
  if(km>=.001)return format.format(km*1000)+' m'
  if(km>=.00001)return format.format(km*1e5)+' cm'
  if(km>=.000001)return format.format(km*1e6)+' mm'
  return format.format(km*1e9)+' µm'
}

// Compare against the first stop before rounding either distance for display.
export function firstStop(kg:number){
  const [start,stop]=stations
  const target=stop.km*rollingKgPerKm('freight')
  const gap=addKg(target,-kg)
  const distance=raceDistance(flatKm(Math.abs(gap),'freight'))
  const verdict=gap===0 ? stop.name+' reached' : distance+(gap>0?' to ':' past ')+stop.name
  const joke=gap<=0 ? 'Berta has called off the search party.'
    : kg>=target/2 ? 'The cow is saving you a seat at the station café.'
    : flatKm(kg,'rail-bike')>routeKm ? 'The bike passed Narvik. The cow passed the train.'
    : flatKm(kg,'freight')>=.1 ? 'Berta went ahead to warn the buffet.'
    : 'The conductor walked back for the other glove.'
  const roundsToStation=gap!==0 && raceDistance(flatKm(kg,'freight'))===raceDistance(stop.km)
  return {start,stop,fraction:Math.min(1,kg/target),verdict,joke,roundsToStation}
}

export function freightRound(kg:number){
  const km=flatKm(kg,'freight')
  // Vary the order and scale of the decoys so the shortest answer isn't a tell.
  const tram=flatKm(kg,'tram')
  const variants=[[km/10,km,tram],[km,tram,flatKm(kg,'handcar')],[km/100,km/5,km]]
  const options=variants[(Math.floor(kg/1000)+Math.floor(kg%100))%variants.length]
  const answers=options.map(raceDistance)
  const correct=options.indexOf(km)
  const joke=km<.0001 ? 'The wheels moved. The paint disagrees.'
    : km<.002 ? 'The cow overtook you. Twice.'
    : km<.01 ? 'Your gym bag is still in sight.'
    : km<.05 ? 'Still connected to the station Wi-Fi.'
    : km<.2 ? 'The driver walked back for a coffee.'
    : km<1 ? 'The stationmaster finally stopped waving.'
    : 'The cow has requested a transfer to the dining car.'
  return {answers,correct,joke}
}
