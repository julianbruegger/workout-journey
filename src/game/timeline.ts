import {rollingKgPerKm, simulate, type Workout, type Journey, type Vehicle} from './engine.ts'
import {stations} from './stations.ts'

export const day = 86400000

// A fictional year of lifting. First stop is always Hauenstein on the rail bike.
// A week off after the first month demonstrates the inactivity rule.
export const tour: Workout[] = Array.from({length: 82}, (_, i) => ({
  at: (i * 4 + (i >= 7 ? 9 : 0)) * day,
  other: i === 0 ? 42000 : i === 1 ? 0 : 33000 + (i % 4) * 2000,
  legs: i === 0 ? 0 : i === 1 ? 48000 : 9200,
  sets: { back: 2, chest: 5, core: 4, arms: 5, shoulders: 4 },
}))

export const forecastWeeks=5200
export const forecastLimit=20000
export type Plan='current'|'wait'|'detour'

// As in the trip log, use chronological, deduplicated workouts. A partial
// replay supplies only its visible prefix. Never repeat a future workout.
export function pace(history:Workout[],trip:Journey,vehicle:Vehicle,now:number){
  if(trip.arrived||trip.workoutCount<2)return null
  const span=Math.min(90,Math.floor((now-history[0].at)/day)+1)
  if(span<14)return null
  const recent=history.filter(w=>w.at>now-span*day&&w.at<=now)
  if(recent.length<2)return null
  const rolling=recent.reduce((sum,w)=>sum+w.other,0)
  if(!rolling&&!trip.bankedKm)return null
  const weeklyKm=rolling/rollingKgPerKm(vehicle)*7/span
  const weeklyLegs=recent.reduce((sum,w)=>sum+w.legs,0)*7/span
  return {span,weeklyKm,weeklyLegs,recent}
}

export function forecast(history:Workout[],trip:Journey,vehicle:Vehicle,now:number,
  choices:Record<number,'wait'|'detour'>={},detourTimes:Record<number,number>={},plan:Plan='current'){
  const base=pace(history,trip,vehicle,now)
  if(!base)return null
  const {span,recent,weeklyKm,weeklyLegs}=base
  const stop=trip.blocked
  if(stop&&plan!=='current'){
    choices={...choices,[stop.km]:plan}
    if(plan==='detour')detourTimes={...detourTimes,[stop.km]:now}
  }

  const timeline=history.slice(0,trip.workoutCount)
  const start=timeline.length
  const limit=now+forecastWeeks*7*day
  let through=limit
  // Preserve the gaps around the cycle boundary and the order of any ties.
  // Reusing a Hevy ID would replace the original when the engine deduplicates.
  outer:for(let shift=span*day; ;shift+=span*day){
    for(const w of recent){
      const at=w.at+shift
      if(at>limit)break outer
      if(timeline.length-start>=forecastLimit){
        // Stop before the first incomplete timestamp, including any ties.
        through=at-1
        break outer
      }
      timeline.push({at,legs:w.legs,other:w.other,sets:w.sets})
    }
  }
  const future=simulate(timeline,choices,vehicle,through,detourTimes)
  let i=0
  const stops=stations.filter(s=>s.km>trip.km).map(({km,name})=>{
    while(i<future.crossings.length&&future.crossings[i].km<km)i++
    const crossing=future.crossings[i]
    const arrival=crossing?{at:crossing.at,workouts:Math.max(0,crossing.workoutCount-start)}:null
    return {name,km,arrival}
  })
  const event=stop&&future.events.find(e=>e.km===stop.km)
  const weeks=future.arrivedAt===null?null:Math.ceil((future.arrivedAt-now)/(7*day))
  const hold=future.blocked&&choices[future.blocked.km]==='wait'?future.blocked:null
  return {span,weeklyKm,weeklyLegs,stops,weeks,hold,event,limited:through<limit&&!future.arrived}
}
