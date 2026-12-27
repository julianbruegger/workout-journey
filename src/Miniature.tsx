import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {Box,Image,RotateCcw,RotateCw,ZoomIn,Focus,Maximize,Minimize,TrainTrack} from 'lucide-react'
import type { diorama, View } from './miniature/diorama.ts'
import Scene from './Scene.tsx'

type MiniatureProps=View & {illustrated:boolean,onIllustrated:(illustrated:boolean)=>void,onRiding:(riding:boolean)=>void,onReady?:()=>void,embedded?:boolean,children?:ReactNode}
export default function Miniature({illustrated,onIllustrated,onRiding,onReady,embedded,children,...view}:MiniatureProps){
  const canvas=useRef<HTMLCanvasElement>(null)
  const controls=useRef<HTMLDivElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const returnFocus=useRef(false)
  const world=useRef<ReturnType<typeof diorama>|null>(null)
  const latest=useRef(view)
  latest.current=view
  const [mode,setMode]=useState<'loading'|'on'|'off'|'failed'|'missing'>(illustrated?'off':'loading')
  const [expanded,setExpanded]=useState(false)
  const enabled=mode==='loading'||mode==='on'
  const offer3D=mode==='failed'||mode==='off'
  useEffect(()=>{if(mode!=='loading')onReady?.()},[mode,onReady])
  useLayoutEffect(()=>{
    if(returnFocus.current){
      returnFocus.current=false
      toggle.current?.focus()
    }
  },[mode])
  useEffect(()=>{
    if(!expanded||mode!=='on')return
    // A pointer click on a WebKit button can leave keyboard focus on the page.
    const collapse=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('dialog[open]'))setExpanded(false)
    }
    window.addEventListener('keydown',collapse)
    return ()=>window.removeEventListener('keydown',collapse)
  },[expanded,mode])
  useEffect(()=>{
    if(!enabled || !canvas.current)return
    let active=true
    const target=canvas.current
    // During a slow import the illustrated train is already interactive.
    // A dialog runs its own playback clock once onReady fires.
    const departure=embedded?undefined:latest.current
    const fail=(reason:'failed'|'missing')=>{
      if(!active)return
      active=false
      returnFocus.current=!!controls.current?.contains(document.activeElement)
      setMode(reason)
    }
    const lost=()=>fail('failed')
    target.addEventListener('webglcontextlost',lost)
    // A browser can cache a failed module fetch until the page is reloaded.
    import('./miniature/diorama.ts').then(({diorama})=>{
      if(!active)return
      world.current=diorama(target,()=>{if(active)setMode('on')})
      world.current.update(latest.current,departure)
    },()=>fail('missing')).catch(lost)
    return ()=>{
      active=false
      target.removeEventListener('webglcontextlost',lost)
      world.current?.dispose()
      world.current=null
    }
  },[enabled])
  useEffect(()=>world.current?.update(view),[view.km,view.travelKm,view.grade,view.speed,view.vehicle,view.livery,view.inactive,view.blocked,view.openClimb,view.riding,view.detouring,view.transitionMs,view.camp])
  const sizeLabel=expanded?'Reduce landscape':'Expand landscape'
  return <div className="scene" data-mode={mode} data-expanded={mode==='on'&&expanded} data-riding={mode==='on'&&view.riding}>
    <Scene {...view} visible={mode!=='on'}/>
    {enabled && <canvas aria-hidden="true" ref={canvas} data-signal={!view.inactive?view.blocked?.km:undefined}/>}
    {children}
    <div className="lens" ref={controls} role="group" aria-label="Landscape view">
      {mode==='loading' && <span role="status">Loading 3D…</span>}
      {mode==='failed' && <span role="status">3D unavailable</span>}
      {mode==='missing' && <span role="status">Reload the page to retry 3D</span>}
      {mode==='on' && <>
        <button className="ride-camera" aria-pressed={view.riding} title={view.riding?'Return to the valley view':'Ride behind the train'} onClick={()=>onRiding(!view.riding)}><TrainTrack aria-hidden="true"/>Ride</button>
        <button aria-label="Turn left" title="Turn left" onClick={()=>world.current?.move('left')}><RotateCcw/></button>
        <button aria-label="Turn right" title="Turn right" onClick={()=>world.current?.move('right')}><RotateCw/></button>
        <button aria-label="Toggle close-up" title="Toggle close-up" onClick={()=>world.current?.move('zoom')}><ZoomIn/></button>
        <button aria-label="Reset camera" title="Reset camera" onClick={()=>world.current?.move('reset')}><Focus/></button>
        {!embedded && <button aria-label={sizeLabel} title={sizeLabel} onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize/>:<Maximize/>}</button>}
      </>}
      <button ref={toggle} onClick={()=>{
        onIllustrated(!offer3D)
        setMode(offer3D?'loading':'off')
      }} title={offer3D?'View miniature with WebGL 2':'Switch to illustration'}>
        {mode==='failed'?<><RotateCw/>Retry 3D</>:mode==='off'?<><Box/>3D</>:<><Image/>2D</>}
      </button>
    </div>
  </div>
}
