import {simulate, type Journey, type Vehicle, type Workout} from './engine.ts'
import {stations} from './stations.ts'

export const muscles=['legs','back','chest','core','arms','shoulders','other'] as const
export type Exercise = {muscle:typeof muscles[number],kg:string,reps:string,sets:string}
export type TrialWorkout = Pick<Workout,'legs'|'other'> & {sets: Record<string,number>}

// A repeated ride has its own time and no provider ID. Reusing the
// original ID would replace that workout when the engine deduplicates it.
export function repeatWorkout({legs,other,sets}:Workout):TrialWorkout{
  const totals:Record<string,number>={}
  for(const [muscle,n] of Object.entries(sets??{}))if(n)totals[muscle]=n
  return {legs,other,sets:totals}
}

export function previewWorkout(history:Workout[],trip:Journey,vehicle:Vehicle,
  choices:Record<number,'wait'|'detour'>,detourTimes:Record<number,number>,at:number,workout:TrialWorkout){
  // Timed detours and expiring sets take effect before a workout at the
  // same instant. Keep their effects out of the credit for the new session.
  const before=simulate(history,choices,vehicle,at,detourTimes)
  const meantime=before.events.slice(trip.events.length)
  const savedTravel=before.km-trip.km+(before.detourTravelKm-trip.detourTravelKm)
  const expired:Record<string,number>={}
  for(const muscle of new Set([trip.next?.muscle,before.next?.muscle])){
    if(!muscle)continue
    const count=(trip.recentSets[muscle]??0)-(before.recentSets[muscle]??0)
    if(count>0)expired[muscle]=count
  }
  const after=before.arrived?null:simulate([...history,{...workout,at}],choices,vehicle,at,detourTimes)
  const cards=after?stations.filter(s=>s.km>before.km&&s.km<=after.km):[]
  return {before,after,meantime,savedTravel,expired,cards}
}

// Keep the unfinished form separate from valid workout summaries. Accumulate
// hundredths of a kilogram so decimal weights at a climb boundary stay exact.
export function combineExercises(rows:Exercise[]): TrialWorkout | null {
  if(!rows.length) return null
  const sets:Record<string,number>={}
  let legs=0, other=0
  for(const row of rows){
    const kg=Number(row.kg), reps=Number(row.reps), count=Number(row.sets)
    if(!muscles.includes(row.muscle) || !row.kg.trim() || !Number.isFinite(kg) || kg<0 || kg>1000 ||
      Math.round(kg*100)/100!==kg || !Number.isInteger(reps) || reps<1 || reps>500 ||
      !Number.isInteger(count) || count<1 || count>100) return null
    const volume=Math.round(kg*100)*reps*count
    if(row.muscle==='legs') legs+=volume
    else other+=volume
    sets[row.muscle]=(sets[row.muscle]??0)+count
  }
  return {legs:legs/100,other:other/100,sets}
}
