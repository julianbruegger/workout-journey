import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { HevyStore } from './store.ts'
import { createProvider } from './provider.ts'

const pair=(key:string)=>({accessToken:key,refreshToken:key+'-refresh',expiresAt:Date.now()+3600000})
const unauthorized=()=>new Response(null,{status:401})
const rotated=()=>Response.json({access_token:'new',refresh_token:'new-refresh',expires_in:3600})
const revoked=()=>Response.json({error:'invalid_grant'},{status:400})

async function fixture(t:TestContext){
  const client=createClient({url:'file::memory:'})
  t.after(()=>client.close())
  await migrate(drizzle(client),{migrationsFolder:'server/migrations'})
  await client.execute('PRAGMA foreign_keys = ON')
  const settings={origin:'https://journey.invalid',clientId:'demo',secret:'synthetic',key:randomBytes(32)}
  const store=new HevyStore(client,settings.key)
  const user=await store.link('demo',pair('old'))
  await store.saveWorkouts(user,[{id:'previous',at:1,legs:10,other:20}])
  await store.enqueueSync(user)
  const calls:string[]=[]
  async function run(refresh:()=>Promise<Response>|Response, rejectAll=false){
    await createProvider(settings,store,async(input,init)=>{
      if(init?.method==='POST'){
        const body=init.body as URLSearchParams
        calls.push(body.get('grant_type')+' '+body.get('refresh_token'))
        return refresh()
      }
      const path=new URL(String(input)).pathname
      const auth=new Headers(init?.headers).get('Authorization')
      calls.push(path+' '+auth)
      if(auth==='Bearer old'||rejectAll) return unauthorized()
      if(path==='/v1/workouts/events')return Response.json({page:1,page_count:0,events:[]})
      if(path==='/v1/workouts/count') return Response.json({workout_count:0})
      return Response.json({page_count:1,[path.split('/').at(-1)!]:[]})
    }).processJob()
  }
  return {user,store,calls,run}
}

test('a premature 401 rotates the pair and retries the same page before continuing',async t=>{
  const {user,store,calls,run}=await fixture(t)
  const start=Date.now()
  await run(rotated)
  assert.deepEqual(calls,['/v1/exercise_templates Bearer old','refresh_token old-refresh',
    '/v1/exercise_templates Bearer new','/v1/workouts/events Bearer new','/v1/workouts Bearer new',
    '/v1/workouts/count Bearer new','/v1/workouts/events Bearer new'])
  assert.equal((await store.tokens(user))?.refreshToken,'new-refresh')
  const state=await store.syncState(user)
  assert.equal(state.syncing,false)
  assert.ok(state.lastSyncedAt && state.lastSyncedAt>=start && state.lastSyncedAt<=Date.now())
  assert.deepEqual(await store.workouts(user),[])
})

test('a second 401 backs off with the previous import still available',async t=>{
  const {user,store,calls,run}=await fixture(t)
  await run(rotated,true)
  assert.equal(calls.length,3)
  assert.ok((await store.syncState(user)).error)
  assert.equal((await store.workouts(user)).length,1)
  assert.equal(await store.claim(),null)
})

test('rate-limited refresh preserves the login and delays the job for five minutes',async t=>{
  const {user,store,calls,run}=await fixture(t)
  const start=Date.now()
  await run(()=>new Response(null,{status:429}))
  assert.equal(calls.length,2)
  assert.equal((await store.tokens(user))?.accessToken,'old')
  assert.equal((await store.workouts(user)).length,1)
  const state=await store.syncState(user)
  assert.equal(state.lastSyncedAt,undefined)
  assert.equal(state.retryReason,'limited')
  assert.ok(state.retryAt && state.retryAt>=start+300000 && state.retryAt<=Date.now()+300000)
  assert.equal(await store.claim(start+299999),null)
  assert.equal((await store.claim(Date.now()+300000))?.userId,user)
})

test('an explicit invalid grant disconnects the matching account and removes its pending import',async t=>{
  const {user,store,run}=await fixture(t)
  await run(revoked)
  assert.equal(await store.tokens(user),null)
  assert.deepEqual(await store.workouts(user),[])
  assert.deepEqual(await store.syncState(user),{syncing:false})
})

test('a stale invalid grant cannot delete a newer login',async t=>{
  const {user,store,run}=await fixture(t)
  await run(async()=>{
    await store.link('demo',pair('reconnected'))
    return revoked()
  })
  assert.equal((await store.tokens(user))?.accessToken,'reconnected')
  assert.ok((await store.syncState(user)).error)
  assert.equal((await store.workouts(user)).length,1)
})
