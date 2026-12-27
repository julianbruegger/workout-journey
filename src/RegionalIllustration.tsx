import {memo,useId,useLayoutEffect,useRef,useState} from 'react'
import {routeKm,type Vehicle} from './game/engine.ts'
import {rideTime,rideDuration} from './game/regionalRide.ts'
import {Car,NarvikStation,Pine,regions} from './Scene.tsx'

// The same original landscapes as Journey, in travel order. Pan past the
// castle, harbour and other details that normally sit outside a phone crop.
const scenes=regions.slice().reverse()
const framing=[[515,837],[683,934],[419,879],[607,925],[446,927],[514,860]]
const ease=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v)
const dissolve=1450

// Keep the hundreds of trees and reflections static as the camera moves.
const Picture=memo(function Picture({index,scope}:{index:number,scope:string}){
  const {Scene,sky,trees}=scenes[index]
  return <>
    <defs>
      <Pine scope={scope}/>
      <linearGradient id={scope+'sky'} gradientUnits="userSpaceOnUse" x2="0" y2="240">
        <stop stopColor={sky[0]}/><stop offset="1" stopColor={sky[1]}/>
      </linearGradient>
      <linearGradient id={scope+'aurora'} x2=".08" y2="1">
        <stop stopColor="#509dcd" stopOpacity="0"/><stop offset=".72" stopColor="#50ffd2" stopOpacity=".45"/>
        <stop offset="1" stopColor="#a9e990" stopOpacity=".93"/>
      </linearGradient>
      <g id={scope+'view'}><Scene scope={scope}/></g>
      <pattern id={scope+'bank'} patternUnits="userSpaceOnUse" width="872" height="840" y="120">
        <g transform="translate(0 -120)">
          <path fill={trees||'#395746'} d="M0 349q116-8 232-42t274 2q146 39 366 40v491H0Z"/>
          {trees&&[162,201,221,358,393,704,735].map((x,i)=>
            <use key={x} href={'#'+scope+'pine'} fill={trees}
              transform={'translate('+x+' '+(i<5?315:354)+') scale('+(i%3===1?1.35:.9)+')'}/>)}
        </g>
      </pattern>
    </defs>
    <path d="M-2400-1000h6000V840H-2400Z" fill={'url(#'+scope+'sky)'}/>
    {index===scenes.length-1?
      Array.from({length:80},(_,i)=><circle key={i} cx={i*157%1200} cy={-5-i**2%237} r={1+i%3*.2} fill="#b4dbe4"/>):
      <path fill="#fff6db" opacity=".42" d="M115-91h202q60-50 99-11l98 11-100 8H273ZM796-41h221l-57 6H803ZM520-46h62q43-24 64 0l44 3-142 2ZM647-146l134-8q64-53 122 0l149 7-235 8Z"/>}
  </>
})

function Landscape({index,ms,width}:{index:number,ms:number,width:number}){
  const scope=useId()
  const from=rideTime(scenes[index].start)
  const to=rideTime(scenes[index+1]?.start??routeKm)
  const [start,end]=framing[index]
  const focus=start+(end-start)*(ms-from)/(to-from)
  const center=600+(focus-600)*Math.max(.13,(1200-width)/744)
  return <g opacity={index?ease((ms-from+dissolve)/dissolve):1}>
    <Picture index={index} scope={scope}/>
    <g transform={'translate('+(600-center)+' 0)'}>
      <use href={'#'+scope+'view'}/>
      <use href={'#'+scope+'view'} transform="translate(1 0) scale(-1 1)"/>
      <use href={'#'+scope+'view'} transform="translate(2399 0) scale(-1 1)"/>
    </g>
    <path transform={'translate('+(-ms*.052%872)+' 0)'} d="M-2400 125h6000v715H-2400Z" fill={'url(#'+scope+'bank)'}/>
  </g>
}

const Track=memo(function Track({scope}:{scope:string}){
  return <defs>
    <pattern id={scope+'arch'} patternUnits="userSpaceOnUse" width="128" height="840" y="283">
      <path fill="#915537" d="M0 0h128v840h-7V78a49 49 0 0 0-98 0v762H0Z"/>
      <path fill="#d8975d" d="M0 0h128v840h-13V74a51 51 0 0 0-102 0v766H0Z"/>
      <path d="M9 79v-7a55 55 0 0 1 110 0v7" stroke="#ffc885" strokeWidth="7" strokeDasharray="12 3" fill="none"/>
      <path fill="#a66544" d="M0 0h128v9H0zM0 72h13v6H0zm115 0h13v6h-13z"/>
    </pattern>
    <pattern id={scope+'steel'} patternUnits="userSpaceOnUse" width="128" height="840" y="283">
      <path d="M0 2l64 46 64-46M0 48h128M7 0v840" stroke="#173841" fill="none" strokeWidth="8"/>
      <path d="M0 2h128M0 44h128M10 52v788" stroke="#859697" strokeWidth="4"/>
    </pattern>
    <radialGradient id={scope+'halo'}>
      <stop stopColor="#ffdd8e" stopOpacity=".9"/><stop offset="1" stopColor="#e88626" stopOpacity="0"/>
    </radialGradient>
    <pattern id={scope+'bore'} width="144" height="840" patternUnits="userSpaceOnUse">
      <path d="M0 0h144v840H0Z" fill="#17262e"/>
      <path d="M0 0h144v95H0zM0 266h144v8H0zM2 0h9v274H2z" fill="#30414a"/>
      <path d="M11 95h133v8H11zM11 103h6v163h-6z" fill="#101b21"/>
      <circle cx="78" cy="126" r="67" fill={'url(#'+scope+'halo)'}/>
      <path d="M76 96h4v22h-4zM67 117h22v5H67z" fill="#101b21"/>
      <rect x="70" y="122" width="16" height="8" rx="3" fill="#ffe7ad"/>
    </pattern>
  </defs>
})

// Scale the model track by the film's pace. Integrate a linear start and
// braking ramp so that wheels, ties and station all stop at the same instant.
function travel(ms:number){
  const ramp=1800
  const tail=Math.max(0,ms-rideDuration+ramp)
  return .14*(ms<ramp?ms*ms/(2*ramp):ms-ramp/2-tail*tail/(2*ramp))
}
const entrance=travel(rideTime(28))
const exit=travel(rideTime(42))
const end=travel(rideDuration)

export default function RegionalIllustration({km,vehicle,bypass}:{km:number,vehicle:Vehicle,bypass:boolean}){
  const scope=useId()
  const svg=useRef<SVGSVGElement>(null)
  const [{width,height,top},setFrame]=useState({width:456,height:400,top:-35})
  useLayoutEffect(()=>{
    const node=svg.current!
    function frame(){
      const {clientWidth:w,clientHeight:h}=node
      if(!w||!h)return
      // Leave the station selector below the wheels on compact screens,
      // and enough room for the nameboard and rear wagon in portrait.
      const width=Math.max(456,Math.min(1410,w/h*400)),height=width*h/w
      const margin=w<500?Math.max(38,66*height/h):38
      setFrame({width,height,top:Math.max(165-height/2,274+margin-height)})
    }
    frame()
    const observer=new ResizeObserver(frame)
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  const viewBox=[600-width/2,top,width,height].join(' ')
  const ms=rideTime(km)
  const roll=travel(ms)
  const index=scenes.findLastIndex(s=>km>=s.start)
  const next=scenes[index+1]
  const night=index===scenes.length-1
  const tunnel=!bypass&&km>=28&&km<42
  const name=vehicle==='freight'?'freight train':vehicle.replace('-',' ')
  const setting=km===routeKm?'at Narvik station under the northern lights':
    tunnel?'inside the Alpine tunnel':'crossing '+scenes[index].name
  const x=(vehicle==='freight'?662:600)-60*ease(1-(end-roll)/840)
  return <svg ref={svg} className="regional-illustration" role="img" aria-label={'A '+name+' '+setting}
    viewBox={viewBox} style={{filter:'none'}}>
    <Landscape key={index} index={index} ms={ms} width={width}/>
    {next&&rideTime(next.start)-ms<dissolve&&<Landscape key={index+1} index={index+1} ms={ms} width={width}/>}
    <Track scope={scope}/>
    {!bypass&&roll>entrance-1800&&roll<exit+1800&&<g transform={'translate('+(600+entrance-roll)+' 0)'}>
      <path d={'M-140 845L-70 528 -23 483 0 274H'+(exit-entrance)+'l58 208 97 364Z'} fill="#38373d"/>
      <rect y="-840" width={exit-entrance} height="1114" fill={'url(#'+scope+'bore)'}/>
      {[0,exit-entrance].map(x=><path key={x} stroke="#a56b44" strokeWidth="16" strokeDasharray="24 2"
        d={'M'+x+' 274V-840'}/>)}
    </g>}
    <g transform={'translate('+(-roll%128)+' 0)'}>
      <path fill={'url(#'+scope+(index<2?'arch':'steel')+')'} d="M-2400 283h6000v556H-2400Z"/>
      <path fill="#183b34" d="M-2400 274h6000v9H-2400Z"/>
      <path stroke={night?'#ceeefa':'#f7cb79'} strokeWidth="3" strokeDasharray="12 4" d="M-2400 281h6000"/>
    </g>
    {end-roll<1800&&<g transform={'translate('+(end-roll-40)+' 0)'}><NarvikStation/></g>}
    <g className="rolling-stock" transform={'translate('+x+' 274)'}>
      {(night||tunnel)&&<path fill="#fff499" opacity=".45" d="M57-31l114-37V0Z"/>}
      {vehicle==='freight'&&<g stroke="#183b34" strokeWidth="3">
        <path d="M-185-20h125v5h-125Z" fill="#a34f2e"/>
        {[-167,-99].map(cx=><g key={cx} transform={'translate('+cx+' -10)'}>
          <circle r="9.5" fill="#e4bc7c"/>
          <path transform={'rotate('+(roll+x)*180/(10*Math.PI)+')'} d="M0-9V9M-9 0H9M-6-6L6 6M-6 6L6-6"/>
        </g>)}
      </g>}
      <Car vehicle={vehicle} roll={roll+x}/>
    </g>
  </svg>
}
