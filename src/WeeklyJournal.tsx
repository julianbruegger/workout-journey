import {useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {BookOpen,X} from 'lucide-react'
import {journalEntry,journalWeeks,type JournalSource} from './game/journal.ts'
import {journeyView} from './game/journeyView.ts'
import {stations} from './game/stations.ts'
import {vehicles} from './vehicles.ts'
import Scene from './Scene.tsx'
import {distance,fuel,weight} from './TripRecord.tsx'
import './journal.css'

type Props=JournalSource&{date:(time:number)=>string}

function Journal({source,close}:{source:Props,close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [weeks]=useState(()=>journalWeeks(source))
  const [index,select]=useState(0)
  useLayoutEffect(()=>{dialog.current?.showModal()},[])
  const {date,vehicle}=source
  const {startKm,after,events,count,volume,sets,ascent,earnedKm,travelKm,releasedKm,detourKm}=journalEntry(source,weeks[index])
  const station=stations.findLast(s=>s.km>startKm&&s.km<=after.km)
  const headline=after.arrived?'Arrived in Narvik':after.detour?'Around '+after.detour.name
    :after.blocked?'Held at '+after.blocked.name:station?'Reached '+station.name
    :travelKm?'On the way to '+stations.find(s=>s.km>after.km)!.name:'At '+distance(after.km)
  const summary=[count+(count===1?' workout':' workouts'),weight(volume)+' lifted',sets+(sets===1?' set':' sets')].join(' · ')
  const journey=[distance(earnedKm)+' earned',releasedKm>0&&distance(releasedKm)+' from savings',
    detourKm>0&&distance(detourKm)+' on detours',ascent>0&&ascent.toLocaleString('en-US')+' m climbed'].filter(Boolean).join(' · ')
  return <dialog className="account-dialog weekly-journal" ref={dialog} aria-labelledby="journal-title" onClose={close}>
    <div className="account-top">
      <h2 id="journal-title">Weekly journal</h2>
      <button aria-label="Close weekly journal" onClick={()=>dialog.current?.close()}><X/></button>
    </div>
    <label>Journal week
      <select value={index} onChange={e=>select(Number(e.target.value))}>
        {weeks.map(({start,end},i)=><option key={start} value={i}>
          {date(start)}{date(start)!==date(end)&&' – '+date(end)}
        </option>)}
      </select>
    </label>
    <div className="journal-image">
      <Scene km={after.km} vehicle={vehicle} inactive={after.inactive} blocked={after.blocked}
        detouring={!!after.detour} openClimb={journeyView(after).openClimb} transitionMs={0}/>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <small>{vehicles[vehicle].label} · {distance(startKm)} → {distance(after.km)}</small>
      <h3>{headline}</h3>
      <strong>{distance(travelKm)} travelled</strong>
      <p>{journey}</p>
      <p>{summary}</p>
      {!after.arrived&&<small>{distance(after.bankedKm)} saved · {fuel(after.legKg)} in the tank</small>}
      {!!events.length&&<ul>{events.map(e=><li key={e.km}><b>{date(e.at)}</b> · {e.message}</li>)}</ul>}
    </div>
    <footer>Private to this tab. Weeks with workouts or route events appear here.</footer>
  </dialog>
}

export default function WeeklyJournal(props:Props){
  const [source,open]=useState<Props|null>(null)
  return <>
    <button className="open-journal" aria-haspopup="dialog" onClick={()=>open(props)}><BookOpen/>Weekly journal</button>
    {source&&createPortal(<Journal source={source} close={()=>open(null)}/>,document.body)}
  </>
}
