import {useLayoutEffect, useRef, useState} from 'react'
import {Check, ChevronLeft, ChevronRight, Route, ArrowDown} from 'lucide-react'
import type {RouteContext} from './ObstaclePanel.tsx'
import {obstacles} from './game/engine.ts'
import {obstacleInfo} from './game/obstacleInfo.ts'
import {distance, setCount, weight} from './TripRecord.tsx'

const highest=Math.max(...obstacles.map(o=>o.climb??0))
const metres=(n:number)=>n.toLocaleString('en-US')+' m'

// Each stop gets one equal-width bay. Scale only the peak height. The
// distances below it are route markers, not the width of a mountain.
function Peak({height}:{height:number}){
  return <svg aria-hidden="true" className="peak" viewBox="0 0 72 64" preserveAspectRatio="none" style={{height:height/highest*64}}>
    <path fill="currentColor" d="M0 64 12 44 18 41 26 20 30 17 36 0 46 18 49 28 56 34 63 52 72 64Z"/>
    <path fill="#133d38" fillOpacity=".52" d="M36 0 46 18 49 28 56 34 63 52 72 64H47L38 41 40 35 34 24Z"/>
    <path fill="#fff6cb" fillOpacity=".35" d="M26 20 30 17 25 36 15 58 2 64 18 41Z"/>
    {height>=150 && <path fill="#fffdf2" stroke="currentColor" strokeWidth="1.4" d="M26 20 30 17 36 1 46 18 49 28 40 18 38 23 34 15 29 24 30 19 23 29Z"/>}
  </svg>
}

function Pennant(){
  return <svg aria-hidden="true" width="36" height="29" viewBox="0 0 36 29">
    <path d="M18 0v29" stroke="var(--ink)" strokeWidth="2"/>
    <path d="M19 1H35L30 6 35 11H19Z" fill="currentColor"/>
    <path d="M0 29 7 16 14 29ZM23 29 28 20 33 29Z" fill="#59835f"/>
  </svg>
}

type Props=RouteContext & {selected:number,inspect:(index:number)=>void,atlas:boolean}

export default function ClimbProfile({trip,vehicle,waiting,selected,inspect,atlas}:Props){
  const strip=useRef<HTMLDivElement>(null)
  const [overflow,setOverflow]=useState({left:false,right:false})
  const current=trip.detour??trip.next
  const active=selected>=0?selected:current?obstacles.indexOf(current):obstacles.length-1
  const target=obstacles[active]
  const stops=obstacles.map(o=>obstacleInfo(trip,vehicle,o,waiting))
  let climbed=0,bypassed=0,ahead=0
  obstacles.forEach(({climb=0},i)=>{
    const state=stops[i].state
    if(state==='passed')climbed+=climb
    else if(state==='bypassed'||state==='detour')bypassed+=climb
    else ahead+=climb
  })
  function measure(){
    const el=strip.current!
    const left=el.scrollLeft>1,right=el.scrollWidth-el.scrollLeft-el.clientWidth>1
    setOverflow(old=>old.left===left && old.right===right?old:{left,right})
  }
  useLayoutEffect(()=>{
    const el=strip.current!
    function center(){
      const width=el.scrollWidth/obstacles.length
      el.scrollLeft=Math.round(active+.5-el.clientWidth/(2*width))*width
      measure()
    }
    const observer=new ResizeObserver(center)
    observer.observe(el)
    center()
    return ()=>observer.disconnect()
  },[active])
  function scroll(direction:number){
    const el=strip.current!
    const width=el.scrollWidth/obstacles.length
    el.scrollLeft+=direction*width*Math.max(1,Math.floor(el.clientWidth/width)-1)
  }
  return <section className="profile" aria-label="Climbs and crossings">
    <div className="profile-heading">
      <h2>Climbs &amp; crossings</h2>
      <small>{metres(climbed)} climbed{bypassed>0 && ' · '+metres(bypassed)+' bypassed'}{ahead>0 && ' · '+metres(ahead)+' left'}</small>
      {(overflow.left||overflow.right) && <div>
        <button aria-label="Earlier crossings" disabled={!overflow.left} onClick={()=>scroll(-1)}><ChevronLeft/></button>
        <button aria-label="Later crossings" disabled={!overflow.right} onClick={()=>scroll(1)}><ChevronRight/></button>
      </div>}
    </div>
    <div className="climb-strip" ref={strip} onScroll={measure}>
      {obstacles.map((o,i)=>{
        const {state,requiredKg}=stops[i]
        const passed=state==='passed'
        const bypass=state==='detour'||state==='bypassed'
        const cost=o.climb?metres(o.climb)+' climb · '+weight(requiredKg)+' leg power':setCount(o.sets!,o.muscle!)
        const status=passed?'Cleared':bypass?state==='detour'?'On detour':'Bypassed':o===current?'Next stop':'Ahead'
        const label=o.name+' · '+distance(o.km)+' · '+cost+' · '+status
        return <button key={o.km} data-state={state} aria-current={o===current?'step':undefined}
          title={label} aria-pressed={i===selected} onClick={()=>inspect(i)}>
          <span className="profile-description">Explore {o.name} · </span>
          <span>{o.climb?metres(o.climb):o.sets+' sets'}</span>
          <span className="profile-description">{o.climb?' climb · '+weight(requiredKg)+' leg power':' for '+o.muscle} at </span>
          {o.climb?<Peak height={o.climb}/>:<Pennant/>}
          <i>{passed?<Check/>:bypass?<Route/>:null}</i>
          <b>{o.km.toLocaleString('en-US')}</b>
          <span className="profile-description"> km · {status}</span>
        </button>
      })}
    </div>
    <div className="profile-caption">
      <small>Select a stop to see it on the map. Numbers below the line mark route kilometres.</small>
      {!atlas && <a href={'#obstacle-'+target.km}>{target.name} details <ArrowDown/></a>}
    </div>
  </section>
}
