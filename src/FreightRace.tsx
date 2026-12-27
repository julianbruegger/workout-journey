import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowLeft,ArrowRight,Bike,Check,ChevronDown,Copy,Flag,History,MountainSnow,RotateCcw,Share2,TrainFront,TramFront,Trophy,Truck,X} from 'lucide-react'
import {finishDistance,lunchRace,lunchRecord,lunchSources,type LunchRecord} from './game/berta.ts'
import RaceTrack,{pedal,roll} from './RaceTrack.tsx'
import Miniature from './Miniature.tsx'
import {journeyView} from './game/journeyView.ts'
import {challengeInvite,challengeResult,lunchInvite,platform,routeQuestions,scoreTarget,type Score} from './game/freightChallenge.ts'
import {fuel} from './TripRecord.tsx'
import type {Workout} from './game/engine.ts'
import {firstStop,flatKm,freightRound,raceDistance,raceSamples,raceSources,type RaceSource} from './game/race.ts'

function ChallengeLink({score,lunch=false}:{score?:Score,lunch?:boolean}){
  const [state,setState]=useState<'ready'|'copied'|'manual'>('ready')
  const invite=lunch?lunchInvite(location.origin):challengeInvite(location.origin,score)
  const {url}=invite
  const scored=score!==undefined
  const [native,setNative]=useState(()=>{
    try { return typeof navigator.share==='function' && (!navigator.canShare || navigator.canShare(invite)) }
    catch { return false }
  })
  async function share(){
    try { await navigator.share(invite) }
    catch (error) {
      if(error instanceof DOMException && error.name==='AbortError')return
      setNative(false)
      setState('manual')
    }
  }
  async function copy(){
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch { setState('manual') }
  }
  return <div className="race-invite">
    <div className="invite-actions">
      {native && <button onClick={share} aria-label={scored?'Share score challenge':lunch?'Share Berta challenge':'Share challenge'} aria-describedby="sample-only"><Share2/>Share</button>}
      <button onClick={copy} aria-describedby="sample-only" aria-live="polite">
        {state==='copied'?<><Check/>Link copied</>:<><Copy/>{native?'Copy link':scored?'Copy score link':lunch?'Copy Berta link':'Copy challenge link'}</>}
      </button>
    </div>
    <small id="sample-only">{scored?'The link shares only your score.':lunch?'Shares the sample race only.':'The link only shares the 42 t sample.'}</small>
    {state==='manual'&&<input readOnly value={url} aria-label={scored?'Copy this score link':'Copy this sample challenge link'} autoFocus onFocus={event=>event.target.select()}/>}
  </div>
}

function RideButton({ride}:{ride:()=>void}){
  return <button className="race-hill" onClick={ride}>
    <MountainSnow/>Ride to the first climb <span>Demo<span> · km 65</span></span><ArrowRight/>
  </button>
}

function ChallengeStrip({round,target}:{round:number,target?:Score}){
  return <div className="challenge-strip" id="challenge-round">
    <span>Sample · {round===0?'Final score':'Round '+round+' of 3'}</span>
    {target!==undefined && <b><Trophy aria-hidden="true"/>Friend · {target}/3</b>}
  </div>
}

function MountainChallenge({first,target,illustrated,ride,restart}:{
  first:number,target?:Score,illustrated:boolean,ride:()=>void,restart:()=>void
}){
  const [drawing,setDrawing]=useState(illustrated)
  const [riding,setRiding]=useState(false)
  const [second,setSecond]=useState<number>()
  const [guess,setGuess]=useState<number>()
  const [finished,setFinished]=useState(false)
  const heading=useRef<HTMLHeadingElement>(null)
  const question=routeQuestions[second===undefined?0:1]
  const answered=guess!==undefined
  const trip=answered?question.trip:platform
  const {travelKm,grade,openClimb}=journeyView(trip)
  useLayoutEffect(()=>{
    const title=heading.current
    if(!title)return
    title.focus({preventScroll:true})
    const dialog=title.closest('dialog')
    if(dialog)dialog.scrollTop=0
    if(title.getBoundingClientRect().bottom>innerHeight)title.scrollIntoView({block:'center'})
  },[question,answered,finished])
  function proceed(){
    if(second===undefined){
      setSecond(guess)
      setGuess(undefined)
    }else setFinished(true)
  }
  const result=finished && second!==undefined && guess!==undefined?challengeResult([first,second,guess],target):undefined
  return <>
    <ChallengeStrip round={finished?0:second===undefined?2:3} target={target}/>
    <Miniature embedded km={trip.km} travelKm={travelKm} grade={grade} speed={1} vehicle="rail-bike"
      inactive={false} blocked={trip.blocked} openClimb={openClimb} detouring={!!trip.detour} illustrated={drawing}
      onIllustrated={setDrawing} riding={riding} onRiding={setRiding}/>
    <div className="race-body">
      {result?<div className="challenge-ticket">
        <h3 ref={heading} tabIndex={-1} aria-describedby="challenge-round ticket-stamps score-joke">
          {result.verdict} <span>{result.score}/3</span>
        </h3>
        <ul id="ticket-stamps">
          {['Freight','Detour','Leg day'].map((label,i)=><li key={label} data-hit={result.hits[i]}>
            {result.hits[i]?<Check aria-label="Correct" role="img"/>:<X aria-label="Missed" role="img"/>}{label}
          </li>)}
        </ul>
        <p id="score-joke">{target!==undefined && result.rank+' · '}{[
          'The cow is driving you home.',
          'One more and you get the whistle.',
          'You’re one punch short of a perfect ticket.',
          'All aboard! Even the cow has a ticket.',
        ][result.score]}</p>
        <div className="race-footer">
          <button onClick={restart}><RotateCcw/>Play again</button>
          <ChallengeLink score={result.score}/>
        </div>
        <RideButton ride={ride}/>
      </div>:<>
        <h3 ref={heading} tabIndex={-1} id="route-question" aria-describedby="challenge-round route-prompt">
          {answered?(guess===question.correct?'Spot on!':'Answer')+' · ':question.title}
          {answered && <span>{question.options[question.correct]}</span>}
        </h3>
        <p id="route-prompt">{answered?question.explanation:question.prompt}</p>
        {answered?<button className="challenge-next" onClick={proceed}>
          {second===undefined?'Last question':'Show my score'}<ArrowRight/>
        </button>:<div className="race-options" role="group" aria-labelledby="route-question" aria-describedby="route-prompt">
          {question.options.map((label,i)=><button key={label} onClick={()=>setGuess(i)}>{label}</button>)}
        </div>}
      </>}
    </div>
  </>
}

function StationTrack({result}:{result:ReturnType<typeof firstStop>}){
  const {start,stop,fraction}=result
  return <div className="race-stations" id="race-stations">
    <div className="race-rails" aria-hidden="true">
      <div style={{width:(fraction*100)+'%'}}>
        <svg viewBox="0 0 36 24">
          <path fill="#bf391e" stroke="currentColor" strokeWidth="1.7" d="M2 18V6h14V3h12l6 9v6Z"/>
          <path fill="#fff9e9" d="M19 6h5v5h-5zm7 0h1l3.4 5H26z"/>
          <path stroke="var(--gold)" strokeWidth="2" d="M3 14h30"/>
          <path stroke="currentColor" strokeWidth="2" d="M5 9h8m2-6h14M1 18h34"/>
          <g fill="currentColor"><circle cx="8" cy="20" r="3.5"/><circle cx="26" cy="20" r="3.5"/></g>
        </svg>
      </div>
    </div>
    <div className="race-stops"><span>{start.name}</span><span>{stop.name} · {raceDistance(stop.km)}</span></div>
  </div>
}

function BertaFace(){
  return <svg className="berta-face" viewBox="0 0 44 40" width="31" height="28" fill="#fff4d5" stroke="currentColor"
    strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path fill="#c3733e" d="M15 10Q6 4 2 11q3 9 13 6m14-7q9-6 13 1-3 9-13 6"/>
    <path d="M11 13Q6 7 10 2l6 6q6-3 12 0l6-6q4 5-1 11v14H11Z"/>
    <path stroke="none" fill="#a15029" d="M12 13q6-5 10 2t-2 9h-8Z"/>
    <path d="M16 16v2m12-2v2"/>
    <rect x="8" y="22" width="28" height="15" rx="7.5" fill="#f9ae8b"/>
    <path d="M16 28v1m12-1v1"/>
  </svg>
}

const contenders=['Train','Tie','Berta']
function recordLabel(record:LunchRecord){
  const {train,tie,cow}=record.totals
  return [train===1?'1 win':train+' wins',tie===1?'1 tie':tie+' ties',cow===1?'1 loss':cow+' losses'].join(' · ')
}
function LunchResult({round,kg,record,guess,next,again,finish}:{
  round:ReturnType<typeof lunchRace>,kg:number,record?:LunchRecord,guess:number,next:()=>void,again:()=>void,
  finish:React.RefObject<HTMLHeadingElement|null>
}){
  const {winner,margin,cow,train,title,joke}=round
  const correct=guess==={train:0,tie:1,cow:2}[winner]
  return <div className="lunch-result">
    <h3 ref={finish} tabIndex={-1} aria-describedby="lunch-joke lunch-finish lunch-fuel lunch-record">
      {title}{margin>0 && <> <span>by {raceDistance(margin)}</span></>}
    </h3>
    <p id="lunch-joke">{joke}</p>
    <div id="lunch-finish">
      <strong data-won={winner==='train'}><TrainFront aria-hidden="true"/>Train <b>{finishDistance(train)}</b></strong>
      <strong data-won={winner==='cow'}><BertaFace/>Berta <b>{finishDistance(cow)}</b></strong>
    </div>
    <small id="lunch-fuel">{correct?'Correct guess!':['You backed the train.','You called a tie.','You picked Berta.'][guess]} Train range with {fuel(kg)} of lifting · {round.range}</small>
    <div id="lunch-record">
      {record?.recent.length ? <>
        <strong>{record.source} · all rolling workouts</strong>
        <span>{recordLabel(record)}</span>
      </> : <strong>8 t of non-leg lifting ties the race.</strong>}
    </div>
    <div className="lunch-actions">
      <button className="challenge-next" onClick={next}>Next workout <ArrowRight/></button>
      <button onClick={again}><RotateCcw/>Rematch</button>
    </div>
    <ChallengeLink lunch/>
  </div>
}

function RaceDialog({sources:regular,illustrated,close,ride,target,record,openLunch}:{
  sources:RaceSource[],illustrated:boolean,close:()=>void,ride:()=>void,target?:Score,record?:LunchRecord,openLunch?:boolean
}){
  const [lunch,setLunch]=useState(!!openLunch)
  const [singles]=useState(()=>lunchSources(regular,record))
  const sources=lunch?singles:regular
  const dialog=useRef<HTMLDialogElement>(null)
  const picker=useRef<HTMLSelectElement>(null)
  const [index,setIndex]=useState(0)
  const [playing,setPlaying]=useState(false)
  const restarting=useRef(false)
  const opening=useRef<HTMLHeadingElement>(null)
  const {kg,workoutCount}=sources[index]
  const round=lunch?lunchRace(kg):undefined
  const historyIndex=sources.findIndex(s=>s.workoutCount!==undefined)
  const stationRun=workoutCount ? firstStop(kg) : undefined
  const {answers,correct,joke}=freightRound(kg)
  const [guess,setGuess]=useState<number>()
  const [progress,setProgress]=useState(0)
  const racing=guess!==undefined && progress<1
  const positions=round?{train:round.train*pedal(progress),cow:round.cow*pedal(progress)}:undefined
  const action=useRef<HTMLButtonElement>(null)
  const finish=useRef<HTMLHeadingElement>(null)
  useLayoutEffect(()=>{dialog.current?.showModal()},[])
  // Keep the same WebGL renderer when changing rounds.
  function select(i:number){
    setIndex(i)
    setGuess(undefined)
    setProgress(0)
    picker.current?.focus()
    if(dialog.current)dialog.current.scrollTop=0
  }
  function switchRace(){
    const source=sources[index]
    const destination=lunch?regular:singles
    select(Math.max(0,destination.indexOf(source)))
    setLunch(!lunch)
    restarting.current=true
  }
  const allWorkouts=!stationRun && historyIndex!==-1 && <button className="race-all" onClick={()=>select(historyIndex)}>
    <History/>Race all {sources[historyIndex].workoutCount} {sources[historyIndex].sample?'sample ':''}workouts<ArrowRight/>
  </button>
  function next(){
    let i=(index+1)%sources.length
    // Both public samples are always available, even if several sources tie.
    while(sources[i].kg===kg)i=(i+1)%sources.length
    select(i)
  }
  useLayoutEffect(()=>{
    if(!racing)return
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    if(motion.matches){setProgress(1);return}
    action.current?.focus({preventScroll:true})
    let frame:number
    const start=performance.now()
    function run(time:number){
      const t=motion.matches ? 1 : Math.min(1,Math.max(0,time-start)/4000)
      setProgress(t)
      if(t<1)frame=requestAnimationFrame(run)
    }
    frame=requestAnimationFrame(run)
    return ()=>cancelAnimationFrame(frame)
  },[racing])
  useLayoutEffect(()=>{
    if(progress===1) finish.current?.focus({preventScroll:true})
  },[progress])
  useLayoutEffect(()=>{
    if(!playing && (restarting.current||target!==undefined||lunch))opening.current?.focus({preventScroll:true})
    restarting.current=false
  },[playing,target,lunch])
  return createPortal(<dialog className="race" data-lunch={lunch} ref={dialog} onClose={close} aria-labelledby="race-title">
    <div className="race-header">
      {lunch&&<button aria-label="Back to freight race" onClick={switchRace}><ArrowLeft/></button>}
      <h2 id="race-title">{lunch?'Beat Berta':'Race the freight train'}</h2>
      <button aria-label="Close race" onClick={()=>dialog.current?.close()}><X/></button>
    </div>
    {playing && guess!==undefined?<MountainChallenge first={guess} target={target} illustrated={illustrated} ride={ride}
      restart={()=>{restarting.current=true;select(index);setPlaying(false)}}/>:<>
    {target!==undefined?<ChallengeStrip round={1} target={target}/>:<div className="race-source">
      <Flag aria-hidden="true"/>
      <span aria-hidden="true">{sources[index].name}<ChevronDown/></span>
      <select ref={picker} aria-label="Race workout" value={index} onChange={e=>select(Number(e.target.value))}>
        {sources.map(({name},i)=><option key={i} value={i}>{name}</option>)}
      </select>
    </div>}
    <RaceTrack progress={progress} illustrated={illustrated} finish={positions}/>
    <div className="race-body">
      {round && guess===undefined?<div className="lunch-start">
        <h3 id="race-question" ref={opening} tabIndex={-1} aria-describedby="race-instructions">Who gets lunch first?</h3>
        <p id="race-instructions">First to 5 m wins. Berta walks to her hay. Your 400-tonne train runs on <b>{fuel(kg)}</b> of non-leg lifting.</p>
        <div className="race-options" role="group" aria-labelledby="race-question" aria-describedby="race-instructions">
          {contenders.map((label,i)=><button key={label} onClick={()=>setGuess(i)}>{label}</button>)}
        </div>
      </div>:guess===undefined ? <>
        <h3 id="race-question" ref={opening} tabIndex={-1} aria-describedby={target!==undefined?'challenge-round race-instructions':'race-instructions'}>{stationRun?'Can it reach '+stationRun.stop.name+'?':'How far will it roll?'}</h3>
        <p id="race-instructions">{stationRun
          ? <>The first stop is {raceDistance(stationRun.stop.km)} away. Guess how far a 400-tonne train rolls on flat rails with <b>{fuel(kg)}</b> of non-leg lifting across {workoutCount} workouts.</>
          : <>Give a 400-tonne train <b>{fuel(kg)}</b> of non-leg lifting. {target!==undefined?'Guess the flat distance to '+(target===3?'match':'beat')+' your friend’s score.':'Pick its distance on flat rails to start the race.'}</>}</p>
        <div className="race-options" role="group" aria-labelledby="race-question" aria-describedby="race-instructions">
          {answers.map((label,i)=><button key={i} onClick={()=>setGuess(i)}>{label}</button>)}
        </div>
        {target===undefined&&<div className="race-extras">
          <button className="meet-berta" onClick={switchRace}><BertaFace/>Beat Berta</button>
          {allWorkouts}
        </div>}
      </> : racing ? <>
        <h3 role="status">And they’re off!</h3>
        <div className="race-counters" aria-hidden="true">
          {positions ? <>
            <span><TrainFront/>Freight <b>{finishDistance(positions.train)}</b></span>
            <span><BertaFace/>Berta <b>{finishDistance(positions.cow)}</b></span>
          </>:<>
            <span><Bike/>Rail bike <b>{raceDistance(flatKm(kg,'rail-bike')*pedal(progress))}</b></span>
            <span><TrainFront/>Freight <b>{raceDistance(flatKm(kg,'freight')*roll(progress))}</b></span>
          </>}
        </div>
        <button className="secondary" ref={action} onClick={()=>setProgress(1)}>Show result</button>
      </> : round?<LunchResult round={round} kg={kg} record={sources[index].sample?undefined:record} guess={guess} next={()=>select((index+1)%sources.length)}
        again={()=>select(index)} finish={finish}/>:<>
        <h3 tabIndex={-1} ref={finish} aria-describedby={stationRun?'race-verdict race-remaining race-joke race-stations race-board race-ratio':'race-verdict race-joke race-board race-ratio'}>Freight train · <span>{stationRun?.roundsToStation && '≈'}{answers[correct]}</span></h3>
        <p id="race-joke">{stationRun?.joke??joke}</p>
        <div className="race-verdict">
          <span id="race-verdict">{guess===correct?'Spot on!':'Your guess · '+answers[guess]}</span>
          {stationRun && <strong id="race-remaining">{stationRun.verdict}</strong>}
          {!sources[index].startsTour && allWorkouts}
          {sources[index].startsTour && <button onClick={()=>setPlaying(true)} aria-description="Answer two more sample questions to challenge a friend."><Trophy/>{target===undefined?'Play for a score':'Round 2 of 3'}<ArrowRight/></button>}
        </div>
        {stationRun && <StationTrack result={stationRun}/>}
        <dl className="race-board" id="race-board">
          <div><dt><Bike/>Rail bike</dt><dd>{raceDistance(flatKm(kg,'rail-bike'))}</dd></div>
          <div><dt><Truck/>Handcar</dt><dd>{raceDistance(flatKm(kg,'handcar'))}</dd></div>
          <div><dt><TramFront/>Tram</dt><dd>{raceDistance(flatKm(kg,'tram'))}</dd></div>
        </dl>
        <small id="race-ratio">{stationRun
          ? <>{workoutCount} workouts · {fuel(kg)} of non-leg lifting on flat rails.</>
          : <>Same {fuel(kg)} on flat rails. The 150 kg rail bike goes about 2,667 times as far.</>}</small>
        {target===undefined && <>
          {sources[index].startsTour && <RideButton ride={ride}/>}
          <div className="race-footer">
            <button onClick={next}><RotateCcw/>Next race</button>
            <ChallengeLink/>
          </div>
        </>}
      </>}
    </div>
    </>}
  </dialog>,document.body)
}

export default function FreightRace({workouts,live,illustrated,ride,onLeaveLink}:{
  workouts:Workout[],live:boolean,illustrated:boolean,ride:()=>void,onLeaveLink:()=>void
}){
  const [round,setRound]=useState<{sources:RaceSource[],fromLink:boolean,target?:Score,record?:LunchRecord,openLunch?:boolean}>()
  useEffect(()=>{
    function visit(){
      // Old fragment links still open the sample. Consume the invitation once.
      const {pathname,hash}=location
      const freight=pathname==='/freight'
      const openLunch=pathname==='/berta'||(freight&&hash==='#berta')
      if(!openLunch && !freight && hash!=='#freight')return
      const target=freight?scoreTarget(hash):undefined
      history.replaceState(null,'','/')
      setRound({sources:raceSamples(),fromLink:true,target,openLunch})
    }
    visit()
    window.addEventListener('hashchange',visit)
    return ()=>window.removeEventListener('hashchange',visit)
  },[])
  return <>
    <button className="race-start" aria-haspopup="dialog" onClick={()=>setRound({sources:raceSources(workouts,live),record:lunchRecord(workouts,live),fromLink:false})}><Flag/>Race the freight train</button>
    {round && <RaceDialog key={round.fromLink?'sample':'trip'} {...round} illustrated={illustrated} ride={ride} close={()=>{
      setRound(undefined)
      if(round.fromLink)onLeaveLink()
    }}/>}
  </>
}
