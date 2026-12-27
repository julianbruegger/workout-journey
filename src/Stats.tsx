import { useState } from 'react'
import { ChartColumn, PersonStanding, CalendarRange, Ruler } from 'lucide-react'
import type { Workout } from './game/engine.ts'
import { tour } from './game/timeline.ts'
import { dayNumber, trainingStats, type Range, type StatsData } from './game/stats.ts'
import { change, dateLabel, kg, number, period } from './stats/format.ts'
import { MusclePreview, Muscles } from './stats/Muscles.tsx'
import Breaks, { BreakPreview } from './stats/Breaks.tsx'
import Measurements from './stats/Measurements.tsx'
import './stats.css'

const metrics = {volume:'Volume', workouts:'Workouts', sets:'Working sets'}
const views = {Overview:ChartColumn, Muscles:PersonStanding, Breaks:CalendarRange, Measurements:Ruler}
type View = keyof typeof views
type Props = {workouts:Workout[], now:number, live:boolean, replay:boolean, onJourney:()=>void}

function Totals({stats,range}:{stats:StatsData,range:Range}) {
  const {current,previous} = stats
  const values = (s:typeof current) => [s.volume,s.workouts,s.sets,s.workouts?s.volume/s.workouts:null]
  const labels = ['Volume lifted','Workouts','Working sets','Avg. per workout']
  return <dl className="totals">
    {values(current).map((v,i)=>{
      const format = i===0 || i===3 ? kg : number
      const prior = previous && values(previous)[i]
      return <div key={i}><dt>{labels[i]}</dt><dd>{v===null?'—':format(v)}</dd>
        {prior!==null && v!==null && <dd className="previous">
          <b>{change(v,prior)}</b> <span>vs {format(prior)} in prior {range/7} weeks</span>
        </dd>}</div>
    })}
  </dl>
}

function Trend({stats,live}:{stats:StatsData,live:boolean}) {
  const [metric,setMetric] = useState<keyof typeof metrics>('volume')
  const [selected,setSelected] = useState<number>()
  const {current,bins,size,end} = stats
  const details = (b:typeof bins[number]) => period(b,live)+' · '+kg(b.volume)+' · '+number(b.workouts)+
    (b.workouts===1?' workout':' workouts')+' · '+number(b.sets)+' sets'
  const active = bins.find(b=>b.end===selected) ?? bins.at(-1)!
  const max = Math.max(...bins.map(b=>b[metric]))
  return <div>
    <div className="stats-head">
      <h2>{size===1?'Daily':size===7?'Weekly':size+'-day'} trend</h2>
      <select aria-label="Chart metric" value={metric} onChange={e=>setMetric(e.target.value as keyof typeof metrics)}>
        {Object.entries(metrics).map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select>
    </div>
    {metric==='volume' && <div className="legend"><span>Legs · {kg(current.legs)}</span><span>Other · {kg(current.volume-current.legs)}</span></div>}
    {max>0 ? <>
      <div className="plot">
        <div className="scale">{[max,max/2,0].map(n=><span key={n}>{metric==='volume'?kg(n):number(n)}</span>)}</div>
        <div className="bars">{bins.map(b=><button key={b.end} aria-label={details(b)+' · Legs '+kg(b.legs)+' · Other '+kg(b.volume-b.legs)}
          aria-pressed={b===active} onClick={()=>setSelected(b.end)} onFocus={()=>setSelected(b.end)}
          onMouseEnter={()=>setSelected(b.end)}>
          <span style={{height:b[metric]/max*100+'%'}}>
            {metric==='volume' && b.volume>0 && <i style={{height:b.legs/b.volume*100+'%'}}/>}
          </span>
        </button>)}</div>
        <div className="dates"><span>{dateLabel(bins[0].start,live)}</span>{bins.length>1 && dateLabel(end,live)}</div>
      </div>
      <div className="reading" aria-live="polite">{details(active)}</div>
    </> : <p>{metric==='volume'?'No external weight recorded. Try Working sets.':'No working sets recorded. Try Workouts.'}</p>}
  </div>
}

function Consistency({stats,live}:{stats:StatsData,live:boolean}) {
  const {daily,days,best,bins,end} = stats
  const start = bins[0].start
  const recent = daily.filter(row=>row.date>=start)
  const gaps = recent.slice(1).map((row,i)=>row.date-recent[i].date-1).sort((a,b)=>a-b)
  const mid = Math.floor(gaps.length/2)
  const median = gaps.length ? (gaps[mid]+gaps[Math.floor((gaps.length-1)/2)])/2 : null
  return <div>
    <h2>Consistency</h2>
    <div className="day-row">Training days <b>{days} of {end-start+1} days</b></div>
    {median!==null && <div className="day-row">Median rest between training days <b>{number(median)} {median===1?'day':'days'}</b></div>}
    {best && <div className="day-row">Highest session volume <b>{kg(best.legs+best.other)} · {dateLabel(dayNumber(best.at,live),live)}</b></div>}
    <small>Volume is external weight × reps across sets. Unweighted working sets count too.</small>
  </div>
}

export default function Stats({workouts, now, live, replay, onJourney}: Props) {
  const [range,setRange] = useState<Range>(84)
  const [view,setView] = useState<View>('Overview')
  const [pick,setPick] = useState('')
  const sample = !workouts.length && !live && !replay
  const stats = trainingStats(sample ? tour : workouts, sample ? tour.at(-1)!.at : now, live, range)
  const training = view==='Overview' || view==='Muscles'
  const local = view==='Measurements' && !replay
  function open(next:View) {
    setView(next)
    window.scrollTo(0,0)
  }
  return <section className="wrap stats">
    <div className="stats-head">
      <div>
        <div className="eyebrow">{local?'This browser only':sample?'Sample · Full trip':live?'Hevy':'Demo'}{replay?' · Replay':''}</div>
        <h1>{local?'Body measurements':'Training stats'}</h1>
      </div>
      {training && <div className="ranges" role="group" aria-label="Training period">
        {([28,84,0] as const).map(r=><button key={r} aria-pressed={range===r}
          onClick={()=>setRange(r)}>{r?r/7+' weeks':'All time'}</button>)}
      </div>}
    </div>
    <div className="stat-views" role="group" aria-label="Stats views">
      {(Object.keys(views) as View[]).map(name=>{
        const Icon=views[name]
        return replay && name==='Measurements' ? null : <button key={name} aria-pressed={name===view}
          onClick={()=>open(name)}><Icon/>{name}</button>
      })}
    </div>
    {sample && !local && <div className="sample-note">Showing sample workouts. Add a demo workout to see your own stats.
      <button onClick={onJourney}>Go to Journey →</button></div>}
    {local ? <Measurements daily={live?stats.daily:undefined}/> : view==='Breaks' ? <Breaks stats={stats} live={live}/> :
      !stats.current.workouts ? <p>{!workouts.length ? replay?'Advance the replay to see training stats.':'Your stats will appear after Hevy imports your first workout.'
      :'No workouts in this period. Choose All time to see earlier sessions.'}</p> :
      view==='Muscles' ? <Muscles stats={stats} live={live} pick={pick} select={setPick}/> : <>
        <Totals stats={stats} range={range}/>
        <div className="stats-grid">
          <Trend stats={stats} live={live}/>
          <MusclePreview stats={stats} select={name=>{setPick(name);open('Muscles')}}/>
        </div>
        <div className="stats-grid lower">
          <Consistency stats={stats} live={live}/>
          <BreakPreview stats={stats} live={live} open={()=>open('Breaks')}/>
        </div>
      </>}
  </section>
}
