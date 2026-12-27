import { dayNumber } from './stats.ts'
import { day } from './timeline.ts'

export const labels = {
  weight:'Weight', fat:'Body fat', neck:'Neck', shoulders:'Shoulders', chest:'Chest',
  waist:'Waist', abdomen:'Abdomen', hips:'Hips', arm:'Upper arm', forearm:'Forearm', thigh:'Thigh', calf:'Calf',
  leftArm:'Left arm', rightArm:'Right arm', leftForearm:'Left forearm', rightForearm:'Right forearm',
  leftThigh:'Left thigh', rightThigh:'Right thigh', leftCalf:'Left calf', rightCalf:'Right calf'
}
export type Field = keyof typeof labels
export type Reading = { date:string } & Partial<Record<Field,number>>
export const fields = Object.keys(labels) as Field[]
export const unit = (field:Field) => field==='weight'?'kg':field==='fat'?'%':'cm'
export const heading = (field:Field) => labels[field]+' ('+unit(field)+')'
export const today = () => new Date(dayNumber(Date.now(),true)*day).toISOString().slice(0,10)

export function reading(date:string, values:Partial<Record<Field,unknown>>, limit:string):Reading {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000') || date>limit ||
    !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date)
    throw Error('Use a valid date through today (YYYY-MM-DD).')
  const row:Reading = {date}
  for (const field of fields) {
    const input = values[field]
    if (input===undefined || input==='') continue
    const value = Number(input)
    const max = field==='fat'?100:1000
    if (!/^\d+(\.\d{1,2})?$/.test(String(input)) || value<=0 || value>max)
      throw Error(heading(field)+' must be above zero and at most '+max+', with up to two decimals.')
    row[field] = value
  }
  if (Object.keys(row).length===1) throw Error('Enter at least one measurement.')
  return row
}

export function mergeReadings(saved:Reading[], incoming:Reading[]) {
  const rows = new Map(saved.map(r=>[r.date,r]))
  for (const row of incoming) rows.set(row.date,{...rows.get(row.date), ...row})
  return [...rows.values()].sort((a,b)=>a.date.localeCompare(b.date))
}

export function csv(rows:Reading[]) {
  return [['Date',...fields.map(heading)].join(','), ...rows.map(row=>
    [row.date,...fields.map(f=>row[f]??'')].join(','))].join('\r\n')
}

const key = (value:string) => value.toLowerCase().replace(/[^a-z0-9%]/g,'')
const headers = new Map<string,Field>()
for (const f of fields) {
  headers.set(key(heading(f)),f)
  headers.set(key(labels[f]),f)
}
headers.set('bodyweightkg','weight')
headers.set('bodyfatpercent','fat')
headers.set('bodyfatpercentage','fat')
headers.set('shouldercm','shoulders')
headers.set('hipcm','hips')
headers.set('armcm','arm')
headers.set('bicepscm','arm')
headers.set('leftbicepcm','leftArm')
headers.set('rightbicepcm','rightArm')

export function parseCsv(text:string,limit:string) {
  const [head,...lines] = text.trim().split(/\r?\n/)
  const delimiter = head.includes(';')?';':','
  // The template contains only simple headings, dates and numbers.
  const cells = (line:string) => line.split(delimiter).map(s=>s.trim().replace(/^"(.*)"$/,'$1').trim())
  const names = cells(head)
  const columns = names.map(name=>{
    if (key(name)==='date') return 'date'
    const field = headers.get(key(name))
    if (!field) throw Error('Unknown column “'+name.slice(0,40)+'”. Check the template and units.')
    return field
  })
  if (!columns.includes('date') || columns.length<2 || new Set(columns).size!==columns.length)
    throw Error('Include Date and at least one measurement. Use each column once.')
  const rows:Reading[] = []
  const seen = new Set<string>()
  lines.forEach((line,index)=>{
    if (!line.trim()) return
    const cellsHere = cells(line)
    const prefix = 'Row '+(index+2)+' · '
    if (cellsHere.length!==columns.length) throw Error(prefix+'Check the column count.')
    const values = Object.fromEntries(columns.map((field,i)=>[field,cellsHere[i]]))
    if (seen.has(values.date)) throw Error(prefix+'Use one row per date.')
    try { rows.push(reading(values.date,values,limit)) }
    catch (error) { throw Error(prefix+(error as Error).message) }
    seen.add(values.date)
  })
  if (!rows.length) throw Error('Add at least one row after the column headings.')
  return rows
}
