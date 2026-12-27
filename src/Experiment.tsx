import {useRef, useState} from 'react'
import {createPortal} from 'react-dom'
import {FlaskConical, Mail, Plus, Trash2, X} from 'lucide-react'
import {masses,readiness,type Journey,type Vehicle,type Workout} from './game/engine.ts'
import {departure,distance,setCount,weight} from './TripRecord.tsx'
import {detourProgress} from './Detour.tsx'
import {day} from './game/timeline.ts'
import {stations} from './game/stations.ts'
import {combineExercises, muscles, repeatWorkout, type Exercise, type TrialWorkout, type previewWorkout} from './game/experiment.ts'

type Row = Exercise & {id:number}
type Props = {
  vehicle: Vehicle
  trip: Journey
  last?: Workout
  now: number
  date: (at:number)=>string
  preview: (workout:TrialWorkout,at:number)=>ReturnType<typeof previewWorkout>
  onAdd?: (workout:TrialWorkout,at:number)=>void
}

const first:Row={id:0,muscle:'back',kg:'50',reps:'10',sets:'3'}
const number=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:2})

function outcome(after:Journey,vehicle:Vehicle){
  if(after.arrived) return 'Arrived in Narvik!'
  const bypass=detourProgress(after)
  if(bypass) return bypass.stop.name+' detour · '+bypass.summary
  const stop=after.blocked
  if(!stop) return number(after.legKg)+' kg left in the leg tank.'
  const {missingKg,missingSets}=readiness(stop,vehicle,after.legKg,after.recentSets)
  const missing=stop.muscle ? setCount(missingSets,stop.muscle,true) : number(missingKg)+' kg more leg power'
  return stop.name+' needs '+missing+'. '+distance(after.bankedKm)+' saved.'
}

type Trial=ReturnType<typeof previewWorkout>

function TrialResult({trial,workout,vehicle,date}:{
  trial:Trial,workout:TrialWorkout,vehicle:Vehicle,date:Props['date']
}){
  const {before,after,cards}=trial
  const rejoined=after&&before.detour?.km!==after.detour?.km?before.detour:null
  const cleared=before.blocked&&after?.events.some(e=>e.kind==='cleared'&&e.km===before.blocked?.km)?before.blocked:null
  const startNote=after&&departure(after,vehicle,[workout])
  const changes=Object.entries(trial.expired).map(([muscle,count])=>
    setCount(count,muscle)+(count===1?' expires.':' expire.'))
  for(const event of trial.meantime){
    if(event.kind!=='arrival')changes.push(event.message+' on '+date(event.at)+'.')
  }
  if(trial.savedTravel>0)changes.push(distance(trial.savedTravel)+' travelled on savings.')

  const summary:string[]=[]
  if(workout.other)summary.push(distance(workout.other/(4*masses[vehicle]))+' of rolling power')
  if(workout.legs)summary.push(number(workout.legs)+' kg of leg power')
  if(!summary.length)summary.push('No rolling distance or fuel')
  for(const [muscle,count] of Object.entries(workout.sets))summary.push(setCount(count,muscle))

  const next=after&&stations.find(s=>s.km>after.km)
  const postcard=cards.length===1?cards[0].name+' postcard':
    cards.length>1?cards.length+' postcards through '+cards.at(-1)!.name:
    next&&after?distance(next.km-after.km+after.detourKm)+' to the '+next.name+' postcard':null
  return <>
    {!!changes.length&&<span className="trial-changes"><b>Before the workout</b>{changes.join(' ')}</span>}
    {after?<><strong>{before.km!==after.km ? distance(before.km)+' → '+distance(after.km)
      : startNote ? 'Pilatus Kulm · 0 km' : (before.detour?'Main line at ':'At ')+distance(after.km)}</strong>
      <span>{summary.join(' · ')}</span>
      {rejoined&&<span>{distance(before.detourKm)} on the {rejoined.name} detour. Rejoined at {distance(before.km)}.</span>}
      {cleared&&<span>Cleared {cleared.name}.</span>}
      <span>{startNote?.description??outcome(after,vehicle)}</span>
      {postcard&&<span className="trial-card"><Mail aria-hidden="true"/>{postcard}</span>}
    </>:<strong>Saved distance gets you to Narvik on {date(before.arrivedAt!)} before this workout.</strong>}
  </>
}

export default function Experiment({vehicle,trip,last,now,date,preview,onAdd}:Props) {
  const dialog=useRef<HTMLDialogElement>(null)
  const sequence=useRef(0)
  const [rows,setRows]=useState<Row[]>([])
  const [again,setAgain]=useState(false)
  const [delay,setDelay]=useState(0)
  const repeat=again&&!!last&&rows.length>0
  const workout=repeat?repeatWorkout(last):combineExercises(rows)
  const at=onAdd&&!last?0:now+delay*day
  const trial=workout&&preview(workout,at)
  const canAdd=!!trial?.after
  function edit(id:number,values:Partial<Exercise>){
    setRows(list=>list.map(row=>row.id===id?{...row,...values}:row))
  }
  function add(){
    const id=++sequence.current
    setRows([...rows,{...first,id}])
    requestAnimationFrame(()=>dialog.current?.querySelectorAll<HTMLSelectElement>('fieldset select')[rows.length]?.focus())
  }
  function remove(index:number){
    setRows(rows.filter((_,i)=>i!==index))
    requestAnimationFrame(()=>dialog.current?.querySelectorAll<HTMLSelectElement>('fieldset select')[Math.max(0,index-1)]?.focus())
  }
  return <>
    <button aria-haspopup="dialog" onClick={()=>{
      const muscle=trip.blocked?.climb?'legs':muscles.find(m=>m===trip.blocked?.muscle)??first.muscle
      setAgain(false)
      setDelay(onAdd&&last?1:0)
      setRows([{...first,muscle}])
      dialog.current?.showModal()
      if(dialog.current) dialog.current.scrollTop=0
    }}><FlaskConical/>{onAdd?'Custom workout':'Preview a workout'}</button>
    {createPortal(<dialog className="account-dialog" ref={dialog} aria-labelledby="custom-heading" onClose={()=>setRows([])}>
      <div className="account-top">
        <h2 id="custom-heading">{onAdd?'Try a workout':'Workout preview'}</h2>
        <button aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button>
      </div>
      <p>{onAdd?'Only this browser’s demo changes.':
        'Nothing is saved or sent to Hevy.'}</p>
      <form className="experiment" autoComplete="off" onSubmit={e=>{
        e.preventDefault()
        if(onAdd && workout && canAdd){onAdd(workout,at);dialog.current?.close()}
      }}>
        {last&&<div role="group" aria-label="Workout source" className="trial-source">
          <button type="button" aria-pressed={!repeat} onClick={()=>setAgain(false)}>Custom</button>
          <button type="button" aria-pressed={repeat} onClick={()=>setAgain(true)}>Repeat last workout</button>
        </div>}
        {(last||!onAdd)&&<div className="trial-time">
          <label>Workout time
            <select value={delay} onChange={e=>setDelay(Number(e.target.value))}>
              {Array.from({length:15},(_,n)=>n).slice(onAdd?1:0).map(n=>
                <option key={n} value={n}>{!n?'Now':n===1?'In 1 day':'In '+n+' days'}</option>)}
            </select>
          </label>
          <strong>{date(at)}</strong>
        </div>}
        {repeat?<div className="trial-copy">
          <strong>Last workout · {date(last.at)}</strong>
          <span>{weight(last.other)} non-leg lifts · {weight(last.legs)} leg lifts</span>
        </div>:<>
          {rows.map((row,index)=><fieldset key={row.id}>
            <legend>Exercise {index+1}</legend>
            <div className="exercise-muscle">
              <label>Muscle group
                <select value={row.muscle} onChange={e=>edit(row.id,{muscle:e.target.value as Exercise['muscle']})}>
                  {muscles.map(m=><option key={m} value={m}>{m[0].toUpperCase()+m.slice(1)}</option>)}
                </select>
              </label>
              {rows.length>1 && <button type="button" aria-label={'Remove exercise '+(index+1)} onClick={()=>remove(index)}><Trash2/></button>}
            </div>
            <div className="loads">
              <label>Kg per rep<input type="number" inputMode="decimal" min="0" step=".01" max="1000" required value={row.kg} onChange={e=>edit(row.id,{kg:e.target.value})}/></label>
              <label>Reps<input type="number" inputMode="numeric" min="1" max="500" required value={row.reps} onChange={e=>edit(row.id,{reps:e.target.value})}/></label>
              <label>Sets<input type="number" inputMode="numeric" min="1" max="100" required value={row.sets} onChange={e=>edit(row.id,{sets:e.target.value})}/></label>
            </div>
          </fieldset>)}
          <button type="button" className="exercise-add" onClick={add}><Plus/>Add exercise</button>
          <small>Use 0 kg for bodyweight sets. They still count at muscle checks.</small>
        </>}
        <output aria-live="polite" aria-atomic="true">
          {trial&&workout?<TrialResult trial={trial} workout={workout} vehicle={vehicle} date={date}/>:
            'Enter a weight and whole numbers for reps and sets.'}
        </output>
        {onAdd ? <button className="primary" disabled={!canAdd}>Add to demo</button> :
          <button type="button" className="secondary" onClick={()=>dialog.current?.close()}>Close preview</button>}
      </form>
    </dialog>,document.body)}
  </>
}
