import {lazy, Suspense, useEffect, useMemo, useRef, useState} from 'react'
import {ArrowRight, Check, ChevronRight, CircleCheck, Dumbbell, RotateCcw, X} from 'lucide-react'
import type {Workout} from '../game/engine.ts'
import {network, readActions, resolve, responses, sampleCredits, startingCredits, stationProgress, systems, workoutCredits, type Action, type Station} from '../game/soc.ts'
import {answerCall, callChoices, callFinding, maxCalls, restDays} from '../game/shift.ts'
import {findings, sites, severities, type Finding, type Site, type Severity} from '../game/socFindings.ts'
import NetworkMap from './NetworkMap.tsx'
import {ControlRoom} from './ControlRoom.tsx'
import {Pixel} from './Pixel.tsx'
import {PatchBook, StationCard} from './Patches.tsx'
import {useShift} from './useShift.ts'
import '@fontsource/jersey-10/latin-400.css'
import './soc.css'

function startsOnWatch() {
  if(location.hash) return location.hash==='#watch'
  try {return localStorage.getItem('narvik.soc.mode')==='watch'} catch {return false}
}
const showStations=()=>{location.hash='stations'}
const loadWatch=()=>import('./watch/WatchRoom.tsx')
const openingWatch=startsOnWatch()?loadWatch().catch(()=>undefined):undefined
const WatchRoom=lazy(async()=>await openingWatch??loadWatch())
const key='narvik.soc.v1'
const pages={Inbox:'inbox','Case files':'files',Systems:'cpu','Activity log':'log'} as const
type Page=keyof typeof pages
type Filters={site?:Site, severity?:Severity, status:'Open'|'Resolved', search:string}
const initial:Filters={status:'Open',search:''}
const number=(n:number)=>n.toLocaleString('en-US')
const credits=(n:number)=>number(n)+(n===1?' credit':' credits')
function load() {
  try {return readActions(localStorage.getItem(key))} catch {return []}
}
const narrow='(max-width: 780px)'
type Panel='help'|'workouts'|'reset'|'patches'
type Props={view?:string,workouts:Workout[],live:boolean,demoTime:number,unavailable:boolean}

function ActivityLog({actions,earned,answered,inspect}:{actions:Action[],earned:number,answered:number,inspect:(f:Finding)=>void}) {
  return <section className="soc-history">
    <p>Journey workouts · {credits(earned)} &nbsp; / &nbsp; Standby calls answered · {answered}</p>
    {actions.toReversed().map((action,i)=>{
      if(action==='sample') return <div key={i}><Dumbbell/>Sample workout<b>+{credits(sampleCredits)}</b></div>
      const f=findings.find(f=>f.id===action)!
      return <button key={i} onClick={()=>inspect(f)} aria-haspopup="dialog">
        <CircleCheck/><span>{f.title}<small>{f.site} · {f.asset}</small></span><b>−{credits(f.cost)}</b><ChevronRight/>
      </button>
    })}
    <div><Pixel name="bolt"/>Starting balance<b>+{credits(startingCredits)}</b></div>
  </section>
}

function CaseList({rows,current,inspect,modal}:{rows:Finding[],current?:Finding,inspect:(f:Finding)=>void,modal:boolean}) {
  return <div className="bp-rows">
    {rows.map(f=><button className="soc-row" data-level={f.severity} key={f.id} onClick={()=>inspect(f)}
      aria-haspopup={modal?'dialog':undefined} aria-current={!modal && f.id===current?.id?'true':undefined}>
      <span className="bp-risk" aria-hidden="true">{f.id<0?<Pixel name="alarm"/>:<><i/><i/><i/><i/></>}</span>
      <span><b>{f.title}</b><small><em>{f.id<0?'Standby call':f.severity}</em> · {systems[f.site].name} / {f.site}</small></span>
      <span className="bp-cost">{f.cost?<><Pixel name="bolt"/>{f.cost}</>:'Free'}</span>
    </button>)}
  </div>
}

export default function Soc(props:Props) {
  const [watch,enter]=useState(startsOnWatch)
  useEffect(()=>{
    const change=()=>enter(location.hash==='#watch')
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{
    try {
      if(watch) localStorage.setItem('narvik.soc.mode','watch')
      else if(location.hash==='#stations') localStorage.removeItem('narvik.soc.mode')
    } catch { /* The desk will show its own storage warning. */ }
  },[watch])
  return watch?<Suspense fallback={<main className="soc-loading" role="status">Opening the night watch…</main>}>
    <WatchRoom {...props} exit={showStations}/>
  </Suspense>:<Stations {...props}/>
}

function Stations({workouts,live,demoTime,unavailable}:Props) {
  const [page,setPage]=useState<Page>('Inbox')
  const [actions,setActions]=useState(load)
  const [temporary,setTemporary]=useState(false)
  const [filters,setFilters]=useState<Filters>(initial)
  const [panel,setPanel]=useState<Panel>()
  const [chosen,setChosen]=useState<Finding>()
  const [compact,setCompact]=useState(()=>matchMedia(narrow).matches)
  const [choice,setChoice]=useState('')
  const [wrong,setWrong]=useState('')
  const [notice,setNotice]=useState('')
  const [reaction,setReaction]=useState<'cat'|'fixed'>()
  const dialog=useRef<HTMLDialogElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const caseHeading=useRef<HTMLHeadingElement>(null)
  const rowIndex=useRef(0)
  const {shift,offline,update,restart}=useShift(workouts,live,demoTime)
  const earned=useMemo(()=>workouts.reduce((sum,w)=>sum+workoutCredits(w),0),[workouts])
  const {open,balance,practice,spent,canPractice}=network(actions,earned)
  const stations=stationProgress(open)
  const secured=stations.map(s=>s.remaining.length===0)
  const selected=stations.find(s=>s.site===filters.site)
  const calls=shift.pending.map(callFinding)
  const priorities=[...calls,...open.filter((f,i)=>open.findIndex(item=>item.site===f.site)===i)]
  const resolved=filters.status==='Resolved'
  const rows=page==='Inbox'?priorities:page==='Case files'?
    [...calls,...findings].filter(f=>actions.includes(f.id)===resolved &&
      (!filters.site||f.site===filters.site) && (!filters.severity||f.severity===filters.severity) &&
      [f.title,f.asset,f.site,systems[f.site].name,'NV-'+f.id].some(value=>value.toLowerCase().includes(filters.search.trim().toLowerCase()))):[]
  const modal=compact||page==='Activity log'
  const finding=chosen??(!modal?rows[0]:undefined)
  const station=stations.find(s=>s.site===finding?.site)
  const call=!!finding && finding.id<0
  const fixed=finding && (call?!shift.pending.includes(-finding.id):actions.includes(finding.id))
  const next=call ? rows.find(f=>f.id<0 && f.id!==finding?.id) : station?.remaining.find(f=>page==='Inbox'||rows.includes(f))
  const cost=finding?.cost??0
  const done=!open.length
  const total=open.length+calls.length
  const showing=panel??(modal?chosen:undefined)

  useEffect(()=>{
    document.title='Breach Press · Lift heavy. Patch often.'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content','#100f20')
    function refresh(e:StorageEvent) {
      if(e.key===key||e.key===null) setActions(load())
    }
    const query=matchMedia(narrow)
    const resize=()=>setCompact(query.matches)
    query.addEventListener('change',resize)
    window.addEventListener('storage',refresh)
    return ()=>{
      query.removeEventListener('change',resize)
      window.removeEventListener('storage',refresh)
    }
  },[])
  useEffect(()=>{
    if(!reaction) return
    const timer=setTimeout(()=>setReaction(undefined),2400)
    return ()=>clearTimeout(timer)
  },[reaction])
  useEffect(()=>{
    if(!showing) {dialog.current?.close();return}
    dialog.current?.showModal()
    dialog.current?.scrollTo(0,0)
    dialog.current?.querySelector('h2')?.focus()
  },[showing,fixed])
  useEffect(()=>{
    if(chosen && !modal && !panel && (fixed||!choice)) caseHeading.current?.focus({preventScroll:true})
  },[chosen,fixed,modal,panel])
  function clearCase() {
    setChosen(undefined);setChoice('');setWrong('');setNotice('')
  }
  function navigate(target:Page,filter:Filters=initial) {
    clearCase()
    setPanel(undefined)
    setPage(target)
    setFilters(filter)
    heading.current?.focus({preventScroll:true})
  }
  function visit(s:Station) {
    navigate('Case files',{...initial,site:s.site,status:s.remaining.length?'Open':'Resolved'})
  }
  function inspect(f:Finding) {
    rowIndex.current=Math.max(0,rows.findIndex(item=>item.id===f.id))
    clearCase()
    setChosen(f)
  }
  function dismiss() {
    if(panel) setPanel(undefined)
    else clearCase()
  }
  function save(next:Action[]) {
    setActions(next)
    try {
      if(next.length) localStorage.setItem(key,JSON.stringify(next))
      else localStorage.removeItem(key)
      setTemporary(false)
    } catch {setTemporary(true)}
  }
  function sample() {
    if(!canPractice) return
    save([...actions,'sample'])
    if(!live) update(s=>({...s,quiet:0}))
    setNotice('Sample workout added. +'+credits(sampleCredits)+'.')
    setPanel(undefined)
  }
  function apply(f:Finding) {
    if(choice!==f.fix) {
      const other=findings.find(item=>item.fix===choice)
      setWrong(other?'That action would fix “'+other.title+'”. Review the evidence. No credits spent.':'That won’t settle this call. Read the report and try again.')
      return
    }
    if(call) update(s=>answerCall(s,f,choice))
    else save(resolve(actions,earned,f,choice))
    setChosen(f)
    setReaction('fixed')
    setNotice('')
  }
  const addSample=<button className="bp-primary" onClick={sample}>Use sample workout · +{sampleCredits}</button>
  const caseView=finding && station && <section className="bp-case" data-level={finding.severity} key={finding.id}>
    <div className="bp-meta"><em>{call?'Standby call':finding.severity}</em>{!call && <span>NV-{finding.id}</span>}<span>{finding.asset}</span></div>
    <h2 id="bp-case-title" ref={caseHeading} tabIndex={-1}>{finding.title}</h2>
    {fixed ? <>
      <p className="soc-win"><Pixel name="check"/>{call?'Call resolved':done?'Network secured':station.remaining.length?'Vulnerability resolved':finding.site+' secured'}</p>
      {!call && <StationCard station={station} result/>}
      <h3>Applied fix</h3>
      <p>{finding.fix}</p>
      <p>{call?'No credits spent':credits(cost)+' spent'} · {credits(balance)} remaining</p>
      <div className="soc-actions">
        <button className="bp-key" onClick={dismiss}>Done<Check/></button>
        {next && page!=='Activity log' && !resolved ?
          <button className="bp-primary" onClick={()=>inspect(next)}>Next fix <ArrowRight/></button> :
          <button className="bp-primary" onClick={()=>{clearCase();setPanel('patches')}}>View patches <ArrowRight/></button>}
      </div>
    </> : <>
      <p>{finding.evidence}</p>
      <fieldset>
        <legend>Choose your response</legend>
        {(call?callChoices(finding):responses(finding)).map((option,i)=><label key={option}>
          <input type="radio" name="response" checked={choice===option} onChange={()=>{setChosen(finding);setChoice(option);setWrong('')}}/>
          <span aria-hidden="true">{'ABC'[i]}</span>{option}
        </label>)}
      </fieldset>
      {wrong && <p className="soc-warning" role="alert">{wrong}</p>}
      {notice && <p className="soc-win" role="status">{notice}</p>}
      {!call && balance<cost ? <>
        <p>You need {credits(cost-balance)} more to make this repair. Workouts in Journey count, or use an 11 t sample here.</p>
        {addSample}
      </> : <div className="soc-actions">
        <span>{call?'Free response':credits(balance)+' available'}</span>
        <button className="bp-primary" disabled={!choice || !!wrong} onClick={()=>apply(finding)}>
          {call?'Resolve call':<>Apply fix <Pixel name="bolt"/>{cost}</>}
        </button>
      </div>}
    </>}
  </section>

  const pip=reaction==='cat'?'That’s Cache. She’s our head of mouse control.':reaction==='fixed'?'Nice work. I’ll let the crew know.':
    calls.length ? 'Beacon’s on! '+calls.length+(calls.length===1?' standby call':' standby calls')+' after a training break. Answer for free.':
    done ? 'All six stations secured. You resolved every vulnerability!':
    balance===0 ? 'Out of credits? Open Workouts to try a practice set.':
    !actions.length && balance===startingCredits ? 'Night shift, you and me. Eight credits can clear Hamburg or fix one critical issue.':
    shift.quiet>=restDays ? 'Standby duty. I’ll pick up new calls on days without training.':
    'I’m watching the line. Pick a case and I’ll pull up the report.'
  const setFilter=(filter:Filters)=>{clearCase();setFilters(filter)}
  return <div className="soc">
    <header>
      <div className="bp-logo"><Pixel name="weights"/><div>Breach <b>Press</b><em>Lift heavy. Patch often.</em></div></div>
      <button className="soc-balance" onClick={()=>setPanel('workouts')}><Pixel name="bolt"/><b>{number(balance)}</b> repair {balance===1?'credit':'credits'}</button>
      <button className="bp-primary bp-workouts" onClick={()=>setPanel('workouts')}>Workouts <b aria-hidden="true">+</b></button>
      <button className="bp-help" onClick={()=>setPanel('help')} aria-label="How to play">?</button>
      <a href="/" aria-label="Back to Journey"><Pixel name="left"/>Journey</a>
    </header>
    <main>
      <ControlRoom secured={secured} mood={reaction??(calls.length?'alarm':'watch')} pet={()=>setReaction('cat')}/>
      <div className="bp-dialogue"><b><Pixel name="phone"/>Pip</b><span role="status">{pip}</span>
        <a href="#watch" className="bp-primary bp-watch">Night watch <Pixel name="right"/></a>
      </div>
      {unavailable && <p className="soc-warning" role="alert">{live?'Hevy credits may be out of date.':'Account service unavailable. Using demo workouts.'} Return to Journey to retry.</p>}
      {(temporary||offline) && <p className="soc-warning" role="alert">Storage unavailable. Changes will be lost on reload.</p>}
      {balance<0 && <p className="soc-warning">Your current workouts cover fewer credits than you spent. Earn {credits(-balance)} to reach zero. Your repairs are safe.</p>}
      {notice && (!finding||modal&&!chosen) && <p className="soc-win" role="status">{notice}</p>}
      <nav aria-label="Security operations">
        {(Object.keys(pages) as Page[]).map(name=><button key={name} aria-current={page===name?'page':undefined} onClick={()=>navigate(name)}>
          <Pixel name={pages[name]}/>{name}
        </button>)}
        <button className="bp-collection" onClick={()=>setPanel('patches')}><Pixel name="star"/><span>Patch collection</span> {secured.filter(Boolean).length}/6</button>
      </nav>
      <h1 ref={heading} className="bp-sr" tabIndex={-1}>{page}</h1>
      {page==='Case files' && <>
        {selected && <StationCard station={selected}/>}
        <div className="soc-filters">
          <input type="search" placeholder="Search findings…" aria-label="Search findings" value={filters.search} onChange={e=>setFilter({...filters,search:e.target.value})}/>
          <select aria-label="Status" value={filters.status} onChange={e=>setFilter({...filters,status:e.target.value as Filters['status']})}>
            <option>Open</option><option>Resolved</option>
          </select>
          <select aria-label="Severity" value={filters.severity??''} onChange={e=>setFilter({...filters,severity:e.target.value as Severity||undefined})}>
            <option value="">All severities</option>{severities.map(s=><option key={s}>{s}</option>)}
          </select>
          <select aria-label="System and station" value={filters.site??''} onChange={e=>setFilter({...filters,site:e.target.value as Site||undefined})}>
            <option value="">All systems</option>{sites.map(s=><option value={s} key={s}>{systems[s].name} · {s}</option>)}
          </select>
          <button onClick={()=>setFilter(initial)}>Reset filters</button>
        </div>
      </>}
      {(page==='Inbox'||page==='Case files') && <div className="bp-desk">
        <section className="bp-list">
          <div className="bp-heading">
            <h2>{page==='Inbox'?'Incident queue':rows.length+' matching'}</h2>
            {page==='Inbox' ? <button onClick={()=>navigate('Case files',{...initial,status:total?'Open':'Resolved'})}>View all {total||findings.length}<ChevronRight/></button>
              :<span>{resolved?'Resolved':'Open'}</span>}
          </div>
          {rows.length?<CaseList rows={rows} current={finding} inspect={inspect} modal={modal}/>:
            <div className="soc-empty">{total?'No matching findings.':'All clear.'}
              <button onClick={()=>navigate('Case files',{...initial,status:total?'Open':'Resolved'})}>Show all {total?'open':'resolved'}</button></div>}
        </section>
        {!modal && (caseView||<p className="soc-empty">{total?'Change your filters to see more cases.':'All six stations secured. Nice shift!'}</p>)}
      </div>}
      {page==='Systems' && <NetworkMap stations={stations} visit={visit} filter={severity=>navigate('Case files',{...initial,severity})}/>}
      {page==='Activity log' && <ActivityLog actions={actions} earned={earned} answered={shift.answered} inspect={inspect}/>}
    </main>
    <footer>
      <span>Simulation · {findings.length-open.length} / 48 fixed · {shift.quiet<=restDays?'Rest days '+shift.quiet+'/'+restDays:'Standby calls '+calls.length+'/'+maxCalls}</span>
      <button onClick={()=>setPanel('reset')}><RotateCcw/>Reset Breach Press</button>
    </footer>
    <dialog ref={dialog} aria-labelledby={panel?'soc-dialog-title':'bp-case-title'} onCancel={event=>{event.preventDefault();dismiss()}} onClose={()=>{
      if(document.activeElement===document.body) {
        const buttons=document.querySelectorAll<HTMLButtonElement>('button.soc-row')
        const target=buttons[Math.min(rowIndex.current,buttons.length-1)]??heading.current
        target?.focus()
      }
    }}>
      <button className="soc-close" aria-label="Close" onClick={dismiss}><X/></button>
      {panel==='patches' && <PatchBook stations={stations} visit={visit} balance={balance}/>}
      {panel==='help' && <>
        <h2 id="soc-dialog-title" tabIndex={-1}>How to play</h2>
        <p>Join Pip on the night shift. Each crew runs one system, from ticketing in Pilatus to freight in Narvik.</p>
        <ol>
          <li>Choose a case in the inbox. Only a correct repair spends credits.</li>
          <li>Earn credits with Journey workouts or try a sample under Workouts. Fix eight cases in a system to earn its patch.</li>
          <li>After two rest days, one free standby call comes in per day without training. Up to three can wait. A workout pauses new calls. Existing calls and patches stay put.</li>
        </ol>
        <p>These systems are fictional. Progress stays in this browser profile, even after sign-out. Playing never changes Journey or Hevy.</p>
        <button className="bp-primary" onClick={dismiss}>Got it<Check/></button>
      </>}
      {panel==='reset' && <>
        <h2 id="soc-dialog-title" tabIndex={-1}>Reset Breach Press?</h2>
        <p>Reopen all 48 findings and clear the shift, standby calls, patches and sample workouts for this browser profile. Your journey and its workout credits stay intact.</p>
        <div className="soc-actions">
          <button className="bp-key" onClick={dismiss}>Cancel</button>
          <button className="bp-primary" onClick={()=>{save([]);restart();navigate('Inbox')}}>Reset progress</button>
        </div>
      </>}
      {panel==='workouts' && <>
        <h2 id="soc-dialog-title" tabIndex={-1}>Workout credits</h2>
        <p>Earn 1 credit per workout with counted lifts or working sets, plus 1 per full tonne lifted, up to 12 per workout.</p>
        <dl>
          <div><dt>Starting credits</dt><dd>+{startingCredits}</dd></div>
          <div><dt>{live?'Hevy':'Demo'} workouts ({number(workouts.length)})</dt><dd>+{number(earned)}</dd></div>
          <div><dt>Sample workouts</dt><dd>+{practice}</dd></div>
          <div><dt>Repairs</dt><dd>−{spent}</dd></div>
          <div><dt>Balance</dt><dd><Pixel name="bolt"/>{credits(balance)}</dd></div>
        </dl>
        <h3>Standby calls · {calls.length}/{maxCalls}</h3>
        <p>Two rest days are free. After that, a new call arrives each day without training. Calls cost no credits. {live?'Only Journey workouts restart the rest period.':'A demo or sample workout restarts the rest period.'}</p>
        {canPractice ? <><p>Try an 11 t workout here. It only counts in Breach Press.</p>{addSample}</> :
          <p>You have enough credits to cover all remaining repairs.</p>}
      </>}
      {!panel && modal && chosen && caseView}
    </dialog>
  </div>
}
