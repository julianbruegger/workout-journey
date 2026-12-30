import {benefit} from './career.ts'
import {connections, prices, rooms, rules as r, type Room, type Severity} from './rules.ts'

export type Outcome = 'best' | 'acceptable' | 'wrong'
export type Cause = 'routine' | 'absence' | 'spread' | 'follow-up' | 'major'
export type Incident = {
  id:number, room:Room, target:Room, level:Severity, cause:Cause, stage:number,
  opened:number, since:number, spread:boolean, attempts:number
}
type Transfer = {
  day:number, amount:number, kind:'connection'|'full'|'reduced'|'equipment'|Outcome,
  ref?:number, room?:Room
}
export type Watch = {
  seed:number, day:number, started:number, duty:number, leave:boolean,
  serial:number, open:Incident[], pending:{due:number,room:Room,cause:'spread'|'follow-up'}[],
  nextRoutine:number, nextMajor:number, lastWorkout:number|null, lastHelp:number|null,
  health:number, seen:Record<string,true>, ledger:Transfer[], equipment:number[],
  helped:number, covered?:number, comebacks:number, restored?:boolean, fixes:number, best:number, majors:number,
}
export type Lift = {key:string,day:number,volume:number}
export const civilDay = (date:Date) => Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()) / 86400000
export const balance = (s:Watch) => s.ledger.reduce((sum,item)=>sum+item.amount,0)
export const cost = (i:Incident) => i.level==='Major' ? r.price.Major/r.majorStages : r.price[i.level]

export function volumeBonus(volume:number, earlier:number[]) {
  const weights=earlier.filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b)
  if(!Number.isFinite(volume)||volume<=0||weights.length<r.minSamples) return r.defaultBonus
  const mid=Math.floor(weights.length/2)
  const median=weights.length%2 ? weights[mid] : (weights[mid]+weights[mid-1])/2
  return Math.round(r.maxBonus*Math.min(1,Math.max(0,volume/median-0.5)))
}

// All mutations below apply to the caller's working copy. Store only JSON data.
// The game and simulator use separate streams for events and player choices.
function random(s:Watch) {
  s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
  return s.seed/4294967296
}
function pick<T>(s:Watch,items:readonly T[]) {
  return items[Math.floor(random(s)*items.length)]
}
function changeHealth(s:Watch,delta:number) {
  s.health=Math.min(r.maxHealth,Math.max(r.minHealth,s.health+delta))
  if(s.comebacks>0&&s.health>=r.startHealth) s.restored=true
}
export function startWatch(day:number,seed:number):Watch {
  const s:Watch={
    day,started:day,seed:seed>>>0,duty:0,leave:false,serial:0,open:[],pending:[],
    nextRoutine:r.routineInterval,nextMajor:r.majorInterval,lastWorkout:null,lastHelp:null,
    health:r.startHealth,seen:{},ledger:[{day,kind:'connection',amount:r.connection}],equipment:[],
    helped:0,comebacks:0,fixes:0,best:0,majors:0,
  }
  openIncident(s,'Low','routine','Mail Gateway')
  return s
}

export function openIncident(s:Watch,level:Severity,cause:Cause,room:Room) {
  if(s.leave||s.open.length>=r.maxOpen) return
  const incident:Incident={
    id:++s.serial, room, target:pick<Room>(s,connections[room]), level, cause, stage:1,
    opened:s.duty, since:s.duty, spread:false, attempts:0,
  }
  s.open.push(incident)
  return incident
}

function pay(s:Watch,entry:Transfer) {
  if(!Number.isFinite(entry.amount)||entry.amount < -balance(s)) return false
  s.ledger.push(entry)
  return true
}

export function buy(s:Watch,index:number) {
  if(!Number.isInteger(index)||index<0||index>=prices.length||s.equipment.includes(index)) return false
  if(!pay(s,{day:s.day,kind:'equipment',ref:index,amount:-prices[index]})) return false
  s.equipment.push(index)
  return true
}

export function respond(s:Watch,id:number,outcome:Outcome) {
  const i=s.open.find(item=>item.id===id)
  if(!i || s.leave || balance(s)<cost(i)) return false
  const amount=-cost(i)*(outcome==='wrong'?r.wrongFraction:1)
  if(!pay(s,{day:s.day,kind:outcome,ref:id,amount,room:i.room})) return false
  i.attempts++
  if(outcome==='wrong') return true
  if(outcome==='best') {
    s.best++
    const urgent=i.level==='High'||i.level==='Major'
    changeHealth(s,r.fix+benefit(s,i.room)+benefit(s,'best')+(urgent?benefit(s,'urgent'):0))
  } else {
    const delay=r.delayMin+Math.floor(random(s)*(r.delayMax-r.delayMin+1))
    s.pending.push({due:s.duty+delay,room:i.target,cause:'follow-up'})
  }
  if(i.level==='Major'&&i.stage<r.majorStages) {
    i.stage++
    i.room=i.target
    i.target=pick<Room>(s,connections[i.room])
    i.attempts=0
  } else {
    if(i.level==='Major') s.majors++
    s.fixes++
    s.open=s.open.filter(item=>item.id!==id)
  }
  return true
}

function finishDay(s:Watch) {
  if(s.leave) return
  const gap=s.day-(s.lastWorkout??s.started)
  const loss=s.open.reduce((n,i)=>n+(i.level==='Major'?0:r.loss[i.level]),0)
  const major=s.open.some(i=>i.level==='Major')
  changeHealth(s,s.open.length ? -Math.min(r.routineCap,loss)-(major?r.loss.Major:0) : r.cleanDay+benefit(s,'clean'))
  s.duty++
  for(const i of s.open) {
    const age=s.duty-i.since
    if(i.level==='High'&&!i.spread&&age>=r.highSpread) {
      i.spread=true
      s.pending.push({due:s.duty,room:i.target,cause:'spread'})
    } else if((i.level==='Low'||i.level==='Medium')&&age>=r.escalate) {
      i.level=i.level==='Low'?'Medium':'High'
      i.since=s.duty
    }
  }
  // A full inbox defers promised consequences. Periodic events do not accumulate.
  s.pending=s.pending.filter(job=>job.due>s.duty || !openIncident(s,'Low',job.cause,job.room))
  if(s.duty>=s.nextMajor) {
    if(!major&&s.lastWorkout!==null&&gap<r.activeWindow) openIncident(s,'Major','major',pick(s,rooms))
    s.nextMajor+=r.majorInterval
  }
  if(gap>r.recoveryDays&&(gap-r.recoveryDays-1)%r.idleInterval===0) {
    openIncident(s,'Low','absence',pick(s,rooms))
  }
  if(s.duty>=s.nextRoutine) {
    const n=random(s)
    openIncident(s,n<r.lowChance?'Low':n<r.lowChance+r.mediumChance?'Medium':'High','routine',pick(s,rooms))
    s.nextRoutine+=r.routineInterval+pick(s,[-1,0,1])
  }
}

export function comebackDue(s:Watch,day=s.day) {
  return day-(s.lastWorkout??s.started)>=r.comeback
}

function help(s:Watch,day:number) {
  const routine=s.open.filter(i=>i.level!=='Major')
  if(comebackDue(s,day)) {
    s.health=Math.max(r.comebackHealth,s.health)
    s.comebacks++
    changeHealth(s,benefit(s,'return'))
    // Include overdue reports held back by the five-slot limit. A future
    // consequence still belongs to its original duty day, even after leave.
    const future=s.pending.filter(job=>job.due>s.duty)
    s.covered=(s.covered??0)+s.pending.length-future.length
    s.pending=future
    const survivor=s.open.find(i=>i.level==='Major')??routine.at(-1)
    if(survivor&&survivor.level!=='Major') {
      survivor.level='Medium'
      survivor.since=s.duty
    }
    s.helped+=s.open.length-Number(!!survivor)
    s.open=survivor?[survivor]:[]
  } else if(routine.length>r.supportLeaves && (s.lastHelp===null||day-s.lastHelp>=r.supportInterval)) {
    const closed=routine.slice(0,-r.supportLeaves)
    s.open=s.open.filter(i=>!closed.includes(i))
    s.helped+=closed.length
    changeHealth(s,closed.length*(r.fix+benefit(s,'support')))
    s.lastHelp=day
  }
}

// Import chronological records before closing each calendar day. Older records
// contribute to the player's reference volume but can never pay retroactively
// for time before the connection. No raw weight or workout object is saved.
export function advance(s:Watch,through:number,history:readonly Lift[]=[]) {
  if(!Number.isSafeInteger(through)||through<s.day) return
  const tick=(until:number)=>{
    while(s.day<until) {
      finishDay(s)
      s.day++
    }
  }
  const distinct=[...new Map(history.map(w=>[w.key,w])).values()].sort((a,b)=>a.day-b.day)
  for(const lift of distinct) {
    const {key,day,volume}=lift
    if(!key||!Number.isSafeInteger(day)||day>through||s.seen['w:'+key]) continue
    s.seen['w:'+key]=true
    if(day<s.started) continue
    tick(day)
    // A distinct workout can end leave even when today's reward has
    // already been paid. Replayed IDs were filtered before advancing time.
    if(day===s.day) s.leave=false
    const rewards=s.ledger.filter(t=>t.kind==='full'||t.kind==='reduced')
    if(rewards.some(t=>t.day===day)) continue
    // A late import must respect already paid days on either side, without
    // taking credits back or reducing any previous reward.
    const nearby=rewards.filter(t=>t.kind==='full'&&Math.abs(t.day-day)<r.window)
    const reduced=nearby.length>=r.fullLimit && [day,...nearby.map(t=>t.day)].some(end=>
      end>=day && nearby.filter(t=>t.day<=end&&t.day>end-r.window).length>=r.fullLimit)
    const prior=distinct.filter(w=>w.day<day&&w.day>=day-r.history).map(w=>w.volume)
    pay(s,{day,kind:reduced?'reduced':'full',amount:reduced?r.reduced:r.workout+volumeBonus(volume,prior)})
    if(s.lastWorkout===null||day>s.lastWorkout) {
      s.leave=false
      help(s,day)
      s.lastWorkout=day
    }
  }
  tick(through)
}
