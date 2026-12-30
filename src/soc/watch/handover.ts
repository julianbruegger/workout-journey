import {balance,comebackDue,cost,type Incident,type Watch} from './engine.ts'
import {rules} from './rules.ts'
import {report,type Session} from './briefs.ts'

const plural=(n:number,word:string)=>n+' '+word+(n===1?'':'s')
export type Update={text:string,parcel?:boolean,external?:boolean}

// Describe what changed once. Recalculate what the player can afford on
// every render, including when a shelf purchase changes the available cash.
export function changes(before:Watch,after:Watch,session?:Session):Update|undefined {
  const days=after.day-before.day
  const paid=after.ledger.slice(before.ledger.length).filter(t=>t.kind==='full'||t.kind==='reduced')
  const credits=paid.reduce((n,t)=>n+t.amount,0)
  const reduced=paid.filter(t=>t.kind==='reduced').length
  const reducedToday=paid.some(t=>t.kind==='reduced'&&t.day===after.day)
  const crew=after.helped-before.helped
  const covered=(after.covered??0)-(before.covered??0)
  const arrivals=after.open.filter(i=>i.id>before.serial)
  const linked=arrivals.filter(i=>i.cause==='spread'||i.cause==='follow-up')
  const fresh=arrivals.length-linked.length
  const returned=after.comebacks>before.comebacks
  const reset=returned&&after.lastWorkout===after.day&&after.open.find(i=>i.level==='Medium'&&i.since===after.duty)
  const escalated=after.open.filter(i=>i!==reset&&before.open.some(old=>old.id===i.id&&rules.loss[old.level]<rules.loss[i.level]))
  const rise=escalated.length===1?escalated[0]:undefined
  const label=rise&&session?report(session,rise).brief.title:rise?.room
  const health=after.health-before.health
  const text=[
    days?plural(days,'day')+' later.':'',
    paid.length?plural(paid.length,'workout')+' delivered +'+credits+' credits.':'',
    reduced?plural(reduced,'reduced reward')+' after '+rules.fullLimit+' full rewards in '+rules.window+' days.':'',
    reducedToday?'Full reward returns on Day '+nextFullReward(after)+'.':'',
    before.leave&&!after.leave?'Leave ended.':'',
    before.leave&&!after.leave&&!paid.length?'Workout received. Today’s credits already paid.':'',
    returned?'Welcome back.':'',
    crew?'Crew cleared '+crew+(covered?' plus '+covered+' queued.':'.'):
      covered?'Crew cleared '+plural(covered,'queued report')+'.':'',
    reset?'The '+rules.comeback+'-day return rule sets the last report to Medium.':'',
    fresh?plural(fresh,'new report')+'.':'',
    linked.length?plural(linked.length,'follow-up')+' from earlier incidents.':'',
    rise?label+' rose to '+rise.level+'.':
      escalated.length?plural(escalated.length,'report')+' escalated.':'',
    health?'Health '+(health>0?'+'+health+'.':'−'+Math.abs(health)+' from open reports.'):'',
  ].filter(Boolean).join(' ')
  if(text) return {text,parcel:paid.length>0}
}

// A late import can append a reward for an earlier date. Sort by
// calendar day, ignoring reduced rewards, before quoting the next slot.
export function nextFullReward(s:Watch) {
  const full=s.ledger.filter(t=>t.kind==='full').map(t=>t.day).sort((a,b)=>b-a)
  const boundary=full[rules.fullLimit-1]
  if(boundary!==undefined&&boundary+rules.window>s.day+1) return boundary+rules.window-s.started+1
  return s.day-s.started+2
}

export const byUrgency=(a:Incident,b:Incident)=>rules.loss[b.level]-rules.loss[a.level]||a.id-b.id

// The next duty day checks the backlog again, even if it was full today.
export function pendingNotice(s:Watch) {
  if(!s.pending.length||s.leave) return ''
  const first=s.pending.reduce((a,b)=>a.due<=b.due?a:b)
  const head=plural(s.pending.length,'follow-up')
  if(first.due<=s.duty) return head+' waiting for space. Next check tomorrow.'
  const where=s.pending.length===1?' in ':' starting in '
  return head+where+first.room+' in '+plural(first.due-s.duty,'day')+'.'
}

export function handover(session:Session,queue:Incident[],update?:Update,quiet='',reading?:Incident) {
  const s=session.watch
  const major=queue.find(i=>i.level==='Major')
  const preview=comebackDue(s)&&queue.length&&!major
    ?' Your next workout leaves one Medium report ('+rules.price.Medium+' credits) under the '+rules.comeback+'-day return rule.':''
  if(s.leave) return (update?.external?update.text+' ':'')+'On leave. The room will wait. A workout brings you back.'+preview
  const cash=balance(s)
  const lead=reading??queue.find(i=>cost(i)<=cash)??queue.toSorted((a,b)=>cost(a)-cost(b))[0]
  const timeline=update?.text?update.text+' ':''
  const pending=pendingNotice(s)
  if(!lead) return (timeline+(pending?'No open reports. '+pending:'All clear.')+' '+cash+' credits left. '+(pending?'':quiet)).trim()
  const alert=major?'Major alert at '+major.room+'. ':''
  const {brief}=report(session,lead)
  const hook=!timeline&&!alert&&!reading?brief.summary+' ':''
  const price=cost(lead)
  const shared=queue.some(i=>i.id!==lead.id&&i.room===lead.room)
  const job=lead.level==='Major'?'Stage '+lead.stage:
    reading?'This report':shared?brief.title:lead.room+' fix'
  const cue=price<=cash?job+' costs '+price+' credits.':
    'Read for free. '+job+' needs '+(price-cash)+' more credits.'
  return timeline+alert+hook+(!timeline&&price<=cash?'Read for free. ':'')+cue+(pending?' '+pending:'')+preview
}

export function timing(s:Watch,i:Incident) {
  if(i.level==='Major') return 'Each stage costs '+cost(i)+' credits. An open major costs '+rules.loss.Major+' health per day.'
  const high=i.level==='High'
  const delay=(high?rules.highSpread:rules.escalate)-(s.duty-i.since)
  const effect=high&&i.spread?'Spread triggered for '+i.target+'.':
    (high?'Spreads to '+i.target:'Rises to '+(i.level==='Low'?'Medium':'High'))+' in '+plural(delay,'day')+'.'
  return effect+' Daily loss '+rules.loss[i.level]+' health. All routine reports together cost at most '+rules.routineCap+'.'
}
