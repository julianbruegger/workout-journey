import {masses,routeKm,type Journey,type Vehicle,type Workout} from './engine.ts'

export type Clip = {index:number,title:string}

// Choose only from the simulated prefix. A deadline between workouts can spend
// savings or finish the trip, so distance differences between rows are unsafe.
export function tripHighlights(trip:Journey,workouts:Workout[],vehicle:Vehicle):Clip[]{
  const effects=trip.workoutEffects
  if(effects.length<2)return []
  const clips:Clip[]=[]
  function include(index:number,title:string){
    if(index<0||clips.length===4||clips.some(clip=>clip.index===index))return
    clips.push({index,title})
  }
  let climb=-1,ride=-1,bypass=-1,release=-1,refill=-1
  let savings=0
  for(const [i,e] of effects.entries()){
    if(e.ascent>(effects[climb]?.ascent??0))climb=i
    if(e.travelKm>(effects[ride]?.travelKm??0))ride=i
    if(e.detourKm>(effects[bypass]?.detourKm??0))bypass=i
    if(workouts[i].legs>(workouts[refill]?.legs??0))refill=i
    const spent=e.travelKm-workouts[i].other/(4*masses[vehicle])
    // The rolling distance and travel can reach the same value by different
    // arithmetic paths. Ignore sub-micrometre noise.
    if(spent>savings+1e-9){
      savings=spent
      release=i
    }
  }

  // Keep real records even when the same ride wins twice. Never promote
  // a runner-up just to fill a slot. Earlier workouts win exact ties.
  if(effects.at(-1)!.km===routeKm)include(effects.length-1,'Last stop')
  include(climb,'Biggest climb')
  include(ride,'Longest ride')
  include(release,'Savings at work')
  include(bypass,'Most detour travel')
  include(effects.findIndex(e=>e.travelKm>0),'First departure')
  include(refill,'Biggest refill')
  include(effects.findLastIndex(e=>e.travelKm>0),'Latest ride')
  return clips.length>1?clips.sort((a,b)=>a.index-b.index):[]
}
