import { day } from '../game/timeline.ts'

export const number = (n:number) => n.toLocaleString('en-US',{maximumFractionDigits:2})
export const kg = (n:number) => number(n)+' kg'
export const signed = (n:number) => (n>0?'+':'')+number(n)
export const change = (n:number,base:number) => base ? signed((n-base)/base*100)+'%' : n ? 'From zero' : 'No change'
export const dateLabel = (d:number,live:boolean,short=false) => live ? new Date(d*day).toLocaleDateString('en-GB',
  {day:'numeric',month:'short',year:short?undefined:'numeric',timeZone:'UTC'}) : 'Day '+(d+1)
export function period(b:{start:number,end:number},live:boolean) {
  return b.start===b.end ? dateLabel(b.start,live) : dateLabel(b.start,live)+' – '+dateLabel(b.end,live)
}
