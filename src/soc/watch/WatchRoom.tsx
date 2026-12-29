import {useEffect,useRef,useState} from 'react'
import {ControlRoom} from '../ControlRoom.tsx'
import {Pixel} from '../Pixel.tsx'
import {advance,balance,civilDay,openIncident,respond,startWatch} from './engine.ts'
import {assign,briefs,report,type Response,type Session} from './briefs.ts'
import {Monitor,Debrief,type Receipt} from './Monitor.tsx'
import './watch.css'

function training():Session {
  const watch=startWatch(civilDay(new Date()),91)
  const session={watch,counts:{},cases:{}}
  assign(session,watch.open[0],briefs[0])
  return session
}

export default function WatchRoom({exit}:{exit:()=>void}) {
  const [session,set]=useState(training)
  const [active,inspect]=useState<number>()
  const [receipt,show]=useState<Receipt>()
  const [pet,setPet]=useState(false)
  const screen=useRef<HTMLDivElement>(null)
  const desk=useRef<HTMLHeadingElement>(null)
  const mounted=useRef(false)
  const {watch:s}=session
  const incident=s.open.find(i=>i.id===active)
  const next=briefs[s.fixes%briefs.length]
  const [delivery,received]=useState('')
  const handover=delivery||(s.open.length ? report(session,s.open[0]).brief.summary+' Open a report to check the evidence.' :
    'Mail is clear. We have '+balance(s)+' credits left. Cache wants his share.')
  useEffect(()=>{
    if(!mounted.current) {mounted.current=true;return}
    const target=receipt||incident?screen.current:desk.current
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'nearest'})
  },[active,receipt])
  function apply(choice:Response) {
    if(!incident) return
    const copy=structuredClone(session)
    if(!respond(copy.watch,incident.id,choice.grade)) return
    received('')
    show({choice,lesson:report(session,incident).details.lesson,spent:balance(s)-balance(copy.watch),
      delta:copy.watch.health-s.health,follow:incident.target,
      continues:choice.grade!=='wrong'&&copy.watch.open.some(i=>i.id===active)})
    set(copy)
  }
  function workout() {
    const copy=structuredClone(session)
    const day=s.day+Number(s.day===s.lastWorkout)
    advance(copy.watch,day,[{key:'demo-'+day,day,volume:100}])
    for(const i of copy.watch.open) {
      if(copy.cases[i.id]) continue
      i.room='Mail Gateway'
      assign(copy,i,next)
    }
    set(copy)
    received('Demo workout delivered. +'+(balance(copy.watch)-balance(s))+' credits. '+copy.watch.open.length+' open.')
  }
  function nextCase() {
    received('')
    const copy=structuredClone(session)
    const i=openIncident(copy.watch,next.severity,'routine',next.room)
    if(!i) return
    assign(copy,i,next)
    set(copy)
    inspect(i.id)
  }
  return <div className="soc watch">
    <header>
      <div className="bp-logo"><Pixel name="weights"/><div>Breach <b>Press</b><em>Lift heavy. Patch often.</em></div></div>
      <button onClick={exit}>Station cases</button>
      <a href="/" aria-label="Back to Journey"><Pixel name="left"/>Journey</a>
    </header>
    <main>
      <ControlRoom secured={[!s.open.length]} mood={pet?'cat':receipt&&receipt.choice.grade!=='wrong'?'fixed':'watch'} pet={()=>setPet(!pet)}/>
      <div className="bp-dialogue"><b><Pixel name="phone"/>Pip</b><span role="status">{pet?'That’s Cache. He handles mouse incidents.':handover}</span></div>
      <div className="watch-bars">
        <div><Pixel name="bolt"/>{balance(s)} credits</div>
        <div><span className="watch-meter" aria-hidden="true">{Array.from({length:10},(_,n)=><i key={n} data-lit={s.health>n*10}/>)}</span>Health {s.health}</div>
        <button className="bp-key" onClick={workout}>Log demo workout</button>
      </div>
      <div className="watch-desk" data-reading={!!(receipt||incident)}>
        <section aria-labelledby="watch-desk">
          <h1 id="watch-desk" ref={desk} tabIndex={-1}>Night watch <span>Demo</span></h1>
          {s.open.map(i=><button key={i.id} className="watch-slip" data-level={i.level} aria-current={i.id===active||undefined} onClick={()=>{inspect(i.id);show(undefined)}}>
            <Pixel name="inbox"/><span><small>{i.room} · {i.level}</small>{report(session,i).brief.title}</span><Pixel name="right"/>
          </button>)}
          {!s.open.length&&!receipt&&<div className="watch-quiet"><h2>All clear</h2><p>{s.fixes} resolved this shift.</p>
            <button className="bp-key" onClick={()=>{show(undefined);nextCase()}}>Next report <Pixel name="right"/></button>
          </div>}
        </section>
        <div className="watch-screen" ref={screen} tabIndex={-1}>
          {receipt?<Debrief receipt={receipt} back={()=>{if(receipt.choice.grade!=='wrong'&&!receipt.continues) inspect(undefined);show(undefined)}}/>:
            incident?<Monitor key={incident.id} session={session} incident={incident} apply={apply} close={()=>inspect(undefined)}/>:
              <div className="watch-quiet"><Pixel name={s.open.length?'inbox':'check'}/><h2>{s.open.length?'Incoming transmission':'Shift log'}</h2>
                <p>{s.open.length?'Open a report to inspect the evidence for free.':'All reports filed. Enjoy the view.'}</p>
              </div>}
        </div>
      </div>
    </main>
    <footer>Simulation · No changes to Journey or Hevy.</footer>
  </div>
}
