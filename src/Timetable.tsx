import {useLayoutEffect, useMemo, useRef, useState} from 'react'
import {ArrowLeft, CalendarClock, ChevronDown} from 'lucide-react'
import {masses, type Journey, type Vehicle, type Workout} from './game/engine.ts'
import {day, forecast, forecastLimit, forecastWeeks, type Plan} from './game/timeline.ts'
import {distance, setCount, weight} from './TripRecord.tsx'
import './timetable.css'

type Props={
  history:Workout[]
  trip:Journey
  vehicle:Vehicle
  now:number
  choices:Record<number,'wait'|'detour'>
  detourTimes:Record<number,number>
  date:(at:number)=>string
  focus:boolean
  back:()=>void
}
type Stops=NonNullable<ReturnType<typeof forecast>>['stops']

function difference(before:Stops,after:Stops){
  // A faster start can be absorbed at a later stop. Give the first local
  // change when both routes still have the same arrival in Narvik.
  const changed=(s:Stops[number],i:number)=>s.arrival?.at!==before[i].arrival?.at
  const last=after.length-1
  const i=changed(after[last],last)?last:after.findIndex(changed)
  if(i<0)return 'Station times stay the same.'
  const {name,arrival}=after[i]
  const original=before[i].arrival
  if(!arrival)return 'No estimate for '+name+' on this route.'
  if(!original)return name+' is now within reach.'
  const delta=arrival.at-original.at
  const days=Math.floor(Math.abs(delta)/day)
  const time=days===0?'less than a day':days===1?'1 day':days+' days'
  return name+' '+time+(delta<0?' earlier.':' later.')+(i!==last&&after[last].arrival?' Same finish in Narvik.':'')
}

export default function Timetable({history,trip,vehicle,now,choices,detourTimes,date,focus,back}:Props){
  const [plan,setPlan]=useState<Plan>('current')
  const [expanded,setExpanded]=useState(false)
  const heading=useRef<HTMLHeadingElement>(null)
  useLayoutEffect(()=>{
    if(focus){
      heading.current?.focus({preventScroll:true})
      heading.current?.scrollIntoView({block:'start'})
    }
  },[focus])
  const current=useMemo(()=>forecast(history,trip,vehicle,now,choices,detourTimes),
    [history,trip,vehicle,now,choices,detourTimes])
  const result=useMemo(()=>plan==='current'?current:forecast(history,trip,vehicle,now,choices,detourTimes,plan),
    [current,plan,history,trip,vehicle,now,choices,detourTimes])
  if(!current||!result)return <>
    <h2>Arrival in Narvik</h2>
    <p>Your timetable needs 14 days of history, two workouts in the last 90 days and some recent or saved rolling power.</p>
  </>

  const {span,weeklyKm,weeklyLegs,event,hold,stops,weeks,limited}=result
  const {blocked}=trip
  const waiting=blocked&&choices[blocked.km]==='wait'
  const rows=expanded||stops.length<=3?stops:[stops[0],stops[1],stops[stops.length-1]]
  const saved=rows.some(s=>s.arrival?.workouts===0)
  const reason=hold&&(hold.muscle?setCount(hold.sets!,hold.muscle)+' in 14 days':
    weight(2*masses[vehicle]*hold.climb!)+' of leg power')
  const duration=weeks===0?'Narvik today':weeks===1?'Narvik within a week':'About '+weeks+' weeks to Narvik'
  return <section className="timetable" aria-labelledby="timetable-title">
    <h2 ref={heading} id="timetable-title" tabIndex={-1}><CalendarClock aria-hidden="true"/>Your timetable</h2>
    <p>Estimated arrivals if the last {span} days repeat.</p>
    {blocked&&<div className="schedule-preview">
      <strong>Preview at {blocked.name}</strong>
      <small>Trying a route here won’t change your trip.</small>
      <div role="group" aria-label="Preview route">
        <button aria-pressed={plan==='current'} onClick={()=>setPlan('current')}>{waiting?'Keep waiting':'Your route'}</button>
        {!waiting&&<button aria-pressed={plan==='wait'} onClick={()=>setPlan('wait')}>Wait here</button>}
        <button aria-pressed={plan==='detour'} onClick={()=>setPlan('detour')}>Detour now</button>
      </div>
    </div>}
    <div className="schedule-board">
      <div role="status" aria-atomic="true">
        {hold?<><strong>Held at {hold.name}</strong>
          <span>To pass, you need {reason}. These workouts fall short within the forecast.</span></>:
          <><strong>{weeks!==null?duration:limited?'Forecast limit reached':'No arrival in Narvik'}</strong>
            {blocked&&event&&<span>{event.kind==='cleared'?'Cleared':
              (event.kind==='automatic'?'Automatic ':'')+distance(blocked.detour)+' detour'} on {date(event.at)}.</span>}
            {plan!=='current'&&<span>{difference(current.stops,stops)}</span>}
            {weeks===null&&<span>{limited?'We checked up to '+forecastLimit.toLocaleString('en-US')+' more workouts.':'These workouts fall short over '+forecastWeeks.toLocaleString('en-US')+' weeks.'}</span>}
          </>}
      </div>
      {stops[0].arrival&&<>
        <table role="table" aria-label="Estimated station arrivals">
          <thead role="rowgroup"><tr role="row">
            <th scope="col" role="columnheader">Station</th>
            <th scope="col" role="columnheader">Arrival</th>
            <th scope="col" role="columnheader">Workouts</th>
          </tr></thead>
          <tbody role="rowgroup">{rows.map(({km,name,arrival})=>
            <tr key={km} role="row">
              <th scope="row" role="rowheader">{name}</th>
              <td role="cell">{arrival?date(arrival.at):'—'}</td>
              <td role="cell">{arrival?.workouts??'—'}<span aria-hidden="true"> {arrival?.workouts===1?'workout':'workouts'}</span></td>
            </tr>)}</tbody>
        </table>
        <small>Workouts needed from today.{saved?' Zero means saved distance covers the ride.':''}</small>
        {stops.length>3&&<button className="schedule-expand" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
          {expanded?'Show fewer stations':'Show all '+stops.length+' stations'}<ChevronDown aria-hidden="true"/>
        </button>}
      </>}
    </div>
    <details>
      <summary>How this estimate works</summary>
      <p>You averaged {distance(weeklyKm)} of rolling power and {weight(weeklyLegs)} of leg power per week over the last {span} days.</p>
      <p>We repeat those workouts and rest days in order. Saved distance carries over. Sets expire after 14 days.
        Unanswered stops take a detour after 14 days. Your choices still apply except at the stop you preview.</p>
      <p>We look ahead up to 5,200 weeks or 20,000 more workouts. A dash means no arrival in that time.</p>
    </details>
    <button className="secondary" onClick={back}><ArrowLeft aria-hidden="true"/>Back to train</button>
  </section>
}
