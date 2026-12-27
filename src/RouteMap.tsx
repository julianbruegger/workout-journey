import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, LocateFixed, Plus, Minus, RotateCw, Compass, Layers, Mountain, Flag, Map as MapIcon, Box, Maximize, X } from 'lucide-react'
import type {Marker,relief,TerrainReading} from './miniature/relief.ts'
import TerrainFrame,{type MapPlace} from './TerrainFrame.tsx'
import {mapTargets} from './miniature/mapTargets.ts'
import { obstacles, type Vehicle } from './game/engine.ts'
import { line, pointAt, project, stations } from './game/stations.ts'
import { describeStop, ObstacleList, ObstaclePanel, type RouteContext } from './ObstaclePanel.tsx'
import PassPreview from './PassPreview.tsx'
import ClimbProfile from './ClimbProfile.tsx'
import {distance} from './TripRecord.tsx'
import atlas from './atlas.svg'
import './map.css'

const coords = ({ x, y }: { x: number, y: number }) => x + ',' + y
const route = line.map(project).map(coords).join(' ')
const labels: Record<string,number> = {
  'Pilatus Kulm': 1, Basel: -1, Frankfurt: 1, Hamburg: -1, Copenhagen: 1,
  Stockholm: 1, Sundsvall: -1, Umeå: 1, Boden: 1, Kiruna: 1, Narvik: -1,
}
type TerrainProps={
  km:number,detourKm:number,trainStop?:string,focus:number,vehicle:Vehicle,all:boolean,showObstacles:boolean,
  place:MapPlace,visit:(place:MapPlace,expanded:boolean)=>void,fail:(recoverFocus:boolean)=>void,
}
const stopCaption=(o:typeof obstacles[number])=>o.climb?o.climb+' m':o.sets+' sets'
const captions=[...new Set([...stations.map(s=>s.name),...obstacles.map(stopCaption)])]

// Actual label sizes vary with the web font, mobile styles and the browser's
// minimum text size. Measure off screen once per layout, never on each drag.
function useCaptionSizes(){
  const samples=useRef<HTMLDivElement>(null)
  const [sizes,setSizes]=useState(new Map<string,{w:number,h:number}>())
  useLayoutEffect(()=>{
    const list=samples.current!
    const labels=list.querySelectorAll<HTMLElement>('[data-caption]')
    const measure=()=>{
      const next=new Map<string,{w:number,h:number}>()
      for(const label of labels){
        const {width,height}=label.getBoundingClientRect()
        if(width&&height)next.set(label.dataset.caption!,{w:Math.ceil(width/2)+2,h:Math.ceil(height/2)+2})
      }
      setSizes(next)
    }
    const observer=new ResizeObserver(measure)
    for(const label of labels)observer.observe(label)
    measure()
    return ()=>observer.disconnect()
  },[])
  return {sizes,samples}
}
const mapKeys:Record<string,string>={
  ArrowLeft:'pan-left',ArrowRight:'pan-right',ArrowUp:'pan-up',ArrowDown:'pan-down',
  Enter:'read','+':'in','=':'in','-':'out',Home:'reset',
}
function Terrain({km,detourKm,trainStop,focus,vehicle,all,showObstacles,place,visit,fail}:TerrainProps){
  const {sizes,samples}=useCaptionSizes()
  const canvas=useRef<HTMLCanvasElement>(null)
  const lens=useRef<HTMLDivElement>(null)
  const view=useRef<ReturnType<typeof relief>|null>(null)
  const [markers,setMarkers]=useState<Marker[]>([])
  const [angle,setAngle]=useState(0)
  const [ready,setReady]=useState(false)
  const [expanded,setExpanded]=useState(false)
  const [reading,setReading]=useState<TerrainReading>()
  const help=useId()
  const center=all?0:focus
  useLayoutEffect(()=>{view.current?.resize(expanded)},[expanded])
  useEffect(()=>{
    const element=canvas.current!
    let active=true
    setReady(false)
    setReading(undefined)
    const fallback=()=>{
      if(active)fail(!!element.closest('dialog[open]')||!!element.parentElement?.contains(document.activeElement))
    }
    element.addEventListener('webglcontextlost',fallback)
    import('./miniature/relief.ts').then(async({terrainData,relief})=>{
      const field=await terrainData(center,all)
      if(!active)return
      view.current=relief(element,field,km,vehicle,(points,yaw,reading)=>{
        setMarkers(points);setAngle(yaw);setReading(reading);setReady(true)
      })
      if(element.closest('dialog[open]'))view.current.resize(true)
    }).catch(fallback)
    return ()=>{
      active=false
      element.removeEventListener('webglcontextlost',fallback)
      view.current?.destroy()
      view.current=null
    }
  },[center,all,km,vehicle])
  const controls=[['in','Zoom in',Plus],['out','Zoom out',Minus],['turn','Rotate terrain',RotateCw],['tilt','Change tilt',Layers],['reset','Reset map',Compass]] as const
  const width=canvas.current?.clientWidth??0
  const height=canvas.current?.clientHeight??0
  // Reserve the pin positions before fitting captions on either side of the railway.
  const tools=lens.current
  const occupied=[{x:29,y:40,w:26,h:40}]
  if(reading)occupied.push({x:width-84,y:36,w:84,h:35},{x:reading.x,y:reading.y,w:9,h:9})
  if(tools)occupied.push({x:tools.offsetLeft+tools.offsetWidth/2,y:tools.offsetTop+tools.offsetHeight/2,w:tools.offsetWidth/2+5,h:tools.offsetHeight/2+4})
  const visible=mapTargets(markers.filter(m=>!all||m.kind==='here'||(m.kind==='obstacle')===showObstacles),width,height,occupied)
  occupied.push(...visible.map(m=>({x:m.x,y:m.y,w:13,h:13})))
  const here=markers.find(m=>m.kind==='here')
  if(here?.train)occupied.push(here.train)
  function labelFor(index:number,x:number,y:number,name:string,at:number){
    const size=sizes.get(name)
    if(!size)return
    const {w,h}=size
    const rise=Math.max(32,h+15)
    const side=index%2?1:-1
    const offset=w+((!all&&Math.abs(at-km)<18)?27:15)
    const candidates=[[side*offset,0],[-side*offset,0],[0,-rise],[0,rise],[side*offset,24],[-side*offset,24],[side*offset,-24],[-side*offset,-24]]
    if(all)candidates.push([-w/2,rise],[w/2,rise],[-w/2,-rise],[w/2,-rise])
    // Nearby pins can fill both sides of the selected stop on a short phone.
    else if(at===focus){
      for(const d of [rise,rise+8,rise+16,rise+24,rise+32,rise+40,rise+48]){
        for(const dx of [0,-w/2,w/2,-w,w])candidates.push([dx,d],[dx,-d])
      }
    }
    for(const [dx,dy] of candidates){
      // A large caption can miss the edge by a few pixels while there is
      // still room between it and the pin. Check the clamped box for collisions.
      const a=Math.max(w+2,Math.min(width-w-2,x+dx)),b=y+dy
      if(a-w<2||a+w>width-2||b<h+1||b>height-h-1)continue
      if(occupied.some(r=>Math.abs(r.x-a)<r.w+w&&Math.abs(r.y-b)<r.h+h))continue
      occupied.push({x:a,y:b,w,h})
      return {left:a-x,top:dy}
    }
  }
  function priority(m:Marker){
    if(m.kind==='here')return 0
    const at=m.kind==='obstacle'?obstacles[m.index].km:stations[m.index].km
    return at===focus?2:Number((m.kind==='obstacle')===showObstacles)
  }
  return <TerrainFrame expanded={expanded} close={()=>setExpanded(false)} km={km} detourKm={detourKm} trainStop={trainStop} place={place} visit={p=>visit(p,true)}>
   <div className="terrain" data-ready={ready} data-overview={all}>
    <div ref={samples} aria-hidden="true" className="map-caption-samples">
      {captions.map(text=><span key={text} data-caption={text}/>)}
    </div>
    <canvas ref={canvas} aria-label={'3D relief map. Current position '+distance(km)} role="img"
      tabIndex={0} aria-describedby={help} onKeyDown={event=>{
        if(event.altKey||event.metaKey||event.ctrlKey)return
        const action=mapKeys[event.key]
        if(!action)return
        event.preventDefault()
        view.current?.move(action)
      }}/>
    <span className="map-help" id={help}>Use the arrow keys to pan, plus and minus to zoom, Enter to sample the elevation at the centre and Home to reset.</span>
    {!ready && <span className="terrain-loading" role="status">Building terrain…</span>}
    {ready && <svg className="map-leaders" aria-hidden="true">
      {visible.map(({kind,index,x,y,dx,dy})=>dx||dy?<g key={kind+index}>
        <line x1={x-dx} y1={y-dy} x2={x} y2={y}/>
        <circle cx={x-dx} cy={y-dy} r="2"/>
      </g>:null)}
    </svg>}
    {ready && visible.sort((a,b)=>priority(b)-priority(a)).map(({kind,index,x,y})=>{
      if(kind==='here')return <span key="here" className="map-here" style={{left:x,top:y}} title="Current position"/>
      if(x<3||x>width-3||y<0||y>height)return null
      if(kind==='obstacle'){
        const o=obstacles[index]
        const active=showObstacles&&focus===o.km
        const symbol=stopCaption(o)
        const label=(active||showObstacles&&(!all||index%2===0))&&labelFor(index,x,y,symbol,o.km)
        return <button key={'stop'+o.km} className={'map-obstacle'+(active?' selected':'')} style={{left:x,top:y}}
          title={o.name} aria-label={'Inspect '+o.name+' · '+symbol} onClick={()=>visit(`stop-${index}`,expanded)}>
          {o.climb?<Mountain/>:<Flag/>}
          {label&&<span style={label}>{symbol}</span>}
        </button>
      }
      const s=stations[index]
      const active=s.km===focus
      const label=(active||!all||[0,5,8,11,14,16,18,20].includes(index))&&labelFor(index,x,y,s.name,s.km)
      return <button key={s.km} className={'terrain-pin'+(active?' selected':'')} style={{left:x,top:y}}
        title={s.name} aria-label={'Inspect '+s.name} onClick={()=>visit(`station-${index}`,expanded)}>
        {label&&<span style={label}>{s.name}</span>}
      </button>
    })}
    <div className="map-north" aria-hidden="true">N<i style={{transform:'rotate('+angle+'rad)'}}/></div>
    {reading&&<span className="terrain-point" aria-hidden="true" style={{left:reading.x,top:reading.y}}/>}
    <div className="terrain-reading" aria-live="polite" aria-atomic="true">
      {reading&&<>
        <div><small>Terrain elevation</small><strong>≈ {reading.metres.toLocaleString('en-US')} m</strong></div>
        <button aria-label="Clear elevation" onClick={()=>{view.current?.move('clear');canvas.current?.focus({preventScroll:true})}}><X/></button>
      </>}
    </div>
    <div className="lens" ref={lens} role="group" aria-label="Map camera">
      {controls.map(([key,label,Icon])=><button key={key} aria-label={label} title={label} onClick={()=>view.current?.move(key)}><Icon/></button>)}
      {!expanded&&<button className="map-expand" aria-label="Expand map" title="Expand map" aria-haspopup="dialog"
        onClick={()=>setExpanded(true)}><Maximize/></button>}
    </div>
   </div>
  </TerrainFrame>
}

export default function RouteMap({focusKm,back,...context}:RouteContext & {focusKm?:number,back:()=>void}) {
  const {trip,vehicle}=context
  const {km,detourKm}=trip
  const current = stations.findLastIndex(s => s.km <= km)
  const [selected, setSelected] = useState<number | null>(()=>{
    const station=stations.findIndex(s=>s.km===focusKm)
    return station<0?null:station
  })
  // Follow the train until the player picks a place. Keep a manual selection
  // across syncs, including an explicit switch to the stations tab (-1).
  const active=trip.detour??trip.blocked
  const [selection,setStop]=useState(()=>focusKm===undefined?undefined:obstacles.findIndex(o=>o.km===focusKm))
  const stop=selection??(active?obstacles.indexOf(active):-1)
  const heading=useRef<HTMLHeadingElement>(null)
  const details=useRef<HTMLDivElement>(null)
  const stationNote=useId()
  const focusPicker=useRef(focusKm!==undefined)
  const inspecting=stop>=0
  const next=trip.detour??trip.next
  const index = selected ?? current
  const station = stations[index]
  const [mode,setMode]=useState<'local'|'all'|'atlas'>('local')
  const [failed,setFailed]=useState(false)
  const localButton=useRef<HTMLButtonElement>(null)
  const fullButton=useRef<HTMLButtonElement>(null)
  const retryFocus=useRef<HTMLButtonElement|null>(null)
  function showAtlas(recoverFocus:boolean){
    if(recoverFocus)retryFocus.current=mode==='all'?fullButton.current:localButton.current
    setFailed(true)
    setMode('atlas')
  }
  const following=selection===undefined
  const atTrain=following||(!inspecting&&selected===null&&!active)
  const focus=inspecting?obstacles[stop].km:atTrain?km:station.km
  const signal=mode!=='all'&&inspecting&&active?.km===focus?describeStop(context,active):null
  const choose=(next:number|null)=>{setSelected(next);setStop(-1);if(mode==='all')setMode('local')}
  const inspect=(index:number)=>{setStop(index);if(mode==='all')setMode('local')}
  function pick(i:number){
    // At either end the arrow just used becomes disabled and loses focus.
    focusPicker.current=i===0||i===(inspecting?obstacles:stations).length-1
    if(inspecting)inspect(i)
    else choose(i)
  }
  const place:MapPlace=mode==='all'?'all':atTrain?'train':inspecting?`stop-${stop}`:`station-${index}`
  function visit(place:MapPlace,expanded:boolean){
    if(place==='all')setMode('all')
    else if(place==='train'){
      setMode('local')
      setSelected(null)
      setStop(undefined)
    }
    else if(place.startsWith('stop-'))inspect(Number(place.slice(5)))
    else choose(Number(place.slice(8)))
    if(!expanded)requestAnimationFrame(()=>revealMap())
  }
  function revealMap(fromList=false){
    const stacked=matchMedia('(max-width:840px)').matches
    if(fromList||stacked)heading.current?.scrollIntoView({block:'start'})
    if(stacked)details.current?.querySelector('.map-note')?.scrollIntoView({block:'nearest'})
  }
  function focusDetails(){
    details.current?.querySelector<HTMLSelectElement>('.map-switch select')?.focus({preventScroll:true})
  }
  // Journey shortcuts unmount the triggering button. Focus once before
  // scrolling, without stealing focus from pins or the expanded dialog.
  useLayoutEffect(()=>{
    if(!focusPicker.current)return
    focusPicker.current=false
    focusDetails()
  },[stop,index])
  // Jumping from Journey or a pin should keep the action in view on short screens.
  useLayoutEffect(()=>{
    if(retryFocus.current){
      retryFocus.current.focus()
      retryFocus.current=null
    }else if(focusKm!==undefined)revealMap()
  },[focusKm,failed])
  function openOnMap(i:number){
    inspect(i)
    if(location.hash)history.replaceState(null,'',location.pathname+location.search)
    heading.current?.focus({preventScroll:true})
    requestAnimationFrame(()=>revealMap(true))
  }
  const pin = inspecting?pointAt(focus):project(station)
  const here = pointAt(km)
  const travelled = [...line.filter(p => p.km < km).map(project), here].map(coords).join(' ')
  return <><div className="route-map">
    <div className="map-heading">
      <h1 ref={heading} tabIndex={-1}>
        {signal&&active?<button className="map-signal" onClick={()=>{focusDetails();revealMap()}}>
          <span>{active.name}<small>{signal.status} · {trip.detour?distance(detourKm)+' left':signal.remaining}</small></span>
          <ChevronDown aria-hidden="true"/><span className="map-help">View stop details</span>
        </button>:'Route to Narvik'}
      </h1>
      <div className="map-tabs" role="group" aria-label="Map view">
        <button ref={localButton} aria-pressed={mode==='local'} onClick={()=>{setMode('local');setFailed(false)}}><Box/>3D terrain</button>
        <button ref={fullButton} aria-pressed={mode==='all'} onClick={()=>{setMode('all');setFailed(false)}}><Mountain/>Full route</button>
        <button aria-pressed={mode==='atlas'} onClick={()=>setMode('atlas')}><MapIcon/>Atlas</button>
      </div>
    </div>
    <div className="route-views">
      {failed && <small role="status">3D unavailable. Showing the atlas.</small>}
      {mode!=='atlas'?<Terrain km={km} detourKm={detourKm} trainStop={active?.name} vehicle={vehicle} focus={focus} all={mode==='all'} place={place} visit={visit} showObstacles={inspecting}
        fail={showAtlas}/>:<svg viewBox="0 0 390 460" aria-label={'Main route. Current position ' + distance(km)} role="group">
      <image href={atlas} width="390" height="460"/>
      <g className="sea-names">
        <text x="88" y="265">NORTH SEA</text>
        <text x="278" y="215">BALTIC SEA</text>
      </g>
      <g fill="none" strokeLinejoin="round">
        <polyline points={route} stroke="var(--paper)" strokeWidth="6"/>
        <polyline points={route} stroke="var(--ink)" strokeWidth="3"/>
        <polyline points={travelled} stroke="var(--red)" strokeWidth="4"/>
      </g>
      {obstacles.map(o => {
        const p = pointAt(o.km)
        return <a key={o.km} href={'#obstacle-'+o.km} aria-label={o.name+' details'}>
          <path transform={`translate(${p.x} ${p.y})`} d="M0 -4L4 0 0 4 -4 0Z" stroke="var(--paper)" fill="var(--red)">
          <title>{o.name} · {distance(o.km)}</title>
        </path></a>
      })}
      {stations.map((s, i) => {
        const p = project(s)
        const side = labels[s.name]
        return <g key={s.km} transform={`translate(${p.x} ${p.y})`} className="map-stop" onClick={() => choose(i)}>
          <title>{s.name} · {distance(s.km)}</title>
          <circle r="3.5" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.6"/>
          {side && <text x={side * 15} y="5" textAnchor={side > 0 ? 'start' : 'end'}>{s.name}</text>}
        </g>
      })}
      <g pointerEvents="none">
        <circle cx={pin.x} cy={pin.y} r="10" stroke="var(--red)" fill="none" strokeWidth="2"/>
        <circle cx={here.x} cy={here.y} r="6.5" fill="var(--gold)" stroke="var(--ink)" strokeWidth="2.5"/>
      </g>
    </svg>}
      <PassPreview vehicle={vehicle}/>
    </div>
    <div className="map-details" ref={details}>
      {mode==='atlas' && <div className="map-legend">
        <span>Position</span><span>Station</span><span>Obstacle</span>
      </div>}
      <div className="map-selector" role="group" aria-label="Explore route">
        <button aria-pressed={!inspecting} onClick={()=>setStop(-1)}>Stations <span>{stations.length}</span></button>
        <button aria-pressed={inspecting} onClick={()=>{
          if(!inspecting)setStop(next?obstacles.indexOf(next):obstacles.length-1)
          requestAnimationFrame(()=>revealMap())
        }}>Obstacles <span>{obstacles.length}</span></button>
      </div>
      {inspecting?<ObstaclePanel {...context} index={stop} inspect={pick} back={back}/>:<>
      <div className="map-switch">
        <button aria-label="Previous station" disabled={index === 0} onClick={() => pick(index - 1)}><ChevronLeft/></button>
        <select aria-label="Choose station" aria-describedby={stationNote} value={index} onChange={e => choose(Number(e.target.value))}>
          {stations.map((s, i) => <option key={s.km} value={i}>{s.name}</option>)}
        </select>
        <button aria-label="Next station" disabled={index === stations.length - 1} onClick={() => pick(index + 1)}><ChevronRight/></button>
      </div>
      <div aria-live="polite" aria-atomic="true" className="map-note">
        {station.km<=km && <span className="map-help">{station.name}. </span>}
        <div id={stationNote}>
          <strong>{distance(station.km)} · {station.km <= km ? 'Reached' : distance(station.km - km + detourKm) + ' ahead'}</strong>
          <p>{station.km <= km ? station.joke : 'Reach ' + station.name + ' to collect its postcard.'}</p>
        </div>
      </div>
      </>}
      <button className="locate" onClick={() => choose(null)} disabled={!inspecting&&selected===null&&mode!=='all'}><LocateFixed/>Last station reached</button>
      {mode!=='atlas' && <small>Drag to turn. Pinch to zoom. Pan with two fingers or Shift and drag. Tap the terrain for approximate elevation. Heights are exaggerated. The gold marker shows your position.</small>}
      <details className="map-credits"><summary>Map credits</summary>Mapzen <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Terrain Tiles</a> · Earth relief courtesy of USGS (SRTM, GMTED2010) and NOAA (ETOPO1). Lakes and atlas by Natural Earth.</details>
    </div>
    <ClimbProfile {...context} selected={stop} inspect={openOnMap} atlas={mode==='atlas'}/>
  </div>
  <ObstacleList {...context} inspect={openOnMap}/>
  </>
}
