import {readActions} from '../../game/soc.ts'
import {advance,balance,civilDay,cost,startWatch,type Lift} from './engine.ts'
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

export function parseSave(raw:string):Save|undefined {
  try {
    const save:Save=JSON.parse(raw)
    const s=save.watch
    if(save.version!==1 || !Number.isSafeInteger(save.connectedAt) || !Number.isSafeInteger(save.demoStart)
      || !Number.isSafeInteger(save.trainingCases) || !save.cases || !save.counts || !s.seen
      || ![s.day,s.started,s.seed,s.serial,s.duty,s.health,s.nextRoutine,s.nextMajor,s.fixes,s.majors,
        s.best,s.helped,s.comebacks].every(n=>Number.isSafeInteger(n)&&n>=0)
      || s.started>s.day || s.day>1e6 || s.health<rules.minHealth || s.health>rules.maxHealth
      || typeof s.leave!=='boolean' || !Array.isArray(s.pending) || !Array.isArray(s.open)
      || s.open.length>rules.maxOpen || new Set(s.open.map(i=>i.id)).size!==s.open.length
      || !Array.isArray(s.equipment) || new Set(s.equipment).size!==s.equipment.length
      || s.equipment.some(n=>!Number.isInteger(n)||!prices[n])) return
    for(const i of s.open) {
      const a=save.cases[i.id]
      if(!rooms.includes(i.room)||!rooms.includes(i.target)|| !Object.hasOwn(rules.price,i.level)
        || ![0,1].includes(a.variant)||!catalog.some(b=>b.id===a.brief)) return
    }
    if(!Array.isArray(s.ledger)||s.ledger[0]?.kind!=='connection'||s.ledger[0].amount!==rules.connection) return
    let sum=0
    for(const item of s.ledger) {
      if(!Number.isFinite(item.amount)||!Number.isSafeInteger(item.day)||typeof item.kind!=='string') return
      sum+=item.amount
      if(sum<0) return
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
  const oldBalance=balance(s), oldHelp=s.helped, oldCount=s.serial, oldDay=s.day
  const previous=new Map(s.open.map(i=>[i.id,i.level]))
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
  const grew=s.open.filter(i=>previous.has(i.id)&&previous.get(i.id)!==i.level)
  const added=balance(s)-oldBalance
  return [
    s.day>oldDay?(s.day-oldDay)+(s.day-oldDay===1?' day later.':' days later.'):'',
    added>0?'Workout delivery. +'+added+' credits.':'',
    s.helped>oldHelp?'The crew cleared '+(s.helped-oldHelp)+'.':'',
    s.serial>oldCount?(s.serial-oldCount)+(s.serial-oldCount===1?' new report.':' new reports.'):'',
    ...grew.map(i=>i.room+' is now '+i.level+'.'),
    added>0||s.day>oldDay?s.open.filter(i=>cost(i)<=balance(s)).length+' affordable.':'',
  ].filter(Boolean).join(' ')
}

const token=/^[A-Za-z0-9_-]{43}$/
export function validImport(value:unknown):value is Import {
  const data=value as Import
  return typeof data?.scope==='string'&&token.test(data.scope)&&Array.isArray(data.lifts)&&
    data.lifts.every(w=>w&&typeof w.key==='string'&&token.test(w.key)&&
      Number.isSafeInteger(w.at)&&w.at>=0&&w.at<8640000000000000&&Number.isFinite(w.volume)&&w.volume>=0)
}
