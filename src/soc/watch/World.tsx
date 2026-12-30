import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {catCentre,makeStudio,type Scene} from './studio.ts'
import {palette as p,stamp,emblems} from './sprites.ts'
import {rooms,connections,type Room} from './rules.ts'
import type {Watch} from './engine.ts'

function animate(canvas:HTMLCanvasElement,start:(ctx:CanvasRenderingContext2D)=>(time:number,reduced:boolean)=>void) {
  const ctx=canvas.getContext('2d')!
  ctx.imageSmoothingEnabled=false
  const render=start(ctx)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let id=0
  function play() {
    cancelAnimationFrame(id)
    const begin=performance.now()
    function frame(now:number) {
      render(Math.max(0,now-begin),motion.matches)
      if(!motion.matches&&!document.hidden) id=requestAnimationFrame(frame)
    }
    frame(begin)
  }
  play()
  document.addEventListener('visibilitychange',play)
  motion.addEventListener('change',play)
  return ()=>{
    cancelAnimationFrame(id)
    document.removeEventListener('visibilitychange',play)
    motion.removeEventListener('change',play)
  }
}

const descriptions={
  warm:'Pip takes a coffee break. Cache sleeps in the lamplight.',
  busy:'Amber monitors. Pip types while Cache keeps watch.',
  dim:'The racks blink in a dim room. Cache hides under the desk.',
  storm:'Major incident. A storm at the windows. Three monitors on one signal.',
  leave:'On leave. A note on the door. Cache has the chair.',
}
export function Studio({scene,pet}:{scene:Scene,pet:()=>void}) {
  const ref=useRef<HTMLCanvasElement>(null)
  const key=JSON.stringify(scene)
  useLayoutEffect(()=>animate(ref.current!,ctx=>makeStudio(ctx,JSON.parse(key))),[key])
  const [x,y]=catCentre(scene.state)
  const desc=descriptions[scene.state]+(scene.delivery?' A parcel arrives. Pip cheers.':'')
  return <div className="bp-room" data-state={scene.state}>
    <div>
      <canvas width={512} height={144} ref={ref} aria-label={desc} role="img"/>
      <button className="bp-cat" style={{left:x/512*100+'%',top:y/144*100+'%'}}
        aria-label="Pet Cache" aria-pressed={scene.pet} onClick={pet}/>
    </div>
  </div>
}

// City-side elevation. The lift spine is 30 pixels wide. Signs and labels
// share the room coordinates even at 1x on a phone.
const floors=[5,1,2,3,0,4]
function elevation(ctx:CanvasRenderingContext2D,at:number,tickets:number[],leave:boolean) {
  const b=(x:number,y:number,w:number,h:number,c:string)=>{
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
  }
  b(0,0,296,162,p.k)
  b(134,0,28,162,p.d)
  for(let x=137;x<=158;x+=7) b(x,0,2,162,p.n)
  for(let y=0;y<162;y+=9) {
    b(135,y,2,3,p.m)
    b(159,y,2,3,p.m)
  }
  for(const [z,n] of floors.entries()) {
    const y=Math.floor(z/2)*54
    const x=(z%2)*164
    const active=at===z
    const lit=leave?p.m:tickets[n]?p.y:active?p.j:p.i
    const wall=[p.C,p.E,p.t,p.u,p.E,p.v][n]
    b(x,y,132,54,p.k)
    b(x+1,y+1,130,52,p.u)
    b(x+2,y+2,128,48,p.n)
    b(x+2,y+3,128,25,wall)
    b(x+3,y+3,126,1,p.v)
    b(x+3,y+29,126,1,p.m)
    b(x+4,y+5,27,22,p.n)
    b(x+5,y+6,25,20,p.k)
    stamp(ctx,emblems[n],x+11,y+11,1,lit)
    b(x+62,y+3,38,1,p.k)
    b(x+66,y+4,30,1,lit)
    b(x+70,y+5,22,1,p.s)
    // Each floor has different tools behind its badge.
    for(let j=0;j<5;j++) {
      const a=x+37+j*14
      if(n===4||n===3) {
        b(a,y+7,13,22,p.n)
        for(let i=0;i<(n===3?3:5);i++) {
          b(a+1,y+8+4*i,11,3,p.v)
          b(a+1,y+8+4*i,8,2,p.d)
          b(a+10,y+8+4*i,1,1,(i+j)%3?lit:p.p)
        }
        if(n===3) for(let i=0;i<11;i++)
          b(a+6+i,y+18+Math.round(Math.sin(i*.31)*7),1,1,j%2?p.o:p.g)
      } else if(n===0) {
        b(a,y+9,12,19,p.k)
        for(let i=0;i<3;i++) {
          b(a+1,y+10+i*6,10,5,p.B)
          b(a+1,y+10+i*6,10,1,p.A)
          b(a+4,y+12+i*6,4,1,p.h)
        }
      } else if(n===1) {
        b(a,y+7,14,21,p.u)
        b(a+1,y+8,12,20,p.v)
        b(a+2,y+9,11,19,p.n)
        b(a+3,y+10,9,18,p.d)
        b(a+9,y+18,2,2,p.y)
        b(a+4,y+12,6,1,lit)
      } else if(n===2) {
        b(a,y+15,12,10,p.n)
        b(a+1,y+16,10,7,p.k)
        b(a+2,y+17,8,5,j%2?p.c:p.i)
        b(a+2,y+17,8,1,p.j)
        b(a+5,y+25,2,3,p.k)
        b(a-1,y+27,15,2,p.v)
      } else {
        b(a,y+8,13,20,p.E)
        b(a,y+16,13,12,p.q)
        b(a+2,y+11+2*(j%3),2,1,p.w)
        b(a,y+19+j%3,6,9,p.u)
        b(a+6,y+22,7,6,p.d)
        b(a+5,y+17,1,8,p.u)
        b(a+5,y+16,1,1,p.z)
      }
    }
    b(x+111,y+8,15,21,p.k)
    b(x+112,y+10,13,18,p.u)
    b(x+118,y+10,1,18,p.k)
    b(x+114,y+7,9,2,lit)
    if(active) {
      b(x+2,y+51,128,1,p.y)
      b(x+2,y+30,128,1,p.y)
    }
  }
}
export function Building({watch,room,go}:{watch:Watch,room:Room,go:(target:Room)=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const caption=useRef<HTMLParagraphElement>(null)
  const [selection,select]=useState(0)
  useLayoutEffect(()=>{
    if(selection) caption.current?.scrollIntoView({block:'nearest'})
  },[selection])
  const at=floors.indexOf(rooms.indexOf(room))
  const previous=useRef(at)
  const counts=rooms.map(r=>watch.open.filter(i=>i.room===r).length)
  const jobs=counts.join(',')
  const leave=watch.leave
  useEffect(()=>{
    const ctx=canvas.current!.getContext('2d')!
    const start=Math.floor(previous.current/2)*54,end=Math.floor(at/2)*54
    previous.current=at
    elevation(ctx,at,jobs.split(',').map(Number),leave)
    if(leave) return
    const shaft=ctx.getImageData(133,0,30,162)
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const from=performance.now()
    let id=0
    function move(time:number) {
      const t=motion.matches||start===end?1:Math.min(1,Math.max(0,(time-from)/420))
      const y=Math.round(start+(end-start)*t*t*(3-2*t))
      ctx.putImageData(shaft,133,0)
      ctx.fillStyle=p.v
      ctx.fillRect(135,16+y,26,28)
      ctx.fillStyle=p.k
      ctx.fillRect(137,17+y,22,26)
      stamp(ctx,'pip',140,22+y,1,undefined,at%2===0)
      ctx.fillStyle=p.y
      ctx.fillRect(136,44+y,24,2)
      ctx.fillRect(at%2?158:134,30+y,4,3)
      if(t<1) id=requestAnimationFrame(move)
    }
    move(from)
    motion.addEventListener('change',stop)
    function stop() {
      cancelAnimationFrame(id)
      move(from+420)
    }
    return ()=>{cancelAnimationFrame(id);motion.removeEventListener('change',stop)}
  },[at,leave,jobs])
  return <section className="watch-map" aria-label="Building lift">
    <h2>{leave?'Lift parked':'Take the lift'}</h2>
    <div className="watch-building">
      <canvas width={296} height={162} ref={canvas} aria-hidden="true"/>
      <div>{floors.map(i=>{
        const target=rooms[i]
        return <button key={target} disabled={leave} aria-current={room===target?'location':undefined}
          onClick={()=>{if(!counts[i]) select(n=>n+1);go(target)}}>{target}{!!counts[i]&&!leave&&<strong aria-label={counts[i]+' open'}>{counts[i]}</strong>}</button>
      })}</div>
    </div>
    {!leave&&<p ref={caption} aria-live="polite">{room} → {connections[room].join(' or ')}. {counts[rooms.indexOf(room)]?'Open a report here for free.':'Quiet on this floor.'}</p>}
  </section>
}
