import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowRight,ChevronLeft,ChevronRight,FastForward,Flag,Pause,Play,RotateCcw,Split,X} from 'lucide-react'
import Miniature from './Miniature.tsx'
import RaceTrack from './RaceTrack.tsx'
import {fuel} from './TripRecord.tsx'
import {vehicles} from './vehicles.ts'
import type {Vehicle,Workout} from './game/engine.ts'
import {journeyView} from './game/journeyView.ts'
import {pastDuration,pastKm,pastMonths,pastRace,samplePastRace,type PastRace,type PastPosition} from './game/pastRace.ts'
import {workoutRide} from './game/workoutRide.ts'
import './past-race.css'

type Props={workouts:Workout[],vehicle:Vehicle,now:number,live:boolean,illustrated:boolean,close:()=>void}
const sample=samplePastRace()
const climb=workoutRide(sample.current.workouts,2,{},sample.vehicle)!
const lanes=['earlier','current'] as const
const names={current:'Current',earlier:'Earlier'}

// The opener is a replay of the very same workout that unblocks the near lane.
function FirstClimb({illustrated,reduced,race,back}:{
  illustrated:boolean,reduced:boolean,race:()=>void,back:()=>void
}){
  const [flat,setFlat]=useState(illustrated)
  const [riding,setRiding]=useState(false)
  const [ready,setReady]=useState(false)
  const onReady=useCallback(()=>setReady(true),[])
  const [phase,setPhase]=useState<'before'|'climb'|'after'>(reduced?'after':'before')
  const trip=phase==='before'?climb.before:climb.after
  const {grade,openClimb,travelKm}=journeyView(trip)
  useEffect(()=>{
    if(reduced){setPhase('after');return}
    if(!ready||phase==='after')return
    const id=window.setTimeout(()=>setPhase(phase==='before'?'climb':'after'),phase==='before'?2700:3300)
    return ()=>window.clearTimeout(id)
  },[ready,reduced,phase])
  const saved=pastKm(climb.releasedKm)
  return <>
    <Miniature embedded km={trip.km} travelKm={travelKm} grade={grade} speed={1} vehicle={sample.vehicle}
      inactive={trip.inactive} blocked={trip.blocked} openClimb={openClimb} detouring={false}
      illustrated={flat} onIllustrated={setFlat} riding={riding} onRiding={setRiding}
      transitionMs={phase==='climb'?3300:0} onReady={onReady}/>
    <div className="past-intro">
      <div className="eyebrow"><Flag aria-hidden="true"/>Sample · Day 3 · Hauenstein</div>
      <div aria-live="polite" aria-atomic="true">
        <h3>{phase==='before'?'You saved '+saved+' here last time.':'Leg day cleared Hauenstein.'}</h3>
        <p>{phase==='before'
          ? 'You stopped at km 65. Today’s 48 t of leg power can lift the gate.'
          : <><b>{climb.effect.ascent} m climbed · {saved} from savings.</b> You earned no new distance and reached km {climb.after.km}.</>}</p>
      </div>
      <div className="past-actions">
        <button className="primary" onClick={race}>Race Your Past Self <ArrowRight/></button>
        <button onClick={back}>Back to Journey</button>
      </div>
    </div>
  </>
}

function verdict(race:PastRace){
  if(race.sample)return 'Same 117 tonnes. You’re '+pastKm(race.gapKm)+' closer to Narvik.'
  if(race.winner==='tie')return race.gapMs===null?'Level on the main line.':'A dead heat in Narvik.'
  return names[race.winner]+(race.gapMs===null?' wins by '+pastKm(race.gapKm):' arrives '+pastDuration(race.gapMs)+' sooner')
}

// Static media and an origin-only link. This view never receives either lane.
function Invitation({back}:{back:()=>void}){
  const [native,setNative]=useState(typeof navigator.share==='function')
  const [copied,setCopied]=useState(false)
  const [poster,setPoster]=useState(false)
  const url=new URL('/past',location.origin).href
  const title='Race Your Past Self · Narvik or Bust'
  const text='Two rail bikes. Both riders lifted 117 tonnes. Who gets closer to Narvik?'
  async function share(){
    try{await navigator.share({title,text,url})}
    catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setNative(false)}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(url);setCopied(true)}
    catch{document.querySelector<HTMLInputElement>('.past-export input')?.select()}
  }
  return <div className="past-export">
    <button onClick={back} autoFocus><ChevronLeft/>Back to result</button>
    <h3>Invite a friend</h3>
    <p>{text}</p>
    <input aria-label="Sample race link" readOnly value={url} onFocus={e=>e.target.select()}/>
    <div className="past-actions">
      {native&&<button className="primary" onClick={share}>Share invitation</button>}
      <button onClick={copy} aria-live="polite">{copied?'Link copied':'Copy sample link'}</button>
    </div>
    <small>Only the sample question and link are shared. The film and postcard are separate downloads.</small>
    {poster?<img src="/past-preview.jpg" alt="Earlier and Current at the start of the sample race"/>:
      <video src="/past.mp4" preload="none" poster="/past-preview.jpg" playsInline controls muted
        aria-label="Silent 14-second film of the fictional race with on-screen commentary" onError={()=>setPoster(true)}/>}
    <div className="past-actions">
      {!poster&&<a download href="/past.mp4">Save video</a>}
      <a download href="/past-preview.jpg">Save postcard</a>
      {!poster&&<button onClick={()=>setPoster(true)}>View postcard</button>}
    </div>
  </div>
}

function blend(a:PastPosition,b:PastPosition,t:number){
  const mix=(x:number,y:number)=>x+(y-x)*t
  return {km:mix(a.km,b.km),detourKm:mix(a.detourKm,b.detourKm)}
}

function RaceFilm({race,reduced,illustrated}:{race:PastRace,reduced:boolean,illustrated:boolean}){
  const {frames,whyIndex}=race
  const last=frames.length-1
  const [position,setPosition]=useState(0)
  const [playing,setPlaying]=useState(false)
  const [inviting,setInviting]=useState(false)
  const invite=useRef<HTMLButtonElement>(null)
  const clock=useRef(0)
  const from=Math.floor(position)
  const stage=Math.ceil(position-1e-9)
  const ended=position===last
  const frame=frames[stage]
  const t=Math.min(1,(position-from)*1.8)
  const eased=t*t*(3-2*t)
  const scale=Math.max(race.current.trip.km,race.earlier.trip.km)||1
  const earlier=blend(frames[from].earlier,frame.earlier,eased)
  const current=blend(frames[from].current,frame.current,eased)
  const duel={
    vehicle:race.vehicle,current:current.km/scale,earlier:earlier.km/scale,
    currentTravel:(current.km+current.detourKm)/scale,earlierTravel:(earlier.km+earlier.detourKm)/scale,
  }
  const overview=Math.abs(current.km-earlier.km)/scale>.16||current.detourKm>0||earlier.detourKm>0
  const lead=current.km-earlier.km
  const ahead=lead>0?'Current':'Earlier'
  const intro=!position&&!playing
  const caption=ended?race.explanation:intro?
    (race.sample?'Both riders lifted 117 tonnes. Who gets closer to Narvik?':'Who gets closer to Narvik with a fresh start?')
    :frame.caption
  function seek(index:number){
    setPlaying(false)
    setPosition(Math.max(0,Math.min(last,index)))
  }
  useEffect(()=>{
    if(!playing)return
    if(reduced){seek(last);return}
    const duration=Math.min(24000,last*1550)
    let id:number
    let prev:number|undefined
    function draw(now:number){
      const delta=prev===undefined?0:Math.min(200,now-prev)
      prev=now
      clock.current=Math.min(last,clock.current+delta*last/duration)
      setPosition(clock.current)
      if(clock.current===last)setPlaying(false)
      else id=requestAnimationFrame(draw)
    }
    const hidden=()=>{if(document.hidden)setPlaying(false)}
    document.addEventListener('visibilitychange',hidden)
    id=requestAnimationFrame(draw)
    return ()=>{
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange',hidden)
    }
  },[playing,reduced,last])
  function play(){
    if(playing){setPlaying(false);return}
    if(reduced){seek(ended?0:last);return}
    clock.current=ended?0:position
    setPosition(clock.current)
    setPlaying(true)
  }
  const heading=ended?verdict(race):intro?'Two rides. One route.':
    'Day '+frame.day+' · '+(lead?ahead+' leads':'Level')
  if(inviting)return <Invitation back={()=>{
    setInviting(false)
    requestAnimationFrame(()=>invite.current?.focus())
  }}/>
  return <div className="past-film" data-stage={stage} data-overview={overview}>
    <div className="past-view">
      <RaceTrack progress={position/last} illustrated={illustrated} duel={duel}/>
      <div className="lane-flags" aria-hidden="true"><span>Earlier</span><span>Current</span></div>
      {overview&&<div className="past-gap" aria-hidden="true">{lead?ahead+' +'+pastKm(Math.abs(lead)):'Level'}</div>}
    </div>
    <div className="past-board" aria-label="Route positions" role="group">
      {lanes.map(lane=>{
        const data=lane==='earlier'?earlier:current
        const snapshot=race[lane]
        const km=pastKm(data.km,Math.abs(lead))
        return <div key={lane} className={'past-lane '+lane}>
          <b>{names[lane]}</b>
          <div className="past-line" aria-hidden="true">
            {overview&&snapshot.trip.events.filter(e=>e.kind==='automatic'&&e.at-snapshot.start<=frame.elapsedMs).map(e=>
              <svg key={e.km} className="past-branch" style={{left:e.km/scale*100+'%'}} viewBox="0 0 40 18">
                <path d="M1 16C9 16 9 3 20 3S31 16 39 16" fill="none" stroke="#85531a" strokeWidth="5"/>
                <path d="M1 16C9 16 9 3 20 3S31 16 39 16" fill="none" stroke="#ffc453" strokeWidth="3"/>
              </svg>)}
            <i style={{width:data.km/scale*100+'%'}}/>
          </div>
          <strong>{km}</strong>
          <small>{!race.sample&&snapshot.range+(snapshot.partial?' *':'')+' · '}{fuel(snapshot.totalKg)}</small>
          <span>{ended&&snapshot.arrivalMs!==null?pastDuration(snapshot.arrivalMs)+' · ':''}{pastKm(data.detourKm)} detour</span>
        </div>
      })}
      {!race.sample&&(race.earlier.partial||race.current.partial)&&<small>* Partial final day</small>}
    </div>
    <div className="past-detail">
      <div className="past-seek">
        <button aria-label="Previous event" disabled={stage===0} onClick={()=>seek(stage-1)}><ChevronLeft/></button>
        <input aria-label="Race timeline" type="range" min={0} max={last} step={1} value={stage}
          aria-valuetext={'Day '+frame.day+'. '+frame.caption}
          onPointerDown={()=>setPlaying(false)} onChange={e=>seek(Number(e.target.value))}/>
        <button aria-label="Next event" disabled={ended} onClick={()=>seek(from+1)}><ChevronRight/></button>
      </div>
      <div className="past-story" aria-live={playing?'off':'polite'} aria-atomic="true">
        <h3>{heading}</h3>
        <p>{caption}</p>
      </div>
      <div className="past-actions">
        <button className="primary" onClick={play}>
          {playing?<><Pause/>Pause</>:ended?<><RotateCcw/>Replay</>:reduced?<><FastForward/>Results</>:
            <><Play/>{intro?'Start race':'Play'}</>}
        </button>
        {ended&&whyIndex!==null&&<button onClick={()=>seek(whyIndex)}><Split/>Why?</button>}
        {ended&&<button ref={invite} onClick={()=>setInviting(true)}>Invite</button>}
        {!ended&&!reduced&&<button onClick={()=>seek(last)}><FastForward/>Results</button>}
        {race.sample&&!ended&&whyIndex!==null&&<button onClick={()=>seek(whyIndex)}><Split/>Fork</button>}
      </div>
      <small className="past-rule">Both start at Pilatus with empty tanks. After 14 days at a stop, the bypass opens automatically. Saved choices stay out of the race.</small>
    </div>
  </div>
}

export default function PastRacePlayer({workouts,vehicle,live,now,illustrated,close}:Props){
  const dialog=useRef<HTMLDialogElement>(null)
  const [motion]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduced,setReduced]=useState(motion.matches)
  const recent=useMemo(()=>pastRace(workouts,vehicle,now,live),[workouts,vehicle,now,live])
  const months=useMemo(()=>live?pastMonths(workouts,now):[],[workouts,now,live])
  const [pair,setPair]=useState({earlier:months[1]?.value,current:months[0]?.value})
  const [mode,setMode]=useState(recent.available?'personal':'climb')
  const race=useMemo(()=>mode==='personal'?recent:
    mode==='year'||mode==='months'?pastRace(workouts,vehicle,now,true,mode==='year'?'year':pair):sample,
    [recent,workouts,vehicle,now,mode,pair])
  useLayoutEffect(()=>{dialog.current?.showModal()},[])
  useEffect(()=>{
    const update=()=>setReduced(motion.matches)
    motion.addEventListener('change',update)
    return ()=>motion.removeEventListener('change',update)
  },[motion])
  function select(value:string){
    setMode(value)
    dialog.current!.scrollTop=0
    dialog.current!.querySelector('select')?.focus()
  }
  const back=()=>dialog.current?.close()
  return createPortal(<dialog ref={dialog} className="past-race" aria-labelledby="past-title" onClose={close}>
    <div className="past-head">
      <h2 id="past-title">Race Your Past Self</h2>
      <button aria-label="Close past race" onClick={back}><X/></button>
    </div>
    <div className="past-source">
      <select aria-label="Race periods" value={mode} onChange={e=>select(e.target.value)}>
        <option value="climb">Sample · First climb</option>
        <option value="sample">Sample · 28 days</option>
        <option value="personal">{live?'My':'Demo'} last 28 days</option>
        {live&&<option value="year">Year to date vs last year</option>}
        {months.length>=2&&<option value="months">Pick two months</option>}
      </select>
      <span>{vehicles[race.vehicle].label}</span>
    </div>
    {mode==='months'&&<div className="past-months">
      {lanes.map(lane=><label key={lane}>{names[lane]}
        <select aria-label={names[lane]+' month'} value={pair[lane]} onChange={e=>setPair({...pair,[lane]:e.target.value})}>
          {months.map(m=><option key={m.value} value={m.value} disabled={lane==='earlier'?m.value>=pair.current:m.value<=pair.earlier}>
            {m.label}{m.strongest?' ★':''}
          </option>)}
        </select>
      </label>)}
      <small>Equal time from each month’s start. {months.some(m=>m.strongest)&&
        <>★ Most lifted over the span shared by all months.</>}</small>
    </div>}
    {mode==='climb'?<FirstClimb illustrated={illustrated} reduced={reduced} race={()=>select('sample')} back={back}/>:
      race.available?<RaceFilm key={mode+pair.current+pair.earlier} race={race} illustrated={illustrated} reduced={reduced}/>:
      <div className="past-intro">
        <h3>One workout in each period gets you racing.</h3>
        {lanes.map(lane=><p key={lane}>{names[lane]} · {live&&race[lane].range+(race[lane].partial?' (partial last day)':'')+' · '}
          {race[lane].workouts.length} {race[lane].workouts.length===1?'workout':'workouts'}</p>)}
        <button className="primary" onClick={()=>select('sample')}>Try the sample <ArrowRight/></button>
      </div>}
  </dialog>,document.body)
}
