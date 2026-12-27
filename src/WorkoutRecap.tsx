import {useState} from 'react'
import {ChevronLeft,ChevronRight,CirclePlay,X} from 'lucide-react'
import {type Journey,type Vehicle,type Workout} from './game/engine.ts'
import {recapTotals,type WorkoutChanges} from './game/workoutRecap.ts'
import {workoutRide} from './game/workoutRide.ts'
import {distance,fuel,lastWorkoutSummary,weight} from './TripRecord.tsx'
import './workout-recap.css'

type Props={
  changes:WorkoutChanges,workouts:Workout[],trip:Journey,vehicle:Vehicle
  choices:Record<number,'wait'|'detour'>,detourTimes:Record<number,number>
  watch:(index:number)=>void,dismiss:()=>void,stats:()=>void
}

const number=(n:number)=>n.toLocaleString('en-US')
const sessions=(n:number,label:string)=>number(n)+' '+label+(n===1?' workout':' workouts')

function result({workouts,trip,choices,vehicle,detourTimes}:Props,index:number){
  const w=workouts[index]
  const counted=Object.values(w.sets??{}).reduce<number>((sum,n)=>sum+(n??0),0)
  const sets=counted?number(counted)+(counted===1?' set':' sets')+' counted':''
  if(index>=trip.workoutCount){
    return {
      title:trip.arrived?'After arrival in Narvik':'Ahead of the journey clock',
      detail:[weight(w.legs+w.other)+' lifted',sets,'Included in Stats only'].filter(Boolean).join(' · '),
    }
  }
  // Only reconstruct the selected ride. This isolates its own clearances,
  // including a gate that opened during one of two simultaneous workouts.
  const ride=workoutRide(workouts,index,choices,vehicle,detourTimes)!
  const {after,effect}=ride
  const cleared=ride.events.filter(event=>event.kind==='cleared')
  const title=after.arrived?'Arrived in Narvik'
    :effect.clearedInPlace?'Signal opened at '+distance(after.km)
    :cleared.length>1?'Cleared '+cleared.length+' obstacles'
    :cleared[0]?.message??(after.blocked?'Held at '+after.blocked.name
      :after.detour?'Detour around '+after.detour.name
      :!effect.travelKm?'No rolling power added'
      :'Reached '+distance(after.km))
  const facts=[lastWorkoutSummary(w,effect,vehicle,true,!!after.detour)]
  if(effect.ascent)facts.push(number(effect.ascent)+' m climbed',fuel(effect.spentKg)+' leg power used')
  if(effect.savedKm>0)facts.push(distance(effect.savedKm)+' saved')
  if(w.legs&&effect.legKg>0)facts.push(fuel(effect.legKg)+' in the tank')
  if(effect.travelKm&&sets)facts.push(sets)
  if(!effect.travelKm&&!effect.clearedInPlace&&!w.other)facts.push('Weighted non-leg sets turn the wheels.')
  return {title,detail:facts.join(' · ')}
}

export default function WorkoutRecap(props:Props){
  const {changes,trip,workouts,dismiss,stats,watch}=props
  const [offset,setOffset]=useState(0)
  const {items,removed}=changes
  const {added,updated,travelKm,detourKm,ascent,afterArrival}=recapTotals(changes,trip)
  const title=[added&&sessions(added,'new'),updated&&sessions(updated,'updated'),
    removed&&number(removed)+(removed===1?' workout removed':' workouts removed')].filter(Boolean).join(' · ')
  const summary=[distance(travelKm)+' travelled',detourKm&&distance(detourKm)+' on detours',
    ascent&&number(ascent)+' m climbed',afterArrival&&number(afterArrival)+' after arrival'].filter(Boolean).join(' · ')
  const position=Math.min(offset,items.length-1)
  const item=items[items.length-1-position]
  const index=item?.index
  const date=item&&new Date(workouts[index].at).toLocaleString('en-GB',{
    day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',
  })
  const {title:outcome,detail}=item ? result(props,index)
    : {title:'Journey recalculated',detail:'Your train is at '+distance(trip.km)+'.'}
  return <section className="workout-recap" aria-label="Workout recap">
    <div id="last-ride" aria-live="polite" aria-atomic="true">
      <div className="recap-title">{title}</div>
      {added>1&&<small>{updated>0&&'New workouts · '}{summary}</small>}
      {item&&<small>{added>0&&updated>0&&(item.kind==='new'?'New · ':'Updated · ')}Workout {number(index+1)} · {date}</small>}
      <strong>{outcome}</strong>
      <small>{detail}</small>
    </div>
    <button className="recap-close" aria-label="Dismiss workout recap" onClick={dismiss}><X/></button>
    {item&&<div className="recap-actions">
      {index<trip.workoutCount ?
        <button onClick={()=>watch(index)} aria-haspopup="dialog"><CirclePlay/>
          {index===trip.workoutCount-1?(trip.arrived?'Watch final workout':'Watch last workout'):'Watch this workout'}
        </button> : <button onClick={stats}>View Stats</button>}
      {items.length>1&&<div>
        <button aria-label="Older workout" aria-disabled={position===items.length-1} onClick={()=>position<items.length-1&&setOffset(position+1)}><ChevronLeft/></button>
        <b>{items.length-position} / {items.length}</b>
        <button aria-label="Newer workout" aria-disabled={!position} onClick={()=>position>0&&setOffset(position-1)}><ChevronRight/></button>
      </div>}
    </div>}
  </section>
}
