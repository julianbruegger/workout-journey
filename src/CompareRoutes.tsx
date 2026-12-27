import {useCallback,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Check,GitFork,Route,Signpost,X} from 'lucide-react'
import {obstacles,readiness,type Journey,type Vehicle,type Workout} from './game/engine.ts'
import {day} from './game/timeline.ts'
import {bestSwitch,compareProgress,routeComparison,type RouteComparison} from './game/routeComparison.ts'
import {journeyView} from './game/journeyView.ts'
import {stations} from './game/stations.ts'
import Miniature from './Miniature.tsx'
import {distance,fuel,setCount} from './TripRecord.tsx'
import './compare-routes.css'

type Source={
  trip:Journey,workouts:Workout[],choices:Record<number,'wait'|'detour'>,detourTimes:Record<number,number>,
  vehicle:Vehicle,vehicleName:string,now:number,date:(at:number)=>string,illustrated:boolean,riding:boolean
}
const labels={pending:'Stopped',automatic:'Auto detour',wait:'Wait',detour:'Detour'}

function difference({actual,alternate,other}:RouteComparison){
  const real=other==='wait'?'The detour':'Waiting'
  const alternative=other==='wait'?'Waiting':'The detour'
  if(actual.arrived && alternate.arrived){
    const saved=actual.workoutCount-alternate.workoutCount
    if(saved)return (saved>0?alternative:real)+' saves '+Math.abs(saved)+' workout'+(Math.abs(saved)===1?'':'s')
    if(actual.arrivedAt!==null && alternate.arrivedAt!==null && actual.arrivedAt!==alternate.arrivedAt)
      return (alternate.arrivedAt<actual.arrivedAt?alternative:real)+' arrives first'
    return 'Same arrival in Narvik'
  }
  const lead=compareProgress(actual,alternate)
  if(!lead)return 'Level at '+distance(actual.km)
  return (lead>0?real:alternative)+' leads by '+distance(Math.abs(actual.km-alternate.km))
}

function position(trip:Journey,vehicle:Vehicle,date:Source['date']){
  if(trip.arrivedAt!==null)return 'Reached Narvik on '+date(trip.arrivedAt)+'.'
  if(trip.detour)return trip.detour.name+' detour · '+distance(trip.detourKm)+' left to rejoin.'
  if(trip.blocked){
    const {missingKg,missingSets}=readiness(trip.blocked,vehicle,trip.legKg,trip.recentSets)
    const cost=missingKg?fuel(missingKg)+' more leg power':setCount(missingSets,trip.blocked.muscle!,true)+' in 14 days'
    return trip.blocked.name+' needs '+cost+'.'
  }
  const next=stations.find(s=>s.km>trip.km)!
  return next.name+' is '+distance(next.km-trip.km)+' ahead.'
}

function Tracks({source,close}:{source:Source,close:()=>void}){
  const {trip,workouts,choices,vehicle,vehicleName,detourTimes,now,date}=source
  const modal=useRef<HTMLDialogElement>(null)
  const [flat,setFlat]=useState(source.illustrated)
  const [rear,setRear]=useState(source.riding)
  const [km,setKm]=useState(trip.stops.at(-1)!.km)
  const [whatIf,setWhatIf]=useState(true)
  const compare=useCallback((stopKm:number)=>routeComparison(workouts,choices,vehicle,now,detourTimes,trip,stopKm)!,
    [workouts,choices,vehicle,now,detourTimes,trip])
  const comparison=useMemo(()=>compare(km),[compare,km])
  const scan=useRef<AbortController | null>(null)
  const [result,setResult]=useState<'checking'|'none'|number>()
  useLayoutEffect(()=>()=>scan.current?.abort(),[])
  async function checkStops(){
    if(scan.current || result==='none' || (result===km&&whatIf))return
    if(typeof result==='number'){
      setKm(result)
      setWhatIf(true)
      return
    }
    const controller=new AbortController()
    scan.current=controller
    setResult('checking')
    const best=await bestSwitch(trip,stopKm=>stopKm===km?comparison:compare(stopKm),controller.signal)
    if(controller.signal.aborted)return
    scan.current=null
    setResult(best??'none')
    if(best!==null){
      setKm(best)
      setWhatIf(true)
    }
  }
  const {action,other,alternate,stop}=comparison
  const shown=whatIf?alternate:trip
  const daysEarlier=trip.arrivedAt!==null && alternate.arrivedAt!==null
    ? (trip.arrivedAt-alternate.arrivedAt)/day : 0
  const bestLabel=Number.isInteger(daysEarlier) && daysEarlier>0
    ? daysEarlier+(daysEarlier===1?' day':' days')+' earlier' : 'Best switch'
  function trackLabel(route:Journey){
    if(route.arrivedAt===null || trip.arrivedAt===null || alternate.arrivedAt===null)return distance(route.km)
    if(date(trip.arrivedAt)!==date(alternate.arrivedAt))return date(route.arrivedAt)
    if(trip.workoutCount!==alternate.workoutCount)return 'Workout '+route.workoutCount
    return date(route.arrivedAt)
  }
  const count=trip.stops.length
  const showingBest=result===km && whatIf
  const checkLabel=result===undefined?'Check all '+count+' stops'
    : result==='checking'?'Checking '+count+' stops…'
    : result==='none'?(trip.arrived?'No switch gets you there sooner':'No switch gets you farther')
    : showingBest?count+' stops checked · '+bestLabel:'Show best switch'
  const {travelKm,grade,openClimb}=journeyView(shown)
  const event=shown.events.find(e=>e.km===km)
  const story=event?.kind==='cleared'
    ? (stop.climb?'Climbed '+stop.climb+' m':'Passed the '+stop.muscle+' check')+' on '+date(event.at)+'.'
    : event?(event.kind==='automatic'?'Automatic detour':'Took the detour')+' on '+date(event.at)+'.'
    : action==='pending'&&!whatIf?'Still deciding.':'Waiting at the signal.'
  useLayoutEffect(()=>modal.current?.showModal(),[])
  return createPortal(<dialog ref={modal} className="route-comparison" aria-labelledby="comparison-title"
    aria-describedby="comparison-context comparison-result comparison-note" onClose={close}>
    <div className="comparison-heading">
      <h2 id="comparison-title">The other track</h2>
      <span id="comparison-context">{vehicleName} · {trip.workoutCount} {trip.workoutCount===1?'workout':'workouts'}</span>
      <button aria-label="Close route comparison" onClick={()=>modal.current?.close()}><X/></button>
    </div>
    <div className="comparison-stop">
      <Signpost aria-hidden="true"/>
      <select aria-label="Compare at stop" disabled={result==='checking'} value={km} onChange={e=>{setKm(Number(e.target.value));setWhatIf(true)}}>
        {trip.stops.slice().reverse().map(s=><option key={s.km} value={s.km}>
          {obstacles.find(o=>o.km===s.km)!.name} · {distance(s.km)}
        </option>)}
      </select>
    </div>
    {count>1&&<button className="comparison-check" onClick={checkStops}
      aria-disabled={result==='checking'||result==='none'||showingBest}
      aria-live="polite" aria-atomic="true">
      {result==='none'||showingBest?<Check aria-hidden="true"/>:<Route aria-hidden="true"/>}
      {checkLabel}
    </button>}
    <Miniature embedded km={shown.km} travelKm={travelKm} grade={grade} speed={1} transitionMs={0}
      vehicle={vehicle} inactive={shown.inactive} blocked={shown.blocked} openClimb={openClimb} detouring={!!shown.detour}
      illustrated={flat} onIllustrated={setFlat} riding={rear} onRiding={setRear}/>
    <div className="comparison-switch" role="group" aria-label="View a track">
      <button aria-pressed={!whatIf} onClick={()=>setWhatIf(false)}>
        Your route<b>{labels[action]}</b><span>{trackLabel(trip)}</span>
      </button>
      <svg viewBox="0 0 100 52" aria-hidden="true">
        <path d="M50 52V44C50 24 10 27 10 9 M50 44C50 24 90 27 90 9"/>
        <path className="active-rail" d={whatIf?'M50 52V44C50 24 90 27 90 9':'M50 52V44C50 24 10 27 10 9'}/>
        <circle cx="10" cy="9" r="6" className={whatIf?'':'active-rail'}/>
        <circle cx="90" cy="9" r="6" className={whatIf?'active-rail':''}/>
      </svg>
      <button aria-pressed={whatIf} onClick={()=>setWhatIf(true)}>
        What if?<b>{labels[other]}</b><span>{trackLabel(alternate)}</span>
      </button>
    </div>
    <section className="comparison-summary" aria-live="polite" aria-atomic="true">
      <h3 id="comparison-result">{difference(comparison)}</h3>
      {shown.detour?.km===km
        ? <p><strong>{distance(shown.detourKm)} left to rejoin.</strong> The {stop.detour} km detour {stop.climb?'keeps your leg power for later.':'skips the '+stop.muscle+' check.'}</p>
        : <p><strong>{story}</strong> {position(shown,vehicle,date)}</p>}
      <dl>
        <div><dt>Saved</dt><dd>{distance(shown.arrived?0:shown.bankedKm)}</dd></div>
        <div><dt>Leg power</dt><dd>{fuel(shown.legKg)}</dd></div>
        <div><dt>On detours</dt><dd>{distance(shown.detourTravelKm)}</dd></div>
      </dl>
    </section>
    <small id="comparison-note">Same workouts. No changes to your trip.</small>
  </dialog>,document.body)
}

export default function CompareRoutes(source:Source){
  // Freeze both tracks on open. An import can finish while the player looks around.
  const [snapshot,setSnapshot]=useState<Source>()
  const launch=useRef<HTMLButtonElement>(null)
  function close(){
    setSnapshot(undefined)
    launch.current?.focus({preventScroll:true})
  }
  if(!snapshot && !source.trip.stops.length)return null
  return <>
    <button ref={launch} className="compare-open" aria-haspopup="dialog" onClick={()=>setSnapshot(source)}>
      <GitFork/>Compare routes
    </button>
    {snapshot&&<Tracks source={snapshot} close={close}/>}
  </>
}
