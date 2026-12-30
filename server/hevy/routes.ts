import { createHmac, randomBytes } from 'node:crypto'
import { Hono, type Context, type Handler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { HevyStore, type PreviousChoice } from './store.ts'
import { createProvider, signed, type Settings } from './provider.ts'
import type { Client } from '@libsql/client'
import { masses, obstacles, type Vehicle } from '../../src/game/engine.ts'

const authCookie='__Host-journey'
const stateCookie='__Host-hevy-state'
const cookie={httpOnly:true,secure:true,sameSite:'Lax',path:'/'} as const
const sessionTime=30*86400
export const callbackPath='/callback'

function privateResponse(c:Context) {
  c.header('Cache-Control','private, no-store')
  c.header('Referrer-Policy','no-referrer')
}

export function accountRoutes(client:Client,config:Settings|null,send:typeof fetch=fetch){
  const api=new Hono<{Variables:{user:string,session:string}}>()
  api.onError((_e,c)=>c.json({error:'The service could not complete your request.'},503))
  api.use('*',async(c,next)=>{
    privateResponse(c)
    await next()
  })
  if(!config){
    api.get('/account',c=>c.json({enabled:false,connected:false}))
    return {api,callback:null,processJob:null}
  }
  const store=new HevyStore(client,config.key)
  const hevy=createProvider(config,store,send)
  // An open tab must not apply its previous user's actions after a different
  // sign-in changes this browser's cookie. No account identifier leaves here.
  const viewKey=(session:string)=>createHmac('sha256',config.key).update('view/'+session).digest('base64url')
  api.use('*',bodyLimit({maxSize:16384}))
  api.get('/hevy/connect',c=>{
    const state=randomBytes(32).toString('hex')
    setCookie(c,stateCookie,state,{...cookie,maxAge:600})
    const query=new URLSearchParams({client_id:config.clientId,redirect_uri:config.origin+callbackPath,state})
    return c.redirect('https://hevy.com/oauth/authorize?'+query)
  })
  const callback:Handler=async c=>{
    privateResponse(c)
    const state=getCookie(c,stateCookie)
    deleteCookie(c,stateCookie,cookie)
    const code=c.req.query('code')
    if(!state || state!==c.req.query('state') || !code || c.req.query('error')) return c.redirect('/?connection=cancelled')
    try {
      const user=await hevy.link(code)
      const session=await store.createSession(user,Date.now()+sessionTime*1000)
      const previous=getCookie(c,authCookie)
      if(previous) await store.logout(previous)
      setCookie(c,authCookie,session,{...cookie,maxAge:sessionTime})
      return c.redirect('/?connection=connected')
    } catch {return c.redirect('/?connection=failed')}
  }
  // Finish sign-ins started by the previous build without forwarding the code.
  api.get('/hevy/callback',callback)
  api.post('/hevy/webhook',async c=>{
    const raw=new Uint8Array(await c.req.arrayBuffer())
    if(!signed(raw,c.req.header('Hevy-Signature')??'',config.secret)) return c.body(null,401)
    let event
    try {event=JSON.parse(new TextDecoder().decode(raw))}
    catch {return c.body(null,400)}
    if(event?.type!=='workout.created'||typeof event.userId!=='string'||!event.userId||
      typeof event.workoutId!=='string'||!event.workoutId) return c.body(null,400)
    await store.enqueue(event.userId,'created:'+event.workoutId,event.workoutId)
    return c.body(null,200)
  })
  api.use('*',async(c,next)=>{
    if(c.req.method!=='GET' && (c.req.header('Origin')!==config.origin || c.req.header('X-Journey')!=='1'))
      return c.body(null,403)
    const session=getCookie(c,authCookie)
    const user=session && await store.session(session)
    if(!user || !session) return c.req.path.endsWith('/account') && c.req.method==='GET'
      ? c.json({enabled:true,connected:false}) : c.body(null,401)
    if(c.req.method!=='GET' && c.req.header('X-Journey-View')!==viewKey(session)) return c.body(null,409)
    c.set('user',user)
    c.set('session',session)
    await next()
  })
  // Only the opt-in Night watch needs deduplication across sign-ins. Keep
  // stable game keys out of Journey and use the local import, never Hevy.
  api.get('/soc/workouts',async c=>{
    if(c.req.header('X-Journey-View')!==viewKey(c.get('session'))) return c.body(null,409)
    const user=c.get('user')
    const key=(purpose:string)=>createHmac('sha256',config.key)
      .update('night-watch/v1/'+user+'/'+purpose).digest('base64url')
    const history=await store.workouts(user)
    return c.json({scope:key('save'), lifts:history.map(w=>({
      key:key('workout/'+w.id),at:w.at,volume:w.legs+w.other,
    }))})
  })
  api.get('/account',async c=>{
    const user=c.get('user')
    const view=viewKey(c.get('session'))
    const matchingView=c.req.header('X-Journey-Poll')===view
    const revision=c.req.header('X-Journey-Workout-Revision')
    const syncedAt=c.req.header('X-Journey-Synced-At')
    const known=matchingView&&revision!==undefined&&syncedAt!==undefined?{revision,syncedAt}:undefined

    // Older tabs understand progress-only replies during an import, but
    // always need workouts when the queue empties. Keep that wire format.
    const legacy=matchingView&&revision===undefined?await store.syncState(user):null
    const progressOnly=legacy?.syncing&&syncedAt===String(legacy.lastSyncedAt??0)
    // Match a workout across corrections, even if its time changes. Provider
    // IDs stay on the server and a new sign-in gets unrelated matching keys.
    const recapKey=(id:string)=>createHmac('sha256',config.key).update('recap/'+view+'/'+id).digest('base64url')
    const snapshot=progressOnly?{sync:legacy,syncOnly:true}:await store.accountSnapshot(user,known,recapKey)
    if(!snapshot)return c.json({enabled:true,connected:false})
    const {sync:state,...trip}=snapshot
    const sync={...state,progress:hevy.progress.get(user)}
    const resumeAt=hevy.workerResumeAt()
    if(sync.syncing && !sync.progress && resumeAt && resumeAt>(sync.retryAt??0)){
      sync.retryAt=resumeAt
      sync.retryReason='limited'
      sync.error='Sync interrupted. Retrying automatically.'
    }
    return c.json({enabled:true,connected:true,view,...trip,...sync})
  })
  api.post('/vehicle',async c=>{
    const input=await c.req.json<{vehicle:Vehicle}>().catch(()=>null)
    if(!input || typeof input.vehicle!=='string'||!Object.hasOwn(masses,input.vehicle)) return c.body(null,400)
    await store.setVehicle(c.get('user'),input.vehicle)
    return c.json({ok:true})
  })
  api.post('/choice',async c=>{
    const input=await c.req.json<{vehicle:Vehicle,km:number,choice:"wait"|"detour",replayAt?:number,previous?:PreviousChoice}>().catch(()=>null)
    const now=Date.now()
    if(!input || typeof input.vehicle!=='string'|| !Object.hasOwn(masses,input.vehicle) ||
      !obstacles.some(o=>o.km===input.km) || !['wait','detour'].includes(input.choice)) return c.body(null,400)
    if(input.replayAt!==undefined && (!Number.isSafeInteger(input.replayAt) || input.replayAt<0 || input.replayAt>now)) return c.body(null,400)
    const raw=c.req.header('X-Journey-Workout-Revision')
    // A tab loaded before revision-aware saves may omit this header.
    const revision=raw===undefined?undefined:Number(raw)
    if(revision!==undefined && (!Number.isSafeInteger(revision)||revision<0||String(revision)!==raw))return c.body(null,400)
    const {previous}=input
    if(previous!==undefined && previous!==null){
      if(typeof previous!=='object' || !['wait','detour'].includes(previous.choice))return c.body(null,400)
      if(previous.detourAt!==undefined && (previous.choice!=='detour' || !Number.isSafeInteger(previous.detourAt) || previous.detourAt<0))
        return c.body(null,400)
    }
    const saved=await store.saveChoice(c.get('user'),input.vehicle,input.km,input.choice,now,input.replayAt,{revision,previous})
    if(!saved) return c.body(null,412)
    return c.json({ok:true,detourAt:saved.detourAt})
  })
  api.post('/sync',async c=>{
    await store.enqueueSync(c.get('user'))
    return c.json({ok:true})
  })
  api.post('/logout',async c=>{
    await store.logout(c.get('session'))
    deleteCookie(c,authCookie,cookie)
    return c.json({ok:true})
  })
  api.post('/disconnect',async c=>{
    await store.disconnect(c.get('user'))
    deleteCookie(c,authCookie,cookie)
    return c.json({ok:true})
  })
  async function reconcile(){
    const accounts=await client.execute('SELECT id FROM accounts')
    for(const row of accounts.rows) await store.enqueueSync(String(row.id))
  }
  return {api,callback,processJob:hevy.processJob,reconcile}
}
