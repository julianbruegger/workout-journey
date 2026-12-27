import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes,createHmac } from 'node:crypto'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { Hono } from 'hono'

import { accountRoutes, callbackPath } from './routes.ts'
import { HevyStore } from './store.ts'

test('registered root callback handles failed consent privately and stays disabled in the demo',async t=>{
  const db=createClient({url:'file::memory:'})
  t.after(()=>db.close())
  assert.equal(accountRoutes(db,null).callback,null)
  const origin='https://journey.invalid'
  const {api,callback}=accountRoutes(db,{origin,clientId:'demo',secret:'synthetic',key:randomBytes(32)})
  const app=new Hono().get(callbackPath,callback!).route('/api',api)
  const connect=await app.request('/api/hevy/connect')
  const target=new URL(connect.headers.get('location')!)
  assert.equal(target.searchParams.get('redirect_uri'),origin+'/callback')
  const response=await app.request('/callback?error=access_denied')
  assert.equal(response.headers.get('location'),'/?connection=cancelled')
  assert.equal(response.headers.get('cache-control'),'private, no-store')
  assert.equal(response.headers.get('referrer-policy'),'no-referrer')
})

test('synthetic account links, imports, reconciles, saves and disconnects',async t=>{
  const db={client:createClient({url:'file::memory:'})}
  t.after(()=>db.client.close())
  await migrate(drizzle(db.client),{migrationsFolder:'server/migrations'})
  await db.client.execute('PRAGMA foreign_keys = ON')
  const config={origin:'https://journey.invalid',clientId:'demo',secret:'synthetic',key:randomBytes(32)}
  let rev=0,requests=0,limited=false
  const stub:typeof fetch=async(input,init)=>{
    requests++
    const url=new URL(String(input))
    if(url.pathname==='/api/token'){
      assert.equal((init?.body as URLSearchParams).get('client_id'),'demo')
      return Response.json({user_id:'first',username:'private-fixture',profile_pic:'https://example.invalid/photo',
        access_token:'access',refresh_token:'refresh',expires_in:3600})
    }
    assert.equal(new Headers(init?.headers).get('Authorization'),'Bearer access')
    if(url.pathname==='/v1/exercise_templates') return Response.json({page_count:1,exercise_templates:[
      {id:'press',primary_muscle_group:'chest',type:'weight_reps'}]})
    if(url.pathname==='/v1/workouts/events')return Response.json({page:1,page_count:0,events:[]})
    if(url.pathname==='/v1/workouts/count') return limited
      ? new Response(null,{status:429}) : Response.json({workout_count:rev?1:2})
    assert.equal(url.pathname,'/v1/workouts')
    const page=Number(url.searchParams.get('page'))
    const workouts=[{id:'w'+page,end_time:'2026-01-0'+page+'T12:00:00Z',exercises:[
      {exercise_template_id:'press',sets:[{type:'normal',weight_kg:rev?25:50,reps:10}]}]}]
    return Response.json({workouts,page,page_count:rev?1:2})
  }
  const {api,processJob}=accountRoutes(db.client,config,stub)
  const connect=await api.request('/hevy/connect')
  const state=new URL(connect.headers.get('location')!).searchParams.get('state')
  assert.ok(state)
  const cookie=connect.headers.get('set-cookie')!.split(';')[0]
  const invalid=await api.request('/hevy/callback?code=fake&state=invalid',{headers:{cookie}})
  assert.equal(invalid.headers.get('location'),'/?connection=cancelled')
  assert.equal(requests,0)
  const callback=await api.request('/hevy/callback?code=fake&state='+state,{headers:{cookie}})
  assert.equal(callback.headers.get('location'),'/?connection=connected')
  const session=callback.headers.getSetCookie().find(v=>v.startsWith('__Host-journey='))!.split(';')[0]
  const headers={cookie:session,origin:config.origin,'X-Journey':'1','X-Journey-View':'stale','Content-Type':'application/json'}
  const account=async()=> (await api.request('/account',{headers})).json() as Promise<any>
  const linking=await account()
  assert.equal(linking.syncing,true)
  const poll=async(view:string,synced=0)=> (await api.request('/account',{headers:{...headers,
    'X-Journey-Poll':view,'X-Journey-Synced-At':String(synced)}})).json() as Promise<any>
  const reuse=async(view:string,syncedAt:number,revision:number)=>{
    const response=await api.request('/account',{headers:{...headers,'X-Journey-Poll':view,
      'X-Journey-Synced-At':String(syncedAt),'X-Journey-Workout-Revision':String(revision)}})
    assert.equal(response.headers.get('cache-control'),'private, no-store')
    return response.json() as Promise<any>
  }
  const pending=await poll(linking.view)
  assert.equal(pending.syncOnly,true)
  assert.equal(pending.workouts,undefined)
  assert.deepEqual((await poll('old-view')).workouts,[])
  await processJob!()
  const imported=await poll(linking.view)
  assert.doesNotMatch(JSON.stringify(imported),/private-fixture|example\.invalid|profile_pic|username/)
  assert.equal(imported.syncOnly,undefined)
  assert.ok(imported.lastSyncedAt>0)
  assert.equal((await api.request('/disconnect',{method:'POST',headers})).status,409)
  headers['X-Journey-View']=imported.view
  assert.equal(imported.workouts.length,2)
  assert.equal(imported.workouts[0].other,500)
  assert.deepEqual(imported.workouts[0].setBreakdown,{loaded:1,setsOnly:0,warmups:0,unmapped:0,skipped:0})
  assert.equal(imported.workouts[0].id,undefined)
  assert.match(imported.workouts[0].recapKey,/^[A-Za-z0-9_-]{43}$/)
  assert.notEqual(imported.workouts[0].recapKey,imported.workouts[1].recapKey)
  const store=new HevyStore(db.client,config.key)
  const otherSession=await store.createSession((await store.userId('first'))!,Date.now()+60000)
  const another=await (await api.request('/account',{headers:{cookie:'__Host-journey='+otherSession}})).json()
  assert.notEqual(another.workouts[0].recapKey,imported.workouts[0].recapKey)
  assert.equal(imported.syncing,false)
  assert.equal(imported.vehicle,'rail-bike')
  assert.equal(imported.workoutRevision,1)
  const check=()=>reuse(imported.view,imported.lastSyncedAt,imported.workoutRevision)
  const idle=await check()
  assert.equal(idle.workoutsUnchanged,true)
  assert.equal(idle.workouts,undefined)
  assert.equal(idle.syncing,false)
  assert.equal(idle.count,undefined)
  assert.deepEqual(idle.choices,imported.choices)
  assert.deepEqual((await poll(imported.view,imported.lastSyncedAt)).workouts,imported.workouts)
  assert.equal((await reuse('stale',imported.lastSyncedAt,1)).count,2)
  assert.equal((await reuse(imported.view,0,1)).count,2)
  assert.equal((await reuse(imported.view,imported.lastSyncedAt,0)).count,2)
  assert.equal((await api.request('/vehicle',{method:'POST',headers,body:JSON.stringify({vehicle:'tram'})})).status,200)
  assert.equal((await account()).vehicle,'tram')
  assert.equal((await api.request('/disconnect',{method:'POST',headers:{cookie:session}})).status,403)
  const wait=()=>api.request('/choice',{method:'POST',headers,body:JSON.stringify({vehicle:'handcar',km:65,choice:'wait'})})
  const waiting=await wait()
  assert.equal(waiting.status,200)
  assert.deepEqual(await waiting.json(),{ok:true,detourAt:null})
  assert.equal((await account()).choices.handcar[65],'wait')
  const detour=(replayAt?:number)=>api.request('/choice',{method:'POST',headers,body:JSON.stringify({vehicle:'handcar',km:65,choice:'detour',replayAt})})
  for(const invalid of [-1,1.5,Date.now()+60000]) assert.equal((await detour(invalid)).status,400)
  for(const replayAt of [0,123]){
    const response=await detour(replayAt)
    assert.equal(response.status,200)
    assert.deepEqual(await response.json(),{ok:true,detourAt:replayAt})
    assert.equal((await account()).detourTimes.handcar[65],replayAt)
  }
  const changedPreferences=await check()
  assert.equal(changedPreferences.workoutsUnchanged,true)
  assert.equal(changedPreferences.vehicle,'tram')
  assert.equal(changedPreferences.choices.handcar[65],'detour')
  assert.equal(changedPreferences.detourTimes.handcar[65],123)
  const before=Date.now()
  const live=await detour()
  assert.equal(live.status,200)
  const detourAt=(await account()).detourTimes.handcar[65]
  assert.ok(detourAt>=before)
  assert.deepEqual(await live.json(),{ok:true,detourAt})
  await db.client.execute("UPDATE choices SET decided_at=? WHERE vehicle='handcar' AND km=65",[Date.now()+60_000])
  const staleChoice=await wait()
  assert.equal(staleChoice.status,412)
  assert.equal(await staleChoice.text(),'')
  assert.equal((await account()).detourTimes.handcar[65],detourAt)
  const body=JSON.stringify({type:'workout.created',userId:'first',workoutId:'w1'})
  const signature='sha256='+createHmac('sha256',config.secret).update(body).digest('hex')
  const webhook=(payload:string,sig=signature)=>api.request('/hevy/webhook',{method:'POST',body:payload,headers:{'Hevy-Signature':sig}})
  assert.equal((await webhook(body+' ')).status,401)
  assert.equal((await webhook(body)).status,200)
  assert.equal((await webhook(body)).status,200)
  rev++
  const second=JSON.stringify({type:'workout.created',userId:'first',workoutId:'other'})
  assert.equal((await webhook(second,'sha256='+createHmac('sha256',config.secret).update(second).digest('hex'))).status,200)
  assert.equal((await api.request('/sync',{method:'POST',headers})).status,200)
  const stale=await poll(imported.view)
  assert.equal(stale.syncOnly,undefined)
  assert.equal(stale.workouts.length,2)
  assert.equal(stale.syncing,true)
  assert.equal((await poll(imported.view,stale.lastSyncedAt)).syncOnly,true)
  const queuedSnapshot=await check()
  assert.equal(queuedSnapshot.syncing,true)
  assert.equal(queuedSnapshot.workoutsUnchanged,true)
  const beforeBurst=requests
  await processJob!()
  assert.equal(requests-beforeBurst,5)
  assert.equal((await account()).workouts[0].other,250)
  const newer=await check()
  assert.equal(newer.workoutRevision,2)
  assert.equal(newer.workouts[0].other,250)
  assert.equal(newer.workouts[0].recapKey,imported.workouts[0].recapKey)
  const decide=(revision:string)=>api.request('/choice',{method:'POST',
    headers:{...headers,'X-Journey-Workout-Revision':revision},
    body:JSON.stringify({vehicle:'rail-bike',km:65,choice:'detour',replayAt:0})})
  for(const invalid of ['-1','3.5','01','','1e2','9007199254740992'])assert.equal((await decide(invalid)).status,400)
  for(const previous of [false,'wait',{},[],{choice:'bogus'},{choice:'wait',detourAt:0},{choice:'detour',detourAt:-1}]){
    const invalid=await api.request('/choice',{method:'POST',headers,
      body:JSON.stringify({vehicle:'rail-bike',km:65,choice:'detour',previous})})
    assert.equal(invalid.status,400)
  }
  const outdated=await decide('1')
  assert.equal(outdated.status,412)
  assert.equal(await outdated.text(),'')
  assert.equal((await account()).choices['rail-bike'][65],undefined)
  assert.deepEqual(await (await decide('2')).json(),{ok:true,detourAt:0})
  assert.equal((await account()).count,1)
  assert.equal((await account()).syncing,false)
  assert.equal((await api.request('/sync',{method:'POST',headers})).status,200)
  limited=true
  await processJob!()
  const delayed=await account()
  assert.equal(delayed.retryReason,'limited')
  assert.ok(delayed.retryAt>Date.now())
  assert.equal(delayed.workouts.length,1)
  // Even a freshly queued request must observe the process-wide pause.
  assert.equal((await api.request('/sync',{method:'POST',headers})).status,200)
  const queued=await poll(delayed.view,delayed.lastSyncedAt)
  assert.equal(queued.syncOnly,true)
  assert.equal(queued.retryReason,'limited')
  assert.equal(queued.retryAt,delayed.retryAt)
  const beforePause=requests
  await processJob!()
  assert.equal(requests,beforePause)
  assert.equal((await api.request('/disconnect',{method:'POST',headers})).status,200)
  await processJob!()
  assert.equal((await account()).connected,false)
  assert.equal((await webhook(body)).status,200)
  for(const name of ['accounts','jobs','workouts','sessions','choices']){
    assert.equal((await db.client.execute('SELECT COUNT(*) AS n FROM '+name)).rows[0].n,0)
  }
})


test('large import resumes after the request window without publishing a partial trip',async t=>{
  const client=createClient({url:'file::memory:'})
  t.after(()=>client.close())
  await migrate(drizzle(client),{migrationsFolder:'server/migrations'})
  await client.execute('PRAGMA foreign_keys = ON')
  const {createProvider}=await import('./provider.ts')
  const config={origin:'https://journey.invalid',clientId:'demo',secret:'synthetic',key:randomBytes(32)}
  const store=new HevyStore(client,config.key)
  const id=await store.link('fixture',{accessToken:'example',refreshToken:'sample',expiresAt:Date.now()+3600000})
  await store.enqueueSync(id)
  const calls:number[]=[]
  const stub:typeof fetch=async input=>{
    const url=new URL(String(input))
    if(url.pathname==='/api/token') return Response.json({user_id:'another',access_token:'access',refresh_token:'refresh',expires_in:3600})
    if(url.pathname.includes('exercise_templates')) return Response.json({exercise_templates:[],page_count:1})
    if(url.pathname==='/v1/workouts/events')return Response.json({page:1,page_count:0,events:[]})
    if(url.pathname==='/v1/workouts/count') return Response.json({workout_count:952})
    const page=Number(url.searchParams.get('page'))
    calls.push(page)
    return Response.json({page,page_count:952,workouts:[{id:'workout'+page,exercises:[],end_time:'2026-01-01T00:00:00Z'}]})
  }
  const provider=createProvider(config,store,stub)
  await provider.processJob()
  assert.equal(calls.length,938)
  assert.equal((await store.workouts(id)).length,0)
  assert.equal((await client.execute('SELECT COUNT(*) n FROM import_pages')).rows[0].n,938)
  assert.equal((await store.syncState(id)).retryReason,'limited')
  assert.equal((await store.syncState(id)).retryAt,provider.workerResumeAt())
  const other=await provider.link('synthetic')
  await provider.processJob()
  assert.equal((await store.syncState(other)).error,undefined)
  assert.equal(calls.length,938)
  await store.disconnect(other)
  await client.execute('UPDATE jobs SET due=0')
  calls.length=0
  await createProvider(config,new HevyStore(client,config.key),stub).processJob()
  assert.deepEqual(calls,[1,...Array.from({length:14},(_,i)=>939+i),1])
  assert.equal((await store.workouts(id)).length,952)
  assert.equal((await client.execute('SELECT COUNT(*) n FROM import_pages')).rows[0].n,0)
})
