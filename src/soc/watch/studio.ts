import {drawRoom,type RoomLayer} from '../room.ts'
import {gear} from './rules.ts'
import {palette as p,emblems,stamp,sprites} from './sprites.ts'

export type Scene = {
  state:'warm'|'busy'|'dim'|'storm'|'leave', focus:number, clear:boolean[],
  equipment:number[], rank:number,
  weather:'snow'|'rain'|'clear', delivery:boolean, pet:boolean, cheer:boolean, prop?:string,
}
type Context=CanvasRenderingContext2D
const rgb=(hex:string)=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16))
const inks=Object.values(p).map(c=>({c,channels:rgb(c)}))
const nearest=new Map<string,string>()
function index(hex:string) {
  const colour=nearest.get(hex)
  if(colour) return colour
  let best=Infinity, result=p.k
  const [r,g,b]=rgb(hex)
  for(const {c,channels:[red,green,blue]} of inks) {
    const distance=(r-red)**2+(g-green)**2+(b-blue)**2
    if(distance<best) {best=distance;result=c}
  }
  nearest.set(hex,result)
  return result
}

function rect(ctx:Context,c:string,x:number,y:number,w:number,h:number) {
  ctx.fillStyle=c
  ctx.fillRect(x,y,w,h)
}

function railway(ctx:Context) {
  for(let j=0;j<4;j++){
    const x=j*43
    rect(ctx,p.n,x,74,42,11)
    rect(ctx,p.f,x+1,73,40,1)
    rect(ctx,p.m,x+1,74,40,8)
    rect(ctx,p.a,x+1,78,40,3)
    for(let i=0;i<8;i++) {
      rect(ctx,p.u,x+2+5*i,75,4,4)
      rect(ctx,p.h,x+2+5*i,76,3,2)
    }
  }
  rect(ctx,p.w,0,81,3,1)
}

function outside(ctx:Context,scene:Scene,time:number,cars:HTMLCanvasElement) {
  const storm=scene.state==='storm'
  const rain=storm||scene.weather==='rain'
  const train=524-(Math.floor(time*.036)+115)%630
  ctx.drawImage(cars,train,0)
  if(!rain&&scene.weather==='clear') {
    const x=464-Math.floor(time*.12)%1400
    for(let a=0;a<8;a++) rect(ctx,a<2?p.w:p.i,x+2*a,8+Math.floor((464-x)/3)-a,2,1)
    return
  }
  if(storm&&time%6000<350) {
    for(let y=0;y<41;y++) rect(ctx,y%3?p.w:p.l,410-Math.floor(y/2)+(y>=21?7:0),y,y===21?9:3,1)
  }
  const drops=storm?155:65
  for(let i=0;i<drops;i++) {
    const y=(i*137+Math.floor(time*(rain?.13+i%4*.02:.014+i%4*.008)))%94
    const x=122+(i*47+482-(rain?Math.floor(y*.35):Math.floor(Math.sin(time*.002+i)*5)))%390
    rect(ctx,rain?p.i:p.w,x,y,1,rain?3:i%2+1)
    if(rain) rect(ctx,p.l,x-1,y+3,1,2)
  }
}

function workstation(ctx:Context,scene:Scene,tick:number) {
  const draw=(c:string,x:number,y:number,w:number,h:number)=>rect(ctx,c,x,y,w,h)
  const {state,delivery,prop}=scene
  const dim=state==='dim'
  const storm=state==='storm'
  const away=state==='leave'
  const busy=state==='busy'
  const sign=emblems[scene.focus]
  // Tint only the glass. The station bezels, keyboard and stand remain intact.
  for(const [n,[x,y,w,h]] of [[140,47,54,34],[207,26,90,51],[310,44,54,37]].entries()) {
    if(!away&&!storm&&!dim&&n!==0&&(!busy||n===1)) continue
    const tint=storm?p.z:busy||dim?p.y:p.j
    draw(away?p.n:storm?p.x:busy||dim?p.b:p.t,x,y,w,h)
    if(away) {
      draw(p.v,x+4,y+h-4,w-8,1)
      continue
    }
    for(let j=2;j<h;j+=3) draw(storm||busy||dim?p.x:p.e,x,y+j,w,1)
    stamp(ctx,sign,x+Math.floor(w/2)-12,y+Math.floor(h/2)-10,2,tint)
    for(let i=0;i<4;i++) draw((tick+i)%6<3?tint:p.n,x+4+4*i,y+h-4,3,1)
  }
  if(dim||storm) {
    for(let i=0;i<7;i++) {
      draw((tick+2*i)%9<5?p.z:p.b,7,12+17*i,22,6)
      draw((tick+i)%7<3?p.o:p.x,130,51+5*i,3,2)
    }
  }
  if(dim) {
    for(const [x,y] of [[146,75],[159,77],[190,31],[267,67],[281,69],[294,70],[353,75],[335,80],[366,60]])
      stamp(ctx,'note',x,y)
  }
  if(away) {
    draw(p.k,133,20,66,80)
    draw(p.u,136,22,60,77)
    draw(p.n,141,27,50,69)
    draw(p.d,142,28,48,67)
    draw(p.y,183,69,5,3)
    stamp(ctx,'note',155,40,2)
  }
  if(state==='warm'||delivery) {
    // Pools of light in three steps with a sparse stippled edge.
    for(let y=0;y<38;y++) {
      for(let x=0;x<19+y;x+=5+y%3) if((y+2*x)%5===0) draw(y<15?p.h:p.y,432-y+x,55+y,1,1)
    }
    draw(p.h,389,100,66,2)
    draw(p.y,379,102,90,1)
  } else {
    draw(p.b,430,51,24,3)
    draw(p.r,437,53,10,2)
  }
  if(delivery) {
    draw(p.h,139,105,346,2)
    for(let n=0;n<6;n++) {
      draw(p.y,226+n*11,20,7,1)
      draw(p.h,236+n*9,13+(tick+n)%4,2,2)
    }
  }
  if(prop&&!away) stamp(ctx,prop,140,77,2)
  // A built-in shelf below the lamp, six spaces on each level.
  draw(p.k,340,109,101,35)
  for(const top of [110,126]) {
    draw(p.d,342,top,97,13)
    draw(p.A,341,top+13,99,1)
    draw(p.r,341,top+14,99,1)
    for(let x=342;x<=438;x+=16) draw(p.u,x,top,1,13)
  }
  for(const id of scene.equipment) {
    const name=gear[id].sprite
    stamp(ctx,name,344+id%6*16,123+Math.floor(id/6)*16-sprites[name].length)
  }
  draw(p.k,98,112,46,29)
  draw(p.B,99,113,44,27)
  draw(p.d,100,114,42,25)
  stamp(ctx,'star',103,116)
  for(let i=0;i<8;i++) {
    draw(i<=scene.rank?p.h:p.C,103+i*5,131,3,4)
    draw(i<=scene.rank?p.o:p.u,103+i*5,135,3,1)
  }
  if(storm) {
    for(let i=0;i<5;i++) draw((tick+i)%8<4?p.z:p.r,215+15*i,20,12,2)
    draw(p.z,278,11,11,6)
    draw(tick%10<6?p.h:p.o,279,11,6,4)
  }
}

export function catCentre(state:Scene['state']) {
  return state==='leave'?[179,97]:state==='dim'?[322,128]:[397,73]
}
function cat(ctx:Context,scene:Scene,tick:number) {
  const [x,y]=catCentre(scene.state)
  const still=scene.state==='leave'||scene.state==='dim'
  const step=tick%100
  const nudge=step<8?step*3:step<17?24-(step-8)*3:0
  if(scene.pet||(!still&&step>=8&&step<12)) {
    const height=scene.pet?6:12-Math.abs(step-10)*4
    stamp(ctx,'jump',x-18,y-height-11,2)
    if(scene.pet) stamp(ctx,'star',x-9,y-42+tick%2,2)
  } else if(scene.state==='warm') {
    stamp(ctx,'sleep',x-19,y-5+(tick%29<13?1:0),2)
    rect(ctx,p.o,x+15,y+4,10,4)
    rect(ctx,p.y,x+23,y+(tick%29<13?-1:1),4,8)
  } else if(!still&&step>0&&step<17) {
    stamp(ctx,'walk',x-20-nudge,y-10+tick%2,2,undefined,step>8)
  } else {
    stamp(ctx,'stare',x-16,y-13,2)
    if(scene.state==='dim') {
      rect(ctx,p.k,x-17,y+2,35,14)
      rect(ctx,p.n,x-23,y+4,47,2)
    }
  }
}

// The foreground is stepped at eight poses per second. A full-speed frame
// redraws only the railway, precipitation and any arriving delivery.
export function makeStudio(ctx:Context,scene:Scene) {
  function layer() {
    const canvas=document.createElement('canvas')
    canvas.width=512
    canvas.height=144
    return canvas.getContext('2d')!
  }
  const city=layer(),front=layer(),base=layer(),actor=layer(),cars=layer()
  railway(cars)
  let last=-1
  const {state,delivery,cheer}=scene
  const worried=state==='dim'||state==='storm'
  const leave=state==='leave'
  const darker:Record<string,string>={[p.h]:p.A,[p.y]:p.r,[p.m]:p.v,[p.v]:p.u,[p.u]:p.d,[p.o]:p.b,[p.g]:p.e,[p.p]:p.q,[p.f]:p.B,[p.j]:p.c}
  function colour(c:string) {
    const value=index(c)
    if((worried||leave)&&!delivery) return darker[value]??value
    return delivery&&value===p.u?p.v:value
  }
  let bob=0
  const props:RoomLayer={
    colour,leave,worried,cheering:false,drinking:false,typing:state==='busy'||worried,
    window() {
      city.drawImage(actor.canvas,0,0)
      actor.clearRect(0,0,512,144)
    },
    desk(){workstation(actor,scene,0)},
    pip(){stamp(actor,'cup',253,80-bob,2)},
  }
  const paintPip=drawRoom(actor,0,state==='storm'?'alarm':'watch',scene.clear,props)
  base.drawImage(actor.canvas,0,0)
  // Keep just the changing character region, keyed by the independent
  // drink/celebrate, breathing, typing and blinking cycles.
  const poses=new Map<number,HTMLCanvasElement>()
  function pip(tick:number) {
    props.cheering=(cheer||delivery)&&tick<18
    props.drinking=state==='warm'&&!props.cheering&&tick%47<14
    bob=Number(tick%24<9)
    const key=16*Number(props.cheering)+8*Number(props.drinking)+4*bob+
      2*Number(props.typing&&tick%5<2)+Number(tick%35===2)
    let pose=poses.get(key)
    if(!pose) {
      actor.clearRect(0,0,512,144)
      paintPip(tick)
      pose=document.createElement('canvas')
      pose.width=140
      pose.height=112
      pose.getContext('2d')!.drawImage(actor.canvas,-144,-32)
      poses.set(key,pose)
    }
    front.drawImage(pose,144,32)
  }
  function signals(tick:number) {
    for(let n=0;n<7;n++) {
      const blink=(tick+n*3)%9<4
      if(worried) rect(front,blink?p.z:p.b,7,12+17*n,22,6)
      else rect(front,blink?p.j:p.k,32,14+17*n,2,1)
    }
    if(leave) return
    for(let i=0;i<5;i++) {
      rect(front,(tick+i)%8<4?p.j:p.t,254+4*i,69,2,1)
      if(state==='storm') rect(front,(tick+i)%8<4?p.z:p.r,215+15*i,20,12,2)
    }
    if(state==='storm') rect(front,tick%10<6?p.h:p.o,279,11,6,4)
    if(state==='warm') {
      rect(front,tick%12<7?p.h:p.y,437,53,10,2)
      for(let x=314;x<360;x+=4) {
        const h=5+Math.round(4*Math.sin(x*2.3+tick*.18))
        rect(front,p.t,x,66,3,10)
        rect(front,x%8?p.g:p.i,x,76-h,3,h)
      }
    }
  }
  return function render(time:number,reduced:boolean) {
    const tick=Math.floor(time/125)
    if(tick!==last) {
      last=tick
      front.clearRect(0,0,512,144)
      front.drawImage(base.canvas,0,0)
      signals(tick)
      pip(tick)
      cat(front,scene,tick)
      if(cheer) stamp(front,'star',165,24+tick%3,2)
    }
    ctx.drawImage(city.canvas,0,0)
    outside(ctx,scene,time,cars.canvas)
    ctx.drawImage(front.canvas,0,0)
    if(delivery) {
      const drop=reduced?0:Math.round(125*Math.max(0,1-time/850)**2)
      stamp(ctx,'parcel',344,78-drop,2)
    }
  }
}
