import {ChevronRight} from 'lucide-react'
import type {Station} from '../game/soc.ts'
import {severities, type Severity} from '../game/socFindings.ts'
import {StationCard} from './Patches.tsx'

// The six lights on Pip's monitor follow this order. The full directory
// exposes the same progress and severity without requiring the canvas.
type Props={stations:Station[],visit:(s:Station)=>void,filter:(severity:Severity)=>void}
export default function NetworkMap({stations,visit,filter}:Props) {
  const open=stations.flatMap(s=>s.remaining)
  return <section className="soc-map">
    <div className="bp-summary">
      <h2>{stations.filter(s=>!s.remaining.length).length} / {stations.length} secured</h2>
      {severities.map(level=><button key={level} data-level={level} onClick={()=>filter(level)}>
        {level} {open.filter(f=>f.severity===level).length}
      </button>)}
    </div>
    <div className="bp-systems">
      {stations.map(s=>{
        const level=s.remaining[0]?.severity??'Secured'
        const summary=s.remaining.length?s.remaining.length+' open, highest severity '+level:level
        return <button key={s.site} onClick={()=>visit(s)} data-level={level}>
          <StationCard station={s}/><span className="bp-sr">{summary}</span><ChevronRight/>
        </button>
      })}
    </div>
  </section>
}
