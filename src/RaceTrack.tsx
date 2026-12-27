import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {IllustratedDuel,IllustratedLunchRace,IllustratedRace} from './Scene.tsx'
import type {Finish} from './miniature/lunchTrack.ts'
import type {Duel} from './miniature/twinTrack.ts'
import type {raceScene} from './miniature/raceScene.ts'
import './race.css'

const smooth=(t:number)=>t*t*(3-2*t)
export const pedal=(t:number)=>smooth(t)
export const roll=(t:number)=>smooth(Math.min(1,t/.59))

export default function RaceTrack({progress,illustrated,finish,duel}:{progress:number,illustrated:boolean,finish?:Finish,duel?:Duel}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const stage=useRef<ReturnType<typeof raceScene>|null>(null)
  const position=useRef({progress,finish,duel})
  const [visible,setVisible]=useState(false)
  useLayoutEffect(()=>{
    position.current={progress,finish,duel}
    stage.current?.draw(progress,finish,duel)
  },[progress,finish,duel])
  useEffect(()=>{
    if(illustrated || !canvas.current)return
    const target=canvas.current
    let active=true
    const draw=()=>stage.current?.draw(position.current.progress,position.current.finish,position.current.duel)
    const resize=new ResizeObserver(draw)
    function stop(){
      active=false
      resize.disconnect()
      target.removeEventListener('webglcontextlost',lost)
      stage.current?.dispose()
      stage.current=null
    }
    function lost(){
      if(!active)return
      stop()
      setVisible(false)
    }
    target.addEventListener('webglcontextlost',lost)
    import('./miniature/raceScene.ts').then(({raceScene})=>{
      if(!active)return
      stage.current=raceScene(target)
      draw()
      resize.observe(target)
      setVisible(true)
    }).catch(lost)
    return stop
  },[illustrated])
  return <div className="race-track" data-mode={visible?'3d':'illustrated'} role="img"
    aria-label={duel?'Two viaducts. Earlier wears stripes on the upper track. Current runs in red below. Both use the same distance scale.':finish?'Berta walks through a meadow beside the freight train. Both race five metres to lunch.'
      :'A rail bike and a freight train on two Alpine viaducts. The race is illustrated at different scales.'}>
    {!visible && (duel?<IllustratedDuel duel={duel}/>:finish?<IllustratedLunchRace {...finish}/>:<IllustratedRace bike={pedal(progress)} train={roll(progress)}/>)}
    {!illustrated && <canvas ref={canvas} aria-hidden="true"/>}
  </div>
}
