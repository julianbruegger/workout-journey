import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {Vehicle} from './game/engine.ts'

type Film={draw:(position:number,vehicle:Vehicle,bypass:boolean)=>void,dispose:()=>void}
type Screen='alpine'|'arctic'|'night'|'regional'
type Frame={position:number,vehicle:Vehicle,bypass:boolean}

async function prepare(screen:Screen){
  if(screen==='regional')return (await import('./miniature/regionalFilm.ts')).prepareRegional()
  if(screen==='alpine')return (await import('./miniature/alpineFilm.ts')).prepareAlpine()
  return (await import('./miniature/passFilm.ts')).preparePass(screen==='night')
}

// Keep the clock and vehicle independent of the canvas. A graphics loss,
// a manual switch to illustration and a retry all keep the same playhead.
export function useRailScreen(screen:Screen,current:Frame,illustrated=false){
  const dialog=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const [mode,setMode]=useState<'loading'|'3D'|'illustrated'>(illustrated?'illustrated':'loading')
  const [attempt,setAttempt]=useState(0)
  const [flat,setFlat]=useState(illustrated)
  const frame=useRef(current)
  const redraw=useRef<(()=>void)|null>(null)
  useLayoutEffect(()=>{
    const panel=dialog.current!
    panel.showModal()
    return ()=>panel.close()
  },[])
  const {position,vehicle,bypass}=current
  useLayoutEffect(()=>{
    frame.current={position,vehicle,bypass}
    redraw.current?.()
  },[mode,position,vehicle,bypass])
  useEffect(()=>{
    if(flat)return
    const element=canvas.current!
    let film:Film|undefined
    let active=true
    function dispose(){
      active=false
      element.removeEventListener('webglcontextlost',fallback)
      resize.disconnect()
      redraw.current=null
      film?.dispose()
      film=undefined
    }
    function fallback(){
      if(!active)return
      dispose()
      setMode('illustrated')
    }
    function draw(){
      const {position,vehicle,bypass}=frame.current
      try{film?.draw(position,vehicle,bypass)}catch{fallback()}
    }
    const resize=new ResizeObserver(draw)
    resize.observe(element)
    element.addEventListener('webglcontextlost',fallback)
    prepare(screen).then(create=>{
      if(!active)return
      film=create(element)
      redraw.current=draw
      setMode('3D')
    }).catch(fallback)
    return dispose
  },[screen,flat,attempt])
  function changeView(){
    const useIllustration=mode==='3D'
    setMode(useIllustration?'illustrated':'loading')
    setFlat(useIllustration)
    setAttempt(n=>n+1)
  }
  return {dialog,canvas,attempt,mode,flat,changeView}
}

export function useRideClock(duration:number,initial=0){
  const [playing,setPlaying]=useState(()=>!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [elapsed,setElapsed]=useState(initial)
  const [speed,setSpeed]=useState(1)
  const finished=elapsed>=duration
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    function pause(){if(document.hidden||motion.matches)setPlaying(false)}
    document.addEventListener('visibilitychange',pause)
    motion.addEventListener('change',pause)
    return ()=>{
      document.removeEventListener('visibilitychange',pause)
      motion.removeEventListener('change',pause)
    }
  },[])
  function seek(ms:number){
    setPlaying(false)
    setElapsed(ms)
  }
  function toggle(){
    if(finished)setElapsed(0)
    setPlaying(finished||!playing)
  }
  return {playing,finished,elapsed,speed,setSpeed,seek,toggle,pause:()=>setPlaying(false),setElapsed}
}

export function usePlayback(clock:ReturnType<typeof useRideClock>,duration:number,ready:boolean){
  const {playing,finished,speed,setElapsed}=clock
  useEffect(()=>{
    if(!ready||!playing||finished)return
    let previous:number|undefined
    function advance(time:number){
      if(previous!==undefined){
        const step=Math.min(time-previous,150)
        setElapsed(ms=>Math.min(duration,ms+step*speed))
      }
      previous=time
      id=requestAnimationFrame(advance)
    }
    let id=requestAnimationFrame(advance)
    return ()=>cancelAnimationFrame(id)
  },[ready,playing,finished,speed,duration,setElapsed])
}
