import {useMemo,useState} from 'react'
import {Pixel} from '../Pixel.tsx'
import {civilDay} from './engine.ts'
import {compare,dayKey,localCalendar,observations} from './trends.ts'
import publication from './publications.json'
import './trends.css'

const label=(day:number,year=false)=>new Date(day*86400000).toLocaleDateString('en-GB',
  {day:'numeric',month:'short',year:year?'numeric':undefined,timeZone:'UTC'})
const signed=(value:number,places=1)=>(value>0?'+':'')+value.toFixed(places)
const weekdays=['Thu','Fri','Sat','Sun','Mon','Tue','Wed']
const windows=[4,12,52]
const source='https://github.com/CVEProject/cvelistV5/releases/tag/'+publication.release

export default function Trends({timestamps}:{timestamps:number[]|null}) {
  const [weeks,setWeeks]=useState(12)
  const [back,setBack]=useState(0)
  const [selected,select]=useState<number>()
  const calendar=useMemo(()=>localCalendar(publication),[])
  const today=civilDay(new Date())
  const end=Math.min(calendar.at(-1)!.day,today-1)
  const rows=observations(calendar,timestamps,7*weeks,today)
  const stats=compare(rows)
  const start=rows[0]?.day
  const offset=Math.min(back,Math.max(0,Math.floor((rows.length-1)/7)))
  const until=rows.length-offset*7
  const week=rows.slice(Math.max(0,until-7),until)
  const current=week.find(d=>d.day===selected)??week.findLast(d=>d.gym)??week.at(-1)
  const max=Math.max(1,...rows.map(d=>d.count))
  function move(n:number) {
    setBack(n)
    select(undefined)
  }
  return <div className="cve-body">
    <p className="cve-scope">{timestamps===null?'Sample gym days · Real CVEs':'Hevy gym days · Real CVEs'}</p>
    <div className="cve-ranges" role="group" aria-label="Comparison window">
      {windows.map(n=><button key={n} aria-pressed={weeks===n} onClick={()=>{setWeeks(n);move(0)}}>{n} weeks</button>)}
    </div>
    {current?<div aria-live="polite">
      <p className="cve-period">{label(start,true)} – {label(end,true)} · {stats.total.toLocaleString('en-US')} CVEs</p>
      <div className="cve-means">
        <div><b>Gym days · {stats.gym}</b><strong>{stats.trained?.toFixed(1)??'—'}</strong>CVEs per day</div>
        <div><b>Rest days · {stats.rest}</b><strong>{stats.other?.toFixed(1)??'—'}</strong>CVEs per day</div>
      </div>
      <div className="cve-reading">
        {stats.difference!==null&&<p><b>{signed(stats.difference)} CVEs</b> per gym day vs rest.</p>}
        {stats.r===null?<p>Correlation needs at least three days of each kind and varying CVE counts.</p>:
          <p>Pearson r <b>{signed(stats.r,2)}</b> · Timing alone can’t establish cause.</p>}
        {stats.adjusted!==null&&<p>Same-weekday difference <b>{signed(stats.adjusted)}</b> per gym day ({stats.matched} matched).</p>}
      </div>
      <div className="cve-pager">
        <button disabled={until<=7} aria-label="Earlier week" onClick={()=>move(offset+1)}><Pixel name="left"/></button>
        <b>{label(week[0].day)} – {label(week.at(-1)!.day,true)}</b>
        <button disabled={!offset} aria-label="Later week" onClick={()=>move(offset-1)}><Pixel name="right"/></button>
      </div>
      <p className="cve-scale" id="cve-scale">Daily scale · 0–{max.toLocaleString('en-US')} CVEs</p>
      <div className="cve-plot" role="group" aria-label="Daily CVE publications" aria-describedby="cve-scale">
        {week.map(d=><button key={d.day} aria-pressed={d.day===current.day} data-gym={d.gym}
          onClick={()=>select(d.day)}>
          <span>{d.count}<span className="cve-hidden"> CVEs</span></span>
          <i><i style={{height:(d.count?Math.max(1,Math.round(64*d.count/max)):0)+'px'}}/></i>
          <b>{weekdays[d.day%7]}</b>
          <span className="cve-hidden">{label(d.day,true)} · {d.gym?'gym day':'rest day'}</span>
          {d.gym?<Pixel name="weights"/>:<span aria-hidden="true">–</span>}
        </button>)}
      </div>
      <div className="cve-day">
        <b><time dateTime={dayKey(current.day)}>{label(current.day)}</time> · {current.gym?'Gym':'Rest'} · {current.count} published</b>
        {!!current.examples.length&&<div role="group" aria-label="Example CVE records">
          <span>Examples</span>
          {current.examples.slice(0,2).map(id=>
            <a key={id} target="_blank" rel="noreferrer" href={'https://www.cve.org/CVERecord?id='+id}>{id} ↗</a>)}</div>}
      </div>
    </div>:<p>No imported workout overlaps the published calendar through {label(end,true)}. Check your import dates and the snapshot date.</p>}
    <details className="cve-method">
      <summary>How this comparison works</summary>
      <p>A CVE is a public record of a software or hardware vulnerability. Counts use the publication date, which can be much later than discovery. The calendar ends at the last complete local day in the snapshot.</p>
      <p>{timestamps===null?'This demo uses a fictional training schedule. Open Night watch with a linked account for your own comparison.':'The comparison starts no earlier than your first imported workout. Multiple sessions count once per local day. Days without a logged workout count as rest, so missing imports can skew the result.'}</p>
      <p>Pearson r ranges from −1 to +1. Positive values mean more CVEs on gym days. A value near zero means little linear association. For the weekday comparison each gym day is compared with the average for rest days on the same weekday. Days without a match drop out of that figure.</p>
      <p>Calculated in this browser. No workout dates go to the CVE Program. This view never changes game credits or incidents.</p>
    </details>
    <p className="cve-source"><a href={source} target="_blank" rel="noreferrer">CVE Program snapshot ↗</a> · {publication.until} UTC</p>
  </div>
}
