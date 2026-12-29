import {career,gear,rooms,type Room} from './rules.ts'
import type {Watch} from './engine.ts'

export function benefit(s:Watch,effect:typeof gear[number]['effect']) {
  return s.equipment.reduce((total,n)=>total+(gear[n].effect===effect?gear[n].gain:0),0)
}

export function effectText({effect,gain}:typeof gear[number]) {
  const add='+'+gain+' health '
  switch(effect) {
    case 'clean': return add+'on a day ending with no open reports.'
    case 'support': return add+'per report closed by the weekly crew.'
    case 'points': return '+'+gain+' rank point for each future best decision.'
    case 'return': return add+'on your first workout after a 14-day break.'
    case 'urgent': return add+'for each best response at High or Major.'
    case 'best': return add+'for every best response.'
    default: return add+'for each best response in '+effect+'.'
  }
}

export function position(s:Watch) {
  const bonus=benefit(s,'points')
  const printer=bonus?s.ledger.findLastIndex(t=>t.kind==='equipment'&&gear[t.ref!]?.effect==='points'):-1
  const extra=printer>=0?s.ledger.slice(printer+1).filter(t=>t.kind==='best').length*bonus:0
  const points=s.fixes*career.fix+s.best*career.best+extra
  const rank=career.ranks.findLastIndex(([threshold])=>points>=threshold)
  return {points,rank,title:career.ranks[rank][1],next:career.ranks[rank+1]}
}

const distinctions=['Postmaster','Key keeper','Field engineer','Signal finder','Archivist','Sky watch']
export function awards(s:Watch) {
  const mastered=new Set<Room>()
  const failed=new Set<number>()
  let retry=false
  for(const item of s.ledger) {
    if(item.kind==='wrong'&&item.ref!==undefined) failed.add(item.ref)
    if(item.kind==='best'&&item.room) {
      mastered.add(item.room)
      if(item.ref!==undefined&&failed.has(item.ref)) retry=true
    }
  }
  const badge=(name:string,detail:string,earned:boolean)=>({name,detail,earned})
  return [
    badge('Ink still wet','Resolve your first incident.',s.fixes>=1),
    badge('Full notebook','Resolve 10 incidents.',s.fixes>=10),
    badge('Old hand','Resolve 50 incidents.',s.fixes>=50),
    ...rooms.map((room,n)=>badge(distinctions[n],'Pick the best response in '+room+'.',mastered.has(room))),
    badge('Master key','Pick a best response in all six rooms.',mastered.size===rooms.length),
    badge('Close reading','Make 5 best decisions.',s.best>=5),
    badge('Second opinion','Make 20 best decisions.',s.best>=20),
    badge('Fresh eyes','Find the best response after a mistake on the same incident.',retry),
    badge('Storm passed','Resolve a major incident.',s.majors>=1),
    badge('Storm veteran','Resolve 3 major incidents.',s.majors>=3),
    badge('First delivery','Install a piece of equipment.',s.equipment.length>=1),
    badge('Making room','Install 6 pieces of equipment.',s.equipment.length>=6),
    badge('Full shelf','Install every item.',s.equipment.length===gear.length),
    badge('Welcome back','Return with a workout after 14 days away.',s.comebacks>0),
    badge('Lights back on','Reach 80 health after a comeback.',!!s.restored),
  ]
}
