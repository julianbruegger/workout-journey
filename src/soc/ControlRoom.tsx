import {useEffect, useRef} from 'react'
import {drawRoom, type Mood} from './room.ts'

export function ControlRoom({mood,secured,pet}: {mood:Mood,secured:boolean[],pet:()=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const tick=useRef(0)
  const flags=secured.join(',')
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d')
    if(!ctx) return
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const lights=flags.split(',').map(value=>value==='true')
    let timer:number|undefined
    function render() {
      if(ctx) drawRoom(ctx,motion.matches?0:tick.current++,mood,lights)
    }
    function play() {
      clearInterval(timer)
      render()
      if(!motion.matches && !document.hidden) timer=window.setInterval(render,125)
    }
    play()
    motion.addEventListener('change',play)
    document.addEventListener('visibilitychange',play)
    return ()=>{
      clearInterval(timer)
      motion.removeEventListener('change',play)
      document.removeEventListener('visibilitychange',play)
    }
  },[flags,mood])
  return <div className="bp-room">
    <div>
      <canvas width="512" height="144" ref={canvas} aria-label="Pip on the night shift, watching the railway monitors. A ginger cat sleeps under the desk lamp." role="img"/>
      <button className="bp-cat" aria-label="Pet the cat" onClick={pet}/>
    </div>
  </div>
}
