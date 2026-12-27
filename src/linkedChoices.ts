import {useRef,useState} from 'react'
import type {Vehicle} from './game/engine.ts'

export type Choice='wait'|'detour'
type Decision={vehicle:Vehicle,km:number,choice:Choice,replayAt?:number,previous:{choice:Choice,detourAt?:number}|null}
type Outcome={kind:'saved',detourAt:number|null}|{kind:'changed'|'stale'|'failed'}
type Feedback=Choice|{failed:Choice}

async function write(decision:Decision,headers:HeadersInit,controller:AbortController):Promise<Outcome>{
  const timeout=window.setTimeout(()=>controller.abort(),15000)
  try{
    const response=await fetch('/api/choice',{method:'POST',headers,body:JSON.stringify(decision),
      redirect:'error',signal:controller.signal})
    if(response.status===401||response.status===409)return {kind:'changed'}
    if(response.status===412)return {kind:'stale'}
    if(!response.ok)return {kind:'failed'}
    const data=await response.json()
    if(data.ok!==true)return {kind:'failed'}
    // An older server returns just {ok:true}. The following account read
    // then supplies the exact date of a detour taken outside replay.
    const at=data.detourAt===undefined
      ? decision.choice==='wait'?null:decision.replayAt??Date.now()
      : data.detourAt
    if(decision.choice==='wait'?at!==null:!Number.isSafeInteger(at)||at<0)return {kind:'failed'}
    return {kind:'saved',detourAt:at}
  }catch{
    return {kind:'failed'}
  }finally{
    window.clearTimeout(timeout)
  }
}

const key=(vehicle:Vehicle,km:number)=>vehicle+'-'+km
export function useLinkedChoices(){
  // The ref handles two activations in the same render. Keep unrelated
  // vehicles independent, including when switching into a historical trip.
  const active=useRef(new Map<string,AbortController>())
  const [feedback,setFeedback]=useState<Record<string,Feedback|undefined>>({})
  function clear(){
    for(const controller of active.current.values())controller.abort()
    active.current.clear()
    setFeedback({})
  }
  function status(vehicle:Vehicle,km:number,confirmed?:Choice){
    const state=feedback[key(vehicle,km)]
    if(typeof state!=='object')return state
    // A response can be lost after a successful database write. The next
    // account read may already confirm the requested decision.
    return state.failed===confirmed?undefined:'failed'
  }
  async function save(decision:Decision,headers:HeadersInit){
    const id=key(decision.vehicle,decision.km)
    if(active.current.has(id))return
    const controller=new AbortController()
    active.current.set(id,controller)
    setFeedback(old=>({...old,[id]:decision.choice}))
    const outcome=await write(decision,headers,controller)
    if(active.current.get(id)!==controller)return
    active.current.delete(id)
    setFeedback(old=>({...old,[id]:outcome.kind==='failed'?{failed:decision.choice}:undefined}))
    return outcome
  }
  return {clear,status,save}
}
