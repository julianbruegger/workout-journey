import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {ChevronDown,Minimize} from 'lucide-react'
import {obstacles,routeKm} from './game/engine.ts'
import {stations} from './game/stations.ts'
import {distance} from './TripRecord.tsx'

export type MapPlace='all'|'train'|`station-${number}`|`stop-${number}`

type Props={
  children:ReactNode
  expanded:boolean
  close:()=>void
  place:MapPlace
  visit:(place:MapPlace)=>void
  km:number
  detourKm:number
  trainStop?:string
}

function location(place:MapPlace,km:number,detourKm:number,trainStop?:string){
  if(place==='all')return ['Full route',distance(km)+' of '+distance(routeKm)]
  const bypass=distance(km)+' · Detour · '+distance(detourKm)+' left'
  if(place==='train'){
    const last=stations.findLast(s=>s.km<=km)!
    return ['Your train',detourKm?bypass:distance(km)+' · '+(trainStop??(last.km===km?last.name:'From '+last.name))]
  }
  const index=Number(place.split('-')[1])
  if(place.startsWith('station-')){
    const station=stations[index]
    return [station.name,distance(station.km)+' · '+(station.km<=km?'Reached':'Station')]
  }
  const stop=obstacles[index]
  if(detourKm&&stop.km===km)return [stop.name,bypass]
  return [stop.name,distance(stop.km)+' · '+(stop.climb?stop.climb+' m climb':stop.sets+' sets')]
}

// Keep the same canvas and WebGL context when entering the native dialog.
// Replacing the portal target would unmount the entire terrain.
export default function TerrainFrame({children,expanded,close,place,visit,km,detourKm,trainStop}:Props){
  const [name,caption]=location(place,km,detourKm,trainStop)
  const [host]=useState(()=>document.createElement('div'))
  const inline=useRef<HTMLDivElement>(null)
  const wide=useRef<HTMLDivElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const reduce=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    const panel=dialog.current!
    if(expanded){
      wide.current!.append(host)
      panel.showModal()
      reduce.current?.focus({preventScroll:true})
    }else{
      inline.current!.append(host)
      if(panel.open){
        panel.close()
        host.querySelector<HTMLButtonElement>('.map-expand')?.focus({preventScroll:true})
      }
    }
    return ()=>host.remove()
  },[expanded,host])
  return <>
    <div ref={inline} className="terrain-slot"/>
    <dialog className="terrain-dialog" ref={dialog} aria-label="Explore the route"
      onCancel={event=>{event.preventDefault();close()}}>
      <header>
        <div>
          <label>
            <span aria-hidden="true">{name}</span>
            <select aria-label="Explore location" value={place} onChange={e=>visit(e.target.value as MapPlace)}>
              <option value="train">Your train</option>
              <option value="all">Full route</option>
              <optgroup label="Stations">
                {stations.map((s,i)=><option key={s.km} value={'station-'+i}>{s.name}</option>)}
              </optgroup>
              <optgroup label="Obstacles">
                {obstacles.map((s,i)=><option key={s.km} value={'stop-'+i}>{s.name}</option>)}
              </optgroup>
            </select>
            <ChevronDown aria-hidden="true"/>
          </label>
          <small aria-live="polite">{caption}</small>
        </div>
        <button ref={reduce} onClick={close} aria-label="Reduce map" title="Reduce map"><Minimize/></button>
      </header>
      <div className="terrain-wide" ref={wide}/>
    </dialog>
    {createPortal(children,host)}
  </>
}
