import {obstacles,readiness,routeKm,type Journey,type Vehicle} from './engine.ts'

export const finalPass=obstacles.at(-1)!
export const finalKm=routeKm-finalPass.km
type Stretch={from:number,to:number,at:number,workout:number|null}

export function finishStory(trip:Journey,vehicle:Vehicle){
  if(trip.arrivedAt===null)return
  const event=trip.events.find(e=>e.km===finalPass.km)
  if(!event||event.kind==='arrival')return
  const rides:Stretch[]=[]
  const effects=trip.workoutEffects
  let i=0,from=0
  for(const crossing of trip.crossings){
    if(crossing.km<=finalPass.km)continue
    // Beyond the last obstacle each main-line move ends at a unique km.
    // Match that endpoint, not the timestamp. A deadline may spend savings
    // before a session at the same instant, or after the last workout.
    while(i<effects.length&&effects[i].km<crossing.km)i++
    const effect=effects[i]
    const workout=effect?.km===crossing.km&&effect.travelKm>effect.detourKm?i+1:null
    const to=crossing.km-finalPass.km
    rides.push({from,to,at:crossing.at,workout})
    from=to
  }
  if(from!==finalKm)return
  const crossing=event.kind==='cleared'
    ?{kind:event.kind,legKg:readiness(finalPass,vehicle,0,{}).requiredKg}
    :{kind:event.kind,detourKm:finalPass.detour}
  return {
    rides,vehicle,crossing,arrivedAt:trip.arrivedAt,
    travelled:trip.km+trip.detourTravelKm,
  }
}

export type Finish=NonNullable<ReturnType<typeof finishStory>>

// A boundary starts the next ride. Allow for rounding when a jump to a
// fractional km is converted to playback time and back.
export function rideAt(rides:Finish['rides'],distance:number){
  let lo=0,hi=rides.length-1
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(rides[mid].to<=distance+2*Number.EPSILON*finalKm)lo=mid+1
    else hi=mid
  }
  return lo
}
