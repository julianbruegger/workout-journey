import type {Vehicle} from '../game/engine.ts'

// Give longer trains room to pass the signal. This is model space, never
// progress in the game. Reloading a saved position uses the same offset.
const crossing={'rail-bike':13.2,handcar:13.2,tram:19.6,freight:30}
export function pastGate(vehicle:Vehicle,km:number){
  return crossing[vehicle]*Math.sqrt(Math.max(0,km)/5)
}

// Both views share a lift, a green beat, then the wheel movement. A film
// supplies the length of its shot. The main scene follows the replay speed.
export function departureTiming(length:number,opening:boolean,speed:number,transitionMs?:number){
  const openingMs=opening?Math.min(450/speed,(transitionMs??Infinity)*.4):0
  const duration=transitionMs??openingMs+(length?Math.min(1100,500+length*57):120)/speed
  return {openingMs,duration}
}

export function departureFrame(elapsed:number,duration:number,openingMs:number){
  const smooth=(x:number)=>{
    const t=Math.min(1,Math.max(0,x))
    return t*t*(3-2*t)
  }
  const lift=openingMs?smooth(elapsed/(openingMs*.8)):1
  const motion=duration?smooth((elapsed-openingMs)/(duration-openingMs)):1
  return {lift,motion}
}
