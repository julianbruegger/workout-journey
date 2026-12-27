import {obstacles,simulate,type Journey,type Vehicle,type Workout} from './engine.ts'
import {dayNumber} from './stats.ts'
import {day} from './timeline.ts'
import {workoutDistance} from './workoutRide.ts'

export type JournalSource={
  workouts:Workout[],trip:Journey,live:boolean,now:number,vehicle:Vehicle,
  choices:Record<number,'wait'|'detour'>,detourTimes:Record<number,number>
}
type Week={start:number,end:number}

function midnight(date:number,live:boolean){
  if(!live)return date*day
  const d=new Date(date*day)
  return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()).getTime()
}

// Keep weeks with a workout or route event, even if a timed departure is
// their only story. Linked weeks start Monday. Demo weeks start on Day 1.
export function journalWeeks({workouts,trip,live,now}:JournalSource){
  const starts=new Set<number>()
  function include(at:number){
    const date=dayNumber(at,live)
    // The epoch was a Thursday.
    const weekday=live?((date+3)%7+7)%7:date%7
    starts.add(date-weekday)
  }
  for(let i=0;i<trip.workoutCount;i++)include(workouts[i].at)
  for(const event of trip.events)include(event.at)
  return [...starts].sort((a,b)=>b-a).map(first=>({
    start:midnight(first,live),
    end:Math.min(midnight(first+7,live)-1,trip.arrivedAt??now),
  }))
}

export function journalEntry({workouts,choices,vehicle,detourTimes}:JournalSource,{start,end}:Week){
  const before=simulate(workouts,choices,vehicle,start-1,detourTimes)
  const after=simulate(workouts,choices,vehicle,end,detourTimes)
  const detourKm=after.detourTravelKm-before.detourTravelKm
  const travelKm=after.km-before.km+detourKm
  const events=after.events.slice(before.events.length)
  let earnedKm=0,releasedKm=0,workoutKm=0,sets=0
  for(let i=before.workoutCount;i<after.workoutCount;i++){
    const w=workouts[i]
    const effect=after.workoutEffects[i]
    const power=workoutDistance(w,effect,vehicle)
    earnedKm+=power.earnedKm
    releasedKm+=power.releasedKm
    workoutKm+=effect.travelKm
    for(const n of Object.values(w.sets??{}))sets+=n??0
  }
  // An automatic or dated bypass can release the bank between workouts.
  // Its travel belongs to the week even when no session happened then.
  if(travelKm-workoutKm>1e-9)releasedKm+=travelKm-workoutKm
  const ascent=events.reduce((sum,event)=>event.kind==='cleared'
    ?sum+(obstacles.find(o=>o.km===event.km)?.climb??0):sum,0)
  return {
    startKm:before.km,after,events,ascent,sets,detourKm,travelKm,earnedKm,releasedKm,
    count:after.workoutCount-before.workoutCount,volume:after.totalKg-before.totalKg,
  }
}
