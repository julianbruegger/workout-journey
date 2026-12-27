import {useRef,useState} from 'react'
import {Anchor,Bike,BookOpen,CakeSlice,Castle,ChevronDown,Fish,Leaf,MountainSnow,Palette,Pickaxe,Plane,Sailboat,Snowflake,TicketCheck,type LucideIcon} from 'lucide-react'
import {stations} from './game/stations.ts'
import type {Vehicle} from './game/engine.ts'
import {vehicles} from './vehicles.ts'
import './train-workshop.css'

export type Paint = {name:string,teal:boolean}
export const liveryStop=stations[1]

const souvenirs:Record<string,[LucideIcon,string]>={
  Lucerne:[Sailboat,'Lake steamer'],
  Basel:[TicketCheck,'Three-country ticket'],
  Freiburg:[CakeSlice,'Black Forest cake'],
  Karlsruhe:[Castle,'Palace pin'],
  Frankfurt:[BookOpen,'Tiny bank book'],
  Kassel:[Castle,'Hercules statue'],
  Hannover:[Leaf,'Pressed leaf'],
  Hamburg:[Anchor,'Brass anchor'],
  Flensburg:[Fish,'Herring tin'],
  Odense:[BookOpen,'Pocket fairy tale'],
  Copenhagen:[Bike,'Bicycle bell'],
  Malmö:[Castle,'Twisting tower'],
  Linköping:[Plane,'Model jet'],
  Stockholm:[Sailboat,'Island ferry'],
  Uppsala:[BookOpen,'Library card'],
  Sundsvall:[Castle,'Stone City magnet'],
  Umeå:[Leaf,'Birch leaf'],
  Boden:[Castle,'Fortress badge'],
  Kiruna:[Pickaxe,'Iron ore sample'],
  Narvik:[MountainSnow,'Arctic summit pin'],
}

export default function TrainWorkshop({vehicle,km,paint,apply}:{
  vehicle:Vehicle,km:number,paint?:Paint,apply:(paint:Paint)=>void
}){
  const panel=useRef<HTMLDetailsElement>(null)
  const summary=useRef<HTMLElement>(null)
  const [name,setName]=useState(paint?.name??'')
  const [teal,setTeal]=useState(!!paint?.teal)
  const stops=stations.slice(1).filter(stop=>stop.km<=km).reverse()
  const unlocked=km>=liveryStop.km
  return <details ref={panel} className="workshop">
    <summary ref={summary}><Palette aria-hidden="true"/>Train workshop<ChevronDown aria-hidden="true"/></summary>
    <form autoComplete="off" onSubmit={event=>{
      event.preventDefault()
      apply({name:name.trim(),teal:unlocked&&teal})
      setName(name.trim())
      panel.current!.open=false
      summary.current?.focus()
    }}>
      <label>{vehicles[vehicle].label} name
        <input type="text" maxLength={24} value={name} spellCheck={false} placeholder="Unnamed"
          autoComplete="off" onChange={event=>setName(event.target.value)}/>
      </label>
      <fieldset>
        <legend>Livery</legend>
        <label><input type="radio" name="livery" checked={!unlocked||!teal} onChange={()=>setTeal(false)}/>Original</label>
        <label><input type="radio" name="livery" disabled={!unlocked} checked={unlocked&&teal} onChange={()=>setTeal(true)}/>
          <i aria-hidden="true"/>Lake teal
        </label>
      </fieldset>
      {!unlocked&&<small>Reach {liveryStop.name} at km {liveryStop.km} to unlock Lake teal.</small>}
      <small>Names and colours stay in this tab until you reload, restart or change accounts. They stay off postcards.</small>
      <button className="secondary">Apply to {vehicles[vehicle].label.toLowerCase()}</button>
    </form>
    <h2>Station souvenirs · {stops.length} / {stations.length-1}</h2>
    {stops.length?<ul>{stops.map(stop=>{
      const [Icon,souvenir]=souvenirs[stop.name]??[Snowflake,'Station pin']
      return <li key={stop.km}><Icon aria-hidden="true"/><span>{souvenir}<small>{stop.name}</small></span></li>
    })}</ul>:<small>Collect your first souvenir in {liveryStop.name}.</small>}
  </details>
}
