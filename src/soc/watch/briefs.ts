import mail from './cases/mail.json' with {type:'json'}
import type {Incident, Outcome, Watch} from './engine.ts'
import type {Room,Severity} from './rules.ts'

export type Response = {grade:Outcome, text:string, why:string}
export type Evidence = {evidence:string[], lesson:string, responses:Response[]}
export type Brief = {
  id:string, room:Room, target:Room, severity:Severity, title:string,
  summary:string, technique:string|null, variants:Evidence[]
}
export const briefs = mail as Brief[]
export type Assignment = {brief:string,variant:number}
export type Session = {
  watch:Watch, counts:Record<string,number>, cases:Record<number,Assignment>
}

export function assign(session:Session,i:Incident,brief:Brief) {
  const count=session.counts[brief.id]??0
  session.cases[i.id]={brief:brief.id,variant:count%2}
  session.counts[brief.id]=count+1
  i.target=brief.target
}

export function report(session:Session,incident:Incident) {
  const a=session.cases[incident.id]
  const brief=briefs.find(b=>b.id===a.brief)!
  return {brief,details:brief.variants[a.variant]}
}
