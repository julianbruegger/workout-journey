import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { average, breakStats, type BreakMetric } from '../game/breaks.ts'
import type { StatsData, TrainingDay } from '../game/stats.ts'
import { change, dateLabel, kg, number, signed } from './format.ts'

type Props = {stats:StatsData,live:boolean}
type Gap = ReturnType<typeof breakStats>['gaps'][number]

function gapLabel(gap:Gap,live:boolean) {
  return gap.length+' days · '+dateLabel(gap.last+1,live)+' – '+(gap.resumed===undefined?'ongoing':dateLabel(gap.resumed-1,live))
}

export function BreakPreview({stats,live,open}:Props & {open:()=>void}) {
  const {gaps} = breakStats(stats.daily,stats.end,7,'volume')
  const last = gaps[0]
  return <div>
    <div className="stats-head"><h2>Latest break</h2><button className="text-link" onClick={open}>Compare breaks <ArrowRight/></button></div>
    {last ? <>
      <strong>{gapLabel(last,live)}</strong>
      <div className="mini-windows">{[last.earlier,last.before,last.after].map((rows,i)=>{
        const value = average(rows,'volume')
        return <div key={i}><small>{['Earlier','Before','On return'][i]}</small><b>{value===null?'—':kg(value)}</b></div>
      })}</div>
      <small>All history · Average volume per training day, up to three days per stage.</small>
    </> : <p>No gaps of seven full days or longer in your recorded history.</p>}
  </div>
}

function Rates({rising,steady}:Pick<ReturnType<typeof breakStats>,'rising'|'steady'>) {
  return <div>
    <h2>Did increases precede breaks?</h2>
    <p>How often a break followed each type of training stretch</p>
    {[rising,steady].map((bucket,i)=>{
      const percent = bucket.total ? 100*bucket.breaks/bucket.total : null
      return <div className="rate" key={i}>
        <div><b>{i?'Flat or lower':'Increased'}</b>
          <span>{percent===null?'No comparisons':bucket.breaks+' of '+bucket.total+' · '+number(percent)+'%'}</span></div>
        <div><i style={{width:(percent??0)+'%'}}/></div>
      </div>
    })}
    <small>Each comparison uses three training days against the three just before them, without crossing a break. The windows can overlap. Only days with a known outcome count.</small>
    {rising.total+steady.total===0 ? <p>Log six training days in one stretch, then another workout or a break to see the first comparison.</p> :
      (rising.total<5 || steady.total<5 || rising.breaks+steady.breaks<3) && <p>Few comparisons or breaks so far. Treat these rates as early observations.</p>}
  </div>
}

function Stage({label,rows,base,metric,peak,live}:{
  label:string,rows:TrainingDay[],base:TrainingDay[],metric:BreakMetric,peak:number,live:boolean
}) {
  const amount = average(rows,metric)
  const prior = average(base,metric)
  const unit = metric==='volume'?' kg':' sets'
  return <div className="stage">
    <b>{label}</b>
    <strong>{amount===null?'—':number(amount)+unit}</strong>
    <small>{amount===null?'No data':prior===null?rows.length+' training '+(rows.length===1?'day':'days'):
      change(amount,prior)+' vs '+(label==='Before'?'earlier':'before')}</small>
    <div className="stage-bars">
      {rows.map(row=><div key={row.date} style={{height:(peak?row[metric]/peak*100:0)+'%'}}/>)}
    </div>
    <small>{rows.length>0 && dateLabel(rows[0].date,live,true)}{rows.length>1 && ' – '+dateLabel(rows.at(-1)!.date,live,true)}</small>
  </div>
}

function MuscleChanges({gap}:{gap:Gap}) {
  const stages = [gap.earlier,gap.before,gap.after]
  const muscles = new Set(stages.flat().flatMap(row=>[...row.groups.keys()]))
  if (!muscles.size) return null
  return <table className="break-muscles">
    <caption>Recorded sets per training day</caption>
    <thead><tr><th>Muscle</th><th>Earlier</th><th>Before</th><th>On return</th></tr></thead>
    <tbody>{[...muscles].sort().map(name=><tr key={name}>
      <th scope="row">{name}</th>
      {stages.map((rows,i)=><td key={i}>{rows.length ?
        number(rows.reduce((n,row)=>n+(row.groups.get(name)??0),0)/rows.length):'—'}</td>)}
    </tr>)}</tbody>
  </table>
}

export default function Breaks({stats,live}:Props) {
  const [threshold,setThreshold] = useState(7)
  const [metric,setMetric] = useState<BreakMetric>('volume')
  const [day,setDay] = useState<number>()
  const {gaps,rising,steady} = breakStats(stats.daily,stats.end,threshold,metric)
  const gap = gaps.find(g=>g.last===day) ?? gaps[0]
  const peak = gap ? Math.max(...[...gap.earlier,...gap.before,...gap.after].map(row=>row[metric])) : 0
  const before = gap?.before.at(-1)?.[metric]
  const after = gap?.after[0]?.[metric]
  return <>
    <div className="stats-head filters">
      <div><h2>Breaks in training</h2><small>All history · {gaps.length} {gaps.length===1?'break':'breaks'} · Full calendar days without a logged workout</small></div>
      <div className="filter-pair">
        <select aria-label="Minimum break" value={threshold} onChange={e=>setThreshold(+e.target.value)}>
          {[7,14,28].map(t=><option key={t} value={t}>{t}+ days</option>)}
        </select>
        <select aria-label="Break metric" value={metric} onChange={e=>setMetric(e.target.value as BreakMetric)}>
          <option value="volume">Volume</option><option value="sets">Working sets</option>
        </select>
      </div>
    </div>
    <div className="stats-grid break-grid">
      {gap ? <div>
        <select aria-label="Training break" value={gap.last} onChange={e=>setDay(+e.target.value)}>
          {gaps.map(g=><option key={g.last} value={g.last}>{gapLabel(g,live)}</option>)}
        </select>
        <p>Average {metric==='volume'?'volume':'working sets'} per training day</p>
        <div className="stages">
          <Stage label="Earlier" rows={gap.earlier} base={[]} {...{metric,peak,live}}/>
          <Stage label="Before" rows={gap.before} base={gap.earlier} {...{metric,peak,live}}/>
          <Stage label="On return" rows={gap.after} base={gap.before} {...{metric,peak,live}}/>
        </div>
        <div className="reading">{after===undefined || before===undefined?'Break in progress. The return comparison appears after your next logged workout.':
          'First day back · '+signed(after-before)+(metric==='volume'?' kg':' sets')+' vs the last day before the break.'}</div>
        <small>Each bar is one training day. Each stage uses up to three days. Shorter histories give partial averages.</small>
        <MuscleChanges gap={gap}/>
        <details><summary>Daily figures</summary>
          {[...gap.earlier,...gap.before,...gap.after].map(row=><div className="day-row" key={row.date}>
            <b>{dateLabel(row.date,live)}</b><span>{kg(row.volume)}</span><span>{number(row.sets)} sets</span>
          </div>)}
        </details>
      </div> : <p>No breaks of {threshold} full days or more in this history. Today is still in progress.</p>}
      <Rates rising={rising} steady={steady}/>
    </div>
    <p className="method">Missing workouts can look like breaks. Multiple sessions on one day count together. Workouts without set counts contribute zero recorded sets. A change in training does not explain why a break happened.</p>
  </>
}
