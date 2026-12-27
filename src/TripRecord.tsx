import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, CirclePlay, TicketCheck } from 'lucide-react'
import { workoutDistance } from './game/workoutRide.ts'
import { readiness, type Journey, type Vehicle, type Workout, type WorkoutEffect } from './game/engine.ts'
import { SetDetails } from './SetDetails.tsx'
import './record.css'

const format=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:2})
export const weight=(kg:number)=>kg>=1000?format(kg/1000)+' t':format(kg)+' kg'
export const distance=(km:number)=>km>0 && km<.000005?'<0.01 m':km>0 && km<1?format(km*1000)+' m':format(km)+' km'
export const setCount=(n:number,muscle:string,more=false)=>
  n+(more?' more ':' ')+muscle.replace(/^(arm|leg|shoulder)s$/,'$1')+(n===1?' set':' sets')

// Use kg when rounding tonnes would hide a real shortfall at the pass.
export const fuel=(kg:number)=>kg>0 && kg<.005 ? '<0.01 kg' : kg%10===0 ? weight(kg) : format(kg)+' kg'

export function lastWorkoutSummary(workout:Workout,effect:WorkoutEffect,vehicle:Vehicle,linked:boolean,onDetour:boolean){
  const {earnedKm,releasedKm}=workoutDistance(workout,effect,vehicle)
  const {travelKm,detourKm}=effect
  const details:string[]=[]
  if(effect.clearedInPlace)details.push('Cleared '+effect.clearedInPlace+' in place')
  if(earnedKm>travelKm)details.push(distance(earnedKm)+' earned')
  if(travelKm){
    const onlyDetours=travelKm===detourKm
    details.push(distance(travelKm)+' travelled'+(onlyDetours?' on detours':'')+(!earnedKm?' from savings':''))
    if(earnedKm && releasedKm)details.push(distance(releasedKm)+' from savings')
    if(detourKm){
      if(!onlyDetours)details.push(distance(detourKm)+' on detours')
      if(!onDetour)details.push('Back on the main line')
    }
  }else if(earnedKm)details.push('0 km travelled')

  if(!linked || !travelKm){
    if(workout.legs && workout.legs!==effect.spentKg)details.push(fuel(workout.legs)+' leg power')
    for(const [muscle,count] of Object.entries(workout.sets??{}))if(count)details.push(setCount(count,muscle))
  }
  return details.join(' · ') || 'No eligible working sets'
}

export function departure(trip:Journey,vehicle:Vehicle,workouts:readonly Pick<Workout,'sets'>[]){
  if(trip.km || !trip.workoutCount) return null
  const movement='Weighted non-leg sets turn the wheels.'
  if(trip.legKg && trip.next?.climb){
    const {ready,missingKg}=readiness(trip.next,vehicle,trip.legKg,trip.recentSets)
    const climb=ready ? 'Enough for '+trip.next.name+'.' : trip.next.name+' needs '+fuel(missingKg)+' more.'
    return {title:'Fuel on board',description:fuel(trip.legKg)+' stored. '+climb+' '+movement}
  }
  if(Object.values(trip.recentSets).some(n=>n>0)){
    return {title:'Sets recorded',description:'Muscle checks use matching sets from the last 14 days. '+movement}
  }
  const past=workouts.some(w=>Object.values(w.sets??{}).some(n=>n))
  return {title:'Still at Pilatus',description:past
    ? 'Your sets are outside the 14-day window for muscle checks. '+movement
    : 'No working sets counted toward this trip. '+movement}
}

export function ArrivalTicket({trip,date,ascent}:{trip:Journey,date:(at:number)=>string,ascent:number}){
  if(trip.arrivedAt===null) return null
  const cleared=trip.events.filter(e=>e.kind==='cleared').length
  const detours=trip.events.filter(e=>e.kind==='detour'||e.kind==='automatic').length
  return <section className="arrival-ticket" aria-label="Arrival ticket">
    <h2><TicketCheck aria-hidden="true"/>Pilatus Kulm <ArrowRight aria-hidden="true"/> Narvik</h2>
    <div className="arrival-line">
      <strong>{distance(trip.km+trip.detourTravelKm)}</strong>
      <span>{date(trip.arrivedAt)}</span>
    </div>
    <small>{distance(trip.km)} on the main line · {distance(trip.detourTravelKm)} extra</small>
    <small>{format(ascent)} m climbed</small>
    <dl>
      <div><dt>Workouts</dt><dd>{format(trip.workoutCount)}</dd></div>
      <div><dt>Lifted</dt><dd>{weight(trip.totalKg)}</dd></div>
      <div><dt>Obstacles cleared</dt><dd>{cleared}</dd></div>
      <div><dt>Detours</dt><dd>{detours}</dd></div>
    </dl>
  </section>
}

const pageSize=20
type HistoryProps={workouts:Workout[],effects:WorkoutEffect[],date:(at:number)=>string,vehicle:Vehicle,linked:boolean,openLatest:boolean,watch:(index:number)=>void}

function WorkoutRow({workout:w,effect,vehicle,label,linked,watch}:{
  workout:Workout,effect:WorkoutEffect,vehicle:Vehicle,label:string,linked:boolean,watch:()=>void
}){
  const {earnedKm,releasedKm}=workoutDistance(w,effect,vehicle)
  const inputs=[w.legs && fuel(w.legs)+' leg power',w.other && weight(w.other)+' rolling volume',
    ...Object.entries(w.sets??{}).map(([muscle,n])=>n && setCount(n,muscle))].filter(Boolean)
  const excluded=w.setBreakdown && w.setBreakdown.unmapped+w.setBreakdown.warmups+w.setBreakdown.skipped
  return <li><details>
    <summary>
      <span><b>{label}</b>
        <small>{inputs.join(' · ') || 'No eligible working sets'}
          {!!excluded && ' · '+format(excluded)+' excluded'}
        </small>
      </span>
      <span className="session-distance">{distance(effect.travelKm)}<small>travelled</small></span>
      <ChevronDown aria-hidden="true"/>
    </summary>
    <button className="watch-session" aria-haspopup="dialog" onClick={watch}><CirclePlay/>Watch this workout</button>
    <div className="session-details">
      <dl>
        <div><dt>Rolling power earned</dt><dd>{distance(earnedKm)}</dd></div>
        {releasedKm>0 && <div><dt>Saved distance used</dt><dd>{distance(releasedKm)}</dd></div>}
        {effect.detourKm>0 && <div><dt>Travel on detours</dt><dd>{distance(effect.detourKm)}</dd></div>}
        {effect.clearedInPlace && <div><dt>Cleared in place</dt><dd>{effect.clearedInPlace}</dd></div>}
        {effect.ascent>0 && <div><dt>Climbed</dt><dd>{format(effect.ascent)} m</dd></div>}
        {effect.spentKg>0 && <div><dt>Leg power used</dt><dd>{weight(effect.spentKg)}</dd></div>}
        <div className="session-end"><dt>Route position</dt><dd>{distance(effect.km)}</dd></div>
        <div><dt>Distance saved</dt><dd>{distance(effect.savedKm)}</dd></div>
        <div><dt>Leg tank left</dt><dd>{fuel(effect.legKg)}</dd></div>
      </dl>
      {w.setBreakdown ? <SetDetails sets={w.setBreakdown}/> :
        linked && <small>Sync in My Hevy to see how sets counted.</small>}
    </div>
  </details></li>
}

export function WorkoutHistory({workouts,effects,vehicle,date,linked,openLatest,watch}:HistoryProps){
  const [offset,setOffset]=useState(0)
  const top=useRef<HTMLHeadingElement>(null)
  const rows=useRef<HTMLOListElement>(null)
  useLayoutEffect(()=>{
    if(!openLatest) return
    const latest=rows.current?.querySelector('details')
    if(!latest) return
    latest.open=true
    latest.querySelector('summary')?.focus({preventScroll:true})
    latest.scrollIntoView({block:'start'})
  },[openLatest])
  if(!workouts.length) return null
  const count=workouts.length
  const start=Math.min(offset,Math.floor((count-1)/pageSize)*pageSize)
  const end=Math.min(count,start+pageSize)
  const visible=workouts.slice(count-end,count-start).reverse()
  function go(page:number){
    setOffset(page)
    top.current?.focus({preventScroll:true})
    top.current?.scrollIntoView({block:'start'})
  }
  return <section className="workout-history" aria-labelledby="workout-heading">
    <h2 id="workout-heading" tabIndex={-1} ref={top}>Trip workouts</h2>
    {count>pageSize && <div className="history-pages">
      <button disabled={!start} onClick={()=>go(start-pageSize)}><ChevronLeft/>Newer</button>
      <span role="status">{format(start+1)}–{format(end)} of {format(count)}</span>
      <button disabled={end===count} onClick={()=>go(end)}>Older<ChevronRight/></button>
    </div>}
    <ol ref={rows} reversed start={count-start}>{visible.map((w,i)=>{
      const index=count-start-i-1
      const time=linked?' · '+new Date(w.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''
      return <WorkoutRow key={index+'-'+w.at} workout={w} effect={effects[index]} label={date(w.at)+time} vehicle={vehicle} linked={linked} watch={()=>watch(index)}/>
    })}</ol>
  </section>
}
