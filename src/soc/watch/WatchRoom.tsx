import {lazy,Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Building,Studio} from './World.tsx'
import {radio} from './radio.ts'
import {gear,rooms,rules,type Room} from './rules.ts'
import type {Scene} from './studio.ts'
import {Pixel} from '../Pixel.tsx'
import {Progression} from './Progression.tsx'
import {awards,position} from './career.ts'
import {byUrgency,changes,handover} from './handover.ts'
import {advance,balance,buy,cost,openIncident,respond} from './engine.ts'
import {assign,briefs,report,reveal,technique,type Response} from './briefs.ts'
import {Monitor,Debrief,type Receipt} from './Monitor.tsx'
import type {Workout} from '../../game/engine.ts'
import {assignOpen,validImport,type Import} from './save.ts'
import {useSave} from './useSave.ts'
import './watch.css'

// Load the public calendar only after the player requests the comparison.
const Trends=lazy(()=>import('./Trends.tsx').catch(()=>({
  default:()=><p role="alert">The CVE calendar could not load. Reload the page to try again.</p>,
})))

type Props = {workouts:Workout[],view?:string,live:boolean,unavailable:boolean,exit:()=>void}

export default function WatchRoom({workouts,view,live,unavailable,exit}:Props) {
  const [linked,link]=useState<Import>()
  const [failed,fail]=useState(false)
  const [retry,refresh]=useState(0)
  const demo=useMemo(()=>({scope:'demo',lifts:live?[]:workouts.map((w,index)=>({
    key:'trip-'+index,volume:w.legs+w.other,at:w.at,
  }))}),[live,workouts])
  useEffect(()=>{
    if(!live||!view) return
    const controller=new AbortController()
    async function read() {
      try {
        const response=await fetch('/api/soc/workouts',{cache:'no-store',
          headers:{'X-Journey-View':view!},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])})
        if(!response.ok) throw Error()
        const data:unknown=await response.json()
        if(!validImport(data)) throw Error()
        if(!controller.signal.aborted) {link(data);fail(false)}
      } catch {if(!controller.signal.aborted) fail(true)}
    }
    void read()
    return ()=>controller.abort()
  },[workouts,live,view,retry])
  const feed=live?linked:demo
  const warning=(failed||unavailable||(live&&!view))&&<div className="soc-warning" role="alert">
    Workout import unavailable. Your save is intact.
    <button className="bp-key" onClick={()=>live&&view&&!unavailable?refresh(n=>n+1):location.reload()}>Retry import</button>
  </div>
  if(!feed) return <div className="soc watch"><main>{warning||<p role="status">Reading workout credits…</p>}
    <button onClick={exit}>Station cases</button></main></div>
  return <Desk key={feed.scope} feed={feed} exit={exit} warning={warning}/>
}

function Desk({feed,exit,warning}:{feed:Import,exit:()=>void,warning:React.ReactNode}) {
  const demo=feed.scope==='demo'
  const {session,set,delivery,received,warning:storageWarning}=useSave(feed,demo?feed.lifts.length:0,exit)
  const [active,inspect]=useState<number>()
  const [floor,move]=useState<Room>()
  const [visit,arrive]=useState(0)
  const visited=useRef(false)
  function nextBroadcast() {
    try {
      const key='narvik.watch.v1.radio.'+feed.scope
      const index=Number(localStorage.getItem(key))
      if(!Number.isSafeInteger(index)||index<0) return
      arrive(index)
      localStorage.setItem(key,String(index+1))
    } catch { /* The main save supplies the storage warning. */ }
  }
  useEffect(()=>{
    if(visited.current) return
    visited.current=true
    nextBroadcast()
  },[feed.scope])
  const broadcast=radio(visit)
  // Use the visit’s quiet aside on the first clear desk only.
  const firstClear=useRef(session.watch.fixes+Number(session.watch.open.length>0))
  const quiet=session.watch.fixes===firstClear.current?broadcast.quiet:''
  const [receipt,show]=useState<Receipt>()
  const [pet,setPet]=useState(false)
  const [erase,confirmErase]=useState(false)
  function clearWatches() {
    try {
      for(const key of Object.keys(localStorage)) {
        if(key.startsWith('narvik.watch.v1.')||key==='narvik.soc.mode') localStorage.removeItem(key)
      }
      exit()
    } catch {received({text:'Storage is unavailable. Could not clear local saves.'})}
  }
  const trends=useRef<HTMLDialogElement>(null)
  const [comparing,compare]=useState(false)
  const screen=useRef<HTMLDivElement>(null)
  const desk=useRef<HTMLHeadingElement>(null)
  const briefing=useRef<HTMLDivElement>(null)
  const action=useRef<'skip'|'workout'|'leave'|'tab'|null>(null)
  const mounted=useRef(false)
  const {watch:s}=session
  const incident=s.open.find(i=>i.id===active)
  // A second tab can progress a major without changing its incident ID.
  // Never carry a selected response or a receipt into that different stage.
  useEffect(()=>{
    if(delivery) setPet(false)
    if(!delivery?.external) return
    if(active!==undefined||receipt) action.current='tab'
    inspect(undefined)
    show(undefined)
    move(undefined)
    confirmErase(false)
  },[delivery])
  useEffect(()=>{
    if(active!==undefined&&!incident&&(!receipt||receipt.choice.grade==='wrong')) {
      inspect(undefined)
      show(undefined)
    }
  },[active,incident,receipt])
  const credits=balance(s)
  const sessions=Object.keys(s.seen).length
  const queue=s.open.toSorted(byUrgency)
  const major=queue.find(i=>i.level==='Major')
  const priority=queue[0]
  const room=floor??priority?.room??s.ledger.findLast(item=>item.room)?.room??'Mail Gateway'
  const standing=position(s)
  const scene:Scene={
    state:s.leave?'leave':major?'storm':s.health<50?'dim':s.health<80?'busy':'warm',
    equipment:s.equipment,rank:standing.rank,
    focus:rooms.indexOf(major?.room??room),clear:rooms.map(r=>s.open.every(i=>i.room!==r)),
    weather:s.duty%3===1?'snow':s.duty%3===2?'rain':'clear',
    delivery:!!delivery?.parcel,pet,cheer:!!receipt&&receipt.choice.grade!=='wrong',prop:broadcast.prop,
  }
  const next=briefs.filter(b=>b.room===room).sort((a,b)=>(session.counts[a.id]??0)-(session.counts[b.id]??0))[0]
  useLayoutEffect(()=>{
    if(!mounted.current) {mounted.current=true;return}
    if(action.current==='tab') {
      action.current=null
      briefing.current?.focus({preventScroll:true})
      briefing.current?.scrollIntoView({block:'start'})
      return
    }
    if(action.current) return
    const target=receipt||incident?screen.current:desk.current
    target?.focus({preventScroll:true})
    // A long debrief can replace a much taller investigation while the
    // player is scrolled to the confirmation. Start with the price and verdict.
    target?.scrollIntoView({block:receipt?'start':'nearest'})
  },[active,receipt])
  // Keep feedback in view after direct actions, even when the day did
  // not change. Passive refreshes must never pull the reader off a report.
  useLayoutEffect(()=>{
    const source=action.current
    action.current=null
    const note=briefing.current
    if(!source||!note) return
    if(source==='skip') note.focus({preventScroll:true})
    const {top,bottom}=note.getBoundingClientRect()
    if(source==='skip'||top<0||bottom>innerHeight) note.scrollIntoView({block:'start'})
  },[s])
  function investigate(id:number) {
    const copy=structuredClone(session)
    reveal(copy,id)
    if(!set(copy)) return
    move(s.open.find(i=>i.id===id)?.room)
    setPet(false)
    inspect(id)
    show(undefined)
  }
  function install(item:number) {
    const copy=structuredClone(session)
    if(buy(copy.watch,item)) set(copy)
  }
  function apply(choice:Response) {
    if(!incident) return
    const copy=structuredClone(session)
    if(!respond(copy.watch,incident.id,choice.grade)) return
    assignOpen(copy)
    if(!set(copy)) return
    received(undefined)
    const prior=awards(s)
    const gains=awards(copy.watch).filter((a,n)=>a.earned&&!prior[n].earned).map(a=>a.name)
    const after=position(copy.watch)
    const promotion=after.rank>standing.rank?after.title:undefined
    const points=after.points-standing.points
    const {brief,details}=report(session,incident)
    show({choice,gains,promotion,points,
      toward:after.next?(after.next[0]-after.points)+' to '+after.next[1]:undefined,
      lesson:details.lesson,mapping:technique(brief,details),spent:credits-balance(copy.watch),
      delta:copy.watch.health-s.health,follow:incident.target,
      continues:choice.grade!=='wrong'&&copy.watch.open.some(i=>i.id===active)})
  }
  function workout() {
    const copy=structuredClone(session)
    const day=s.day+Number(s.day===s.lastWorkout)
    advance(copy.watch,day,[{key:'demo-'+day,day,volume:100}])
    assignOpen(copy)
    if(!set(copy)) return
    action.current='workout'
    if(day>s.day) nextBroadcast()
    setPet(false)
    received(changes(s,copy.watch,copy))
  }
  function toggleLeave() {
    const copy=structuredClone(session)
    copy.watch.leave=!s.leave
    setPet(false)
    if(!set(copy)) return
    action.current='leave'
    inspect(undefined)
    show(undefined)
    received(undefined)
  }
  function skip(days:number) {
    const copy=structuredClone(session)
    advance(copy.watch,s.day+days)
    setPet(false)
    assignOpen(copy)
    if(!set(copy)) return
    inspect(undefined)
    show(undefined)
    action.current='skip'
    if(!s.leave) nextBroadcast()
    received(changes(s,copy.watch,copy))
  }
  function nextCase() {
    received(undefined)
    const copy=structuredClone(session)
    const i=openIncident(copy.watch,next.severity,'routine',next.room)
    if(!i) return
    assign(copy,i,next)
    reveal(copy,i.id)
    if(set(copy)) inspect(i.id)
  }
  return <div className="soc watch">
    <header>
      <div className="bp-logo"><Pixel name="weights"/><div>Breach <b>Press</b><em>Lift heavy. Patch often.</em></div></div>
      <button className="watch-trends" aria-haspopup="dialog" onClick={()=>{
        compare(true)
        trends.current?.showModal()
      }}>CVE trends</button>
      <button onClick={exit}>Station cases</button>
      <a href="/" aria-label="Back to Journey"><Pixel name="left"/>Journey</a>
    </header>
    <main>
      <dialog className="watch-panel cve-panel" ref={trends} aria-labelledby="trends-label" onClose={()=>compare(false)}>
        <div className="cve-top">
          <h2 id="trends-label">Gym days &amp; CVEs</h2>
          <button className="bp-key" onClick={()=>trends.current?.close()}>Close</button>
        </div>
        {comparing&&<Suspense fallback={<p role="status">Opening the publication calendar…</p>}>
          <Trends timestamps={demo?null:feed.lifts.map(lift=>lift.at)}/>
        </Suspense>}
      </dialog>
      <Studio scene={scene} pet={()=>setPet(!pet)}/>
      <div className="bp-dialogue" tabIndex={-1} ref={briefing}>
        <b><Pixel name="phone"/>Pip</b>
        <span role="status">{handover(session,queue,delivery,quiet,incident)}
          {pet&&<span className="watch-cat-reply">{broadcast.cache}</span>}
        </span>
      </div>
      {warning}
      {storageWarning&&<p className="soc-warning" role="alert">{storageWarning}</p>}
      <div className="watch-bars">
        <div><Pixel name="bolt"/>{credits} credits</div>
        <div><span className="watch-meter" aria-hidden="true">{Array.from({length:10},(_,n)=><i key={n} data-lit={s.health>n*10}/>)}</span>Health {s.health}</div>
        <button onClick={toggleLeave}>{s.leave?'End leave':'Take leave'}</button>
        {demo&&<span className="watch-demo-action">
          <button className="bp-key" onClick={workout} aria-describedby={s.day===s.lastWorkout?'watch-next-day':undefined}>Log demo workout</button>
          {s.day===s.lastWorkout&&<small id="watch-next-day">Advances one day</small>}
        </span>}
      </div>
      <Progression watch={s} install={install}/>
      <div className="watch-desk" data-reading={!!(receipt||incident)}>
        <section aria-labelledby="watch-desk">
          <h1 id="watch-desk" ref={desk} tabIndex={-1}>Night watch <span>{demo?'Demo':'Hevy'} · Day {s.day-s.started+1}</span></h1>
          {s.leave?<div className="watch-quiet">Reports and health are paused.</div>:queue.map(i=><button key={i.id} className="watch-slip" data-level={i.level} aria-current={i.id===active||undefined} onClick={()=>investigate(i.id)}>
            <Pixel name="inbox"/>
            <span>
              <small>{i.room} · {i.level}{i.level==='Major'?' '+i.stage+'/'+rules.majorStages:''}</small>
              {report(session,i).brief.title}
              <span className="watch-price">{cost(i)} credits{cost(i)>credits?' · '+(cost(i)-credits)+' short':''}</span>
            </span>
            <Pixel name="right"/>
          </button>)}
          {!s.leave&&!s.open.length&&!receipt&&<div className="watch-quiet"><h2>{s.pending.length?'No open reports':'All clear'}</h2><p>{s.fixes} resolved in total.</p>
            {demo&&<button className="bp-key" onClick={()=>{show(undefined);nextCase()}}>Next report <Pixel name="right"/></button>}
          </div>}
          {!s.leave&&<aside className="watch-radio"><b><Pixel name="phone"/>{broadcast.speaker}</b>{broadcast.line}</aside>}
          <details className="watch-log">
            <summary>Shift log · {s.fixes} resolved</summary>
            <p>{session.trainingCases} station repairs carried over · {sessions} {sessions===1?'workout':'workouts'} seen</p>
            <p>Only new workouts earn credits, once a day. Full reward · {rules.workout} plus 0–{rules.maxBonus} against your own eight-week median.</p>
            <p>After {rules.fullLimit} full rewards in {rules.window} days, another workout pays {rules.reduced} credits. Reduced rewards don’t extend the limit.</p>
            <ol>{s.ledger.toReversed().map((item,index)=><li key={index}>
              <span>Day {item.day-s.started+1} · {item.kind==='equipment'&&item.ref!==undefined?gear[item.ref].name:item.kind} {item.room}</span>
              <strong>{item.amount>0?'+':''}{item.amount}</strong>
            </li>)}</ol>
            {erase?<div>
              <p>Erase all Night watch saves on this browser, including other profiles? Station cases and Journey stay intact.</p>
              <button onClick={()=>confirmErase(false)}>Cancel</button>
              <button className="bp-key" onClick={clearWatches}>Confirm erase</button>
            </div>:<button onClick={()=>confirmErase(true)}>Erase Night watch saves</button>}
          </details>
          {demo&&<div className="watch-skip">
            <button onClick={()=>skip(1)}>Skip a day</button>
            <button onClick={()=>skip(7)}>Skip a week</button>
          </div>}
        </section>
        <div className="watch-screen" ref={screen} tabIndex={-1}>
          {receipt?<Debrief receipt={receipt} back={()=>{if(receipt.continues&&incident) return investigate(incident.id)
              if(receipt.choice.grade!=='wrong') inspect(undefined)
              show(undefined)}}/>:
            incident?<Monitor key={[incident.id,incident.stage,incident.level,session.cases[incident.id].variant].join('-')} session={session} incident={incident} apply={apply} close={()=>inspect(undefined)}/>:
              <Building room={room} watch={s} go={target=>{
                move(target)
                const ticket=queue.find(i=>i.room===target)
                if(ticket) investigate(ticket.id)
              }}/>}
        </div>
      </div>
    </main>
    <footer>Simulation · No changes to Journey or Hevy. Saves stay in this browser.</footer>
  </div>
}
