import {addKg,rollingKgPerKm,type Workout} from './engine.ts'
import {flatKm,raceDistance,type RaceSource} from './race.ts'

export const lunchKm=.005
export const lunchKg=lunchKm*rollingKgPerKm('freight')

function outcome(delta:number){
  return delta>0?'train':delta<0?'cow':'tie'
}

// Both racers cover their respective ranges in the same fictional
// interval. Freeze both at the first nose across the line.
export function lunchRace(kg:number){
  const delta=addKg(kg,-lunchKg)
  const winner=outcome(delta)
  const leader=winner==='train'?kg:lunchKg
  const train=winner==='cow'?kg/leader:1
  const cow=winner==='train'?lunchKg/leader:1
  const margin=lunchKm*(Math.abs(delta)/leader)
  const title=winner==='train'?'Train wins':winner==='cow'?'Berta wins':'Dead heat!'
  const distance=raceDistance(flatKm(kg,'freight'))
  const range=winner!=='tie' && distance===raceDistance(lunchKm)?'≈'+distance:distance
  const joke=winner==='tie'?'Lunch for two. Hope you like hay.'
    :winner==='train'?cow<.25?'Berta wants a rematch. After lunch.':'Berta has requested a faster bell.'
    :train<.5?'Berta finished lunch before you got there.':'Berta gets the window seat. You get to pull it.'
  return {cow,train,winner,title,margin,joke,range} as const
}

export function finishDistance(fraction:number){
  // Keep a photo finish distinguishable when a displayed distance rounds up.
  const label=raceDistance(fraction*lunchKm)
  return fraction<1 && label===raceDistance(lunchKm)?'≈'+label:label
}

// Count each rolling workout once. No dates, names, route choices or IDs are
// required. Keep the last few loads so riders can race them individually.
export function lunchRecord(workouts:readonly Workout[],live:boolean){
  const totals={train:0,tie:0,cow:0}
  const recent:number[]=[]
  for(const {other} of workouts){
    if(!(other>0 && Number.isFinite(other)))continue
    totals[outcome(addKg(other,-lunchKg))]++
    if(recent.length===5)recent.shift()
    recent.push(other)
  }
  return {totals,recent:recent.reverse(),source:live?'Hevy':'demo'}
}

export type LunchRecord=ReturnType<typeof lunchRecord>

export function lunchSources(sources:readonly RaceSource[],record?:LunchRecord):RaceSource[]{
  const singles=sources.filter(r=>!r.workoutCount)
  const earlier=record?.recent.slice(1).map((kg,i)=>({
    name:(i===0?'Previous rolling workout':(i+1)+' rolling workouts ago')+' · '+record.source,kg,
  }))??[]
  singles.splice(1,0,...earlier)
  return [...singles,{name:'Sample workout · 8 t',kg:lunchKg,sample:true}]
}
