import {useState} from 'react'
import {ChevronDown,ChevronLeft,ChevronRight,MapPin,Pause,Play,RotateCcw,X} from 'lucide-react'
import {routeKm,type Vehicle} from './game/engine.ts'
import {finalPass} from './game/finish.ts'
import {alpineEnd,chapters,chapterAt,regions,rideDistance,rideDuration,rideStops,rideTime} from './game/regionalRide.ts'
import {vehicles} from './vehicles.ts'
import {usePlayback,useRailScreen,useRideClock} from './useRailScreen.ts'
import RailSound from './RailSound.tsx'
import RegionalIllustration from './RegionalIllustration.tsx'
import './regional-ride.css'

const format=new Intl.NumberFormat('en-US')
const stopOptions=rideStops.map(stop=>
  <option key={stop.km} value={stop.km}>{stop.name} · {format.format(stop.km)} km</option>)
const chapterOptions=chapters.map((c,i)=>
  <option key={c.km} value={i}>{c.name} · {format.format(c.km)} km</option>)
const vehicleOptions=Object.entries(vehicles).map(([key,v])=><option key={key} value={key}>{v.label}</option>)

export default function RegionalRide({initial,start,skipTunnel,close}:{
  initial:Vehicle,start:number,skipTunnel:boolean,close:()=>void
}){
  const [vehicle,setVehicle]=useState(initial)
  const [bypass,setBypass]=useState(skipTunnel)
  const clock=useRideClock(rideDuration,rideTime(start))
  const {playing,finished}=clock
  const position=rideDistance(clock.elapsed)
  const km=Math.min(routeKm,Math.floor(position+1e-9))
  const {dialog,canvas,attempt,mode,flat,changeView}=useRailScreen('regional',{position,vehicle,bypass})
  const ready=mode!=='loading'
  usePlayback(clock,rideDuration,ready)
  const chapter=chapterAt(km)
  const title=chapters[chapter].name
  const region=Math.min(chapter+1,regions.length)
  const stop=rideStops.findLast(s=>s.km<=km)!
  const next=rideStops.find(s=>s.km>km)
  const tunnel=km>=28&&km<42&&!bypass
  const onSite=km-stop.km<(stop.km<alpineEnd?3:stop.km===alpineEnd||stop.km>=finalPass.km?10:32)
  const place=finished?'Narvik':tunnel?'Inside the tunnel':onSite?stop.name:next!.name
  const prefix=finished?'Arrived':tunnel?'The Alps':onSite?'At':'Next'
  const {Icon,label}=vehicles[vehicle]
  const distance=format.format(km)+' / '+format.format(routeKm)+' km'
  const jump=(at:number)=>clock.seek(rideTime(at))
  const go=(index:number)=>jump(chapters[index].km)
  return <dialog ref={dialog} className="pass-preview regional-ride" aria-label="Ride all six regions"
    onCancel={e=>{e.preventDefault();close()}}>
    <div className="pass-title">
      <div className="region-title">
        <span className="eyebrow">Pilatus Kulm → Narvik</span>
        <label>
          <span className="region-number">0{region} / 0{regions.length}</span>
          <span>{title}</span><ChevronDown/>
          <select aria-label="Ride chapter" value={chapter} onPointerDown={clock.pause}
            onChange={e=>go(Number(e.target.value))}>{chapterOptions}</select>
        </label>
      </div>
      <div className="region-nav">
        <button aria-label="Previous chapter" disabled={chapter===0} onClick={()=>go(chapter-1)}><ChevronLeft/></button>
        <button aria-label="Next chapter" disabled={chapter===chapters.length-1} onClick={()=>go(chapter+1)}><ChevronRight/></button>
        <button aria-label="Close ride" onClick={close}><X/></button>
      </div>
    </div>
    <div className="pass-view" data-mode={mode} data-tunnel={tunnel}>
      <canvas ref={canvas} key={attempt} hidden={mode!=='3D'} role="img" aria-label={label+' · '+title+' · '+prefix+' '+place}/>
      {mode==='illustrated'&&<RegionalIllustration km={position} vehicle={vehicle} bypass={bypass}/>}
      {!ready&&<span role="status">Building the railway…</span>}
      {ready&&<label className="ride-stop">
        <MapPin aria-hidden="true"/><span><small>{prefix}</small>{place}</span><ChevronDown aria-hidden="true"/>
        <select aria-label="Jump to station or pass" value="" onPointerDown={clock.pause}
          onChange={e=>jump(Number(e.target.value))}>
          <option value="" disabled>Choose a stop</option>{stopOptions}
        </select>
      </label>}
    </div>
    <div className="pass-controls">
      <div className="pass-timeline">
        <button disabled={!ready} aria-label={finished?'Replay ride':playing?'Pause ride':'Play ride'} onClick={clock.toggle}>
          {finished?<RotateCcw/>:playing?<Pause/>:<Play/>}
        </button>
        <input type="range" min={0} max={routeKm} step={1} value={km} disabled={!ready} aria-label="Distance from Pilatus"
          aria-valuetext={distance+' · '+title+' · '+prefix+' '+place}
          onPointerDown={clock.pause} onChange={e=>jump(e.target.valueAsNumber)}/>
        <strong>{distance}</strong>
      </div>
      <div className="ride-options">
        <label><Icon/>{label}<ChevronDown/>
          <select aria-label="Preview vehicle" value={vehicle}
            onChange={e=>setVehicle(e.target.value as Vehicle)}>{vehicleOptions}</select>
        </label>
        <label>{clock.speed}×<ChevronDown/>
          <select aria-label="Playback speed" value={clock.speed} onChange={e=>clock.setSpeed(Number(e.target.value))}>
            {[.5,1,2,4].map(n=><option key={n} value={n}>{n}×</option>)}
          </select>
        </label>
        <button disabled={!ready} onClick={changeView}>
          {mode==='illustrated'?(flat?'3D':'Retry 3D'):'2D'}
        </button>
        <RailSound travel={Math.floor(clock.elapsed/230)} playing={ready&&playing} station={stop.name} tunnel={tunnel}/>
        {km<alpineEnd&&<button aria-pressed={bypass} onClick={()=>setBypass(!bypass)}>Skip tunnel</button>}
      </div>
      <span className="map-help" role="status">
        {mode==='illustrated'?'Illustrated view. ':''}
        {finished?'Arrived in Narvik.':km>=finalPass.km?'Final crossing to Narvik':title+' · '+(tunnel?'Inside the tunnel':stop.name+' → '+next?.name)}
      </span>
    </div>
  </dialog>
}
