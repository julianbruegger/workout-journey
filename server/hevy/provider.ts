import { readFileSync } from 'node:fs'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { normalizeWorkout, type ExerciseTemplate } from './normalize.ts'
import { Revoked, type HevyStore, type Tokens } from './store.ts'

export type Settings = { origin:string, clientId:string, secret:string, key:Buffer }

export function readSettings(): Settings | null {
  if (process.env.HEVY_ENABLED !== 'true') return null
  const origin = process.env.APP_URL ?? ''
  const clientId = process.env.HEVY_CLIENT_ID
  if (!clientId || new URL(origin).protocol !== 'https:' || new URL(origin).origin !== origin)
    throw Error('Set HEVY_CLIENT_ID and an HTTPS APP_URL without a path')
  const secret=readFileSync('/run/secrets/hevy_client','utf8').trim()
  const key=Buffer.from(readFileSync('/run/secrets/journey_key','utf8').trim(),'base64')
  if (!secret || key.length!==32) throw Error('Invalid Hevy configuration')
  return {origin,clientId,secret,key}
}

export function signed(body:Uint8Array,signature:string,secret:string) {
  if (!/^sha256=[a-f0-9]{64}$/.test(signature)) return false
  const expected=createHmac('sha256',secret).update(body).digest()
  return timingSafeEqual(expected,Buffer.from(signature.slice(7),'hex'))
}

class RateLimit extends Error {}
class HistoryChanged extends Error {}
class CountMismatch extends Error {}

const windowMs=300_000
const requestBudget=950
// Keep some of the same request budget available for interactive sign-ins.
const workerBudget=requestBudget-10

// Bind a checkpoint to both its classifications and the newest edits/deletions.
function importVersion(templates: Map<string,ExerciseTemplate>, changes: unknown) {
  const rows=Array.from(templates.values(), t=>[t.id,t.primary_muscle_group,t.type])
  rows.sort(([a],[b])=>a<b?-1:a>b?1:0)
  return createHash('sha256').update('sets-events-v2:').update(JSON.stringify([rows,changes])).digest('hex')
}

function eventPage(raw:unknown,templates:Map<string,ExerciseTemplate>){
  if(!raw || typeof raw!=='object' || !('page' in raw) || raw.page!==1 ||
    !('page_count' in raw) || typeof raw.page_count!=='number' || !Number.isSafeInteger(raw.page_count) ||
    raw.page_count<0 || !('events' in raw) || !Array.isArray(raw.events) || raw.events.length>10 ||
    (raw.page_count===0 && raw.events.length) || (raw.page_count>1 && !raw.events.length))
    throw Error('Invalid workout events')
  // Event bodies may include personal notes. Keep only the revision and game inputs.
  // Equal timestamps can reorder a page without changing any workout.
  const events=raw.events.map(event=>{
    if(event?.type==='deleted' && typeof event.id==='string' && event.id.trim())
      return JSON.stringify(['deleted',event.id,revision(event.deleted_at)])
    if(event?.type!=='updated')throw Error('Invalid workout event')
    const {id,at,other,legs,sets,setBreakdown}=normalizeWorkout(event.workout,templates)
    return JSON.stringify(['updated',id,revision(event.workout.updated_at),at,other,legs,
      Object.entries(sets??{}).sort(),setBreakdown])
  })
  return [raw.page_count,events.sort()]
}

function revision(value:unknown){
  if(value===undefined || value===null)return null
  if(typeof value!=='string' || !Number.isFinite(Date.parse(value)))throw Error('Invalid workout revision')
  return value
}

export function createProvider(settings:Settings,store:HevyStore,send:typeof fetch=fetch) {
  let resumeAt=0
  let windowEnd=0
  let used=0
  function workerResumeAt(now=Date.now()){
    const until=Math.max(resumeAt,used>=workerBudget ? windowEnd : 0)
    return until>now ? until : undefined
  }
  async function request(url:string,init:RequestInit,signingIn=false) {
    const now=Date.now()
    if(now>=windowEnd){windowEnd=now+windowMs;used=0}
    if(now<resumeAt || used>=(signingIn?requestBudget:workerBudget)) throw new RateLimit()
    used++
    const response=await send(url,{...init,redirect:'error',signal:AbortSignal.timeout(15000)})
    if(response.status===429) {
      resumeAt=Date.now()+windowMs
      await response.body?.cancel()
      throw new RateLimit()
    }
    return response
  }
  async function exchange(params:Record<string,string>){
    const body=new URLSearchParams({...params,client_id:settings.clientId,client_secret:settings.secret})
    const response=await request('https://hevy.com/api/token',{method:'POST',body},params.grant_type==='authorization_code')
    if(!response.ok) {
      if(params.grant_type==='refresh_token' && response.status===400 &&
        (await response.json().catch(()=>null))?.error==='invalid_grant') throw new Revoked()
      throw Error('Token exchange failed')
    }
    const data=await response.json()
    if(typeof data?.access_token!=='string'||!data.access_token||typeof data.refresh_token!=='string'||
       !data.refresh_token||!Number.isFinite(data.expires_in)||data.expires_in<=0) throw Error('Invalid token response')
    const tokens:Tokens={accessToken:data.access_token,refreshToken:data.refresh_token,expiresAt:Date.now()+data.expires_in*1000}
    return {tokens,id:data.user_id}
  }
  async function link(code:string){
    const {tokens,id}=await exchange({grant_type:'authorization_code',code})
    if(typeof id!=='string'||!id) throw Error('Missing account')
    const user=await store.link(id,tokens)
    await store.enqueueSync(user)
    return user
  }
  async function get(user:string,path:string) {
    const refresh=async (refresh_token:string)=>(await exchange({grant_type:'refresh_token',refresh_token})).tokens
    const read=(tokens:Tokens)=>request('https://api.hevyapp.com/v1/'+path,{headers:{Authorization:'Bearer '+tokens.accessToken}})
    const tokens=await store.freshTokens(user,refresh)
    let response=await read(tokens)
    if(response.status===401){
      await response.body?.cancel()
      response=await read(await store.freshTokens(user,refresh,Date.now(),tokens.accessToken))
    }
    if(!response.ok) throw Error('Could not fetch training data')
    return response.json()
  }

  const progress=new Map<string,string>()
  async function* pages(user:string,kind:'workouts'|'exercise_templates',size:number,start=1){
    for(let page=start;page<=10000;page++){
      const result=await get(user,kind+'?page='+page+'&pageSize='+size)
      if(!Number.isInteger(result?.page_count)||result.page_count<0||result.page_count>10000||
         !Array.isArray(result[kind])||result[kind].length>size||
         (result.page!==undefined && result.page!==page)||
         (result.page_count===0 && result[kind].length>0)||
         (result[kind].length===0 && (page>1 || result.page_count>1))) throw Error('Invalid page')
      progress.set(user,(kind==='workouts'?'Workouts':'Exercises')+' · page '+page+' of '+result.page_count)
      yield {items:result[kind] as unknown[],page,total:result.page_count as number}
      if(page>=result.page_count) return
    }
    throw Error('Unexpected page count')
  }

  let busy=false
  async function processJob(){
    if(busy || workerResumeAt()) return
    busy=true
    try {
      const job=await store.claim()
      if(!job) return
      const user=job.userId
      try {
        const templates=new Map<string,ExerciseTemplate>()
        let pageCount:number|undefined
        for await(const {items,total} of pages(user,'exercise_templates',100)){
          if(pageCount!==undefined && pageCount!==total) throw new HistoryChanged()
          pageCount=total
          for(const exercise of items as ExerciseTemplate[]) {
            if(typeof exercise?.id!=='string'||!exercise.id.trim()||templates.has(exercise.id)||
               typeof exercise.type!=='string'||typeof exercise.primary_muscle_group!=='string')
              throw Error('Invalid template')
            templates.set(exercise.id,exercise)
          }
        }
        const version=async()=>{
          progress.set(user,'Checking for workout changes…')
          const changes=await get(user,'workouts/events?page=1&pageSize=10')
          return importVersion(templates,eventPage(changes,templates))
        }
        const checkpointHash=await version()
        const saved=await store.checkpoints(job)
        const normalize=(items:unknown[])=>items.map(raw=>{
            const item=normalizeWorkout(raw,templates)
            if(!item.id) throw Error('Missing workout identifier')
            if(!templates.size && item.setBreakdown.unmapped) throw Error('Missing exercise catalog')
            return {...item,id:item.id}
        })
        const first=(await pages(user,'workouts',10).next()).value!
        const head=normalize(first.items)
        const resume=saved.length>0 && saved.length<=Math.max(first.total,1) &&
          saved.every((p,i)=>p.page===i+1 && p.total===first.total && p.catalogHash===checkpointHash) &&
          JSON.stringify(saved[0].records)===JSON.stringify(head)
        const restart=()=>store.checkpoint(job,1,first.total,head,checkpointHash)
        if(!resume) await restart()
        const records=resume?saved.flatMap(p=>p.records):[...head]
        const start=resume?saved.length+1:2
        if(start<=first.total) {
          for await(const {items,page,total} of pages(user,'workouts',10,start)){
            if(total!==first.total) {
              await restart()
              throw new HistoryChanged()
            }
            const normalized=normalize(items)
            await store.checkpoint(job,page,total,normalized,checkpointHash)
            records.push(...normalized)
          }
        }
        if(new Set(records.map(w=>w.id)).size!==records.length){
          await restart()
          throw new HistoryChanged()
        }
        // Removing the newest workout can shift later pages without producing duplicate IDs.
        if(first.total>1){
          const lastRead=(await pages(user,'workouts',10).next()).value!
          const freshHead=normalize(lastRead.items)
          if(lastRead.total!==first.total || JSON.stringify(freshHead)!==JSON.stringify(head)){
            await store.checkpoint(job,1,lastRead.total,freshHead,checkpointHash)
            throw new HistoryChanged()
          }
        }
        // A nonempty middle page can still be short. Check independently
        // before replacing any trip, even if the list appeared to be empty.
        progress.set(user,'Checking the workout count with Hevy…')
        const count=(await get(user,'workouts/count'))?.workout_count
        if(!Number.isSafeInteger(count) || count<0) throw Error('Invalid workout count')
        if(records.length!==count){
          await restart()
          throw new CountMismatch()
        }
        // Edits in the middle can preserve both the newest workouts and the total.
        if(await version()!==checkpointHash){
          await restart()
          throw new HistoryChanged()
        }
        if(await store.replaceWorkouts(user,records,job)) await store.finish(job)
      } catch(error){
        if(error instanceof Revoked)return
        const reason=error instanceof RateLimit?'limited':error instanceof CountMismatch?'count':
          error instanceof HistoryChanged?'changed':undefined
        const backoff=Math.min(3600000,15000*2**Math.min(8,job.attempts))
        const retryAt=error instanceof RateLimit ? (workerResumeAt()??Date.now()+windowMs) : Date.now()+backoff
        await store.retry(job,retryAt,reason)
      } finally {progress.delete(user)}
    } finally {busy=false}
  }
  return {link,processJob,progress,workerResumeAt}
}
