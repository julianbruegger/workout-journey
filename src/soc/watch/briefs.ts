import identity from './cases/identity.json' with {type:'json'}
import endpoint from './cases/endpoint.json' with {type:'json'}
import network from './cases/network.json' with {type:'json'}
import server from './cases/server.json' with {type:'json'}
import cloud from './cases/cloud.json' with {type:'json'}
import lantern from './cases/lantern.json' with {type:'json'}
import signal from './cases/signal.json' with {type:'json'}
import snow from './cases/snow.json' with {type:'json'}
import mail from './cases/mail.json' with {type:'json'}
import type {Incident, Outcome, Watch} from './engine.ts'
import type {Room,Severity} from './rules.ts'

export type Response = {grade:Outcome, text:string, why:string}
export type Evidence = {falsePositive?:boolean, technique?:string|null, evidence:string[], lesson:string, responses:Response[]}
export type Brief = {
  id:string, major?:string, room:Room, target:Room, severity:Severity, title:string,
  summary:string, technique:string|null, variants:Evidence[]
}
export const briefs = [...mail,...identity,...endpoint,...network,...server,...cloud] as Brief[]
export const majors = [lantern,signal,snow] as Brief[][]
export const catalog = [...briefs,...majors.flat()]
export const techniqueNames:Readonly<Record<string,string>>={
  'T1566.002':'Spearphishing Link',
  'T1566.001':'Spearphishing Attachment',
  'T1114.003':'Email Forwarding Rule',
  T1621:'Multi-Factor Authentication Request Generation',
  T1486:'Data Encrypted for Impact',
}

// A lookalike link in one variant can be a verified notice in the other.
// An explicit null keeps a benign variant out of the technique mapping.
export function technique(brief:Brief,details:Evidence) {
  return details.technique===undefined?brief.technique:details.technique
}

export type Assignment = {brief:string,variant:number,unread?:boolean}
export type Session = {
  watch:Watch, counts:Record<string,number>, cases:Record<number,Assignment>
}

export function assign(session:Session,i:Incident,brief:Brief) {
  const count=session.counts[brief.id]??0
  session.cases[i.id]={brief:brief.id,variant:count%2,unread:true}
  i.room=brief.room
  i.target=brief.target
}

// A report disappearing before it is read must not consume a variant.
// Reopening an investigation after a wrong answer keeps the same evidence.
export function reveal(session:Session,id:number) {
  const a=session.cases[id]
  if(!a?.unread) return
  const count=session.counts[a.brief]??0
  a.variant=count%2
  a.unread=false
  session.counts[a.brief]=count+1
}

export function report(session:Session,incident:Incident) {
  const a=session.cases[incident.id]
  const brief=catalog.find(b=>b.id===a.brief)!
  return {brief,details:brief.variants[a.variant]}
}
