import {awards,position} from '../../src/soc/watch/career.ts'
import {advance, balance, buy, cost, respond, startWatch, type Lift} from '../../src/soc/watch/engine.ts'
import {career, gear, prices, rules} from '../../src/soc/watch/rules.ts'

const players=500, days=52*7
const profiles = [1,2,3,6,'return'] as const
type Profile = typeof profiles[number]

function median(xs:number[]) {
  const sorted=xs.toSorted((a,b)=>a-b)
  const mid=sorted.length/2
  return (sorted[mid-1]+sorted[mid])/2
}

function simulate(profile:Profile,seed:number) {
  const s=startWatch(0,seed)
  let rng=seed+1
  function roll() {
    rng=(Math.imul(22695477,rng)+1)>>>0
    return rng/2**32
  }
  const frequency=profile==='return'?3:profile
  const history:Lift[]=[]
  const health:number[]=[]
  let kitWeek=Infinity, halfway=0, recovered=false, attempts=0
  for(let day=0;day<days;day++) {
    const away=profile==='return'&&day>=90&&day<180
    const phase=profile==='return'&&day>=180?day-180:day
    if(!away && Math.floor(phase%7*frequency/7)!==Math.floor((phase%7-1)*frequency/7)) {
      history.push({key:String(day),day,volume:80+Math.round(40*roll())})
      while(history[0].day<day-rules.history) history.shift()
      advance(s,day,history)
    } else advance(s,day)
    if(!away) {
      // One visit each day. Prioritise critical incidents, retry while affordable,
      // then save a repair reserve before buying the cheapest missing item.
      while(s.open.length) {
        const available=balance(s)
        const next=s.open.filter(i=>cost(i)<=available).sort((a,b)=>
          Number(b.level==='Major')-Number(a.level==='Major')||cost(b)-cost(a))[0]
        if(!next) break
        const n=roll()
        if(!respond(s,next.id,n<0.5?'best':n<0.7?'acceptable':'wrong')) throw Error('Response rejected')
        attempts++
      }
      while(s.equipment.length<prices.length && balance(s)>=prices[s.equipment.length]+140) {
        if(!buy(s,s.equipment.length)) throw Error('Purchase rejected')
        if(s.equipment.length===prices.length) kitWeek=Math.ceil((day+1)/7)
      }
    }
    if(day===26*7-1) halfway=s.equipment.length
    if(day>=180&&day<201&&s.health>=80) recovered=true
    health.push(s.health)
  }
  const free=s.ledger.reduce((sum,t)=>sum+Math.max(0,t.amount),0)
  return {health,kitWeek,halfway,recovered,free,attempts,rank:position(s).rank,
    earned:awards(s).filter(a=>a.earned).map(a=>a.name)}
}

function run(profile:Profile) {
  const group=Array.from({length:players},(_,i)=>simulate(profile,Math.imul(i+1,2654435761)>>>0))
  const daily=Array.from({length:days},(_,day)=>median(group.map(p=>p.health[day])))
  const minimumPeak=Math.min(...daily.slice(27).map((_,i)=>Math.max(...daily.slice(i,i+28))))
  const sum=(get:(p:typeof group[number])=>number)=>group.reduce((n,p)=>n+get(p),0)
  const average=sum(p=>p.health.reduce((a,b)=>a+b,0))/(players*days)
  return {
    profile, average, median:median(group.map(p=>median(p.health))),
    minimumPeak, items26:median(group.map(p=>p.halfway)), allWeek:median(group.map(p=>p.kitWeek)),
    free:sum(p=>p.free)/players, recovered:sum(p=>Number(p.recovered))/players,
    attempts:sum(p=>p.attempts), ranks:Math.max(...group.map(p=>p.rank))+1,
    awards:new Set(group.flatMap(p=>p.earned)).size,
  }
}

console.log(players,'players/profile ×',days,'days. Best 50%, acceptable 20%, wrong 30% per attempt.')
const results=profiles.map(run)
console.table(results)
const [one,two,three,six,back]=results
const checks=[
  ['Progression reachable',gear.length===12&&prices.length===gear.length&&career.ranks.length===8&&
    results.some(group=>group.ranks===8)&&results.some(group=>group.awards===20)],
  ['1/week health',one.median>=30&&one.minimumPeak>=50],
  ['2/week health and equipment',two.average>80&&two.items26>=3],
  ['3/week purchase window',three.allWeek>=25&&three.allWeek<=35],
  ['6/week rewards',six.free<=2.5*three.free],
  ['90-day return',back.recovered>=0.95],
] as const
for(const [label,pass] of checks) {
  console.log(label,pass?'PASS':'FAIL')
  if(!pass) process.exitCode=1
}
