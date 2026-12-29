import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {createClient} from '@libsql/client'
import {drizzle} from 'drizzle-orm/libsql'
import {migrate} from 'drizzle-orm/libsql/migrator'
import {accountRoutes} from './routes.ts'
import {HevyStore} from './store.ts'

test('Night watch reads only the current local import with game-specific stable keys',async t=>{
  const db=createClient({url:'file::memory:'})
  t.after(()=>db.close())
  await migrate(drizzle(db),{migrationsFolder:'server/migrations'})
  const key=randomBytes(32)
  const store=new HevyStore(db,key)
  let calls=0
  const {api}=accountRoutes(db,{key,clientId:'demo',origin:'https://journey.invalid',secret:'synthetic'},async()=>{
    calls++
    throw Error('Unexpected provider request')
  })
  const url='/soc/workouts'
  assert.equal((await api.request(url)).status,401)
  async function login(account:string) {
    const user=await store.link(account,{accessToken:'a',refreshToken:'r',expiresAt:Date.now()+3600000})
    const cookie='__Host-journey='+await store.createSession(user,Date.now()+3600000)
    const {view}=await (await api.request('/account',{headers:{cookie}})).json() as {view:string}
    const headers={cookie,'X-Journey-View':view}
    const read=async()=>{
      const res=await api.request(url,{headers})
      assert.equal(res.status,200)
      assert.equal(res.headers.get('cache-control'),'private, no-store')
      return await res.json() as {scope:string,lifts:{key:string,at:number,volume:number}[]}
    }
    return {user,headers,read}
  }
  const one=await login('alpha')
  assert.deepEqual((await one.read()).lifts,[])
  const w={id:'synthetic-id',at:12000,legs:300,other:100,sets:{legs:1}}
  await store.saveWorkouts(one.user,[w])
  const first=await one.read()
  assert.deepEqual(first.lifts,[{key:first.lifts[0].key,at:12000,volume:400}])
  assert.match(first.scope,/^[A-Za-z0-9_-]{43}$/)
  assert.doesNotMatch(JSON.stringify(first),/synthetic-id|alpha/)
  const again=await login('alpha')
  assert.notEqual(again.headers['X-Journey-View'],one.headers['X-Journey-View'])
  assert.deepEqual(await again.read(),first)
  await store.saveWorkouts(one.user,[{...w,at:14000,legs:900}])
  assert.deepEqual((await one.read()).lifts,[{...first.lifts[0],at:14000,volume:1000}])
  const two=await login('beta')
  assert.equal((await api.request(url,{headers:{...one.headers,cookie:two.headers.cookie}})).status,409)
  assert.deepEqual((await two.read()).lifts,[])
  await store.saveWorkouts(two.user,[w])
  const other=await two.read()
  assert.notEqual(first.scope,other.scope)
  assert.notEqual(first.lifts[0].key,other.lifts[0].key)
  await store.removeWorkout(one.user,w.id)
  assert.deepEqual((await one.read()).lifts,[])
  assert.equal(calls,0)
})
