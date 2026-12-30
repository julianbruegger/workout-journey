import {readActions} from '../../game/soc.ts'
import {advance,civilDay,startWatch,type Lift,type Watch} from './engine.ts'
import {assign,briefs,catalog,majors,type Session} from './briefs.ts'
import {prices,rooms,rules} from './rules.ts'

export type Import = {scope:string,lifts:{key:string,at:number,volume:number}[]}
export type Save = Session & {
  version:1, connectedAt:number, trainingCases:number, demoStart:number
}
export const saveKey=(scope:string)=>'narvik.watch.v1.'+scope

export function fresh(now:number,prior:string|null,demoStart:number):Save {
  const watch=startWatch(civilDay(new Date(now)),crypto.getRandomValues(new Uint32Array(1))[0])
  const trainingCases=readActions(prior).filter(a=>a!=='sample').length
  const save:Save={version:1,connectedAt:now,demoStart,trainingCases,watch,counts:{},cases:{}}
  assign(save,watch.open[0],briefs[0])
  return save
}

const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
const record=(value:unknown)=>!!value&&typeof value==='object'&&!Array.isArray(value)
const dayInSave=(s:Watch,day:number)=>count(day)&&day>=s.started&&day<=s.day

function validLedger(s:Watch) {
  if(!Array.isArray(s.ledger)||s.ledger[0]?.kind!=='connection') return false
  const paid=new Set<number>()
  const owned=new Set<number>()
  let sum=0
  for(const [index,{kind,amount,day,room,ref}] of s.ledger.entries()) {
    if(!dayInSave(s,day)||!Number.isSafeInteger(amount*2)||typeof amount!=='number') return false
    switch(kind) {
      case 'connection':
        if(index!==0||day!==s.started||amount!==rules.connection) return false
        break
      case 'full':
      case 'reduced':
        if(paid.has(day)) return false
        if(kind==='reduced'?amount!==rules.reduced:
          !Number.isInteger(amount)||amount<rules.workout||amount>rules.workout+rules.maxBonus) return false
        paid.add(day)
        break
      case 'equipment':
        if(ref===undefined||!s.equipment.includes(ref)||owned.has(ref)||amount!==-prices[ref]) return false
        owned.add(ref)
        break
      case 'wrong':
      case 'acceptable':
      case 'best':
        if(!room||!rooms.includes(room)||!ref||!count(ref)||ref>s.serial||amount>=0) return false
        break
      default: return false
    }
    sum+=amount
    if(sum<0) return false
  }
  return owned.size===s.equipment.length
}

export function parseSave(raw:string):Save|undefined {
  try {
    const save:Save=JSON.parse(raw)
    const s=save.watch
    if(save.version!==1||!record(save.cases)||!record(save.counts)||!record(s.seen)
      || ![save.connectedAt,save.demoStart,save.trainingCases,s.day,s.started,s.seed,s.serial,s.duty,
        s.health,s.nextRoutine,s.nextMajor,s.fixes,s.majors,s.best,s.helped,s.covered??0,s.comebacks].every(count)
      || s.started>s.day||s.day>1e6||s.duty>s.day-s.started||s.health<rules.minHealth||s.health>rules.maxHealth
      || s.seed>0xffffffff||typeof s.leave!=='boolean'||(s.restored!==undefined&&typeof s.restored!=='boolean')
      || ![s.lastWorkout,s.lastHelp].every(day=>day===null||dayInSave(s,day))
      || !Object.values(save.counts).every(count)
      || Object.entries(s.seen).some(([key,value])=>!key.startsWith('w:')||value!==true)
      || !Array.isArray(s.pending)||s.pending.some(job=>!count(job.due)||!rooms.includes(job.room)
        || !['spread','follow-up'].includes(job.cause))
      || !Array.isArray(s.open)||s.open.length>rules.maxOpen||new Set(s.open.map(i=>i.id)).size!==s.open.length
      || !Array.isArray(s.equipment)||new Set(s.equipment).size!==s.equipment.length
      || s.equipment.some(n=>!Number.isInteger(n)||!prices[n])||!validLedger(s)) return
    for(const i of s.open) {
      const a=save.cases[i.id]
      if(![i.id,i.stage,i.opened,i.since,i.attempts].every(count)||!i.id||i.id>s.serial
        || i.stage<1||i.stage>(i.level==='Major'?rules.majorStages:1)
        || i.opened>i.since||i.since>s.duty||typeof i.spread!=='boolean'
        || !rooms.includes(i.room)||!rooms.includes(i.target)||typeof i.level!=='string'
        || !Object.hasOwn(rules.price,i.level)||!a||![0,1].includes(a.variant)
        || (a.unread!==undefined&&typeof a.unread!=='boolean')||!catalog.some(b=>b.id===a.brief)) return
    }
    return save
  } catch {return}
}

export function assignOpen(save:Save) {
  const {watch}=save
  for(const id of Object.keys(save.cases)) {
    if(!watch.open.some(i=>i.id===Number(id))) delete save.cases[Number(id)]
  }
  for(const i of watch.open) {
    const current=save.cases[i.id]
    if(i.level==='Major') {
      const stage=majors[watch.majors%majors.length][i.stage-1]
      if(current?.brief!==stage.id) assign(save,i,stage)
      continue
    }
    if(current) continue
    const inUse=new Set(Object.values(save.cases).map(a=>a.brief))
    const pool=briefs.filter(b=>b.room===i.room)
    const priority=(b:typeof pool[number])=>Number(inUse.has(b.id))*1e6+(save.counts[b.id]??0)*2+Number(b.severity!==i.level)
    assign(save,i,pool.sort((a,b)=>priority(a)-priority(b))[0])
  }
}

// Older imported workouts contribute to the reference median and career
// count. Use the exact connection time even for a workout earlier today.
export function sync(save:Save,day:number,feed:Import) {
  const s=save.watch
  const history:Lift[]=feed.lifts.map(({key,at,volume},index)=>{
    if(feed.scope==='demo') {
      const offset=index-save.demoStart
      if(offset<0) s.seen['w:'+key]=true
      return {key,day:offset<0?s.started+offset:Math.max(s.started,day-(feed.lifts.length-1-index)),volume}
    }
    if(at<save.connectedAt) s.seen['w:'+key]=true
    return {key,day:civilDay(new Date(at)),volume}
  })
  advance(s,Math.max(day,s.day),history)
  assignOpen(save)
}

const token=/^[A-Za-z0-9_-]{43}$/
export function validImport(value:unknown):value is Import {
  const data=value as Import
  return typeof data?.scope==='string'&&token.test(data.scope)&&Array.isArray(data.lifts)&&
    data.lifts.every(w=>w&&typeof w.key==='string'&&token.test(w.key)&&
      Number.isSafeInteger(w.at)&&w.at>=0&&w.at<8640000000000000&&Number.isFinite(w.volume)&&w.volume>=0)
}
