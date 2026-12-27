import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { HevyStore } from './store.ts'
import { createProvider } from './provider.ts'

const press={id:'press',primary_muscle_group:'chest',type:'weight_reps'}
const squat={id:'squat',primary_muscle_group:'quadriceps',type:'weight_reps'}
const workout=(n:number)=>({
  id:'w'+n,end_time:new Date(n*60000).toISOString(),title:'Private title',
  exercises:[{exercise_template_id:n===2?'squat':'press',sets:[{type:'normal',weight_kg:50,reps:10}]}],
})
const catalog={page_count:1,exercise_templates:[press,squat]}
const page=(n:number)=>({page_count:3,page:n,workouts:[workout(n)]})

async function fixture(t:TestContext){
  const client=createClient({url:'file::memory:'})
  t.after(()=>client.close())
  await migrate(drizzle(client),{migrationsFolder:'server/migrations'})
  await client.execute('PRAGMA foreign_keys = ON')
  const settings={origin:'https://journey.invalid',clientId:'demo',secret:'synthetic',key:randomBytes(32)}
  const store=new HevyStore(client,settings.key)
  const user=await store.link('demo',{accessToken:'sample',refreshToken:'example',expiresAt:Date.now()+3600000})
  await store.replaceWorkouts(user,[{id:'previous',at:1,legs:10,other:20}])
  const previous=await store.workouts(user)
  const {lastSyncedAt}=await store.syncState(user)
  await store.enqueueSync(user)
  const calls:number[]=[]
  async function run(workouts:(n:number)=>unknown,templates:(n:number)=>unknown=()=>catalog,count:unknown={workout_count:3},events:()=>unknown=()=>[]){
    calls.length=0
    await client.execute('UPDATE jobs SET due=0')
    await createProvider(settings,store,async input=>{
      const url=new URL(String(input))
      if(url.pathname==='/v1/workouts/events'){
        assert.equal(url.search,'?page=1&pageSize=10')
        const result=events()
        if(result instanceof Response)return result
        return Response.json(Array.isArray(result)?{page:1,page_count:1,events:result}:result)
      }
      if(url.pathname==='/v1/workouts/count') return count instanceof Response ? count : Response.json(count)
      const n=Number(url.searchParams.get('page'))
      if(url.pathname.includes('exercise_templates')) return Response.json(templates(n))
      calls.push(n)
      return Response.json(workouts(n))
    }).processJob()
  }
  async function retained(){
    const state=await store.syncState(user)
    assert.ok(state.error)
    assert.equal(state.lastSyncedAt,lastSyncedAt)
    assert.deepEqual(await store.workouts(user),previous)
  }
  return {run,retained,calls,records:()=>store.workouts(user),sync:()=>store.enqueueSync(user),client,state:()=>store.syncState(user)}
}

test('an older workout edited during an import cannot publish stale leg power with the same count',async t=>{
  const {run,retained,state,records}=await fixture(t)
  const revised=workout(2)
  revised.exercises[0].sets[0].weight_kg=85
  let changed=false
  const events=()=>[{type:'updated',workout:changed?revised:workout(2)}]
  await run(n=>{
    if(n===3)changed=true
    return page(n)
  },undefined,undefined,events)
  await retained()
  assert.equal((await state()).retryReason,'changed')
  await run(n=>n===2?{...page(n),workouts:[revised]}:page(n),undefined,undefined,events)
  assert.equal((await records()).find(w=>w.id==='w2')?.legs,850)
})

for(const interrupted of [false,true])test('same-count deletion and replacement '+(interrupted?'between retries':'during import'),async t=>{
  const {run,retained,calls,state,records,client}=await fixture(t)
  let changed=false
  const events=()=>changed?[{type:'deleted',id:'w2',deleted_at:'2025-01-01T00:00:00Z'},
    {type:'updated',workout:workout(4)}]:[{type:'updated',workout:workout(2)}]
  await run(n=>{
    if(n===3){
      if(interrupted)return {}
      changed=true
    }
    return page(n)
  },undefined,undefined,events)
  await retained()
  if(!interrupted)assert.equal((await state()).retryReason,'changed')
  const saved=await client.execute('SELECT page FROM import_pages ORDER BY page')
  assert.deepEqual(saved.rows.map(p=>p.page),interrupted?[1,2]:[1])
  changed=true
  await run(n=>n===2?{...page(2),workouts:[workout(4)]}:page(n),undefined,undefined,events)
  assert.deepEqual(calls,[1,2,3,1])
  assert.deepEqual((await records()).map(w=>w.id).sort(),['w1','w3','w4'])
})

test('event order and private text do not invalidate a checkpoint or enter storage',async t=>{
  const {run,retained,calls,client,records}=await fixture(t)
  const deletion={type:'deleted',id:'discarded_id'}
  const edit={type:'updated',workout:workout(2)}
  await run(n=>n===3?{}:page(n),undefined,undefined,()=>[deletion,edit])
  await retained()
  const saved=await client.execute('SELECT * FROM import_pages')
  assert.equal(saved.rows.length,2)
  assert.doesNotMatch(JSON.stringify(saved.rows),/discarded_id|Private title|press|squat/)
  edit.workout.title='Edited title'
  await run(page,undefined,undefined,()=>[edit,deletion])
  assert.deepEqual(calls,[1,3,1])
  assert.equal((await records()).length,3)
})

test('a new revision can invalidate equal workout summaries',async t=>{
  const {run,retained,state}=await fixture(t)
  let updated_at='2025-01-01T00:00:00Z'
  await run(n=>{
    if(n===3)updated_at='2025-01-01T00:00:01Z'
    return page(n)
  },undefined,undefined,()=>[{type:'updated',workout:{...workout(2),updated_at}}])
  await retained()
  assert.equal((await state()).retryReason,'changed')
})

test('invalid or unavailable change feeds retain the trip and keep valid checkpoints for retry',async t=>{
  const {run,retained,calls,state,records}=await fixture(t)
  const deletion={type:'deleted',id:'w5'}
  const valid={page:1,page_count:1,events:[deletion]}
  for(const response of [null,{}, {...valid,page:2},{...valid,page_count:0},{...valid,page_count:1.5},
    {...valid,page_count:2,events:[]},Array(11).fill(deletion),[{type:'other'}],[{type:'updated'}],
    [{...deletion,id:' '}],[{...deletion,deleted_at:'invalid'}],new Response(null,{status:503}),new Response(null,{status:429})]){
    let read=0
    await run(page,undefined,undefined,()=>++read===1?valid:response)
    assert.equal(read,2)
    await retained()
    assert.equal((await state()).retryReason,response instanceof Response && response.status===429?'limited':undefined)
  }
  await run(page,undefined,undefined,()=>valid)
  assert.deepEqual(calls,[1,1])
  assert.equal((await records()).length,3)
})

test('a short middle page with a stable head restarts from page one and preserves the trip',async t=>{
  const {run,retained,state,client,calls,records}=await fixture(t)
  await run(page,undefined,{workout_count:4})
  await retained()
  assert.equal((await state()).retryReason,'count')
  assert.deepEqual((await client.execute('SELECT page FROM import_pages')).rows.map(row=>row.page),[1])
  await run(n=>n===2?{...page(2),workouts:[workout(2),workout(4)]}:page(n),undefined,{workout_count:4})
  assert.deepEqual(calls,[1,2,3,1])
  assert.deepEqual((await records()).map(w=>w.id),['w1','w2','w3','w4'])
  assert.equal((await state()).syncing,false)
  assert.equal((await state()).retryReason,undefined)
})

test('apparently empty and oversized histories must match the account total',async t=>{
  const {run,retained,state}=await fixture(t)
  await run(()=>({page_count:0,workouts:[]}),undefined,{workout_count:1})
  await retained()
  assert.equal((await state()).retryReason,'count')
  await run(page,undefined,{workout_count:2})
  await retained()
  assert.equal((await state()).retryReason,'count')
})

test('unavailable or invalid count responses keep checkpoints for a later retry',async t=>{
  const {run,retained,state,calls,records}=await fixture(t)
  for(const reply of [null,{},...[null,'3',-1,3.2,Number.MAX_SAFE_INTEGER+1].map(workout_count=>({workout_count})),
    new Response(null,{status:503})]){
    await run(page,undefined,reply)
    await retained()
    assert.equal((await state()).retryReason,undefined)
  }
  await run(page,undefined,new Response(null,{status:429}))
  await retained()
  assert.equal((await state()).retryReason,'limited')
  await run(page)
  assert.deepEqual(calls,[1,1])
  assert.equal((await records()).length,3)
})

test('incomplete, overlapping or inconsistent pages preserve the last import until recovery',async t=>{
  const {run,retained,records}=await fixture(t)
  for(const bad of [
    {...page(2),workouts:[]}, {...page(2),page_count:0}, {...page(2),page_count:4},
    {...page(2),workouts:[workout(1)]}, {...page(2),workouts:Array(11).fill(workout(2))},
  ]){
    await run(n=>n===2?bad:page(n))
    await retained()
  }
  await run(page)
  assert.equal((await records()).length,3)
})

test('missing or inconsistent catalogs cannot wipe credited work',async t=>{
  const {run,retained}=await fixture(t)
  for(const broken of [
    ()=>({page_count:0,exercise_templates:[]}),
    ()=>({page_count:2,exercise_templates:[press]}),
    (n:number)=>({page_count:n===1?2:3,exercise_templates:n===1?[press]:[squat]}),
    ()=>({page_count:1,exercise_templates:[{id:'press'}]}),
  ]){
    await run(page,broken)
    await retained()
  }
})

test('a changed head without duplicate IDs restarts pagination before publishing',async t=>{
  const {run,retained,records,calls,state}=await fixture(t)
  const changed={...page(1),workouts:[workout(4)]}
  await run(n=>calls.length===4?changed:page(n))
  await retained()
  assert.equal((await state()).retryReason,'changed')
  await run(n=>n===1?changed:page(n))
  assert.deepEqual(calls,[1,2,3,1])
  assert.deepEqual((await records()).map(w=>w.id).sort(),['w2','w3','w4'])
})

test('changed classifications invalidate saved pages even with an identical first workout',async t=>{
  const {run,retained,records,calls,client}=await fixture(t)
  await run(n=>n===3?{}:page(n))
  await retained()
  const saved=await client.execute('SELECT summaries FROM import_pages')
  assert.equal(saved.rows.length,2)
  assert.doesNotMatch(JSON.stringify(saved.rows),/Private title|squat|press/)
  const revised={...catalog,exercise_templates:[press,{...squat,primary_muscle_group:'chest'}]}
  await run(page,()=>revised)
  assert.deepEqual(calls,[1,2,3,1])
  assert.equal((await records()).find(w=>w.id==='w2')?.other,500)
})

test('template ordering is irrelevant to a retry and isolated missing exercises are visible',async t=>{
  const {run,retained,records,calls,sync}=await fixture(t)
  const missing={...press,id:'unrelated'}
  await run(n=>n===3?{}:page(n),()=>({...catalog,exercise_templates:[press,missing]}))
  await retained()
  await run(page,()=>({...catalog,exercise_templates:[missing,press]}))
  assert.deepEqual(calls,[1,3,1])
  assert.equal((await records()).find(w=>w.id==='w2')?.setBreakdown?.unmapped,1)
  await sync()
  await run(page)
  const repaired=await records()
  assert.equal(repaired.length,3)
  const corrected=repaired.find(w=>w.id==='w2')
  assert.equal(corrected?.legs,500)
  assert.equal(corrected?.setBreakdown?.unmapped,0)
  assert.equal(corrected?.setBreakdown?.loaded,1)
})

test('a checkpoint from before the migration or with a missing page restarts from the head',async t=>{
  const {run,retained,calls,client,records}=await fixture(t)
  const interrupted=(n:number)=>n===3?{}:page(n)
  await run(interrupted)
  await retained()
  await client.execute('UPDATE import_pages SET catalog_hash=NULL WHERE page=2')
  await run(interrupted)
  assert.deepEqual(calls,[1,2,3])
  await retained()
  await client.execute('UPDATE import_pages SET page=3 WHERE page=2')
  await run(page)
  assert.deepEqual(calls,[1,2,3,1])
  assert.deepEqual((await records()).map(w=>w.id),['w1','w2','w3'])
})

for(const total of [0,1]) test('a genuine empty history clears stored workouts with page_count '+total,async t=>{
  const {run,records}=await fixture(t)
  await run(()=>({page_count:total,workouts:[]}),undefined,{workout_count:0})
  assert.deepEqual(await records(),[])
})
