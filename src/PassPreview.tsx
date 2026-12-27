import {memo,useMemo,useState,type CSSProperties} from 'react'
import {ChevronDown,CirclePlay,Pause,Play,RotateCcw,X} from 'lucide-react'
import {obstacles,readiness,rollingKgPerKm,routeKm,type Journey,type Vehicle} from './game/engine.ts'
import {finishStory,rideAt,finalPass,finalKm,type Finish} from './game/finish.ts'
import {vehicles} from './vehicles.ts'
import {distance,weight} from './TripRecord.tsx'
import Scene from './Scene.tsx'
import RailSound from './RailSound.tsx'
import {usePlayback,useRailScreen,useRideClock} from './useRailScreen.ts'
import './pass.css'
import RegionalRide from './RegionalRide.tsx'

const Illustration=memo(Scene)

export default function PassPreview({vehicle}:{vehicle:Vehicle}){
  const [open,setOpen]=useState<'alpine'|'arctic'|'regional'|'continue'>()
  const [continued,setContinued]=useState({vehicle,bypass:false})
  return <>
    <div className="pass-tickets">{(['regional','alpine','arctic'] as const).map(section=>
    <button key={section} className="pass-ticket" data-ride={section} aria-haspopup="dialog" onClick={e=>{
      // WebKit may leave focus on the page after a pointer click. Give
      // the native dialog an explicit target to restore on close.
      e.currentTarget.focus({preventScroll:true})
      setOpen(section)
    }}>
      <CirclePlay/>{section==='regional'?'Ride all six regions':
        'Preview the '+(section==='alpine'?'first '+obstacles[0].km:'last '+finalKm)+' km'}
    </button>)}</div>
    {open==='regional'||open==='continue'?
      <RegionalRide initial={open==='continue'?continued.vehicle:vehicle} start={open==='continue'?obstacles[0].km:0}
        skipTunnel={open==='continue'&&continued.bypass} close={()=>setOpen(undefined)}/>:open&&
      <Player initial={vehicle} alpine={open==='alpine'} close={()=>setOpen(undefined)}
        onward={(vehicle,bypass)=>{setContinued({vehicle,bypass});setOpen('continue')}}/>}
  </>
}

type Screening=Finish & {date:(at:number)=>string}
export function WatchFinish({trip,vehicle,date,illustrated}:{
  trip:Journey,vehicle:Vehicle,date:Screening['date'],illustrated:boolean
}){
  const [finish,setFinish]=useState<Screening>()
  return <>
    <button className="primary" aria-haspopup="dialog" onClick={e=>{
      e.currentTarget.focus({preventScroll:true})
      const story=finishStory(trip,vehicle)
      if(story)setFinish({...story,date})
    }}><CirclePlay/>Watch your finish</button>
    {finish&&<Player initial={finish.vehicle} finish={finish} illustrated={illustrated} close={()=>setFinish(undefined)}/>}
  </>
}

function FinishDetails({story,index,jump,pause}:{story:Screening,index:number,jump:(km:number)=>void,pause:()=>void}){
  const {rides,date,crossing}=story
  const ride=rides[index]
  const titles=useMemo(()=>rides.map(r=>r.workout?'Workout '+r.workout.toLocaleString('en-US'):'Saved distance'),[rides])
  const options=useMemo(()=>rides.map((r,i)=>
    <option key={i} value={i}>{titles[i]} · {date(r.at)} · {distance(r.to-r.from)}</option>
  ),[titles,rides,date])
  return <div className="pass-fares finish-facts">
    {rides.length>1?<label>
      <span>{titles[index]}</span><ChevronDown/>
      <select aria-label="Choose finish ride" value={index} onFocus={pause} onPointerDown={pause} onChange={e=>{
        const r=rides[Number(e.target.value)]
        jump(r.from)
      }}>{options}</select>
    </label>:<strong>{titles[index]}</strong>}
    <dl aria-live="polite" aria-atomic="true">
      <div><dt>{date(ride.at)}</dt><dd>{distance(ride.to-ride.from)} on this stretch</dd></div>
      {crossing.kind==='cleared'
        ?<div><dt>{finalPass.climb} m climb</dt><dd>{weight(crossing.legKg)} leg power</dd></div>
        :<div><dt>{crossing.kind==='automatic'?'Automatic detour':'Detour'}</dt><dd>{distance(crossing.detourKm)} extra</dd></div>}
    </dl>
  </div>
}

// The public preview gets only a vehicle. A finish gets a private snapshot
// of completed movements and never writes to the trip.
function Player({initial,finish,illustrated=false,close,alpine=false,onward}:{
  initial:Vehicle,finish?:Screening,illustrated?:boolean,close:()=>void,alpine?:boolean,onward?:(vehicle:Vehicle,bypass:boolean)=>void
}){
  const pass=alpine?obstacles[0]:finalPass
  const length=alpine?pass.km:finalKm
  const duration=alpine?18000:12000
  const [bypass,setBypass]=useState(false)
  const [vehicle,setVehicle]=useState(initial)
  const clock=useRideClock(duration)
  const {playing,finished,elapsed}=clock
  const progress=elapsed/duration
  const {dialog,canvas,mode}=useRailScreen(finish?'night':alpine?'alpine':'arctic',
    {position:progress,vehicle,bypass},illustrated)
  const ready=mode!=='loading'
  usePlayback(clock,duration,ready)
  const km=Math.min(length,Math.floor(progress*length+1e-9))
  const tunnel=alpine&&!bypass&&km>=28&&km<42
  const landmark=finished?'Hauenstein':km<12?'Pilatus Kulm':km<=17?'Lucerne':
    km<28?'Over the valley':km<42?bypass?'Open track':'Inside the tunnel':'Approaching Hauenstein'
  const {Icon,label}=vehicles[vehicle]
  const cost=readiness(pass,vehicle,0,{})
  function jump(km:number){
    clock.seek(km*duration/length)
  }
  return <dialog ref={dialog} className="pass-preview" data-finish={!!finish} data-alpine={alpine}
    aria-label={finish?'Your finish':alpine?'Alpine ride preview':'Final crossing preview'}
    onCancel={e=>{e.preventDefault();close()}}>
    <div className="pass-title">
      <div>
        <span className="eyebrow">{!finish?'Route preview':finished?label+' · '+distance(finish.travelled)+' travelled':'Your finish · '+label}</span>
        <h2>{alpine?'Pilatus → Lucerne → Hauenstein':finish&&finished?'Narvik · '+finish.date(finish.arrivedAt):'Riksgränsen → Narvik'}</h2>
      </div>
      <button onClick={close} aria-label={finish?'Close finish':'Close preview'}><X/></button>
    </div>
    <div className="pass-view" data-mode={mode} data-tunnel={tunnel} style={{'--ride-x':(540+progress*120)+'px'} as CSSProperties}>
      <canvas ref={canvas} hidden={mode!=='3D'} role="img" aria-label={alpine?label+' · '+landmark:label+' on the viaduct from Riksgränsen to Narvik'+(finish?' under the northern lights':'')}/>
      {mode==='illustrated'&&<Illustration km={alpine?finished?length:0:finished?routeKm:pass.km}
        blocked={alpine&&finished&&!bypass?pass:null} detouring={alpine&&finished&&bypass} vehicle={vehicle}/>}
      {!ready&&<span role="status">Building the pass…</span>}
      {alpine&&ready&&<span className="pass-place" role="status">{landmark}</span>}
    </div>
    <div className="pass-controls">
      <div className="pass-timeline">
        <button disabled={!ready} aria-label={finished?'Replay crossing':playing?'Pause crossing':'Play crossing'}
          onClick={clock.toggle}>
          {finished?<RotateCcw/>:playing?<Pause/>:<Play/>}
        </button>
        <input type="range" aria-label={alpine?'Distance from Pilatus':'Distance from Riksgränsen'} min={0} max={length} step={1}
          value={km} aria-valuetext={km+' of '+length+' km'} disabled={!ready}
          onChange={e=>jump(e.target.valueAsNumber)}/>
        <strong>{km} / {length} km</strong>
      </div>
      {finish?<FinishDetails story={finish} index={rideAt(finish.rides,progress*length)} jump={jump}
        pause={clock.pause}/>:<div className="pass-fares">
        <label>
          <Icon/><span>{label}</span><ChevronDown/>
          <select aria-label="Preview vehicle" value={vehicle} onChange={e=>setVehicle(e.target.value as Vehicle)}>
            {Object.entries(vehicles).map(([key,v])=><option key={key} value={key}>{v.label}</option>)}
          </select>
        </label>
        <dl aria-live="polite" aria-atomic="true">
          <div><dt>{alpine?'Next climb · ':''}{pass.climb} m{!alpine&&' climb'}</dt><dd>{weight(cost.requiredKg)} leg power</dd></div>
          <div><dt>{length} km ride</dt><dd>{weight(rollingKgPerKm(vehicle)*length)} rolling power</dd></div>
        </dl>
      </div>}
      {alpine&&<div className="alpine-actions">
        {finished?<button className="onward" onClick={()=>onward?.(vehicle,bypass)}>Continue to Narvik</button>:
          <button aria-pressed={bypass} onClick={()=>setBypass(!bypass)}>Skip tunnel</button>}
        <RailSound travel={km} playing={playing} tunnel={tunnel} station={km<15?'Pilatus Kulm':finished?'Hauenstein':'Lucerne'}/>
      </div>}
      <span className="map-help" role="status">{mode==='illustrated'?'Illustrated view. ':''}
        {alpine?'Scenery shows terrain. Only the climb at the signal costs leg power.':
          finished&&(finish?'Arrived in Narvik. '+distance(finish.travelled)+' travelled.':'Preview arrived in Narvik.')}</span>
    </div>
  </dialog>
}
