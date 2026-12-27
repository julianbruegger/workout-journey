import {simulate} from './engine.ts'
import {tour} from './timeline.ts'
import {freightRound} from './race.ts'

// The three questions always start from the same fictional workout. No
// account state or personal race source enters the challenge or its link.
const opening=tour.slice(0,1)
export const platform=simulate(opening,{})
const hill=platform.blocked!
const bypass=simulate(opening,{[hill.km]:'detour'})
const climb=simulate(tour.slice(0,2),{[hill.km]:'wait'})

export const routeQuestions=[
  {
    title:'Take the detour',
    prompt:'The bike stops at '+hill.name+' with '+platform.bankedKm+' km saved. You take the '+hill.detour+' km detour. How much of it is left?',
    options:[platform.bankedKm,bypass.detourKm,hill.detour].map(n=>n+' km'),
    correct:1,
    explanation:'The bike spends all '+platform.bankedKm+' saved kilometres on the bypass. The route marker still reads km '+platform.km+'.',
    trip:bypass,
  },{
    title:'What if you wait?',
    prompt:'Back at km '+platform.km+' with '+platform.bankedKm+' km saved. You wait. Leg day pays for the climb but adds no rolling power. Where do you stop?',
    options:[platform.km,platform.km+hill.detour,climb.km].map(n=>'km '+n),
    correct:2,
    explanation:'Leg day pays for the '+hill.climb+' m climb. The '+platform.bankedKm+' km you saved finally take you over the hill.',
    trip:climb,
  },
]

export type Score=0|1|2|3

export function challengeResult(guesses:readonly [number,number,number],target?:Score){
  const questions=[freightRound(opening[0].other),...routeQuestions]
  const hits=questions.map((question,i)=>question.correct===guesses[i])
  const score=hits.filter(Boolean).length as Score
  const rank=['Station cat','Bell ringer','Conductor','Stationmaster'][score]
  const verdict=target===undefined?rank:score===target?'It’s a tie!':score>target?'You win!':'Your friend wins!'
  return {score,hits,rank,verdict}
}

// No names, date, answer sheet or arbitrary query parameters.
export function scoreTarget(hash:string):Score|undefined{
  if(/^#score=[0-3]$/.test(hash))return Number(hash.at(-1)) as Score
}

export function lunchInvite(origin:string){
  return {title:'Beat Berta · Narvik or Bust',text:'A 400-tonne train against a hungry cow. Who gets lunch first?',
    url:new URL('/berta',origin).href}
}

export function challengeInvite(origin:string,score?:Score){
  const url=new URL('/freight',origin)
  if(score!==undefined)url.hash='score='+score
  const text=score===undefined?'You lifted 42 tonnes. How far will a 400-tonne train roll?'
    :'I scored '+score+'/3 on the Alpine railway. '+(score===3?'Can you match it?':'Can you beat it?')
  return {title:'Race the freight train · Narvik or Bust',text,url:url.href}
}
