import { useId, useLayoutEffect, useRef } from 'react'
import { routeKm, type Vehicle } from './game/engine.ts'
import { departureTiming, pastGate } from './miniature/gate.ts'
import type {Duel} from './miniature/twinTrack.ts'
import type {Livery} from './miniature/models.ts'
import type {Camp} from './game/journeyView.ts'

const ink = '#183b34'
const red = '#db4127'
const cream = '#fff6db'

export function Pine({scope}:{scope:string}) {
  return <path id={scope+"pine"} d="M-3 0v-13h-20l13-24h-8l12-23h-6L0-100l12 40H6l12 23h-8l13 24H3V0z"/>
}

function firs(scope:string, x: number, y: number, count: number, spacing: number, height: number, color: string, slope = 0) {
  return Array.from({length: count}, (_, i) => {
    const noise = Math.sin(i * 31.74 + x)
    const h = height * (.74 + noise * .26)
    return <use key={i} href={'#'+scope+'pine'} fill={color}
      transform={'translate(' + (x + i * spacing + noise * spacing * .3) + ' ' + (y + i * slope) + ') scale(' + h / 100 + ')'}/>
  })
}

function Village() {
  return <g transform="translate(757 224)">
    <path fill={cream} d="M0 0v-29h13V0m-2 0v-17h26V0"/>
    <path fill={ink} d="M-2-29l8-39 9 39m-2 12v-8h19l8 8M5-26h3v7H5m11 9v-4h3v4m6 0v-4h3v4"/>
    {[[-76,2],[-32,-2],[49,-3],[85,5],[122,-3],[-51,11],[20,10],[71,11]].map(([x,y]) =>
      <g key={x} transform={'translate('+x+' '+y+')'}>
        <path fill={cream} d="M0 0v-14l8-6 7 6V0"/>
        <path fill="#dda35d" d="M15 0v-14h16V0"/>
        <path fill="#a23e27" d="M-3-13l10-10h18l9 10H14l-7-6-6 6"/>
        <path fill={ink} d="M4-4v-5h3v5m12 0v-5h3v5m4 0v-5h3v5"/>
      </g>)}
  </g>
}

export function Car({vehicle,roll,earlier}: {vehicle:Vehicle,roll?:number,earlier?:boolean}) {
  const light = vehicle === 'rail-bike' || vehicle === 'handcar'
  const red=earlier?'#00746c':'#db4127'
  return <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
    {[-42,42].map(x=><g key={x} transform={'translate('+x+' -14)'}>
      <circle r="14" fill={ink}/><circle r="10" fill="#e4bc7c"/>
      <path className="spokes" transform={roll===undefined?undefined:'rotate('+roll*180/(14*Math.PI)+')'} d="M0-9V9M-9 0H9M-6-6L6 6M-6 6L6-6"/>
    </g>)}
    <path d="M-63-23H63v10H-63z" fill={red}/>
    <path stroke={cream} d="M-58-19H57"/>
    {vehicle === 'handcar' ? <>
      <path fill="#d6903b" d="M-54-23v-17H54v17z"/>
      <path fill={red} d="M-20-40L-5-82H5L20-40z"/>
      <path strokeWidth="7" strokeLinecap="round" d="M-46-97L46-67"/>
      <path strokeWidth="5" d="M-43-99v55M43-66v22"/>
      <circle cy="-82" r="6" fill={cream}/>
    </> : light ? <>
      <path fill={red} d="M-54-24v-23h27v23m55 0v-15h25v15"/>
      <path fill="none" d="M-48-47v-6h14v6M-24-48h18m-9 1l12 21 29-30h-9"/>
      <path strokeWidth="7" fill="none" d="M-15-50L6-39l-7 15"/>
      <path fill={red} d="M-26-51q-1-18 14-29l13 8-9 23z"/>
      <path fill="none" strokeWidth="6" d="M-6-70L5-57l15 1"/>
      <path fill="#f4b675" d="M-11-86l15-3 1 12-9 3-7-4z"/>
      <path fill={red} d="M-14-86q-2-15 15-10l9 8z"/>
      <path fill="#ffbe38" stroke="none" d="M-11-80l7 6-25 3-18-6 15 1z"/>
      <path d="M-40-33h3m80-1h11" stroke={cream}/>
    </> : <>
      <path fill={vehicle==='tram'||earlier!==undefined?red:'#376254'} d="M-57-24v-62H32l22 26v36z"/>
      <path fill="#bedbd2" d="M-46-76h22v24h-22zm33 0H9v24h-22zm33 0h10l15 19v5H20z"/>
      <path stroke={cream} strokeWidth="6" d="M-55-40H53"/>
      <path d="M-63-87H34" strokeWidth="6"/>
      {vehicle==='freight' && <path fill="#c05d36" d="M-65-20h-124v-52h112v52m-93-45v38m17-38v38m17-38v38m17-38v38m17-38v38"/>}
    </>}
    {earlier&&<path stroke="#ffce53" strokeWidth="5" d="M-51-26l5-10m4 10 5-10m4 10 5-10"/>}
    <circle cx="57" cy="-30" r="5" fill="#ffcf58"/>
  </g>
}

const raceBackdrop=<Alps scope="race-"/>
export function IllustratedDuel({duel}:{duel:Duel}){
  return <svg width="100%" height="100%">
    <svg viewBox="120 0 960 380" preserveAspectRatio="xMidYMid slice">
      <defs><Pine scope="race-"/></defs>
      <path fill="#93c6cc" d="M0 0h1200v380H0z"/>
      {raceBackdrop}
    </svg>
    {(['earlier','current'] as const).map(lane=>{
      const earlier=lane==='earlier'
      return <g key={lane}>
        <svg y={earlier?'50%':'84%'} height="16%" viewBox="0 0 600 48" preserveAspectRatio="none">
          <path fill="#c58563" d="M0 0h600v16H0z"/>
          <path fill={ink} d="M0 0h600v3H0zM0 13h600v3H0z"/>
          <path stroke="#ffdfa2" strokeWidth="4" strokeDasharray="8 4" d="M0 5h600"/>
          <path stroke="#925d45" strokeWidth="7" strokeDasharray="10 5" d="M0 9h600"/>
        </svg>
        <svg x={17.5+50.5*duel[lane]+'%'} y={earlier?'24%':'58%'} width="25%" height="26%"
          viewBox="-65 -102 130 102" preserveAspectRatio="xMaxYMax meet" overflow="visible">
          <Car vehicle={duel.vehicle} earlier={earlier} roll={320*(earlier?duel.earlierTravel:duel.currentTravel)}/>
        </svg>
      </g>
    })}
  </svg>
}
export function IllustratedRace({bike,train}:{bike:number,train:number}){
  return <svg viewBox="120 0 960 380" width="100%" height="100%" preserveAspectRatio="xMidYMax slice">
    <defs>
      <Pine scope="race-"/>
      <linearGradient id="race-sky" x2="0" y2="1">
        <stop stopColor="#7dc0c4"/><stop offset="1" stopColor="#ffebb7"/>
      </linearGradient>
    </defs>
    <path fill="url(#race-sky)" d="M0 0h1200v380H0z"/>
    {raceBackdrop}
    {[264,350].map(y=><g key={y} transform={'translate(0 '+y+')'}>
      <path fill="#cf8057" d="M0 0h1200v14H0z"/>
      <path fill={ink} d="M0 0h1200v6H0zM0 12h1200v4H0z"/>
      <path stroke="#f3c779" strokeWidth="3" strokeDasharray="7 4" d="M0 5h1200"/>
      <path stroke={cream} strokeWidth="10" strokeDasharray="9 9" d="M483 8h50"/>
    </g>)}
    <g transform={'translate('+(462+94*train)+' 264) scale(.78)'}><Car vehicle="freight"/></g>
    <g transform={'translate('+(462+336*bike)+' 350) scale(.7)'}><Car vehicle="rail-bike"/></g>
  </svg>
}

const lunchStart=462, lunchFinish=774
const lunchLength=lunchFinish-lunchStart

function WalkingBerta({fraction}:{fraction:number}){
  const stride=fraction*6
  const nod=Math.sin(stride*4*Math.PI)
  // Each hoof advances one stride during its swing. Between swings its
  // position relative to the cow cancels the body's travel along the path.
  function legs(far:boolean){
    return [-19,18].map((hip,i)=>{
      const phase=(stride%1+1-(far ? .5 : 0)-i*.11)%1
      const t=Math.min(phase/.39,1)
      const dx=(t*t*(3-2*t)-phase-.305)*lunchLength/6
      const lift=7*Math.sin(Math.PI*t)
      const ankle=hip+dx, knee=hip+dx*.45+(i?1:-1)*lift*.55
      return <g key={hip}>
        <path fill="none" stroke={far?'#ad7744':cream} strokeWidth="8" d={`M${hip}-24 L${knee} ${-13-lift/2} L${ankle} ${-3-lift}`}/>
        <path fill="#412820" stroke="none" d={`M${ankle-5} ${-lift}v-6h8l3 6z`}/>
      </g>
    })
  }
  return <g transform={'translate('+(lunchStart+lunchLength*fraction-51)+' 355)'} stroke="#412820" strokeWidth="2.8" strokeLinejoin="round">
    <ellipse cx="1" cy="1" rx="43" ry="4" fill="#976c36" opacity=".55" stroke="none"/>
    {legs(true)}
    <path fill="none" d="M-24-40q-16-6-14 19l-6 7"/>
    <path fill={cream} d="M-29-30Q-31-46-15-46H17Q32-46 28-25L24-14H-21Z"/>
    <path fill="#974620" stroke="none" d="M-27-31q6 5 11-2t11-12H-17q-11 0-10 14m31-13q-1 17 15 14l4-13Zm-14 29q4-15 15 0Z"/>
    {legs(false)}
    <path fill={red} d="M17-45l10 1-7 24h-8Z"/>
    <path fill="#ffbe34" d="M16-23l6 1 3 10-13-1Z" transform={'rotate('+nod*12+' 18 -22)'}/>
    <g transform={'translate(0 '+2*nod+')'}>
      <path fill={cream} d="M22-47l-5-15 12 9h10l12-9-5 15v20H22Z"/>
      <ellipse cx="36" cy="-29" rx="15" ry="9" fill="#efae91"/>
      <path d="M29-46v5m12-5v5M30-30v3m11-3v3"/>
    </g>
  </g>
}

const lunchBackdrop=<Alps scope="lunch-"/>
export function IllustratedLunchRace({cow,train}:{cow:number,train:number}){
  const travel=train*lunchLength
  return <svg viewBox="120 0 960 380" width="100%" height="100%" preserveAspectRatio="xMidYMax slice">
    <defs>
      <Pine scope="lunch-"/>
      <linearGradient id="lunch-sky" x2="0" y2="1">
        <stop stopColor="#7dc0c4"/><stop offset="1" stopColor="#ffebb7"/>
      </linearGradient>
      <pattern id="lunch-checks" width="16" height="16" patternUnits="userSpaceOnUse">
        <path fill={cream} d="M0 0h16v16H0z"/>
        <path fill={ink} d="M0 0h8v8H0zm8 8h8v8H8z"/>
      </pattern>
    </defs>
    <path fill="url(#lunch-sky)" d="M0 0h1200v380H0z"/>
    {lunchBackdrop}
    <path fill="#91ad52" d="M0 251H1200V380H0z"/>
    <path fill="#c1ce67" d="M0 281q145-26 341 14t350-4 509-13v102H0Z"/>
    <path fill="#718e46" d="M0 265h1200v7H0zM311 329l-5-13 8 7 6-13-3 19zm193-10-4-12 8 6 4-9-1 15zm181 8-3-11 7 6 9-7-6 12zm180-13-2-14 6 8 9-6-8 12z"/>
    <path fill={cream} d="M301 323l6-6 6 6-6 5zm210-13 4-5 5 5-5 4zm159 19 5-5 6 5-6 5zm227-17 6-5 5 5-5 5z"/>
    <path fill="#edc77e" d="M0 339h1200v29H0z"/>
    <path fill="#cf8057" d="M0 244h1200v18H0z"/>
    <path fill={ink} d="M0 244h1200v6H0zM0 261h1200v4H0z"/>
    <path stroke="#f3c779" strokeWidth="3" strokeDasharray="7 4" d="M0 249h1200"/>
    {[244,355].map(y=><g key={y} transform={'translate('+lunchFinish+' '+y+')'}>
      <path stroke={ink} strokeWidth="4" d="M0 0v-66"/>
      <circle cy="-66" r="4" fill={red}/>
      <path fill="url(#lunch-checks)" stroke={ink} strokeWidth="2" d="M0-64h40v24H0zM-16 0h32v16h-32Z"/>
    </g>)}
    <g transform="translate(817 353)" stroke="#a46021" strokeWidth="3" strokeLinejoin="round">
      <path fill="#ef9e28" d="M-22 0v-28l11-8h36v27L14 0Z"/>
      <path fill="#ffd95b" d="M-22 0v-28h36V0z"/>
      <path fill="none" d="M-13 0v-28l12-8M6 0v-28l12-8"/>
    </g>
    <g transform={'translate('+(lunchStart+travel-63*.8)+' 244) scale(.8)'}>
      <Car vehicle="freight" roll={travel/.8}/>
    </g>
    <WalkingBerta fraction={cow}/>
  </svg>
}

function Alps({scope}:{scope:string}) {
  return <>
    <circle cx="462" cy="88" r="57" fill="#ffda80"/>
    <g fill={cream} opacity=".92">
      <path d="M-10 53h85q35-51 72-12 40-11 52 12h78l-88 6H0zM293 83h58q20-30 44-9 30-3 36 9h94l-66 5H292zM830 49h80q30-26 51-17 32-44 76 4 30-9 47 13h80l-98 5H830z"/>
    </g>
    <path fill="#80aeb0" d="M0 161L228 71l82 46 41-18 97 58 78-51 18 5 66-53 78 56 79 51 202-78 231 62v94H0z"/>
    <path fill="#eff2dc" d="M489 132l37-26 18 5 66-53 78 56-56-23 7 14-30-23-26 23 5-17-32 32-29-7z"/>
    <path fill="#52818a" d="M413 206l166-80 39 2 77-66 15 5 41-51 23 27 10 1 34 45 26 12 25 30 56 28 44 49z"/>
    <path fill="#fdf6e3" d="M579 126l39 2 77-66 15 5 41-51 23 27 10 1 34 45 26 12 25 30-63-26-25-28 8 19-24-13-15-33-21 62-12-19-34 44 12-55-39 47 6-18-41 34z"/>
    <path fill="#a0c1b9" d="M751 16l-1 34-21 62-12-19 22-41-31 28 2-13zm33 28l34 45-31-23-14-23zM695 62l-33 49-41 34 34-51z"/>
    <path fill="#3a696d" d="M0 114L143 78l51-43 38 23 31 4 62 63 52 6 80 71H0z"/>
    <path fill="#fff3d6" d="M76 95l67-17 51-43 38 23 31 4 62 63-60-37-4 12-35-30-11 20-21-42-31 46-2-13-54 26z"/>
    <path fill="#598d80" d="M0 139l156-34 113 24 65 29 161 28 80-40 66 22 90-48 78 29 95-64 136 52 160-62v177H0z"/>
    <path fill="#357065" d="M0 96l230 68 65-11 167 49 194 7 130-39 67-4 132-52 85 19 130-44v150H0z"/>
    <path fill="#6eb5b0" d="M0 214h1200v146H0z"/>
    <path fill="#c7dfbf" d="M300 218h371l-93 5H346zm141 10h84l-41 3h-70zm180 12h114l-66 4h-82zm-294 9h80l31 3H312zm157 68h274l-242 4z"/>
    <path fill="#9eb759" d="M620 229l172-30 238-55 170 121H700z"/>
    {firs(scope,796,211,36,10,43,'#326053',-1.5)}
    <Village/>
    <path fill="#77994e" d="M0 113q168 30 313 108l134 29-239 74H0zm708 132q234-31 310-84l182 28v135z"/>
    {firs(scope,0,194,38,10,62,'#244f43',1.8)}
    {firs(scope,874,261,38,10,76,'#214f43',-2.1)}
    <path fill="#204c43" d="M0 145l428 139-104 76H0zm827 136l373-114v193H936z"/>
    <path stroke={ink} strokeWidth="1.3" d="M62 0L369 155M84 0L369 155"/>
    <g transform="translate(204 72)">
      <path d="M-4-2l8 4M0 0v16" stroke={ink} strokeWidth="3"/>
      <rect x="-17" y="13" width="34" height="22" rx="5" fill={red} stroke={ink} strokeWidth="2"/>
      <path fill="#344e4b" d="M-14 16h8v9h-8zm10 0H5v9h-9zm11 0h7v9H7z"/>
      <path stroke={cream} d="M-15 28h30"/>
    </g>
  </>
}

function BlackForest({scope}:{scope:string}) {
  return <>
    <circle cx="670" cy="100" r="72" fill="#ffe6a0"/>
    <path fill="#f5d2a3" d="M0 45h237l-91 6H0zm431 27h290l-124 4h-92zm323-40h421l-263 7z"/>
    <path fill="#b47a70" d="M0 80Q246 29 414 110L628 163 824 100Q1030 34 1200 69v291H0Z"/>
    {firs(scope,400,128,36,7,32,'#a57467',1.5)}
    {firs(scope,680,159,34,8,36,'#9b685c',-1.5)}
    <g transform="translate(804 109)">
      <path d="M-54 0V-47h20v19h12v-38H1v18h12v-13h15v25h12v-11h16V0Z" fill="#fcd491"/>
      <path d="M-41 0v-47h7v19h21v-38H1v18h21v-13h6v25h12v-11h8V0Z" fill="#9e5742"/>
      <path d="M-58-46l14-32 14 32zm32-20L-10-107 5-66zM9-61l11-24 12 24zm27 14 12-24 12 24zM-38-28h12l10-12 9 12zm-8 11v-12h4v12zm25-21v-10h3v10zm7 0v-10h3v10z" fill="#3a4140"/>
    </g>
    <path fill="#695857" d="M0 70l212 10 118 38 199 31 110 29 97-68 97-16 70-45 110 26 187-33v318H0z"/>
    {firs(scope,0,72,56,10,55,'#625858',1.8)}
    {firs(scope,856,117,52,9,66,'#655653',-1.7)}
    <path fill="#e8b968" d="M140 170q245 74 501 13t559-43v220H0z"/>
    <path fill="#4e6a50" d="M0 96q284-17 518 121l255 143H0zm696 173q212-113 504-156v247H743z"/>
    {firs(scope,0,122,53,10,94,'#375649',2.3)}
    {firs(scope,831,225,40,12,128,'#355044',-3)}
    <path fill="#ae8443" d="M504 229q88-7 217-31l42 44 105-21-36 139H261z"/>
    {[756,816,695].map((x,i) => <g key={x} transform={'translate('+x+' '+(206+i*13)+') scale('+(1-i*.12)+')'}>
      <path d="M-35 0v-40h52l21 18V0Z" fill="#ffebc8"/>
      <path d="M-34-25h69M-31-36V0m16-35V0m15-35V0m14-35V0m18-25V0M-35-5l20-19 14 20 16-22L30-4" stroke="#663f32" strokeWidth="4" fill="none"/>
      <path d="M-48-22l12-28h51l32 28H33L15-38 1-22Z" fill="#6d3027"/>
      <path d="M-48-22l12-28h51L1-22Z" fill="#b94725"/>
    </g>)}
  </>
}

function WindFarm() {
  return <>
    <circle cx="820" cy="79" r="50" fill="#ffe194"/>
    <path d="M0 96h134q55-82 103-28 52-31 96 18l99 8zm594-32h87q58-44 92 0h89l-110 8zm271 25 77-13q45-76 92-41 17-46 74-26l92 9v66z" fill={cream}/>
    <path fill="#5d8c86" d="M0 146l266-23 262 29 672-25v233H0z"/>
    <path fill="#79bdbb" d="M0 155h1200v37H0z"/>
    <path fill="#e5e2b6" d="M60 163h518l-361 4zm495 9h407l-102 3z"/>
    <g fill="#546e6f" transform="translate(709 148)">
      <path d="M0 0v-19h29v-19l6-6 9 5 1-47 7 46h12v18h21v-9h36l20-14 14 14h21V0ZM-28 0v-12h-22v-8h49V0z"/>
      {[90,134,191].map(x=><path key={x} transform={'translate('+x+' 0)'} d="M0 0v-63L58-31 3-51 29 0H21L6-28V0Z"/>)}
    </g>
    <path fill="#a34327" d="M473 161h165l-15 13H485z"/>
    <path fill={cream} d="M490 161v-24h15v5h9v19m5 0v-12h88v12"/>
    <path fill="#42605b" d="M485 138h25v5h-25zm47 19v-13h28v13zm37 0v-13h33v13z"/>
    <path fill="#e3bb48" d="M0 189l284-18 916 20v169H0z"/>
    <path d="M0 172l410 42 281-28 259-7 250 22-418 13-393 81L0 235z" fill="#94a452"/>
    <path d="M94 360q185-84 526-141l267-35-236 43L390 360zm381 0 274-124 197-41L756 255l-85 105z" fill="#c09839"/>
    <path d="M0 206l381 72 172 82H0zm663 86 309-65 228-11v144z" fill="#5b793d"/>
    <path d="M935 260l265-38v138H582z" fill="#cca349"/>
    {[[86,175,1.35],[251,177,.72],[491,214,1.22],[693,194,.56],[1063,206,1.48],[1188,230,.78]].map(([x,y,scale],i)=>
      <g key={x} transform={'translate('+x+' '+y+') scale('+scale+')'}>
        <path d="M-4 0l2-90h4L4 0z" fill="#fffee6"/>
        <g transform={'translate(0 -90) rotate('+i*23+')'}>
          <g className="turbine">
            {[0,120,240].map(angle=><path key={angle} fill={cream} transform={'rotate('+angle+')'} d="M-2 0l-1-16 4-49L2 0Z"/>)}
            <circle r="4" fill="#bf4225"/>
          </g>
        </g>
      </g>)}
  </>
}

function Water({color, reflection}: {color:string,reflection:string}) {
  return <g>
    <path fill={color} d="M0 178h1200v182H0z"/>
    {Array.from({length:96},(_,i)=><path key={i} d={'M'+(i*167%1200)+' '+(181+i*23%176)+'h'+(4+i*71%96)+'l-24 2z'}
      opacity={0.22 + (i%4)*0.12} fill={reflection}/>)}
  </g>
}

function Coast() {
  return <>
    <circle cx="362" cy="104" r="67" fill="#ffe58f"/>
    <path fill={cream} d="M0 82h86q20-32 48-16 33-61 83-11 31-10 76 21l114 6zm594-18 156-6q53-18 81 1l64 3zm235 53h78q56-42 82-21 59-60 120-13l91 16v18Z"/>
    <path fill="#458a90" d="M0 129l124 22 156 6 60 21h424l165-29 134 12 137-11v34H0z"/>
    <Water color="#358ba4" reflection="#daeddf"/>
    <path d="M179 140Q589 101 850 150l350-11v7l-351 12q-389-52-670-12z" fill="#265968"/>
    {[326,665].map((x, i) => <g key={x} transform={'translate('+x+' 0)'}>
      <path fill="#387689" d="M-11 180V27H4V180H0V35H-7V180ZM-15 181v-6H9v6Z"/>
      <path fill={cream} d="M-9 180V28h4v152Zm12 0V28h3v152Z"/>
      {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
        {Array.from({length:9},(_,j)=><path key={j} stroke="#fff5d7" strokeWidth="1.2" d={'M0 '+(32+j*5)+'L'+(169-j*18)+' '+(122+i*8+side*j/3)}/>)}
      </g>)}
    </g>)}
    <path fill="#528155" d="M692 215l158-55 89 11 93-15 168 8v54z"/>
    <path fill="#e7c387" d="M636 218l204-15 221 8 139-21v43z"/>
    <g transform="translate(804 181)">
      <path d="M-17 0l8-93H9L17 0z" fill={cream}/>
      <path fill={red} d="M-15-23l2-20h26l2 20zm4-43 2-22H9l2 22zM-18-109 0-126l18 17z"/>
      <path fill={ink} d="M-18-92v-5h6v-11h24v11h6v5ZM-4 0v-14h8V0Z"/>
      <path fill="#ffd267" d="M-9-106h18v9H-9z"/>
    </g>
    {[[477,211,1],[94,178,.84],[1019,243,1.8]].map(([x,y,scale])=><g key={x} transform={'translate('+x+' '+y+') scale('+scale+')'}>
      <path fill={cream} d="M-4-10h-30L-4-64zm5 0v-42l21 42z"/>
      <path fill="#a93023" d="M-38-7h65l-8 9h-45z"/>
    </g>)}
    <path fill="#e8c17b" d="M0 225q150-7 410 135H0z"/>
  </>
}

function Cabin({x,y,size,night=false}:{x:number,y:number,size:number,night?:boolean}) {
  return <g transform={'translate('+x+' '+y+') scale('+size+')'}>
    <path fill={night?'#713d47':'#b73825'} d="M-44 0v-34h50l18-19 24 19V0Z"/>
    <path fill={night?'#743643':'#942e20'} d="M-44 0v-34h50V0Z"/>
    <path fill={cream} d="M-44 0v-35h3V0ZM5 0v-34h3V0ZM44 0v-36h4V0ZM18 0v-22h12V0Z"/>
    <path fill={night?'#b0dada':'#374339'} d="M-52-31l22-26h55l31 26h-8L25-50 5-31Z"/>
    <path fill={ink} d="M-19-52v-15h8v15Z"/>
    <path fill={night?'#ffd057':'#2d4641'} stroke={cream} strokeWidth="2" d="M-33-13v-11h10v11zm18 0v-11h10v11zm36-16v-9h7v9Z"/>
  </g>
}

function Sweden({scope}:{scope:string}) {
  return <>
    <circle cx="556" cy="118" r="82" fill="#ffe08c"/>
    <path fill="#ffdab1" d="M0 69h81q40-44 90-7l201 8zm438 37h252l-169 8h-96zm231-43h99q63-36 199-14l233 12z"/>
    <path fill="#9a7570" d="M0 86q339-54 555 53 286-65 645-42v118H0z"/>
    <path fill="#59665b" d="M0 94q322 21 496 63l350-34 354 4v79H0z"/>
    {firs(scope,0,125,64,9,56,'#545853',.9)}
    {firs(scope,604,177,68,9,51,'#3d4a41',-0.9)}
    <Water color="#718a90" reflection="#f6dca1"/>
    <path fill="#ffca6d" d="M458 179h198l-120 7 113 2-148 10 101 3-76 12 80 4-41 7h-44l-12-12 37-8-41-7 21-7z"/>
    <path fill="#424832" d="M0 146l373 45 143 44H0zm629 73 332-48 239-16v71Z"/>
    {firs(scope,795,193,27,16,128,'#283b33',-1.2)}
    {firs(scope,413,209,5,14,95,'#293d34',3)}
    <path fill="#b9752e" d="M647 213l151-33 299-12-122 47Z"/>
    {[138,239,836,917,1093].map((x,i)=><g key={x} transform={'translate('+x+' '+(170+(i%2)*22)+')'}>
      <ellipse cy="-40" rx="29" ry="41" fill={i%2?'#c64520':'#e3981f'}/>
      <path d="M0 5v-59m0 38 16-16M0-29l-11-11" fill="none" stroke="#5e402e" strokeWidth="3"/>
    </g>)}
    <Cabin x={756} y={199} size={1.05}/><Cabin x={853} y={205} size={.75}/>
    <path fill="#693729" opacity=".43" d="M692 222h214l-165 5 79 6-98 7 46-9Z"/>
    <path fill="#3a3926" d="M0 237q193-30 488 123H0zm1200-68L804 360h396Z"/>
  </>
}

function Arctic({scope}:{scope:string}) {
  return <>
    {Array.from({length:120},(_,i)=><circle key={i} cx={i*131%1200} cy={i**3%139} r={i%5*.23+.42} fill="#e5fcf9"/>)}
    <path fill={'url(#'+scope+'aurora)'} d="M0 50Q210 152 473 44Q579 9 711 49T1200 8V74Q895 192 662 90Q611 62 456 113T0 96Z"/>
    <path fill={'url(#'+scope+'aurora)'} opacity=".68" d="M118-9Q390 110 545 44Q660-7 847 2L804 48Q682 23 512 81T118-9Z"/>
    <circle cx="766" cy="80" r="32" fill="#e6fff3"/>
    <path fill="#6da1b7" d="M0 179l110-95 45 43 58-46 120 77 90-81 75 74 91-43 50 27 24-12 37 21 105-45 48 39 99-71 52 44 52-15 144 62v98H0Z"/>
    <path fill="#c7edef" d="M332 158l91-81 75 74-58-39 5 31-23-44-58 56 20-32zm201-23 56-27 49 27-39-14-10 8-6-9zm191 0 81-36 48 39-43-20-6 14-11-16zm129 3 99-71 52 44-47-26-4 40-13-33Z"/>
    <path fill="#2b536c" d="M0 70l252 76 93-20 192 64 100-12 31 6 162-34 63 6 307-91v250H0Z"/>
    <Water color="#356483" reflection="#9edbe2"/>
    <path fill="#6b94b6" d="M0 118l352 62 110 42H0zm645 117 221-49 334-61v130z"/>
    {firs(scope,0,158,36,12,99,'#12354d',1.5)}
    {firs(scope,817,201,32,12,98,'#14324c',-1.8)}
    <path fill="#bce9f0" d="M0 191l363 14 128 32H0zm657 40 183-42 360-17v74Z"/>
    <Cabin x={773} y={218} size={.68} night/><Cabin x={852} y={212} size={.92} night/>
    <path fill="#38607b" d="M0 249l473 111H0zm1200-31L853 360h347z"/>
    <path fill="#a3d5e7" d="M0 239l424 103-196-16-228-66zm1200-32L864 349l134-39 202-86z"/>
  </>
}

export const regions = [
  { start:2950, Scene:Arctic, sky:['#122447','#4a949b'], trees:'#10263a', name:'the Arctic under the northern lights' },
  { start:1530, Scene:Sweden, sky:['#cd7773','#ffd896'], trees:'#233b30', name:'a Swedish lakeside at sunset' },
  { start:1150, Scene:Coast, sky:['#5cacd8','#b8e1d3'], trees:'', name:'the Danish coast beside a lighthouse' },
  { start:650, Scene:WindFarm, sky:['#7bb4cb','#f2eaba'], trees:'', name:'northern German wind farms and fields' },
  { start:140, Scene:BlackForest, sky:['#a98699','#ffc27c'], trees:'#19352c', name:'the Black Forest below a hilltop castle' },
  { start:0, Scene:Alps, sky:['#7dc0c4','#ffebb7'], trees:ink, name:'an Alpine viaduct above a lakeside village' },
]

function Flag({km}:{km:number}) {
  const swiss = km<140, german = km>=140 && km<1150, swedish = km>=1530 && km<3520
  return <g transform="translate(357 154)">
    <path stroke={ink} strokeWidth="4" d="M0 121V-5"/>
    <circle r="3" cy="-5" fill="#f9c962"/>
    <g transform="skewY(6)">
      <path fill={swedish?'#085593':red} d="M2 0h47v33H2z"/>
      {german ? <path fill="#1d2830" d="M2 0h47v11H2z"/> :
        <path stroke={swedish?'#ffcb42':cream} strokeWidth={km>=3520?10:6} d={swiss?'M25 6v21m-11-11h22':'M18 0v33M2 16h47'}/>}
      {german && <path fill="#f7c548" d="M2 22h47v11H2z"/>}
      {km>=3520 && <path stroke="#113556" strokeWidth="5" d="M18 0v33M2 16h47"/>}
    </g>
  </g>
}

export function NarvikStation() {
  return <g transform="translate(785 270)">
    <path fill="#723641" d="M68 0v-85h119V0z"/>
    <path fill="#172d40" d="M62-79v-40h107l28 40z"/>
    <path fill="#a63830" d="M120-112v-26h12v26z"/>
    <path fill="#d7f2ef" d="M61-85v-35h110l27 35zM117-136v-5h18v5z"/>
    <path fill="#a63830" d="M-75 0v-95L0-149l75 54V0z"/>
    <path fill="#ea5c35" d="M-74-98L0-148l74 50Z"/>
    <path fill="#162f43" d="M-86-102L0-163l86 61v10L0-151l-86 59z"/>
    <path fill="#dcf4ef" d="M-88-101L0-165l88 64h-14L0-154l-74 53z"/>
    <path fill={cream} d="M-75-100h6V0h-6zm144 0h6V0h-6z"/>
    <circle cy="-121" r="16" fill={cream} stroke="#172d40" strokeWidth="3"/>
    <path d="M-8-126l8 5 8-9" stroke="#172d40" strokeWidth="3" fill="none" strokeLinecap="round"/>
    <circle cy="-121" r="2.4" fill={red}/>
    <rect x="-75" y="-101" width="150" height="40" rx="3" fill="#113556" stroke={cream} strokeWidth="3"/>
    {/* Draw the station lettering so saved postcards need no embedded fonts. */}
    <path transform="translate(-57 -70)" stroke={cream} strokeWidth="4.5" strokeLinejoin="bevel"
      strokeLinecap="square" fill="none" d="M0 0v-22L13 0v-22M22 0l7-22 7 22m-11-7h8M45 0v-22h8a5.5 5.5 0 0 1 0 11h-8m7 0 7 11M66-22l7 22 7-22M89 0v-22M100 0v-22m13 0-13 13m5-5 9 14"/>
    <path fill="#163448" stroke={cream} strokeWidth="3" d="M-17 0v-49h34V0Z"/>
    <path fill="#ffc058" d="M-12-44h10v25h-10zm14 0h10v25H2z"/>
    {[-44,44,101,143].map(x=><g key={x} transform={'translate('+x+' -34)'}>
      <rect x="-13" y="-15" width="26" height="30" fill="#ffcb62" stroke={cream} strokeWidth="3"/>
      <path stroke="#71323a" strokeWidth="3" d="M0-14v28M-12-4h24"/>
    </g>)}
    <path fill="#2a4a60" d="M-91-7h288V4H-91z"/>
    <path fill="#d7f2ef" d="M-93-9h291v5H-93z"/>
    <path fill="#27475e" d="M-88 13h290v77H-88z"/>
    <path fill="#173247" d="M-88 13h286v11H-88zM-88 24h10v66h-10z"/>
    <path fill="#426580" d="M-78 24h5v66h-5z"/>
    <path fill="none" stroke="#173247" strokeWidth="3" d="M-73 45h266M-73 68h266M-36 24v21m60-21v21m60-21v21m60-21v21M-6 45v23m60-23v23m60-23v23M-36 68v22m60-22v22m60-22v22"/>
  </g>
}

function Cow() {
  return <g transform="translate(777 267)" stroke="#412820" strokeWidth="2.8" strokeLinejoin="round">
    <path fill="none" d="M29-41q11-13 14 19l4 6"/>
    <path fill={cream} d="M-25-42H24Q40-39 30-17V6H20L16-10H-11L-17 6H-27L-23-18Z"/>
    <path fill="#884328" d="M-3-41q-3 20 19 13l6-13zm-5 29q3-11 11-5l4 5zm32-8h6v8Z"/>
    <path fill="#e4ae49" d="M-24-30l10 5-7 11-10-4Z"/>
    <path fill={cream} d="M-46-46l-7-14 13 9h14l11-9-5 15v19h-24Z"/>
    <ellipse cx="-34" cy="-28" rx="15" ry="9" fill="#efae91"/>
    <path d="M-40-45v4m12-4v4M-40-30v3m11-3v3"/>
  </g>
}

function Lookout({stage,vehicle}:{stage:Camp,vehicle:Vehicle}){
  return <g data-camp={stage} transform={vehicle==='freight'?'translate(398 271) scale(.65)':'translate(418 271)'}
    stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <path fill="#cf894d" d="M-78-6H78V5H-78z"/>
    <path fill="#fac233" d="M-74-7L-35-81H-1L34-7Z"/>
    <path fill={cream} d="M-74-7L-35-81L4-7Z"/>
    <path fill={ink} d="M-57-7L-35-56L-12-7Z"/>
    <path fill="none" stroke={red} strokeWidth="7" d="M-74-7L-35-81L4-7"/>
    <path fill={ink} d="M35-7v-36h21v36Z"/>
    <circle cx="45" cy="-53" r="11" fill="#ec9956"/>
    <path fill={red} d="M31-56v-13h28v13Z"/>
    <path d="M28-56h34M54-37l13-14" strokeWidth="5"/>
    <circle cx="69" cy="-54" r="5" fill="#ec9956"/>
    <circle cx="45" cy="-63" r="4" fill="#ffbc2d" stroke="none"/>
    {stage==='garden'&&<g>
      <path fill="#ad5b2e" d="M8-7v-14h66v14Z"/>
      {[21,41,61].map(x=><g key={x}>
        <path stroke="#7cba38" strokeWidth="6" fill="none" d={'M'+(x-6)+'-41l6 12 6-12'}/>
        <circle cy="-26" cx={x} r="8" fill="#ff7819"/>
      </g>)}
    </g>}
  </g>
}

const gateX=(km:number)=>784-360*Math.sqrt(Math.max(0,km)/5)

export default function Scene({km, vehicle,livery,camp,inactive=false,blocked,openClimb,detouring=false,speed=1,transitionMs,visible=true}: {
  km:number,vehicle:Vehicle,inactive?:boolean,blocked?:{name:string}|null,openClimb?:{name:string,km:number},
  detouring?:boolean,speed?:number,transitionMs?:number,visible?:boolean,livery?:Livery,camp?:Camp
}) {
  // A workout replay can sit above another journey or a postcard.
  const scope=useId()
  const region = regions.find(r=>km>=r.start)!
  const Background = region.Scene
  const night = region.Scene===Arctic
  const stone = region.Scene===Alps || region.Scene===BlackForest
  const arrived = km >= routeKm
  const vehicleName = vehicle==='freight'?'freight train':vehicle.replace('-', ' ')
  const signal=inactive||arrived?null:blocked??openClimb
  const svg=useRef<SVGSVGElement>(null)
  const previous=useRef({vehicle,km,blocked,openClimb,inactive})
  const post=openClimb?gateX(km-openClimb.km):784
  useLayoutEffect(()=>{
    const from=previous.current
    previous.current={vehicle,km,blocked,openClimb,inactive}
    if(!visible||!openClimb||transitionMs===0||vehicle!==from.vehicle||km<from.km)return
    const opening=!from.inactive&&from.blocked?.name===openClimb.name
    if(!opening&&km===from.km)return
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    if(reduced.matches)return
    const same=opening||from.openClimb?.km===openClimb.km
    const approach=same?0:Math.min(12,1.55*Math.sqrt(km-from.km))
    const length=approach+pastGate(vehicle,km-openClimb.km)-pastGate(vehicle,from.km-openClimb.km)
    const {duration,openingMs}=departureTiming(length,opening,speed,transitionMs)
    // Animate over the static final SVG. Skipping, changing views or
    // interrupting a lift reveals that endpoint with no pending timers.
    const animations:Animation[]=[]
    function play(selector:string,frames:PropertyIndexedKeyframes,ms:number,delay=0){
      for(const part of svg.current!.querySelectorAll(selector)){
        animations.push(part.animate(frames,{duration:ms,delay,fill:'backwards',easing:'cubic-bezier(.333,0,.667,1)'}))
      }
    }
    if(opening){
      play('.barrier',{transform:['rotate(0deg)','rotate(-90deg)']},openingMs*.8)
      play('.semaphore',{transform:['rotate(0deg)','rotate(54deg)']},openingMs*.8)
      play('.lens-glass',{fill:[red,red]},openingMs*.8)
    }
    if(length){
      const start=gateX(from.km-openClimb.km)+approach*28
      const ms=duration-openingMs
      play('.open-signal',{transform:[start,post].map(x=>'translate('+x+'px,274px)')},ms,openingMs)
      play('.ties',{strokeDashoffset:[post-start,0]},ms,openingMs)
      play('.spokes',{transform:['rotate(0deg)','rotate('+(45*Math.round((start-post)*4/45))+'deg)']},ms,openingMs)
    }
    const finish=()=>animations.forEach(animation=>animation.cancel())
    reduced.addEventListener('change',finish)
    return ()=>{reduced.removeEventListener('change',finish);finish()}
  },[km,vehicle,blocked,openClimb,inactive,visible,speed,transitionMs,post])
  const scene = arrived ? ' at Narvik station under the northern lights' :
    ' crossing '+region.name+(detouring?' on a detour':'')+(inactive?' with a cow on the tracks':'')+
    (camp?' beside the conductor’s tent'+(camp==='garden'?' and vegetable garden':''):'')
  return <svg ref={svg} viewBox="0 0 1200 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"
    data-gate={openClimb?'open':undefined}
    role="img" aria-label={'A '+vehicleName+scene+(openClimb?', gate open at '+openClimb.name:'')} aria-description={blocked?'Stopped at '+blocked.name:undefined}>
    <defs>
      <linearGradient id={scope+'sky'} x2="0" y2="1">
        <stop stopColor={region.sky[0]}/><stop offset="1" stopColor={region.sky[1]}/>
      </linearGradient>
      <linearGradient id={scope+'aurora'} x2=".08" y2="1">
        <stop stopColor="#509dcd" stopOpacity="0"/><stop offset=".72" stopColor="#50ffd2" stopOpacity=".45"/>
        <stop offset="1" stopColor="#a9e990" stopOpacity=".93"/>
      </linearGradient>
      <Pine scope={scope}/>
      <pattern id={scope+'arch'} width="122" height="110" patternUnits="userSpaceOnUse" y="283">
        <path fill="#9e6546" d="M0 110V0h122v110h-10V74a45 45 0 0 0-90 0v36z"/>
        <path fill="#dda96e" d="M0 110V0h122v110h-16V71a46 46 0 0 0-92 0v39z"/>
        <path fill="none" stroke="#bc8256" strokeWidth="6" strokeDasharray="10 2" d="M10 106V71a50 50 0 0 1 100 0v36"/>
        <path fill="#985d40" d="M0 0h122v9H0zM0 65h18v5H0zm102 0h20v5h-20z"/>
      </pattern>
      <pattern id={scope+'girder'} width="116" height="90" patternUnits="userSpaceOnUse" y="283">
        <path d="M0 1l58 41 58-41M0 43h116M7 0v90" stroke={night?'#172c41':'#314b49'} fill="none" strokeWidth="7"/>
        <path d="M0 2h116M0 39h116M9 52v38" stroke={night?'#64859a':'#899589'} strokeWidth="3"/>
      </pattern>
      <filter id={scope+'paper'}><feTurbulence type="fractalNoise" baseFrequency=".58" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>
    <path fill={'url(#'+scope+'sky)'} d="M0 0h1200v240H0z"/>
    <Background scope={scope}/>
    <path fill={stone?'url(#'+scope+'arch)':'url(#'+scope+'girder)'} d="M0 283h1200v77H0z"/>
    {arrived && <NarvikStation/>}
    <path fill={ink} d="M0 274h1200v9H0z"/>
    <path key={km} className="ties" stroke={night?'#ceeefa':'#f7cb79'} strokeWidth="3" strokeDasharray="12 4" d="M0 281h1200"/>
    <Flag km={km}/>
    {signal && <g key={vehicle+signal.name} className={openClimb?'open-signal':'stop-signal'} transform={'translate('+post+' 274)'} stroke={ink} strokeWidth="3">
      <path d="M-4 0v-117h8V0z" fill={cream}/>
      <g transform="translate(0 -110)">
        <g className="semaphore" transform={openClimb?'rotate(54)':undefined}>
          <path d="M-57-8H7V7h-64a7.5 7.5 0 0 1 0-15Z" fill={red}/>
          <path d="M-43-6V5" strokeWidth="8" stroke={cream}/>
        </g>
      </g>
      <circle cy="-110" r="4" fill="#ffbe23"/>
      <circle cy="-82" r="15" fill={cream}/>
      <circle className="lens-glass" cy="-82" r="10" fill={openClimb?'#07995b':red} stroke="none"/>
      <path d="M-36 0v-30h0m66 0V0" strokeWidth="6" fill="none"/>
      <g transform="translate(-36 -29)">
        <g className="barrier" transform={openClimb?'rotate(-90)':undefined}>
          <path d="M-4-8h80V8H-4z" fill={cream}/>
          <path d="M6 6l8-12m9 12 8-12m9 12 8-12m9 12 8-12" stroke={red} strokeWidth="9"/>
        </g>
      </g>
      <circle cx="-36" cy="-29" r="5" fill="#ffbe23"/>
    </g>}
    <g className="car-position" transform={'translate('+(camp&&vehicle==='freight'?647:563+Math.min(km,routeKm)/50)+' 274)'}>
      <g key={vehicle} className="rolling-stock">
        {night && <path fill="#fff499" opacity=".4" d="M57-31l114-37V0Z"/>}
        <g key={km}><Car vehicle={vehicle} earlier={livery&&livery==='earlier'}/></g>
      </g>
    </g>
    {inactive && !arrived && <Cow/>}
    {detouring && !inactive && !arrived && <g className="diversion" transform="translate(773 274)" stroke={ink} strokeWidth="3">
      <path d="M-5 0v-90h10V0z" fill={cream}/>
      <path d="M0-5v-55" strokeDasharray="10 9" strokeWidth="9" stroke={red}/>
      <rect x="-31" y="-99" width="72" height="52" rx="5" fill="#ffbe23"/>
      <path d="M-22-60h18l15-15h5v8l18-13-18-13v8H6l-15 15h-13z" fill={ink} stroke="none"/>
      <path d="M-10-4h20v4h-20z" fill={ink}/>
    </g>}
    {!night && <g stroke={ink} strokeWidth="2.4" fill="none">
      <path d="M527 65q7-2 12 5 1-7 11-10m-35 25q5-2 9 3 3-5 8-6m33-40q7-1 9 4 3-6 9-7"/>
    </g>}
    {region.trees ? <>
      {firs(scope,-10,333,17,19,238,region.trees,3)}
      {firs(scope,915,376,17,21,241,region.trees,-3)}
    </> : <path fill={ink} d="M0 246l220 114H0zm1200-20L877 360h323z"/>}
    {camp&&<Lookout stage={camp} vehicle={vehicle}/>}
    <path fill={night?'#101f32':'#102f2b'} d="M0 283l311 77H0zm903 77l297-71v71z"/>
    <path filter={'url(#'+scope+'paper)'} opacity=".105" style={{mixBlendMode:'multiply'}} d="M0 0h1200v360H0z"/>
  </svg>
}
