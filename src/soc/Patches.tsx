import {ChevronRight, CircleCheck, LockKeyhole, Zap} from 'lucide-react'
import type {Station} from '../game/soc.ts'
import type {Site} from '../game/socFindings.ts'

// Each patch has a stitched edge, a night sky and a crew insignia. Keep the
// silhouettes legible both in the collection strip and at full size on a win.
const palettes: Record<Site, [string,string,string]> = {
  Pilatus: ['#6de4fd','#227fad','#ecffff'],
  Frankfurt: ['#ff936d','#bd3651','#fff0ac'],
  Hamburg: ['#ffc459','#d36126','#fff5b5'],
  Copenhagen: ['#c3a1ff','#7246cb','#f8ebff'],
  Stockholm: ['#74f5cd','#138e8a','#e3fff1'],
  Narvik: ['#96bfff','#4053bf','#e7f5ff'],
}
const crest = 'M48 3 86 18V46Q86 75 48 93 10 75 10 46V18Z'
const bolt = 'M48 3 87 25V70L48 93 9 70V25Z'
const seal = 'M48 4a44 44 0 1 1 0 88 44 44 0 1 1 0-88'

function Emblem({site}: {site: Site}) {
  switch (site) {
    case 'Pilatus': return <>
      <circle cx="62" cy="35" r="10" fill="#ffc965"/>
      <path d="M20 59 40 24 57 52 66 42 76 59 48 76Z" fill="currentColor"/>
      <path d="M28 45 40 24 52 44 41 38 38 44 36 39Z" fill="#efffff"/>
      <path d="m26 61 19-13-4 10 11-5 18 8-22 13Z" fill="#155585"/>
      <path d="m37 62 11 6 12-6" fill="none" stroke="#f4ffff" strokeWidth="3"/>
    </>
    case 'Frankfurt': return <>
      <path d="M20 55V39H28V46H35V32H64V40H70V30H76V55Z" fill="#be4456"/>
      <path d="M56 17a12 12 0 0 0 14 13A12 12 0 0 1 56 17" fill="#ffe796"/>
      <path d="M27 73 43 52H53L69 73M36 66H61" fill="none" stroke="currentColor" strokeWidth="4"/>
      <rect x="31" y="26" width="34" height="34" rx="7" fill="#ffc27c" stroke="#141c33" strokeWidth="3"/>
      <path d="M36 33H60V44H36Z" fill="#19243f"/>
      <path d="M36 36H60" stroke="currentColor" strokeWidth="3"/>
      <path d="M38 52H42M54 52H58" stroke="#fdfcce" strokeLinecap="round" strokeWidth="6"/>
    </>
    case 'Hamburg': return <>
      <path d="m19 58 13 6 16-6 16 6 13-6-29 20Z" fill="#3f8d9f"/>
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
        <circle cx="48" cy="29" r="6"/>
        <path d="M48 35V68M24 50Q48 82 72 50"/>
        <path d="M30 43H66" strokeWidth="4"/>
        <path d="M30 37V49M66 37V49M23 40V45M73 40V45" strokeWidth="6"/>
      </g>
      <path d="m21 48 12 4-9 8Zm54 0-12 4 9 8Z" fill="#fff2af"/>
    </>
    case 'Copenhagen': return <>
      <path d="M32 72 48 34 64 72M37 64H59L42 53H54L37 64Z" fill="none" stroke="currentColor" strokeWidth="4"/>
      <path d="M28 20Q10 38 28 55M36 27Q25 38 36 48M68 20Q86 38 68 55M60 27Q71 38 60 48" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <circle cx="48" cy="37" r="7" fill="#fff2bb"/>
    </>
    case 'Stockholm': return <>
      <path d="M19 45 27 51 34 40 41 53 48 42 55 53 62 40 69 51 77 45 70 64 48 77 26 64Z" fill="#166967"/>
      <path d="m27 67 25-25M36 58l8 8M28 66l5 5" stroke="#ffdc8f" strokeWidth="6"/>
      <circle cx="57" cy="36" r="13" fill="#102438" stroke="currentColor" strokeWidth="6"/>
      <path d="M57 29 63 36 57 43 51 36Z" fill="#ffd06a"/>
    </>
    case 'Narvik': return <>
      <path d="M18 47 35 24 48 39 57 22 75 47Z" fill="#598ad9"/>
      <path d="M27 35 35 24 44 34 35 31ZM49 35 57 22 68 38 58 31Z" fill="#fff"/>
      <path d="M19 46H77L69 63H27Z" fill="currentColor"/>
      <path d="M33 50 36 59M48 50V59M63 50 60 59M26 44H70" stroke="#253770" strokeWidth="4"/>
      <path d="M28 66H68" stroke="currentColor" strokeWidth="3"/>
      <g stroke="#152444" strokeWidth="3" fill="#8af4de"><circle cx="36" cy="66" r="6"/><circle cx="60" cy="66" r="6"/></g>
    </>
  }
}

export function Patch({station}: {station: Station}) {
  const {site,remaining} = station
  const [thread,edge,light] = palettes[site]
  const shape = site==='Pilatus'||site==='Stockholm' ? crest : site==='Frankfurt'||site==='Copenhagen' ? seal : bolt
  return <span className="soc-patch" data-earned={!remaining.length} aria-hidden="true">
    <svg viewBox="0 0 96 96" strokeLinejoin="round">
      <path d={shape} fill={edge} stroke={edge} strokeWidth="5"/>
      <path d={shape} fill="#111e36" stroke={thread} strokeWidth="5"/>
      <path d={shape} fill="none" stroke="#08182b" strokeDasharray="1 3" strokeWidth="3" opacity=".65"/>
      <path d={shape} transform="translate(6 6) scale(.875)" fill="none" stroke={edge} strokeWidth="2"/>
      <path d="m27 24 1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM47 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM68 29l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill={light}/>
      <g color={thread}><Emblem site={site}/></g>
      <path d="m42 77 6 3 6-3" stroke={light} strokeWidth="2.5" fill="none"/>
    </svg>
    {remaining.length ? <LockKeyhole/> : <CircleCheck/>}
  </span>
}

export function PatchBook({stations, visit, balance}: {stations: Station[], visit: (s: Station) => void, balance: number}) {
  const closest = stations.filter(s=>s.cost>0).sort((a,b)=>a.cost-b.cost)[0]
  return <>
    <h2 id="soc-dialog-title" tabIndex={-1}>Patch collection</h2>
    {closest ? <p>Each crew runs one system. The cost covers all remaining fixes.
      {balance >= closest.cost && <> You have enough credits to earn <strong>{closest.patch}</strong> in {closest.site}.</>}
    </p> : <p>All six patches earned. Pick a crew to review its repairs.</p>}
    <div className="soc-book">
      {stations.map(s=><button key={s.site} onClick={()=>visit(s)}>
        <Patch station={s}/>
        <span><b>{s.patch}</b><small>{s.name} · {s.site}</small></span>
        <span>{s.cost ? <>{s.repaired} / {s.total}<small><Zap/>{s.cost} {s.cost===1?'credit':'credits'}</small></> : 'Earned'}</span>
        <ChevronRight/>
      </button>)}
    </div>
  </>
}

export function StationCard({station, result=false}: {station: Station, result?: boolean}) {
  const {site, name, mission, secured, patch, total, repaired, remaining} = station
  const complete = !remaining.length
  return <div className="soc-station" data-complete={complete} data-result={result}>
    <Patch station={station}/>
    <div>
      <strong>{result ? (complete ? 'Patch earned · ' + patch : patch + ' patch') : name + ' · ' + site}</strong>
      {(!result || complete) && <p>{complete ? secured : mission}</p>}
      <div className="soc-track">
        <span aria-hidden="true">{Array.from({length:total},(_,i)=><i key={i} data-fixed={i<repaired}/>)}</span>
        <small>{repaired} / {total} fixed</small>
      </div>
    </div>
  </div>
}
