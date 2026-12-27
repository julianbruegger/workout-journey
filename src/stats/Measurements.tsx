import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import { Download, FileUp, LockKeyhole, Pencil, Plus, Trash2 } from 'lucide-react'
import { csv, fields, heading, labels, mergeReadings, parseCsv, reading, today, unit,
  type Field, type Reading } from '../game/measurements.ts'
import type { TrainingDay } from '../game/stats.ts'
import { day } from '../game/timeline.ts'
import { dateLabel, kg, number, signed } from './format.ts'
import './measurements.css'

const storageKey = 'narvik.measurements.v1'
const displayDate = (date:string) => dateLabel(Date.parse(date)/day,true)
const display = (n:number,f:Field) => number(n)+(f==='fat'?'%':' '+unit(f))
function load() {
  try {
    const saved = localStorage.getItem(storageKey)
    const raw:Reading[] = JSON.parse(saved??'[]')
    if (!Array.isArray(raw)) throw Error()
    const rows = raw.map(r=>reading(r.date,r,'9999-12-31'))
    return {rows, saved}
  } catch {
    return null
  }
}

function download(rows:Reading[]) {
  const url = URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}))
  const link = document.createElement('a')
  link.href=url
  link.download=rows.length?'measurements.csv':'measurement-template.csv'
  link.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),30000)
}

function Entry({edit,rows,save,close}:{edit?:Reading,rows:Reading[],save:(r:Reading)=>void,close:()=>void}) {
  const [date,setDate] = useState(edit?.date??today())
  const [error,setError] = useState('')
  const existing = rows.find(row=>row.date===date)
  const sided = fields.filter(f=>f.startsWith('left') || f.startsWith('right'))
  const input = (f:Field) => <label key={f}>{heading(f)}
    <input type="number" inputMode="decimal" name={f} min=".01" step=".01" max={f==='fat'?100:1000}
      defaultValue={edit?.[f]} placeholder={!edit && existing?.[f]!==undefined ? String(existing[f]):undefined}/>
  </label>
  function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    try {
      const row = reading(date,Object.fromEntries(data),today())
      save(row)
    } catch (e) { setError((e as Error).message) }
  }
  return <form className="measure-form" autoComplete="off" onSubmit={submit}>
    <div className="stats-head">
      <h2>{edit?'Edit measurements':'Add measurements'}</h2>
      <label>Date<input type="date" required max={today()} readOnly={!!edit} value={date}
        onChange={e=>setDate(e.target.value)}/></label>
    </div>
    <p>{edit?'Clearing a field removes that reading. Keep at least one value.':
      existing?'This date already has readings. Filled fields replace them. Blanks keep the existing values.':
      'Fill in any measurements you have. Use the same sites each time.'}</p>
    <div className="measure-inputs">{fields.filter(f=>!sided.includes(f)).map(input)}</div>
    <details open={sided.some(f=>edit?.[f]!==undefined)}>
      <summary>Left and right measurements</summary>
      <div className="measure-inputs paired">{sided.map(input)}</div>
    </details>
    {error && <p role="alert">{error}</p>}
    <div className="measure-actions"><button className="primary">Save measurements</button>
      {!!rows.length && <button type="button" onClick={close}>Cancel</button>}</div>
  </form>
}

function Import({rows,save,close}:{rows:Reading[],save:(next:Reading[])=>void,close:()=>void}) {
  const [pending,setPending] = useState<Reading[]>([])
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  async function preview(file?:File) {
    setPending([])
    setError('')
    if (!file) return
    setBusy(true)
    try {
      if (file.size>1000000) throw Error('Choose a CSV under 1 MB.')
      setPending(parseCsv(await file.text(),today()))
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }
  const existing = new Map(rows.map(r=>[r.date,r]))
  const updates = pending.filter(row=>existing.has(row.date)).length
  const used = fields.filter(f=>pending.some(row=>row[f]!==undefined))
  return <div className="measurement-import">
    <h2>Import measurements</h2>
    <p>Use one row per date (YYYY-MM-DD) with decimal points. Keep the Date column and any measurements you track. Use kg, % and cm.</p>
    <button className="text-link" onClick={()=>download([])}><Download/>Download template</button>
    <input aria-label="Measurements CSV" type="file" accept=".csv,text/csv" disabled={busy} onChange={e=>void preview(e.target.files?.[0])}/>
    {error && <p role="alert">{error}</p>}
    {pending.length>0 && <div className="import-preview">
      <strong>{pending.length-updates} new dates · {updates} existing dates</strong>
      <p>Values on existing dates will be replaced only where the file has a number. Blank fields keep saved values.</p>
      <small>Preview of the first {Math.min(3,pending.length)} rows</small>
      {pending.slice(0,3).map(r=><p key={r.date}><b>{displayDate(r.date)}</b> · {used.filter(f=>r[f]!==undefined)
        .map(f=>labels[f]+' '+display(r[f]!,f)).join(' · ')}</p>)}
    </div>}
    <div className="measure-actions">
      {pending.length>0 && <button className="primary" onClick={()=>save(pending)}>Confirm import</button>}
      <button onClick={close}>Cancel</button>
    </div>
  </div>
}

function Trend({rows,field,daily}:{rows:Reading[],field:Field,daily?:TrainingDay[]}) {
  const [selected,setSelected] = useState<number>()
  const points = rows.flatMap(r=>r[field]===undefined?[]:[{date:r.date,d:Date.parse(r.date)/day,n:r[field]}])
  const first = points[0], last = points.at(-1)!
  const low = Math.min(...points.map(p=>p.n))
  const high = Math.max(...points.map(p=>p.n))
  const span = last.d-first.d
  const x = (d:number) => span?(d-first.d)*100/span:50
  const y = (value:number) => high===low?50:90-80*(value-low)/(high-low)
  const active = points.find(p=>p.d===selected) ?? last
  const training = daily?.filter(r=>r.date>=first.d && r.date<=last.d)
  function inspect(e:PointerEvent<HTMLDivElement>) {
    const box=e.currentTarget.getBoundingClientRect()
    const target=first.d+(e.clientX-box.left)/box.width*span
    setSelected(points.reduce((a,p)=>Math.abs(p.d-target)<Math.abs(a.d-target)?p:a).d)
  }
  return <div className="measure-trend">
    <h2>{labels[field]} over time</h2>
    <div className="measure-change">
      <strong>{display(last.n,field)}</strong>
      {span>0 && <b>{signed(last.n-first.n)} {field==='fat'?'percentage points':unit(field)} since {displayDate(first.date)}</b>}
    </div>
    {!span ? <p>First reading on {displayDate(first.date)}. Add another date to see change over time.</p> : <>
      <div className="line-plot">
        <div className="line-scale">{high===low?<span>{number(high)}</span>:<><span>{number(high)}</span><span>{number(low)}</span></>}</div>
        <div className="line-area" onPointerMove={inspect} onPointerDown={inspect}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 10H100M0 50H100M0 90H100" stroke="var(--line)" vectorEffect="non-scaling-stroke"/>
            <polyline points={points.map(p=>x(p.d)+','+y(p.n)).join(' ')} fill="none" stroke="var(--ink)" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
          </svg>
          {points.map(p=><i key={p.date} className={active===p?'chosen':''} style={{left:x(p.d)+'%',top:y(p.n)+'%'}}/>)}
          <input type="range" min="0" max={points.length-1} value={points.indexOf(active)} aria-label="Inspect reading"
            aria-valuetext={displayDate(active.date)+' · '+display(active.n,field)}
            onChange={e=>setSelected(points[+e.target.value].d)}/>
        </div>
      </div>
      <div className="dates"><span>{displayDate(first.date)}</span>{displayDate(last.date)}</div>
      <div className="reading" aria-live="polite">{displayDate(active.date)} · {display(active.n,field)}</div>
      {training && <details><summary>Compare with Hevy training</summary>
        <p>Across these dates, including both endpoints, Hevy logged {training.length} training days,
          {' '}{kg(training.reduce((n,r)=>n+r.volume,0))} lifted and {number(training.reduce((n,r)=>n+r.sets,0))} working sets.</p>
        <small>This browser log is independent of Hevy. Compare only readings that belong to you.</small>
      </details>}
    </>}
  </div>
}

type Mode = 'log'|'add'|'import'|'erase'
export default function Measurements({daily}:{daily?:TrainingDay[]}) {
  const [store,setStore] = useState(load)
  const [mode,setMode] = useState<Mode>('log')
  const [edit,setEdit] = useState<Reading>()
  const [remove,setRemove] = useState<Reading>()
  const [field,setField] = useState<Field>('weight')
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  const [count,setCount] = useState(10)
  const top = useRef<HTMLDivElement>(null)
  useEffect(()=>{
    function refresh(e:StorageEvent) {
      if (e.key!==null && e.key!==storageKey) return
      setStore(load())
      setMode('log')
      setEdit(undefined)
      setRemove(undefined)
      setMessage('The log changed in another tab. Showing saved readings.')
    }
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[])
  if (!store) return <p role="alert">The local measurement log could not be read. Check this site’s browser storage. No readings were overwritten.</p>
  const {rows,saved} = store
  const available = fields.filter(f=>rows.some(r=>r[f]!==undefined))
  const metric = available.includes(field)?field:available[0]
  function open(next:Mode, row?:Reading) {
    setMode(next)
    setMessage('')
    setError('')
    setEdit(next==='add'?row:undefined)
    setRemove(next==='erase'?row:undefined)
    top.current?.focus()
    top.current?.scrollIntoView({block:'start'})
  }
  function persist(next:Reading[],notice:string) {
    try {
      if (localStorage.getItem(storageKey)!==saved) {
        setError('The saved log has changed. Reopen Measurements before saving.')
        return
      }
      const value = next.length ? JSON.stringify(next) : null
      if (value) localStorage.setItem(storageKey,value)
      else localStorage.removeItem(storageKey)
      setStore({rows:next,saved:value})
      open('log')
      setMessage(notice)
    } catch {
      setError('Could not save changes. Check available browser storage.')
    }
  }
  const adding = mode==='add' || (!rows.length && mode==='log')
  return <div className="measurements" ref={top} tabIndex={-1}>
    <div className="measure-notice"><LockKeyhole/>
      <span>Anyone using this browser profile can open this log, even after sign-out. Entries stay on this device and never go to Hevy or the app server.</span>
    </div>
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
    {mode==='erase' ? <div className="measure-actions">
      <strong>{remove?'Delete readings for '+displayDate(remove.date)+'?':'Delete every measurement saved in this browser?'}</strong>
      <button className="primary" onClick={()=>persist(remove?rows.filter(r=>r.date!==remove.date):[],'Measurements deleted.')}>Confirm deletion</button>
      <button onClick={()=>open('log')}>Cancel</button>
    </div> : mode==='import' ? <Import rows={rows} close={()=>open('log')} save={incoming=>{
      persist(mergeReadings(rows,incoming),'Import saved in this browser.')
    }}/> : adding ? <div className="entry-grid">
      <Entry rows={rows} edit={edit} close={()=>open('log')} save={row=>{
        persist(mergeReadings(edit?rows.filter(r=>r.date!==row.date):rows,[row]),'Measurements saved in this browser.')
        setField(fields.find(f=>row[f]!==undefined)!)
      }}/>
      <div>
        <h2>Measurement log</h2>
        <p>Record weight in kilograms, body fat as a percentage and tape measurements in centimetres. Circumference changes alone cannot tell you how much muscle you gained.</p>
        <p>Use a past date to add older readings. Two readings of the same measurement on different dates reveal a trend.</p>
        {!rows.length && <button className="text-link" onClick={()=>open('import')}><FileUp/>Import CSV</button>}
      </div>
    </div> : <>
      <div className="measure-actions">
        <button className="primary" onClick={()=>open('add')}><Plus/>Add measurements</button>
        <button onClick={()=>open('import')}><FileUp/>Import CSV</button>
        <button onClick={()=>download(rows)}><Download/>Export CSV</button>
      </div>
      <div className="stats-grid">
        <Trend key={metric} rows={rows} field={metric} daily={daily}/>
        <div>
          <h2>Latest readings</h2>
          <small>Choose a measurement to see its history.</small>
          {available.map(f=>{
            const last = rows.findLast(r=>r[f]!==undefined)!
            return <button className="latest" key={f} onClick={()=>setField(f)} aria-pressed={metric===f}>
              {labels[f]}<small>{displayDate(last.date)}</small><b>{display(last[f]!,f)}</b>
            </button>
          })}
        </div>
      </div>
      <div className="stats-head log-head"><h2>Saved dates</h2>
        <button className="text-link" onClick={()=>open('erase')}>Delete all measurements</button></div>
      {rows.slice(-count).reverse().map(r=><div className="saved-date" key={r.date}>
        <strong>{displayDate(r.date)}</strong>
        <span>{available.filter(f=>r[f]!==undefined).map(f=>labels[f]+' '+display(r[f]!,f)).join(' · ')}</span>
        <button aria-label={'Edit '+r.date} onClick={()=>open('add',r)}><Pencil/></button>
        <button aria-label={'Delete '+r.date} onClick={()=>open('erase',r)}><Trash2/></button>
      </div>)}
      {rows.length>count && <button className="text-link" onClick={()=>setCount(count+10)}>Show older readings</button>}
    </>}
  </div>
}
