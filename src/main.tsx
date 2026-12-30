import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, ChevronDown, Dumbbell, Fuel, MapPin, MountainSnow, RotateCcw, Route, Signpost, TrainTrack, Timer } from 'lucide-react'
import { masses, obstacles, readiness, restDayMs, routeKm, routeVersion, simulate, type Vehicle, type Workout } from './game/engine.ts'
import { obstacleInfo } from './game/obstacleInfo.ts'
import { journeyView,waitingCamp } from './game/journeyView.ts'
import { summarizeSets } from './game/setBreakdown.ts'
import { jumpToDecision } from './game/replayJump.ts'
import { linkedVehicle } from './linkedVehicle.ts'
import { useLinkedChoices, type Choice } from './linkedChoices.ts'
import { useJourneyFocus } from './journeyFocus.ts'
import Stats from './Stats.tsx'
import { vehicles } from './vehicles.ts'
import { ChartColumn, ShieldCheck } from 'lucide-react'
import Miniature from './Miniature.tsx'
import RestDayPass from './RestDayPass.tsx'
import {earnedRestDay} from './game/restDay.ts'
import Detour, {detourProgress} from './Detour.tsx'
import { day, pace, tour } from './game/timeline.ts'
import Timetable from './Timetable.tsx'
import { stations } from './game/stations.ts'
import RouteMap from './RouteMap.tsx'
import {WatchFinish} from './PassPreview.tsx'
import { Clapperboard, CirclePlay, Pause, Play, StepForward, FastForward, X, History, Mail, CalendarClock, CalendarPlus } from 'lucide-react'
import { tripHighlights } from './game/tripHighlights.ts'
import WorkoutReplay, {type Screening} from './WorkoutReplay.tsx'
import Postcards from './Postcards.tsx'
import {ArrivalTicket, WorkoutHistory, departure, distance, fuel, lastWorkoutSummary, setCount, weight} from './TripRecord.tsx'
import {workoutChanges} from './game/workoutRecap.ts'
import WorkoutRecap from './WorkoutRecap.tsx'
import WeeklyJournal from './WeeklyJournal.tsx'
import TrainWorkshop,{liveryStop,type Paint} from './TrainWorkshop.tsx'
import Experiment from './Experiment.tsx'
import {previewWorkout} from './game/experiment.ts'
import FreightRace from './FreightRace.tsx'
import RailSound from './RailSound.tsx'
import CompareRoutes from './CompareRoutes.tsx'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource-variable/dm-sans'
import './style.css'
import './choice.css'
import Account, {ImportStatus,SessionCheck,type AccountState} from './Account.tsx'

const PastRacePlayer=lazy(()=>import('./PastRacePlayer.tsx'))
const socPath=location.pathname==='/soc'||location.pathname==='/soc/'
const loadSoc=()=>import('./soc/Soc.tsx')
// Fetch public game assets during the session check on /soc only. Keep
// rendering and profile selection behind the original account boundary.
const openingSoc=socPath?loadSoc().catch(()=>undefined):undefined
const Soc=lazy(async()=>await openingSoc??loadSoc())
const tabs = { Journey: TrainTrack, Route, 'Trip log': BookOpen, Stats: ChartColumn }
type Tab = keyof typeof tabs
type Destination = number|'latest'|{card:number}|'train'|'timetable'
type Demo = {
  live?: boolean
  workoutRevision?:number
  clock?:number
  vehicle: Vehicle
  choices: Partial<Record<Vehicle, Record<number, Choice>>>
  detourTimes?: Partial<Record<Vehicle, Record<number, number>>>
  workouts: Workout[]
}
const initial: Demo = { vehicle: 'rail-bike', choices: {}, workouts: [] }

function PastRaceButton({source,illustrated}:{source:Demo,illustrated:boolean}){
  const [snapshot,setSnapshot]=useState<{source:Demo,now:number}>()
  const opener=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(location.pathname!=='/past')return
    history.replaceState(null,'','/')
    setSnapshot({source:initial,now:0})
  },[])
  return <>
    <button ref={opener} className="race-start" aria-haspopup="dialog"
      onClick={()=>setSnapshot({source,now:source.live?Date.now():replayEnd(source)})}>
      <Timer aria-hidden="true"/>Race Your Past Self
    </button>
    {snapshot&&<Suspense fallback={<small role="status">Loading race…</small>}>
      <PastRacePlayer workouts={snapshot.source.workouts} vehicle={snapshot.source.vehicle}
        live={!!snapshot.source.live} now={snapshot.now} illustrated={illustrated}
        close={()=>{setSnapshot(undefined);opener.current?.focus()}}/>
    </Suspense>}
  </>
}
type Playback = {source: Demo, count:number, at:number, playing:boolean, speed:number}
function decide(source:Demo,vehicle:Vehicle,km:number,choice:Choice,detourAt:number|null):Demo{
  const times={...source.detourTimes?.[vehicle]}
  if(detourAt===null)delete times[km]
  else times[km]=detourAt
  return {
    ...source,
    choices:{...source.choices,[vehicle]:{...source.choices[vehicle],[km]:choice}},
    detourTimes:{...source.detourTimes,[vehicle]:times},
  }
}
function replayEnd(source:Demo){
  return Math.max(source.workouts.at(-1)?.at??0,source.clock??0)
}
function nextDecision(source:Demo){
  const {workouts,vehicle}=source
  return jumpToDecision(workouts,source.choices[vehicle]??{},vehicle,replayEnd(source),source.detourTimes?.[vehicle])
}
// An earlier decision can occur between workouts, or just before a workout
// at the same instant. Count and time must both be preserved.
function limitFrame(frame:Playback,target:{count:number,at:number}){
  return frame.count>target.count || frame.at>target.at ? {...frame,...target} : frame
}
const storageKey = 'narvik.demo.v'+routeVersion
const number = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

function loadDemo(): Demo {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (saved && !saved.live && Object.hasOwn(vehicles, saved.vehicle) && Array.isArray(saved.workouts) &&
      (saved.clock===undefined || (Number.isSafeInteger(saved.clock) && saved.clock>=0)) &&
      saved.workouts.every((w:Workout,i:number)=>w && Number.isSafeInteger(w.at) && (i===0?w.at===0:w.at>saved.workouts[i-1].at) && Number.isFinite(w.legs) && w.legs>=0 &&
        Number.isFinite(w.other) && w.other>=0 && Object.values(w.sets??{}).every(n=>Number.isSafeInteger(n)&&typeof n==="number" && n>=0)) &&
      saved.choices && typeof saved.choices==='object') return saved
  } catch { /* Local storage is optional for the demo. */ }
  return initial
}

function Progress({ km }: { km: number }) {
  const pct = km / routeKm * 100 + '%'
  return <div className="progress">
    <div className="wrap routebar">
      <span><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <rect width="22" height="22" rx="2" fill="#ef4937"/><path stroke="white" strokeWidth="4" d="M4 11h14M11 4v14"/>
      </svg>Pilatus Kulm</span>
      <div className="track">
        <strong>{distance(km)} <span> / {number(routeKm)} km</span></strong>
        <i style={{width:pct}}/>
        {Array.from({ length: 11 }, (_, i) => <b key={i} style={{ left: (i+1)/12*100 + '%' }}/>)}
        <em style={{left:pct}}/>
      </div>
      <span>Narvik<svg width="28" height="21" viewBox="0 0 28 21" aria-hidden="true">
        <rect width="28" height="21" rx="2" fill="#ef4937"/>
        <path stroke="white" strokeWidth="5" d="M0 10.5h28M10 0v21"/>
        <path stroke="#162a54" strokeWidth="2.8" d="M0 10.5h28M10 0v21"/>
      </svg></span>
    </div>
  </div>
}

function Brand(){
  return <div className="brand">
    <svg width="52" height="42" viewBox="0 0 52 42" aria-hidden="true">
      <circle cx="35" cy="13" r="12" fill="#df4629"/>
      <path fill="currentColor" d="M0 34 20 3l12 19 5-7 15 19H38L20 9 6 34ZM9 34l11-19 4 7-7 12Zm12 0 5-9 7 9Zm-21 3h52v3H0z"/>
    </svg>
    <span>Narvik <i>or</i> Bust</span>
  </div>
}

function App() {
  const [demo, updateDemo] = useState(loadDemo)
  function setDemo(next:Demo){
    updateDemo(next)
    // Only a demo action should write to this browser's saved trip.
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Continue in memory. */ }
  }
  const [account,setAccount]=useState<AccountState>({enabled:false,connected:false,syncing:false,count:0})
  const [live,setLive]=useState<Demo|null>(null)
  const [recapBase,setRecapBase]=useState<Workout[]|null>(null)
  const [fleet,setFleet]=useState<Partial<Record<Vehicle,Paint>>>({})
  const [screening,setScreening]=useState<Screening|null>(null)
  const [connection]=useState(()=>new URLSearchParams(location.search).get('connection'))
  const [welcome,setWelcome]=useState(false)
  const [session,setSession]=useState<'checking'|'ready'|'unavailable'>('checking')
  const unavailable=session==='unavailable'
  const [notice,setNotice]=useState(connection==='cancelled'?'Hevy sign-in was cancelled. Your demo is still here.':
    connection==='failed'?'Hevy connection did not finish. You can try again from the account menu.':'')
  const returning=useRef(connection==='connected')
  const request=useRef(0)
  const [vehicleSync]=useState(()=>linkedVehicle(()=>request.current))
  const choiceSync=useLinkedChoices()
  const reading=useRef(false)
  const activeView=useRef<string|undefined>(undefined)
  const activeSyncTime=useRef(0)
  const historyInMemory=useRef<{revision:number,workouts:Workout[]}|null>(null)
  const channel=useRef<BroadcastChannel|null>(null)
  const writeHeaders={'Content-Type':'application/json','X-Journey':'1','X-Journey-View':account.view??''}
  function clearAccount(){
    request.current++
    vehicleSync.clear()
    choiceSync.clear()
    reading.current=false
    activeView.current=undefined
    activeSyncTime.current=0
    historyInMemory.current=null
    setWelcome(false)
    setRecapBase(null)
    setFleet({})
    setLive(null)
    setScreening(null)
    setReplay(null)
    setReset(false)
    setAccount(old=>({enabled:old.enabled,connected:false,count:0,syncing:false}))
  }
  async function refresh(poll=false):Promise<void>{
    if(poll && reading.current) return
    // Keep the confirmed trip usable during ordinary imports and polls.
    if(!activeView.current) setSession('checking')
    const id=++request.current
    reading.current=true
    try {
      const headers = new Headers()
      const prior=poll&&activeView.current?historyInMemory.current:null
      if(poll && activeView.current) {
        headers.set('X-Journey-Poll',activeView.current)
        headers.set('X-Journey-Synced-At',String(activeSyncTime.current))
        if(prior)headers.set('X-Journey-Workout-Revision',String(prior.revision))
      }
      const response=await fetch('/api/account',{cache:'no-store',headers,signal:AbortSignal.timeout(15000)})
      if(!response.ok) throw Error()
      const data=await response.json()
      if(id!==request.current) return
      if(data.workoutsUnchanged){
        // The list lives only in this tab. Never attach it to a different
        // session or to a response describing a newer publication.
        if(!prior||!data.connected||activeView.current!==data.view||prior.revision!==data.workoutRevision||
            activeSyncTime.current!==(data.lastSyncedAt??0)){
          if(activeView.current!==data.view||!data.connected)clearAccount()
          if(poll)return refresh(false)
          setSession('unavailable')
          return
        }
        data.workouts=prior.workouts
        data.count=prior.workouts.length
      }
      setSession('ready')
      if(data.syncOnly){
        if(activeView.current===data.view) setAccount(old=>({...old,syncing:true,
          error:data.error,progress:data.progress,retryAt:data.retryAt,retryReason:data.retryReason}))
        return
      }
      if(data.connected&&(!Array.isArray(data.workouts)||data.count!==data.workouts.length)){
        if(activeView.current!==data.view)clearAccount()
        setSession('unavailable')
        return
      }
      if(returning.current){
        returning.current=false
        if(data.connected){
          setWelcome(true)
          channel.current?.postMessage('signed-in')
        } else setNotice('Hevy returned without a session. Allow cookies for this site and try connecting again.')
      } else if(activeView.current!==data.view) setWelcome(false)
      if(data.connected){
        // A pending timer can run before React replaces its polling effect.
        // Keep the time with the accepted view, independent of that timer.
        activeSyncTime.current=data.lastSyncedAt??0
        historyInMemory.current=Number.isSafeInteger(data.workoutRevision)&&Array.isArray(data.workouts)
          ?{revision:data.workoutRevision,workouts:data.workouts}:null
        if(activeView.current!==data.view) {
          setRecapBase(null)
          setFleet({})
          setScreening(null)
          setReplay(null)
          vehicleSync.clear()
          choiceSync.clear()
          activeView.current=data.view
        }
        // Before a first successful import the empty list is just a placeholder.
        // A published list can arrive while another job is still pending.
        if(data.view&&(!data.syncing||data.lastSyncedAt!=null||data.workouts.length)){
          setRecapBase(old=>old??data.workouts)
        }
        setLive({live:true,vehicle:vehicleSync.read(id,data.vehicle??'rail-bike'),workouts:data.workouts,
          workoutRevision:data.workoutRevision,choices:data.choices,detourTimes:data.detourTimes})
        setReset(false)
      } else if(activeView.current!==undefined) {
        clearAccount()
        setNotice('Your Hevy session ended. Connect again to see your trip.')
      }
      setAccount({enabled:data.enabled,connected:data.connected,view:data.view,syncing:!!data.syncing,count:data.count??0,
        error:data.error,progress:data.progress,lastSyncedAt:data.lastSyncedAt,retryAt:data.retryAt,retryReason:data.retryReason})
    } catch {
      if(id===request.current) setSession('unavailable')
    } finally {
      if(id===request.current) reading.current=false
    }
  }
  useEffect(()=>{
    void refresh()
    if(connection) history.replaceState(null,'',location.pathname)
    const recheck=()=>{clearAccount();void refresh()}
    const restored=(e:PageTransitionEvent)=>{if(e.persisted) recheck()}
    window.addEventListener('pageshow',restored)
    if(typeof BroadcastChannel!=='undefined'){
      channel.current=new BroadcastChannel('narvik-account')
      channel.current.onmessage=recheck
    }
    return ()=>{channel.current?.close();window.removeEventListener('pageshow',restored)}
  },[])
  // Listen for a return to the tab as soon as the linked trip is visible.
  useLayoutEffect(()=>{
    if(!account.connected) return
    let stopped=false
    let timer:number
    let lastCheck=0
    let resumePending=false
    async function poll(){
      if(document.hidden||stopped)return
      if(!reading.current){
        resumePending=false
        lastCheck=Date.now()
        await refresh(true)
      }
      schedule()
    }
    function schedule(){
      window.clearTimeout(timer)
      if(document.hidden||stopped)return
      const untilRetry=(account.retryAt??0)-Date.now()
      const delay=account.syncing?Math.max(2500,Math.min(60000,untilRetry)):60000
      // A workout can finish while the tab is in the background. Check the
      // local account on return without starting another provider import.
      const remaining=reading.current?2500:Math.max(0,lastCheck+2500-Date.now())
      timer=window.setTimeout(poll,resumePending?remaining:delay)
    }
    const resume=()=>{
      resumePending=!document.hidden
      schedule()
    }
    document.addEventListener('visibilitychange',resume)
    window.addEventListener('online',resume)
    schedule()
    return ()=>{
      stopped=true
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange',resume)
      window.removeEventListener('online',resume)
    }
  },[account.connected,account.syncing,account.retryAt,account.view])
  const [tab, setTab] = useState<Tab>('Journey')
  const [illustrated,setIllustrated]=useState(false)
  const [riding,setRiding]=useState(false)
  const [focusTarget,setFocusTarget]=useState<Destination>()
  const focusKm=typeof focusTarget==='number'?focusTarget:undefined
  function navigate(target:Tab,focus?:Destination){
    setFocusTarget(focus)
    setTab(target)
    window.scrollTo(0,0)
    if(location.hash) history.replaceState(null,'',location.pathname+location.search)
  }
  const [reset, setReset] = useState(false)
  const [replay, setReplay] = useState<Playback|null>(null)
  const inReplay=!!replay
  const current = session==='checking' ? initial : replay?.source ?? live ?? demo
  const importSummary=useMemo(()=>summarizeSets(live?.workouts??[]),[live?.workouts])
  const changes=useMemo(()=>live&&recapBase?workoutChanges(recapBase,live.workouts):null,[recapBase,live?.workouts])
  const { vehicle } = current
  const paint=replay?undefined:fleet[vehicle]
  const workouts = replay ? current.workouts.slice(0,replay.count) : current.workouts
  const { Icon } = vehicles[vehicle]
  const choices = current.choices[vehicle] ?? {}
  const detourTimes = current.detourTimes?.[vehicle] ?? {}
  const endOfHistory = workouts.length === current.workouts.length
  const endTime = replayEnd(current)
  const source=replay?.source
  const jump=useMemo(()=>source && nextDecision(source),[source])
  const now = replay?.at ?? (live ? Date.now() : endTime)
  const date=(at:number)=>current.live ? new Date(at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : 'Day '+(Math.floor(at/day)+1)
  const trip = simulate(workouts, choices, vehicle, now, detourTimes)
  const { blocked, next, km, legKg, detourKm, arrived } = trip
  const tripWorkouts = workouts.slice(0,trip.workoutCount)
  const laterCount = workouts.length-trip.workoutCount
  const scheduled = blocked && choices[blocked.km]==='detour' && detourTimes[blocked.km]>now
  const waiting = !!blocked && (choices[blocked.km] === 'wait' || !!scheduled)
  const prompt = !!blocked && !waiting
  const finalFrame = arrived || (endOfHistory && now===endTime)
  const focus=useJourneyFocus(prompt,finalFrame)
  const {heading}=focus
  useLayoutEffect(()=>{
    if(!source?.live || !live || source.workouts===live.workouts)return
    if(source.workoutRevision!==undefined && source.workoutRevision===live.workoutRevision)return
    // Full reimports can republish identical data. Only compare histories
    // while a linked journey replay could still write a decision.
    const unchanged=source.workouts.length===live.workouts.length &&
      source.workouts.every((workout,i)=>JSON.stringify(workout)===JSON.stringify(live.workouts[i]))
    if(unchanged){
      setReplay(old=>old && old.source===source ? {...old,source:{...source,
        workouts:live.workoutRevision===undefined?live.workouts:source.workouts,
        workoutRevision:live.workoutRevision}} : old)
      return
    }
    if(document.activeElement?.closest('.playbar,.actions'))focus.move('exit')
    setReplay(null)
    setScreening(null)
    setNotice('Your Hevy workouts changed. Replay ended so you can check the updated trip.')
  },[live,source])
  useLayoutEffect(()=>{
    if(tab==='Journey' && focusTarget==='train')heading.current?.focus({preventScroll:true})
  },[focusTarget,tab,inReplay])
  const choiceStatus=current.live&&blocked?choiceSync.status(vehicle,blocked.km,scheduled?undefined:choices[blocked.km]):undefined
  const saving=choiceStatus==='wait'||choiceStatus==='detour'
  const station = stations.find(s=>s.km>km)
  const reached=stations.findLast(s=>s.km<=km && s.km>0)
  const daysLeft=trip.autoDetourAt===null ? null : Math.ceil((trip.autoDetourAt-now)/day)
  const skipDays=daysLeft===null?8:Math.min(8,daysLeft)
  const hasTimetable=tab==='Journey'&&(!replay?.playing||prompt||finalFrame)&&!!pace(tripWorkouts,trip,vehicle,now)
  const last = tripWorkouts.at(-1)
  const lastEffect=trip.workoutEffects.at(-1)
  const clips=!saving&&(tab==='Trip log'||(tab==='Journey'&&(!replay||finalFrame||prompt||!replay.playing)))
    ?tripHighlights(trip,tripWorkouts,vehicle):[]
  function watch(index?:number){
    const selection=index===undefined?clips:[{index,title:''}]
    if(!selection.length)return
    const shots=selection.map(clip=>{
      const at=tripWorkouts[clip.index].at
      const time=current.live?' · '+new Date(at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''
      return {...clip,date:date(at)+time}
    })
    setScreening({shots,workouts:tripWorkouts,choices,detourTimes,vehicle,vehicleName:vehicles[vehicle].label})
  }
  const highlights=clips.length>0&&<button className="open-highlights" aria-haspopup="dialog" onClick={()=>watch()}>
    <Clapperboard aria-hidden="true"/>Trip highlights
  </button>
  const {travelKm,grade,openClimb,ascent,totalAscent,spentKg,climbName}=journeyView(trip)
  const camp=waitingCamp(trip,choices,now)
  const bypass=detourProgress(trip)
  const journeyDetails=(bypass?'journey-info detour-remaining':'journey-info')+
    (!replay&&(changes||lastEffect&&!arrived)?' last-ride':'')
  function start(source:Demo) {
    focus.move('playback')
    if(source.live) setWelcome(false)
    setReplay({source:source.live?{...source,clock:Date.now()}:source,count:0,at:0,playing:true,speed:1})
    navigate('Journey')
    setReset(false)
  }
  function end(){
    focus.move('exit')
    setReplay(null)
  }
  function rideFromRace(){
    // This is always the public sample, even on a linked trip.
    const source={...initial,workouts:tour}
    setReplay({source,...nextDecision(source),playing:false,speed:1})
    setReset(false)
    navigate('Journey','train')
  }
  function step(manual=false) {
    if (!replay || !jump || prompt || finalFrame) return
    if(manual||document.activeElement===focus.playback.current)focus.move('step')
    let count=replay.count
    let at=endTime
    if(!endOfHistory){
      const upcoming=current.workouts[count].at
      const breakAt=last && last.at+restDayMs
      if(breakAt!==undefined && now<breakAt && breakAt<upcoming)at=breakAt
      else {
        count++
        const extraFrame=endTime-upcoming>=restDayMs || Object.values(detourTimes).some(t=>t>upcoming && t<=endTime)
        at=count===current.workouts.length && !extraFrame ? endTime : upcoming
      }
    }
    setReplay(limitFrame({...replay,count,at},jump))
  }
  useEffect(()=>{
    if (!replay?.playing || tab!=='Journey' || prompt || finalFrame || reset) return
    const timer = window.setTimeout(step,1200/replay.speed)
    return ()=>window.clearTimeout(timer)
  },[replay,tab,prompt,finalFrame,reset])
  if(socPath) {
    const loading=<main className="soc-loading" role="status">Loading Breach Press…</main>
    if(session==='checking') return loading
    return <Suspense fallback={loading}>
      <Soc key={account.view??'demo'} view={account.view} workouts={workouts} live={!!live} demoTime={live?0:endTime} unavailable={unavailable}/>
    </Suspense>
  }
  if(session==='checking') return <>
    <header><div className="wrap mast"><Brand/></div></header>
    <SessionCheck signingIn={returning.current}/>
  </>

  function update(next: Demo) {
    if (replay) {
      const changed={...replay,source:next}
      setReplay(next.vehicle===vehicle ? changed : limitFrame(changed,nextDecision(next)))
    }
    else if (live) {
      setLive(old=>old && {...old,vehicle:next.vehicle})
      void vehicleSync.select(next.vehicle,writeHeaders,(previous,sessionChanged)=>{
        if(sessionChanged) clearAccount()
        else {
          setLive(old=>old && {...old,vehicle:previous})
          setNotice('The vehicle could not be saved.')
        }
        void refresh()
      })
    }
    else setDemo(next)
  }
  const hill = obstacles.find(o => o.climb && next && o.km >= next.km)
  const nextInfo = next && obstacleInfo(trip,vehicle,next,waiting)
  const climbInfo = hill && obstacleInfo(trip,vehicle,hill,waiting)
  const target = climbInfo?.requiredKg ?? 0
  const power = blocked ? nextInfo!.missingKg : 0
  const other = detourKm ? (detourKm + 5) * masses[vehicle] * 4 : 42000
  const nextDay = blocked?.muscle && !live && !replay ? simulate(workouts,choices,vehicle,now+day,detourTimes) : trip
  const needed = blocked?.muscle ? readiness(blocked,vehicle,nextDay.legKg,nextDay.recentSets).missingSets : 0
  const sample = blocked ? power ? fuel(power) + ' legs' : setCount(needed,blocked.muscle!) : weight(other) + ' upper body'
  const departing = !live && !replay && !workouts.length
  const trialTime=live?now:workouts.length?now+day:0
  function recordWorkout(workout:Omit<Workout,'at'>,at=trialTime){
    if(live || replay) return
    setDemo({ ...demo, workouts: [...workouts, {...workout,at}] })
  }
  function addWorkout() {
    focus.move('heading')
    const workout = blocked?.muscle
      ? { legs: 0, other: 0, sets: { [blocked.muscle]: needed } }
      : { legs: power, other: blocked ? 0 : other }
    recordWorkout(workout)
  }
  async function choose(choice: Choice) {
    if (!blocked) return
    const origin=document.activeElement
    const localAt=choice==='detour'?now:null
    if (!current.live) {
      focus.move(replay?'playback':'heading')
      update(decide(current,vehicle,blocked.km,choice,localAt))
      return
    }
    setWelcome(false)
    const replayAt=replay && now!==current.clock ? now : undefined
    const headers=new Headers(writeHeaders)
    if(current.workoutRevision!==undefined)headers.set('X-Journey-Workout-Revision',String(current.workoutRevision))
    const prior=choices[blocked.km]
    const previous=prior ? {choice:prior,detourAt:prior==='detour'?detourTimes[blocked.km]:undefined} : null
    const result=await choiceSync.save({vehicle,km:blocked.km,choice,replayAt,previous},headers)
    if(!result||activeView.current!==account.view)return
    if(result.kind==='changed'){
      clearAccount()
    }else if(result.kind==='stale'){
      setReplay(old=>old?.source.live?null:old)
      setNotice('Choice not saved. Your workouts changed or a newer route choice was saved. Check your current trip.')
    }else if(result.kind==='saved'){
      focus.move(replay?'playback':'heading',origin)
      // Merge only this crossing into the newest history and vehicle.
      // Keep a historical choice in its own replay frame as well.
      setLive(old=>old&&decide(old,vehicle,blocked.km,choice,result.detourAt))
      if(replay)setReplay(old=>old?.source.live && old.source.workouts===current.workouts
        ? {...old,source:decide(old.source,vehicle,blocked.km,choice,localAt)}:old)
    }
    void refresh()
  }
  const startNote=departure(trip,vehicle,tripWorkouts)
  const recap=!replay&&live&&changes&&<WorkoutRecap key={account.view} changes={changes} workouts={workouts}
    trip={trip} vehicle={vehicle} choices={choices} detourTimes={detourTimes} watch={watch} stats={()=>navigate('Stats')}
    dismiss={()=>{focus.move('heading');setRecapBase(live.workouts);setWelcome(false)}}/>
  const inRecap=!!changes?.items.some(item=>item.index===trip.workoutCount-1)
  const welcomeOffer=welcome&&!changes&&!account.syncing&&!unavailable
  const watchPrimary=!!(live && last && !recap && !replay && !prompt && !waiting && !arrived && !startNote && !bypass)
  const watchLast=lastEffect&&!replay&&<button className={watchPrimary?'primary':'watch-recent'} aria-haspopup="dialog"
    onClick={()=>watch(tripWorkouts.length-1)}><CirclePlay/>{arrived?'Watch final workout':'Watch last workout'}</button>
  const title = arrived ? 'Welcome to Narvik!' : blocked ? blocked.name : detourKm ? 'Taking the scenic route' : !km ? startNote?.title ?? 'Ready to roll?' : next?.name ?? 'Next stop, Narvik'
  const label = arrived ? 'Journey complete' : blocked ? waiting ? 'Waiting for a workout' : replay?'Replay paused · Track blocked':'Track blocked' : detourKm ? 'Detour at km '+number(km) : !km ? 'Pilatus Kulm, Switzerland' : next ? 'Next obstacle in ' + distance(next.km - km) : 'Final stretch'
  const actionFirst=!!(replay || bypass || blocked)
  const workoutNote=!recap&&!arrived&&last&&lastEffect&&<div className="last-ride" id="last-ride" aria-live={replay?'off':'polite'} aria-atomic="true">
    <small className="effects"><b>Last workout</b> · {lastWorkoutSummary(last,lastEffect,vehicle,!!current.live,!!bypass)}</small>
    {ascent>0 && <small className="ascent"><MountainSnow aria-hidden="true"/><span>{climbName?climbName+' · ':''}{number(ascent)} m climbed · {weight(spentKg)} used</span></small>}
  </div>
  const tank=fuel(legKg)+' of '+weight(target)+' leg power'
  const progress=next?.muscle?
    nextInfo!.haveSets+' of '+setCount(next.sets!,next.muscle)+' in the last 14 days':
    tank
  const description = arrived ? 'You made it from the Swiss Alps to the Arctic. Your legs have earned a seat by the fjord.'
    : blocked ? <><span className="need">{blocked.muscle?progress:<>{fuel(power)} more leg power to climb <span className="rise">{blocked.climb} m</span></>}.</span> {distance(trip.bankedKm)} saved while you wait.</>
    : current.live && !replay && !workouts.length ? account.syncing
      ? 'Your vehicle is waiting at Pilatus Kulm. Your journey will appear when the import finishes.'
      : 'No completed Hevy workouts yet. Finish one in Hevy or try the sample trip to see how the railway works.'
    : startNote ? startNote.description
    : !km ? 'Your upper body turns the wheels. Leg days power the climbs.'
    : vehicle==='freight' && km<1 ? 'The stationmaster is still waving. At 400 tonnes, even a good workout barely moves this train.'
    : nextInfo ? progress+'. '+(nextInfo.ready?'You’re ready to pass today.':'You can always take the detour.')
    : distance(routeKm - km) + ' to go. No more obstacles between you and Norway.'

  const compare = !saving && <CompareRoutes key={'compare-'+(account.view??'demo')} trip={trip} workouts={tripWorkouts}
    choices={choices} detourTimes={detourTimes} vehicle={vehicle} vehicleName={vehicles[vehicle].label}
    now={now} date={date} illustrated={illustrated} riding={riding}/>
  const restPass=(tab==='Journey'?trip.inactive:tab==='Trip log'&&earnedRestDay(trip,tripWorkouts))&&
    <RestDayPass ref={focus.pass} key={account.view??'demo'} onOpen={()=>{
      if(replay?.playing)setReplay({...replay,playing:false})
    }}/>
  const race = <FreightRace key={'race-'+(account.view??'demo')} workouts={workouts} live={!!live} illustrated={illustrated}
    ride={rideFromRace} onLeaveLink={()=>heading.current?.focus()}/>

  return <>
    <header><div className="wrap mast">
      <Brand/>
      <nav aria-label="Trip">
        {(Object.keys(tabs) as Tab[]).map(item => {
          const ItemIcon = tabs[item]
          return <button key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => navigate(item)}><ItemIcon/>{item}</button>
        })}
        {!replay && <a className="soc-link" href="/soc" title="Lift heavy. Patch often."><ShieldCheck aria-hidden="true"/>Breach Press</a>}
      </nav>
      <div className="tools">{replay?<span>Replay</span>:<Account key={account.view} account={account} unavailable={unavailable} summary={importSummary} refresh={refresh} onDisconnect={()=>{clearAccount();channel.current?.postMessage('signed-out')}}/>}
        {replay ? <button aria-label="Exit replay" onClick={end}><X/></button> :
          !live && <button ref={focus.restart} aria-label="Restart demo" title="Restart demo" aria-expanded={reset}
            onClick={()=>{if(!reset)focus.move('cancel');setReset(!reset)}}><RotateCcw/></button>}
      </div>
    </div></header>
    {reset && <div className="confirm"><span id="reset-question">Clear all demo workouts and choices?</span>
      <button className="primary" aria-describedby="reset-question" onClick={()=>{focus.move('heading');setDemo(initial);setFleet({});setReset(false);navigate('Journey')}}>Restart</button>
      <button ref={focus.cancel} aria-describedby="reset-question" onClick={()=>{focus.move('restart');setReset(false)}}>Cancel</button>
    </div>}
    <main>
      {notice && <div className="confirm" role="alert">{notice}<button onClick={()=>setNotice('')}>Dismiss</button></div>}
      {unavailable && <div className="confirm" role="alert">The account service is unavailable. {live?'Your trip may be out of date.':'You’re using the local demo.'}
        <button onClick={()=>void refresh()}>Try again</button></div>}
      {!unavailable && !replay && live && <ImportStatus account={account} welcome={welcomeOffer && tab==='Journey'} highlights={highlights}
        unmapped={importSummary.sets.unmapped}
        automatic={trip.events.filter(event=>event.kind==='automatic').length}
        replay={()=>start(live)} dismiss={()=>setWelcome(false)}/>}
      {tab === 'Journey' && <Miniature km={km} travelKm={travelKm} grade={grade} speed={replay?.speed??1}
        livery={paint?.teal&&km>=liveryStop.km?'earlier':undefined}
        vehicle={vehicle} inactive={trip.inactive} blocked={blocked} openClimb={openClimb} detouring={!!bypass} camp={camp}
        illustrated={illustrated} onIllustrated={setIllustrated} riding={riding} onRiding={setRiding}>
        {paint?.name&&<bdi className="nameplate">{paint.name}</bdi>}
        {restPass}
      </Miniature>}
      {tab !== 'Stats' && <Progress km={km}/>}
      {replay && <div className="playbar">
        <div className="wrap">
          <b>{arrived?'Arrived · '+date(trip.arrivedAt!):'Replay · '+replay.count+' / '+current.workouts.length}</b>
          <button ref={focus.playback} disabled={prompt && !finalFrame && tab==='Journey'}
            aria-describedby={tab==='Journey'?'journey-state journey-title '+journeyDetails:undefined}
            onClick={()=>tab!=='Journey'?navigate('Journey','train'):finalFrame ? start(current) : setReplay({...replay,playing:!replay.playing})}>
            {finalFrame?<RotateCcw/>:replay.playing && !prompt?<Pause/>:<Play/>}
            {tab!=='Journey'?'Return to replay':finalFrame?'Replay again':prompt?'Choose below':replay.playing?'Pause':'Play'}
          </button>
          <button disabled={prompt || finalFrame} aria-label={endOfHistory && !finalFrame?'Show current progress':'Next workout'} onClick={()=>{step(true);setReplay(r=>r && {...r,playing:false})}}><StepForward/></button>
          {tab==='Journey' && jump && !prompt && !finalFrame &&
            <button className="jump" title="Skip to the next choice or the end of the trip" onClick={()=>{focus.move('step');setReplay({...replay,...jump,playing:false})}}><FastForward/>Next decision</button>}
          <button aria-label="Change playback speed" aria-describedby="speed" onClick={()=>setReplay({...replay,speed:replay.speed===4?1:replay.speed*2})}><span id="speed" aria-live="polite">{replay.speed}×</span></button>
          <button onClick={end}>End replay</button>
        </div>
        {current.live && <small className="wrap replay-note">Choices here update your Hevy journey. Your workouts stay unchanged.</small>}
      </div>}
      {tab === 'Stats' ? <Stats key={account.view??(live?'live':'demo')} workouts={replay?tripWorkouts:workouts} now={replay?trip.arrivedAt??now:now} live={!!current.live} replay={!!replay} onJourney={()=>navigate('Journey')}/> : tab === 'Journey' ? <div className="wrap journey">
        <section>
          {!actionFirst && recap}
          <div aria-live="polite">
            <div id="journey-state" className="eyebrow">{!km ? <MapPin/> : <Signpost/>}{trip.inactive?'Eight days off · Cow on the tracks':label}</div>
            <h1 id="journey-title" className={title.length>17?'long-stop':undefined} ref={heading} tabIndex={-1} aria-describedby={'journey-state '+journeyDetails}>{title}</h1>
            {bypass?<><span hidden id="journey-info">{bypass.stop.name} detour. {bypass.covered} covered.</span>
              <Detour key={bypass.stop.km} progress={bypass}/></>:<p id="journey-info">{description}</p>}
          </div>
          {blocked && !(replay&&prompt) && <small className="effects">{scheduled?'You chose the detour on '+date(detourTimes[blocked.km])+'.':
            waiting?'Waiting keeps your distance safe. You can switch to the detour anytime.':
            'Automatic detour in '+daysLeft+(current.live?' ':' demo ')+(daysLeft===1?'day':'days')+'.'}</small>}
          {!actionFirst && workoutNote}
          {arrived && <small className="effects">{stations.length-1} postcards collected · {weight(trip.totalKg)} lifted</small>}
          {arrived&&!replay&&laterCount>0&&!recap&&<small className="effects">Stats includes {laterCount} more {laterCount===1?'workout':'workouts'} after arrival.</small>}
          <div className={departing?'actions departure':'actions'}>
            {arrived ? <>
              <WatchFinish key={JSON.stringify([account.view,vehicle,replay?.source.live])}
                trip={trip} vehicle={vehicle} date={date} illustrated={illustrated}/>
              <button className="secondary" onClick={()=>navigate('Trip log',{card:routeKm})}><Mail/>Narvik postcard</button>
            </>
              : replay && !prompt ? <strong>{trip.inactive?'She’s keeping your spot warm.':finalFrame?'End of workout history':waiting?'Waiting for the next workout':current.live?(last?new Date(now).toLocaleDateString('en-GB'):'At the start'):'Day '+(Math.floor(now/day)+1)}</strong>
              : live && startNote ? <button className="secondary" onClick={()=>navigate('Trip log','latest')}><BookOpen/>See last workout</button>
              : watchPrimary ? watchLast
              : live && !prompt ? !recap&&<strong>{waiting?'Saving your distance until your next workout.':'Workouts sync from Hevy.'}</strong>
              : blocked && !waiting ? <button className="primary" aria-disabled={saving} onClick={()=>choose('wait')}>Wait</button>
              : departing ? <><button className="primary" onClick={addWorkout} aria-label="Add demo workout" aria-describedby="demo-weight">
                  <Dumbbell/>Add demo workout <span id="demo-weight">{weight(other)}</span>
                </button>{race}</>
              : <><button className="primary" onClick={addWorkout}><Dumbbell/>{waiting ? power ? 'Add leg workout' : 'Add working sets' : 'Add demo workout'}</button>
                <small>{sample}</small></>}
            {blocked && <button className="secondary" aria-disabled={saving} onClick={()=>choose('detour')}><Route/>Take detour (+{blocked.detour} km)</button>}
            {arrived && <button className="arrival-map" onClick={()=>navigate('Route')}><Route/>See the route</button>}
          </div>
          {current.live&&blocked&&<small className="choice-progress" role="status">{saving?
            (choiceStatus==='wait'?'Saving your choice to wait…':'Saving your detour…'):''}</small>}
          {choiceStatus==='failed'&&<small className="effects choice-failure" role="alert">Couldn’t confirm your choice. Check your trip and try again.</small>}
          {actionFirst && (recap||workoutNote)}
          {camp&&<small className="effects" aria-live="polite"><b>Berta’s excuse</b> · {camp==='tent'
            ?'“The conductor pitched a tent. I’m holding down the timetable.”'
            :'“The conductor planted a vegetable garden. I’m inspecting the carrots. One by one.”'}</small>}
          {replay && (trip.stops.length>0||highlights) && (prompt||finalFrame||!replay.playing) && <div className="replay-links">{highlights}{compare}</div>}
          {!replay && <div className="replay-links">
            {!watchPrimary && !inRecap && watchLast}
            {!welcomeOffer && highlights}
            {compare}
            {!departing && race}
            <PastRaceButton key={'past-'+(account.view??'demo')} source={current} illustrated={illustrated}/>
            <button onClick={()=>start({...initial,workouts:tour})}><Play/>Try a full trip</button>
            <RailSound key={'sound-'+(account.view??'demo')} travel={travelKm} cow={trip.inactive} station={reached?.name}/>
            {workouts.length>0 && <button onClick={()=>start(current)}><History/>Replay my trip</button>}
            {!arrived && <Experiment key={account.view??'demo'} vehicle={vehicle} trip={trip}
              last={last} now={now} date={date}
              preview={(workout,at)=>previewWorkout(tripWorkouts,trip,vehicle,choices,detourTimes,at,workout)}
              onAdd={live?undefined:recordWorkout}/>}
            {!live && workouts.length>0 && !arrived && <button onClick={()=>{
              if(!trip.inactive)focus.revealPass()
              setDemo({...demo,clock:now+day*skipDays})
            }}><CalendarPlus/>Skip {skipDays} demo days</button>}
          </div>}
        </section>
        <aside>
          <label className="row vehicle"><Icon/>Vehicle
            <select value={vehicle} onChange={event => update({ ...current, vehicle: event.target.value as Vehicle })}>
              {(Object.keys(vehicles) as Vehicle[]).map(v => <option key={v} value={v}>{vehicles[v].label} · {weight(masses[v])}</option>)}
            </select><ChevronDown className="caret"/>
          </label>
          {arrived?<ArrivalTicket trip={trip} date={date} ascent={totalAscent}/>:<>
          <div className="row"><Fuel/>Leg power<strong>{fuel(legKg)}{hill && <small> / {weight(target)}</small>}</strong></div>
          {hill && <progress aria-label="Leg power for next climb" aria-valuetext={tank} value={Math.min(legKg,target)} max={target}/>}
          {trip.detour&&<button className="row station-link" onClick={()=>navigate('Route',trip.detour!.km)}><Route/>Detour<strong>{distance(detourKm)} remaining</strong></button>}
          {!trip.detour&&next?.muscle&&<button className="row station-link" onClick={()=>navigate('Route',next.km)}><Signpost/>{next.name}<strong>{setCount(next.sets!,next.muscle)}</strong></button>}
          {hill?<button className="row next" onClick={()=>navigate('Route',hill.km)}><MountainSnow/>{hill.name}<strong>{hill.climb} m climb</strong></button>
            :<div className="row next"><MountainSnow/>No climbs left</div>}
          {climbInfo && <small>{climbInfo.aheadKm?distance(climbInfo.aheadKm)+' ahead':'At the climb'} · Requires {weight(target)} of leg power</small>}
          {station && <button className="row station-link" onClick={()=>navigate('Route',station.km)}><MapPin/>{station.name}<strong>{distance(station.km-km+detourKm)} to go</strong></button>}
          {hasTimetable && <button className="row station-link" onClick={()=>navigate('Trip log','timetable')}><CalendarClock/>Your timetable</button>}
          {reached && <button className="row station-link" onClick={()=>navigate('Trip log',{card:reached.km})}><Mail/>{reached.name} postcard</button>}
          </>}
          {!replay&&!reset&&<TrainWorkshop key={JSON.stringify([account.view,vehicle])} vehicle={vehicle} km={km}
            paint={paint} apply={next=>setFleet(old=>({...old,[vehicle]:next}))}/>}
        </aside>
      </div> : tab === 'Route' ? <section className="wrap list route-page">
        <RouteMap key={focusKm} trip={trip} vehicle={vehicle} focusKm={focusKm} waiting={waiting} back={()=>navigate('Journey','train')}/>
      </section> : <section className="wrap list">
        <h1>Trip log</h1>
        <p>{vehicles[vehicle].label} · {distance(km)} along the route · {number(totalAscent)} m climbed · {weight(trip.totalKg)} lifted in {trip.workoutCount} {current.live?'Hevy':'demo'} {trip.workoutCount===1?'workout':'workouts'}</p>
        {!arrived && (bypass||trip.detourTravelKm>0) && <p>{distance(travelKm)} travelled, including {distance(trip.detourTravelKm)} on detours.</p>}
        {bypass && <p>{bypass.stop.name} detour · {bypass.summary}</p>}
        {arrived && !replay && laterCount>0 && <p>Stats includes {laterCount} more {laterCount===1?'workout':'workouts'} after arrival.</p>}
        {trip.workoutCount>0 && <div className="trip-actions">
          {highlights}
          <WeeklyJournal key={account.view??'demo'} workouts={tripWorkouts} trip={trip} live={!!current.live} now={now}
            vehicle={vehicle} choices={choices} detourTimes={detourTimes} date={date}/>
          {!replay && <button className="secondary" onClick={()=>start(current)}><History/>Replay my trip</button>}
          {compare}
          {restPass}
        </div>}
        <Postcards vehicle={vehicle} km={km} crossings={trip.crossings} date={date} illustrated={illustrated}
          request={typeof focusTarget==='object'?focusTarget:undefined}/>
        {arrived ? <>
          <h2>Arrival in Narvik</h2>
          <p>{date(trip.arrivedAt!)} · {distance(km+trip.detourTravelKm)} travelled, including {distance(trip.detourTravelKm)} on detours.</p>
        </> : <Timetable key={JSON.stringify([account.view,vehicle,blocked?.km,replay?.count])}
          history={tripWorkouts} trip={trip} vehicle={vehicle} now={now} choices={choices} detourTimes={detourTimes}
          date={date} focus={focusTarget==='timetable'} back={()=>navigate('Journey','train')}/>}
        {(trip.events.length>0 || blocked) && <h2>Travel history</h2>}
        {trip.events.slice().reverse().map(event => <p key={event.km}><small>{date(event.at)} · {distance(event.km)}</small>{event.message}</p>)}
        {blocked && <p>Stopped at {blocked.name}. {distance(trip.bankedKm)} saved.</p>}
        <WorkoutHistory key={account.view??'demo'} workouts={tripWorkouts} effects={trip.workoutEffects} vehicle={vehicle} date={date} linked={!!current.live}
          openLatest={focusTarget==='latest' && !!current.live} watch={watch}/>
        {!workouts.length && <p>{current.live?'Your imported workouts will appear here.':'Add a demo workout on the Journey screen to start your log.'}</p>}
        <button className="secondary" onClick={() => navigate('Journey')}>Back to journey</button>
      </section>}
    </main>
    {screening && <WorkoutReplay screening={screening} illustrated={illustrated} riding={riding} close={()=>setScreening(null)}
      availableKm={vehicle===screening.vehicle?km:0} postcard={card=>{
        setScreening(null)
        navigate('Trip log',{card})
      }}/>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
