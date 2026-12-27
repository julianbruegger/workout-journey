import type {Journey, Workout} from './engine.ts'

// A recap key is scoped to one signed-in session. Only compare complete
// snapshots of that same session, in the engine's chronological order.
type Entry = Workout & {recapKey?:string}
type Change = {index:number,kind:'new'|'updated'}
export type WorkoutChanges = {items:Change[],removed:number}

function sameCounts(a?:Record<string,number|undefined>,b?:Record<string,number|undefined>){
  if(a===b)return true
  if(!a||!b)return false
  return Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(key=>a[key]===b[key])
}

function sameSummary(a:Workout,b:Workout){
  return a.at===b.at&&a.legs===b.legs&&a.other===b.other&&
    sameCounts(a.sets,b.sets)&&sameCounts(a.setBreakdown,b.setBreakdown)
}

export function workoutChanges(before:Entry[],after:Entry[]):WorkoutChanges|null{
  if(before===after)return null
  const items:Change[]=[]
  // Older servers omit keys. Only a matching prefix can support a recap
  // there. Don't guess identities from timestamps or changing set totals.
  if(before.some(w=>!w.recapKey)||after.some(w=>!w.recapKey)){
    if(!before.every((w,i)=>after[i]&&sameSummary(w,after[i])))return null
    for(let i=before.length;i<after.length;i++)items.push({index:i,kind:'new'})
    return items.length ? {items,removed:0} : null
  }
  const previous=new Map(before.map(w=>[w.recapKey,w]))
  for(const [index,w] of after.entries()){
    const old=previous.get(w.recapKey)
    if(!old)items.push({index,kind:'new'})
    else if(!sameSummary(old,w))items.push({index,kind:'updated'})
    previous.delete(w.recapKey)
  }
  return items.length||previous.size ? {items,removed:previous.size} : null
}

// Sum only the effects attributed to additions. A correction can change the
// entire route, and a deadline can move the train outside any workout.
export function recapTotals(changes:WorkoutChanges,trip:Journey){
  let added=0,travelKm=0,detourKm=0,ascent=0,afterArrival=0
  for(const item of changes.items){
    if(item.kind!=='new')continue
    added++
    const effect=trip.workoutEffects[item.index]
    if(!effect){
      if(trip.arrived)afterArrival++
      continue
    }
    travelKm+=effect.travelKm
    detourKm+=effect.detourKm
    ascent+=effect.ascent
  }
  return {added,updated:changes.items.length-added,travelKm,detourKm,ascent,afterArrival}
}
