import {civilDay} from './engine.ts'

const dayMs=86400000
const slotMs=dayMs/96
export const dayKey=(day:number)=>new Date(day*dayMs).toISOString().slice(0,10)
export type PublicationDay={day:number,count:number,examples:string[]}
export type Observation=PublicationDay&{gym:boolean}
type Snapshot={start:string,until:string,counts:number[],examples:Record<string,string>}

// Bucket boundaries coincide with modern civil offsets, including :30 and :45.
// Convert every slot separately so spring and autumn days have the right length.
export function localCalendar(data:Snapshot) {
  const from=Date.parse(data.start),until=Date.parse(data.until)
  const start=new Date(from)
  const first=civilDay(start)+(start.getHours()||start.getMinutes()?1:0)
  const end=civilDay(new Date(until))
  const days:PublicationDay[]=Array.from({length:end-first},(_,n)=>({day:first+n,count:0,examples:[]}))
  data.counts.forEach((count,slot)=>{
    if(!count) return
    const row=days[civilDay(new Date(from+slot*slotMs))-first]
    if(!row) return
    row.count+=count
    const example=data.examples[slot]
    if(example) row.examples.push(example)
  })
  return days
}

// The demo is an explicit sample calendar. A linked account never falls back to it.
export function observations(days:PublicationDay[],timestamps:number[]|null,length:number,today:number) {
  const gymDays=new Set(timestamps?.map(t=>civilDay(new Date(t))))
  let first=Infinity
  for(const day of gymDays) first=Math.min(first,day)
  return days.filter(d=>d.day<today&&(timestamps===null||d.day>=first)).slice(-length)
    .map(d=>({...d,gym:timestamps===null?[0,2,5,8,10,12].includes(d.day%14):gymDays.has(d.day)}))
}

export function compare(rows:Observation[]) {
  const total=rows.reduce((sum,d)=>sum+d.count,0)
  const gym=rows.filter(d=>d.gym)
  const rest=rows.filter(d=>!d.gym)
  const mean=(group:Observation[])=>group.length?group.reduce((sum,d)=>sum+d.count,0)/group.length:null
  const trained=mean(gym),other=mean(rest)
  const difference=trained===null||other===null?null:trained-other
  const deviation=Math.sqrt(rows.reduce((sum,d)=>sum+(d.count-total/rows.length)**2,0))
  // Pearson correlation of a binary indicator and a count (point-biserial).
  const r=difference===null||deviation===0||gym.length<3||rest.length<3?null:
    difference*Math.sqrt(gym.length*rest.length/rows.length)/deviation
  const weekdays=Array.from({length:7},(_,i)=>{
    const onDay=(d:Observation)=>(d.day+3)%7===i // Monday first
    const work=gym.filter(onDay),off=rest.filter(onDay)
    return {gym:mean(work),rest:mean(off),weight:work.length}
  })
  let matched=0,gap=0
  for(const day of weekdays) {
    if(day.gym===null||day.rest===null) continue
    matched+=day.weight
    gap+=(day.gym-day.rest)*day.weight
  }
  return {total,gym:gym.length,rest:rest.length,trained,other,difference,r,weekdays,matched,
    adjusted:matched?gap/matched:null}
}
