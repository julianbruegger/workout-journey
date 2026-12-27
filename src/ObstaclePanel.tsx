import {useId} from 'react'
import {ChevronDown, ChevronLeft, ChevronRight, MapPin, TrainTrack} from 'lucide-react'
import {type Journey, type Obstacle, type Vehicle, obstacles} from './game/engine.ts'
import {obstacleInfo} from './game/obstacleInfo.ts'
import {detourProgress} from './Detour.tsx'
import {distance,fuel,setCount,weight} from './TripRecord.tsx'

export type RouteContext={trip:Journey,vehicle:Vehicle,waiting:boolean}
type StopProps=RouteContext & {inspect:(index:number)=>void}

export function describeStop({trip,vehicle,waiting}:RouteContext,o:Obstacle){
  const info=obstacleInfo(trip,vehicle,o,waiting)
  const {state,ready,requiredKg,haveSets,missingKg,missingSets,aheadKm}=info
  const sets=o.muscle?setCount(o.sets!,o.muscle):''
  const requirement=o.climb
    ? o.climb+' m climb · '+weight(requiredKg)+' of leg power'
    : sets+' in 14 days'
  const remaining=o.climb
    ? fuel(missingKg)+' more leg power'
    : setCount(missingSets,o.muscle!,true)
  const progress=o.climb
    ? fuel(trip.legKg)+' of '+weight(requiredKg)+' in the tank'
    : haveSets+' of '+sets+' in the last 14 days'
  const status={
    passed:'Passed',bypassed:'Bypassed',detour:'Detour',blocked:'Blocked',waiting:'Waiting',
    next:ready?'Next · Ready today':'Next',ahead:ready?'Ready today':'Ahead',
  }[state]
  const summary={
    passed:'You cleared this stop on the main line.',
    bypassed:'You took the '+o.detour+' km detour.',
    detour:detourProgress(trip)?.summary??'',
    blocked:distance(trip.bankedKm)+' saved while you wait.',
    waiting:distance(trip.bankedKm)+' saved. You can still take the detour.',
    next:distance(aheadKm)+' ahead',ahead:distance(aheadKm)+' ahead',
  }[state]
  const travelling=state==='ahead'||state==='next'
  const active=state==='blocked'||state==='waiting'
  return {...info,requirement,remaining,progress,status,summary,travelling,active}
}

export function ObstaclePanel(props:StopProps & {index:number,back:()=>void}){
  const {index,inspect,back,trip}=props
  const obstacle=obstacles[index]
  const info=describeStop(props,obstacle)
  const value=obstacle.climb?trip.legKg:info.haveSets
  const target=obstacle.climb?info.requiredKg:obstacle.sets!
  const showMeter=info.travelling||info.active
  const note=useId()
  return <>
    <div className="map-switch">
      <button aria-label="Previous obstacle" disabled={!index} onClick={()=>inspect(index-1)}><ChevronLeft/></button>
      <div className="obstacle-picker">
        <span aria-hidden="true">{obstacle.name}</span><ChevronDown/>
        <select aria-label="Choose obstacle" aria-describedby={note} value={index} onChange={e=>inspect(Number(e.target.value))}>
          {obstacles.map((o,i)=><option key={o.km} value={i}>{o.name}</option>)}
        </select>
      </div>
      <button aria-label="Next obstacle" disabled={index===obstacles.length-1} onClick={()=>inspect(index+1)}><ChevronRight/></button>
    </div>
    <div className="map-note stop-note">
      <div aria-live="polite" aria-atomic="true">
        <span className="map-help">{obstacle.name}. </span>
        <div id={note}>
          <div className="eyebrow">{distance(obstacle.km)} · {info.status}</div>
          <strong>{info.requirement}</strong>
          <p>{info.summary}</p>
          {showMeter&&<>
            <progress aria-label={obstacle.name+' readiness'} max={target} value={Math.min(target,value)} aria-valuetext={info.progress}/>
            <small aria-hidden="true">{info.progress}</small>
            <p>{info.ready?'Enough today':info.remaining} · {obstacle.detour} km detour</p>
          </>}
        </div>
      </div>
      {(info.active||info.state==='detour')&&<button className="primary" onClick={back}><TrainTrack/>Back to train</button>}
    </div>
  </>
}

export function ObstacleList(props:StopProps){
  return <>
    <h2>Obstacles along the line</h2>
    <p>These 16 stops use approximate distances and climbs. Some hazards are fictional. Readiness uses your current tank and the last 14 days of working sets.</p>
    <ol className="obstacle-list">{obstacles.map((o,index)=>{
      const info=describeStop(props,o)
      return <li key={o.km} id={'obstacle-'+o.km}>
        <b>{distance(o.km)}</b>
        <div>
          <button onClick={()=>props.inspect(index)} aria-label={'Show '+o.name+' on the map'}><MapPin/>{o.name}</button>
          <small>{info.travelling||info.active
            ? (info.travelling?distance(info.aheadKm)+' ahead · ':'')+info.progress+' · '+o.detour+' km detour'
            : info.state==='detour'?info.summary:info.requirement}</small>
        </div>
        <em>{info.status}</em>
      </li>
    })}</ol>
  </>
}
