import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,Flag,Mail,MapPin,Pause,Play,RotateCcw,StepForward,X} from 'lucide-react'
import Miniature from './Miniature.tsx'
import {distance,fuel,setCount} from './TripRecord.tsx'
import {obstacles,readiness,type Vehicle,type Workout} from './game/engine.ts'
import {journeyView} from './game/journeyView.ts'
import {stations} from './game/stations.ts'
import {workoutRide,type WorkoutRide} from './game/workoutRide.ts'
import type {Clip} from './game/tripHighlights.ts'
import './workout-replay.css'

export type Screening={
  shots:(Clip & {date:string})[],workouts:Workout[],vehicle:Vehicle,vehicleName:string
  choices:Record<number,'wait'|'detour'>,detourTimes:Record<number,number>
}
type Phase='intro'|'moving'|'before'|'after'
const duration=2200

function positions({before,after,effect}:WorkoutRide){
  if(before.km===after.km){
    if(effect.detourKm)return [distance(before.detourKm)+' left',distance(after.detourKm)+' left']
    if(before.bankedKm!==after.bankedKm)return [distance(before.bankedKm)+' saved',distance(after.bankedKm)+' saved']
    if(before.legKg!==after.legKg)return [fuel(before.legKg)+' fuel',fuel(after.legKg)+' fuel']
    const muscle=before.blocked?.muscle
    if(muscle&&before.recentSets[muscle]!==after.recentSets[muscle]){
      return [setCount(before.recentSets[muscle]??0,muscle),setCount(after.recentSets[muscle]??0,muscle)]
    }
  }
  return [distance(before.km),distance(after.km)]
}

function highlights(ride:WorkoutRide,workout:Workout,vehicle:Vehicle){
  const {before,after,effect,earnedKm,releasedKm,events}=ride
  const cleared=events.filter(e=>e.kind==='cleared')
  const crossed=cleared.length===1?obstacles.find(o=>o.km===cleared[0].km):undefined
  const sets=Object.entries(workout.sets??{}).flatMap(([name,n])=>n?[setCount(n,name)]:[])
  const next=stations.find(s=>s.km>after.km)
  const title=after.arrived?'Arrived in Narvik'
    : crossed?.name==='Climb to Gällivare'?'Climbed to Gällivare'
    : crossed?'Cleared '+crossed.name
    : cleared.length?'Cleared '+cleared.length+' obstacles'
    : after.detour?'Around '+after.detour.name
    : before.detour?'Back on the main line'
    : after.blocked?'Stopped at '+after.blocked.name
    : effect.travelKm?'Towards '+next?.name
    : workout.legs?'Fuel in the tank'
    : sets.length?'Working sets recorded':'No eligible working sets'
  const story:string[]=[]
  if(effect.ascent)story.push('You climbed '+effect.ascent.toLocaleString('en-US')+' m using '+fuel(effect.spentKg)+' of leg power.')
  if(effect.ascent&&effect.clearedInPlace)story.push('The gate opened. With no saved distance or new rolling power, the wheels stayed still.')
  if(crossed?.muscle)story.push(setCount(after.recentSets[crossed.muscle],crossed.muscle)+' in 14 days cleared the way.')
  if(releasedKm>0)story.push(distance(releasedKm)+' of travel came from savings.')
  if(effect.detourKm>0)story.push(distance(effect.detourKm)+' went towards detours.')
  if(after.detour)story.push(distance(after.detourKm)+' left to rejoin the line.')
  if(!after.arrived&&after.bankedKm>before.bankedKm)story.push(distance(after.bankedKm-before.bankedKm)+' went into savings.')
  if(after.blocked){
    const {missingKg,missingSets}=readiness(after.blocked,vehicle,after.legKg,after.recentSets)
    if(missingKg)story.push('The '+after.blocked.climb+' m climb needs '+fuel(missingKg)+' more leg power.')
    if(missingSets&&after.blocked.muscle)story.push('You need '+setCount(missingSets,after.blocked.muscle,true)+' within the 14-day window.')
  }
  if(after.arrived&&after.bankedKm>0)story.push('You had '+distance(after.bankedKm)+' to spare. We ran out of railway.')
  if(!story.length){
    if(earnedKm>0)story.push(fuel(workout.other)+' of non-leg lifting earned '+distance(earnedKm)+' on the rails.')
    else if(workout.legs)story.push(fuel(workout.legs)+' stored for climbs. Weighted non-leg sets turn the wheels.')
    else if(sets.length)story.push('These sets count towards muscle checks. They added no rolling power.')
    else story.push('This workout added no rolling power or leg fuel.')
  }
  const facts:[string,string][]=[]
  if(effect.ascent)facts.push(['Climbed',effect.ascent.toLocaleString('en-US')+' m'],['Fuel used',fuel(effect.spentKg)])
  if(releasedKm)facts.push(['Savings used',distance(releasedKm)])
  if(effect.detourKm)facts.push(['On detours',distance(effect.detourKm)])
  if(earnedKm)facts.push(['Rolling power',distance(earnedKm)])
  if(effect.savedKm)facts.push(['Saved after',distance(effect.savedKm)])
  if(workout.legs&&!effect.ascent)facts.push(['Leg power',fuel(workout.legs)])
  if(workout.other)facts.push(['Non-leg lifts',fuel(workout.other)])
  if(effect.legKg&&effect.legKg!==workout.legs)facts.push(['Tank after',fuel(effect.legKg)])
  return {title,story:story.join(' '),sets,facts:facts.slice(0,3),next}
}

export default function WorkoutReplay({screening,illustrated,riding,close,postcard,availableKm}:{
  screening:Screening,illustrated:boolean,riding:boolean,close:()=>void,postcard:(km:number)=>void,availableKm:number
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [flat,setFlat]=useState(illustrated)
  const [rear,setRear]=useState(riding)
  const [ready,setReady]=useState(false)
  const onReady=useCallback(()=>setReady(true),[])
  const [motion]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduced,setReduced]=useState(motion.matches)
  const {shots,workouts,choices,detourTimes,vehicle,vehicleName}=screening
  const reel=shots.length>1
  const [position,setPosition]=useState(0)
  const {index,date,title:chapter}=shots[position]
  const last=position===shots.length-1
  // The trip log and reel both supply a valid index from this simulated prefix.
  // Reconstruct one shot at a time, keeping the camera and canvas between cuts.
  const ride=useMemo(()=>workoutRide(workouts,index,choices,vehicle,detourTimes)!,
    [workouts,index,choices,vehicle,detourTimes])
  const {before,after,effect}=ride
  const openingInPlace=!!effect.ascent&&!!effect.clearedInPlace
  const animate=!reduced&&(effect.travelKm>0||openingInPlace)
  const [phase,setPhase]=useState<Phase>(animate?'intro':'after')
  const [automatic,setAutomatic]=useState(reel&&!reduced)
  const playing=phase==='intro'||phase==='moving'
  const start=phase==='intro'||phase==='before'
  const finished=last&&phase==='after'
  const [from,to]=positions(ride)
  const stop=ride.stations.at(-1)
  const trip=start?before:after
  const {travelKm,grade,openClimb}=journeyView(trip)
  const {title,story,sets,facts,next}=highlights(ride,workouts[index],vehicle)
  const session='Workout '+(index+1).toLocaleString('en-US')
  const canAdvance=automatic&&!finished
  function inspect(result:Phase){
    setAutomatic(false)
    setPhase(result)
  }
  function step(target:number,play:boolean){
    if(target<0||target>=shots.length)return
    setPosition(target)
    setAutomatic(play)
    setPhase(play?'intro':'after')
  }
  function pause(){
    if(reel&&canAdvance)inspect('after')
  }
  useLayoutEffect(()=>{dialog.current?.showModal()},[])
  useLayoutEffect(()=>{
    dialog.current!.scrollTop=0
    dialog.current!.querySelector('.film-story')!.scrollTop=0
  },[position])
  useEffect(()=>{
    function update(){
      setReduced(motion.matches)
      if(motion.matches)inspect('after')
    }
    function hidden(){
      if(reel&&document.hidden)inspect('after')
    }
    motion.addEventListener('change',update)
    document.addEventListener('visibilitychange',hidden)
    return ()=>{
      motion.removeEventListener('change',update)
      document.removeEventListener('visibilitychange',hidden)
    }
  },[motion,reel])
  useEffect(()=>{
    if(!ready)return
    if(playing){
      const id=window.setTimeout(()=>setPhase(start&&animate?'moving':'after'),start?1100:duration)
      return ()=>window.clearTimeout(id)
    }
    if(!automatic||last)return
    const id=window.setTimeout(()=>{
      setPosition(position+1)
      setPhase('intro')
    },4000)
    return ()=>window.clearTimeout(id)
  },[playing,start,ready,automatic,last,position,animate])
  return <dialog ref={dialog} className="workout-film" aria-label={reel?'Trip highlights':undefined}
    aria-labelledby={reel?undefined:'film-title'} aria-describedby="film-source film-travel film-outcome film-story"
    data-phase={phase} data-reel={reel} onClose={close}
    onKeyDown={e=>{
      if(!reel||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
      if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
      e.preventDefault()
      step(position+(e.key==='ArrowLeft'?-1:1),false)
    }}
    onPointerDownCapture={e=>{if((e.target as Element).closest('.scene,.film-stops'))pause()}}
    onFocusCapture={e=>{if(e.target.closest('.scene,.film-stops'))pause()}}>
    <div className="film-heading">
      <div aria-live={reel?'polite':undefined} aria-atomic="true">
        <h2 id="film-title" aria-label={reel?chapter+', highlight '+(position+1)+' of '+shots.length:undefined}>{reel?<><span>{position+1} / {shots.length}</span>{chapter}</>:session}</h2>
        <span id="film-source">{reel&&session+' · '}{date} · {vehicleName}</span>
      </div>
      {reel&&<>
        <button aria-label="Previous highlight" aria-keyshortcuts="ArrowLeft" tabIndex={position?0:-1} aria-disabled={!position} onClick={()=>step(position-1,false)}><ChevronLeft/></button>
        <button aria-label="Next highlight" aria-keyshortcuts="ArrowRight" tabIndex={last?-1:0} aria-disabled={last} onClick={()=>step(position+1,false)}><ChevronRight/></button>
      </>}
      <button aria-label={reel?'Close highlights':'Close workout replay'} onClick={()=>dialog.current?.close()}><X/></button>
      {reel&&<div className="film-chapters" aria-hidden="true">
        {shots.map((shot,i)=><i key={shot.index} data-active={i===position} data-seen={i<position}/>)}
      </div>}
    </div>
    <Miniature embedded km={trip.km} travelKm={travelKm} grade={grade} speed={1}
      transitionMs={phase==='moving'?duration:0} vehicle={vehicle} inactive={trip.inactive}
      blocked={trip.blocked} openClimb={openClimb} detouring={!!trip.detour} illustrated={flat} onIllustrated={setFlat}
      riding={rear} onRiding={setRear} onReady={onReady}/>
    <div className="film-controls" role="group" aria-label="Workout comparison">
      <button onClick={()=>inspect('before')} aria-pressed={start}>Before <b>{from}</b></button>
      <div className="film-line" aria-hidden="true"><i style={{transitionDuration:phase==='moving'?duration+'ms':'0ms'}}/></div>
      <button onClick={()=>inspect('after')} aria-pressed={phase==='after'}>After <b>{to}</b></button>
      {reel&&!reduced&&<button className="film-play"
        aria-label={canAdvance?'Pause highlights':finished?'Replay highlights':'Play highlights'}
        onClick={()=>canAdvance?pause():step(finished?0:position,true)}>
        {canAdvance?<Pause/>:finished?<RotateCcw/>:<Play/>}
      </button>}
      {!reel&&animate&&<button className="film-play" aria-label={playing?'Skip to result':'Play workout'}
        onClick={()=>setPhase(playing?'after':'intro')}>{playing?<StepForward/>:<RotateCcw/>}</button>}
    </div>
    <div className="film-story">
      <div id="film-travel" className="eyebrow"><Flag/>{effect.travelKm||openingInPlace?distance(effect.travelKm)+' travelled':'Held at '+distance(after.km)}</div>
      <h3 id="film-outcome">{title}</h3>
      <p id="film-story">{story}</p>
      {!!facts.length&&<dl>{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      {!reel&&!!sets.length&&<small>{sets.join(' · ')}</small>}
      {reel&&!stop&&next&&<div className="film-next">
        <MapPin aria-hidden="true"/>{next.name} · {distance(next.km-after.km+after.detourKm)} ahead
      </div>}
      {stop&&availableKm>=after.km&&<button className="film-stops" onClick={()=>postcard(stop.km)}><Mail/>View {stop.name} postcard</button>}
    </div>
  </dialog>
}
