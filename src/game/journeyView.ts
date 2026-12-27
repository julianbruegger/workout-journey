import { obstacles, type Journey } from './engine.ts'
import {day} from './timeline.ts'

export type Camp='tent'|'garden'

// Count elapsed days at this signal, starting with day one on arrival.
// A scheduled bypass can keep a replay here too, without an explicit wait.
export function waitingCamp(trip:Journey,choices:Record<number,'wait'|'detour'>,now:number):Camp|undefined{
  if(!trip.blocked||trip.blockedAt===null||choices[trip.blocked.km]!=='wait')return
  const elapsed=now-trip.blockedAt
  if(elapsed>=25*day)return 'garden'
  if(elapsed>=18*day)return 'tent'
}

// A hill is visible at its signal and just over the crest. This is a model
// railway grade, independent of both the geographic relief and the fuel cost.
export function journeyView(trip:Journey){
  const climbs=trip.events.flatMap(event=>{
    if(event.kind!=='cleared')return []
    const hill=obstacles.find(o=>o.km===event.km)
    if(!hill?.climb)return []
    return [{km:hill.km,name:hill.name,metres:hill.climb}]
  })
  const crest=climbs.at(-1)
  // Direct crossings approach a green signal. Only a previous red stop
  // at this climb starts a lift. Never show a gate on the bypass.
  const openClimb=crest&&trip.km-crest.km<30&&!trip.inactive&&!trip.blocked&&!trip.detour
    ? obstacles.find(o=>o.km===crest.km) : undefined
  const climb=trip.blocked?.climb??(crest?crest.metres*Math.max(0,1-(trip.km-crest.km)/30):0)
  const grade=trip.detour||trip.arrived?0:Math.min(.155,climb*.0008)
  const latest=trip.workoutEffects.at(-1)
  const lastHill=latest?.ascent ? climbs.findLast(hill=>hill.km<=latest.km) : undefined
  return {
    travelKm:trip.km+trip.detourTravelKm,
    grade,openClimb,
    totalAscent:climbs.reduce((sum,e)=>sum+e.metres,0),
    ascent:latest?.ascent??0,
    spentKg:latest?.spentKg??0,
    climbName:lastHill && lastHill.metres===latest?.ascent ? lastHill.name : undefined,
  }
}
