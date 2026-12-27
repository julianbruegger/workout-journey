import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { type TestContext } from 'node:test'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { HevyStore } from './store.ts'

const original = { accessToken: 'synthetic-access', refreshToken: 'synthetic-refresh', expiresAt: 1 }
const rotated = { accessToken: 'new-access', refreshToken: 'new-refresh', expiresAt: 200_000 }
const workout = { id: 'w1', at: 123, legs: 10, other: 20, sets: { core: 3 } }
const detailed = { ...workout, setBreakdown: { loaded: 2, setsOnly: 1, warmups: 3, unmapped: 4, skipped: 5 } }

async function fixture(t: TestContext, migrationsFolder = 'server/migrations') {
  const client = createClient({ url: 'file::memory:' })
  t.after(() => client.close())
  await migrate(drizzle(client), { migrationsFolder })
  await client.execute('PRAGMA foreign_keys = ON')
  const store = new HevyStore(client, randomBytes(32))
  const a = await store.link('first', original)
  const b = await store.link('second', original)
  return { a, b, store, client }
}

test('upgrading from 0005 preserves a published workout and an unfinished import without inventing counts', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'journey-migrations-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  cpSync('server/migrations', folder, { recursive: true })
  const path = join(folder, 'meta', '_journal.json')
  const journal = JSON.parse(readFileSync(path, 'utf8'))
  journal.entries = journal.entries.slice(0, 6)
  writeFileSync(path, JSON.stringify(journal))
  const { a, store, client } = await fixture(t, folder)
  await client.execute('UPDATE accounts SET synced_at = 42 WHERE id = ?', [a])
  await client.execute('INSERT INTO workouts (user_id, id, at, legs, other, sets) VALUES (?, ?, ?, ?, ?, ?)',
    [a, workout.id, workout.at, workout.legs, workout.other, JSON.stringify(workout.sets)])
  await store.enqueueSync(a)
  const job = await store.claim()
  assert.ok(job)
  await client.execute('INSERT INTO import_pages (job_id, page, total, summaries) VALUES (?, 1, 2, ?)',
    [job.id, JSON.stringify([workout])])

  await migrate(drizzle(client), { migrationsFolder: 'server/migrations' })
  assert.deepEqual(await store.syncState(a), { syncing: true, lastSyncedAt: 42 })
  const upgraded=await store.accountSnapshot(a)
  assert.ok(upgraded&&'workouts' in upgraded)
  assert.equal(upgraded.workoutRevision,0)
  assert.deepEqual(upgraded?.workouts,[{at:123,legs:10,other:20,sets:{core:3}}])
  assert.deepEqual(await store.workouts(a), [workout])
  assert.deepEqual(await store.checkpoints(job), [{ page: 1, total: 2, records: [workout] }])
  await store.checkpoint(job, 1, 1, [detailed], 'catalog-a')
  assert.deepEqual(await store.checkpoints(job), [{ page: 1, total: 1, records: [detailed], catalogHash: 'catalog-a' }])
  assert.equal(await store.replaceWorkouts(a, [detailed], job), true)
  assert.deepEqual(await store.workouts(a), [detailed])
})

test('workout upserts replace or clear set counts and a failed replacement preserves the full snapshot', async t => {
  const { a, b, store } = await fixture(t)
  await store.replaceWorkouts(a, [detailed])
  await store.saveWorkouts(b, [workout])
  const updated = { ...detailed, setBreakdown: { ...detailed.setBreakdown, warmups: 0 } }
  await store.saveWorkouts(a, [updated])
  assert.deepEqual(await store.workouts(a), [updated])
  assert.deepEqual(await store.workouts(b), [workout])
  await assert.rejects(store.replaceWorkouts(a, [detailed, { ...workout, id: 'bad', legs: -1 }]))
  assert.deepEqual(await store.workouts(a), [updated])
  await store.saveWorkouts(a, [workout])
  assert.deepEqual(await store.workouts(a), [workout])
})

test('a decision applies only to the history the rider saw, including the first import and same-time edits',async t=>{
  const {store,a,b}=await fixture(t)
  t.mock.method(Date,'now',()=>1000)
  await store.replaceWorkouts(a,[workout])
  assert.equal(await store.saveChoice(a,'rail-bike',65,'detour',100,0,{revision:0}),null)
  assert.deepEqual(await store.saveChoice(a,'rail-bike',65,'wait',100,100,{revision:1}),{detourAt:null})
  await store.replaceWorkouts(a,[{...workout,other:42000}])
  assert.equal(await store.saveChoice(a,'rail-bike',65,'detour',200,0,{revision:1}),null)
  assert.equal(await store.saveChoice(a,'tram',65,'wait',200,100,{revision:1}),null)
  assert.deepEqual(await store.decisions(a,'rail-bike'),{choices:{65:'wait'},detourTimes:{}})
  assert.deepEqual(await store.decisions(a,'tram'),{choices:{},detourTimes:{}})
  assert.deepEqual(await store.saveChoice(a,'rail-bike',65,'detour',300,0,{revision:2}),{detourAt:0})
  assert.equal(await store.saveChoice(a,'rail-bike',65,'wait',200,200,{revision:2}),null)
  assert.deepEqual(await store.saveChoice(b,'tram',65,'wait',200,200,{revision:0}),{detourAt:null})
})

test('a stale tab cannot replace an unseen choice, even if the workout revision still matches',async t=>{
  const {store,a}=await fixture(t)
  await store.replaceWorkouts(a,[workout])
  const first={revision:1,previous:null}
  assert.deepEqual(await store.saveChoice(a,'rail-bike',65,'detour',100,0,first),{detourAt:0})
  assert.equal(await store.saveChoice(a,'rail-bike',65,'wait',110,110,first),null)
  assert.equal(await store.saveChoice(a,'rail-bike',65,'wait',120,120,
    {revision:1,previous:{choice:'detour',detourAt:10}}),null)
  assert.deepEqual(await store.decisions(a,'rail-bike'),{choices:{65:'detour'},detourTimes:{65:0}})
  assert.ok(await store.saveChoice(a,'tram',65,'wait',130,130,first))
  assert.ok(await store.saveChoice(a,'rail-bike',240,'wait',130,130,first))
  assert.ok(await store.saveChoice(a,'rail-bike',65,'wait',140,140,
    {revision:1,previous:{choice:'detour',detourAt:0}}))
  assert.deepEqual(await store.saveChoice(a,'rail-bike',65,'detour',150,145,
    {revision:1,previous:{choice:'wait'}}),{detourAt:145})
})

test('a single revision covers the entire published history and cannot hide same-time edits', async t=>{
  const {store,a,b}=await fixture(t)
  t.mock.method(Date,'now',()=>1000)
  await store.replaceWorkouts(a,[detailed,{...workout,id:'w2'}])
  const first=await store.accountSnapshot(a)
  assert.ok(first&&'workouts' in first)
  assert.equal(first.workoutRevision,1)
  assert.equal(first.count,2)
  assert.equal(first.workouts?.[0].id,undefined)
  const known={revision:'1',syncedAt:'1000'}
  const same=await store.accountSnapshot(a,known)
  assert.ok(same&&'workoutsUnchanged' in same)
  assert.equal(same.workoutsUnchanged,true)
  assert.equal('workouts' in same,false)
  const other=await store.accountSnapshot(b,known)
  assert.ok(other&&'workouts' in other)
  assert.equal(other.count,0)

  await store.replaceWorkouts(a,[{...detailed,legs:25},{...workout,id:'w2'}])
  const edited=await store.accountSnapshot(a,known)
  assert.ok(edited&&'workouts' in edited)
  assert.equal(edited.sync.lastSyncedAt,1000)
  assert.equal(edited.workoutRevision,2)
  assert.equal(edited.count,2)
  assert.equal(edited.workouts?.[0].legs,25)
  await assert.rejects(store.replaceWorkouts(a,[{...workout,other:-1}]))
  const unchanged=await store.accountSnapshot(a,{...known,revision:'2'})
  assert.ok(unchanged&&'workoutsUnchanged' in unchanged)

  await store.saveWorkouts(a,[workout])
  assert.equal((await store.accountSnapshot(a))?.workoutRevision,3)
  await store.removeWorkout(a,'missing')
  assert.equal((await store.accountSnapshot(a))?.workoutRevision,3)
  await store.removeWorkout(a,'w2')
  assert.equal((await store.accountSnapshot(a))?.workoutRevision,4)
  await store.replaceWorkouts(a,[])
  const empty=await store.accountSnapshot(a,known)
  assert.ok(empty&&'workouts' in empty)
  assert.equal(empty.workoutRevision,5)
  assert.deepEqual(empty.workouts,[])
  await store.disconnect(a)
  assert.equal(await store.accountSnapshot(a,known),null)
})

test('a retry retains page details, fences the old worker and cleans up only its own account', async t => {
  const { a, b, store, client } = await fixture(t)
  await store.enqueue('first', 'event', 'w1')
  await store.enqueueSync(b)
  const job = await store.claim(10)
  const other = await store.claim(10)
  assert.ok(job && job.userId === a)
  assert.ok(other && other.userId === b)
  await store.checkpoint(job, 1, 2, [detailed], 'catalog-a')
  await store.checkpoint(job, 2, 2, [], 'catalog-a')
  await store.checkpoint(other, 1, 1, [workout])
  await store.retry(job, 20)
  const retry = await store.claim(20)
  assert.ok(retry)
  await assert.rejects(store.checkpoint(job, 1, 1, [], 'stale'), /Import no longer active/)
  await store.finish(job)
  assert.deepEqual(await store.checkpoints(retry), [
    { page: 1, total: 2, records: [detailed], catalogHash: 'catalog-a' },
    { page: 2, total: 2, records: [], catalogHash: 'catalog-a' },
  ])
  await store.checkpoint(retry, 1, 1, [], 'catalog-b')
  assert.deepEqual(await store.checkpoints(retry), [{ page: 1, total: 1, records: [], catalogHash: 'catalog-b' }])
  await store.finish(retry)
  assert.deepEqual((await client.execute('SELECT job_id FROM import_pages')).rows.map(row => row.job_id), [other.id])
  assert.deepEqual(await store.checkpoints(other), [{ page: 1, total: 1, records: [workout] }])
  await store.disconnect(b)
  assert.equal((await client.execute('SELECT job_id FROM import_pages')).rows.length, 0)
})

test('isolates workouts, dated vehicle choices and expiring sessions per user', async t => {
  const { a, b, store, client } = await fixture(t)
  const expiry = Date.now() + 60_000
  const sid = await store.createSession(a, expiry)
  assert.equal(await store.session(sid, expiry - 1), a)
  assert.equal(await store.session(sid, expiry), null)
  assert.notEqual((await client.execute('SELECT digest FROM sessions')).rows[0].digest, sid)
  await store.logout(sid)
  assert.equal(await store.session(sid), null)
  await store.saveWorkouts(a, [workout, workout])
  await store.saveWorkouts(b, [{ ...workout, legs: 40 }])
  await store.saveWorkouts(a, [{ ...workout, legs: 25 }])
  assert.deepEqual(await store.workouts(a), [{ ...workout, legs: 25 }])
  await store.removeWorkout(a, workout.id)
  assert.deepEqual(await store.workouts(a), [])
  await assert.rejects(store.replaceWorkouts(b, [workout, { ...workout, id: 'bad', legs: -1 }]))
  assert.deepEqual(await store.workouts(b), [{ ...workout, legs: 40 }])
  await store.saveChoice(a, 'tram', 65, 'wait', 200)
  await store.saveChoice(a, 'tram', 65, 'detour', 100)
  await store.saveChoice(a, 'handcar', 65, 'detour')
  assert.deepEqual(await store.decisions(a, 'tram'), {choices:{65:'wait'},detourTimes:{}})
  assert.deepEqual((await store.decisions(a, 'handcar')).choices, { 65: 'detour' })
  assert.deepEqual(await store.decisions(b, 'tram'), {choices:{},detourTimes:{}})
})

test('choice confirmation distinguishes a wait, a replay detour at zero and a stale write', async t => {
  const { a, store } = await fixture(t)
  assert.deepEqual(await store.saveChoice(a, 'rail-bike', 65, 'detour', 200), { detourAt: 200 })
  assert.deepEqual(await store.saveChoice(a, 'rail-bike', 65, 'detour', 300, 0), { detourAt: 0 })
  assert.equal(await store.saveChoice(a, 'rail-bike', 65, 'wait', 250), null)
  assert.deepEqual(await store.decisions(a, 'rail-bike'), { choices: { 65: 'detour' }, detourTimes: { 65: 0 } })
  assert.deepEqual(await store.saveChoice(a, 'rail-bike', 65, 'wait', 300), { detourAt: null })
  assert.deepEqual(await store.decisions(a, 'rail-bike'), { choices: { 65: 'wait' }, detourTimes: {} })
})

test('token rotation runs once, persists both values and cannot overwrite a newer connection', async t => {
  const { a, b, store, client } = await fixture(t)
  const boxes = (await client.execute('SELECT token_box FROM accounts')).rows
  assert.notEqual(boxes[0].token_box, boxes[1].token_box)
  assert.ok(!JSON.stringify(boxes).includes(original.refreshToken))
  await assert.rejects(new HevyStore(client, randomBytes(32)).tokens(b))
  let count = 0
  const refresh = async (token: string) => {
    assert.equal(token, original.refreshToken)
    count++
    return rotated
  }
  const results = await Promise.all([store.freshTokens(a, refresh, 10), store.freshTokens(a, refresh, 10)])
  assert.deepEqual(results, [rotated, rotated])
  assert.deepEqual(await store.tokens(a), rotated)
  await store.freshTokens(a, refresh, 20)
  assert.equal(count, 1)
  await assert.rejects(store.freshTokens(b, async () => {
    assert.equal(await store.link('second', rotated), b)
    return original
  }), /Account changed/)
  assert.deepEqual(await store.tokens(b), rotated)
  await assert.rejects(store.freshTokens(a, async () => {
    await store.link('first', rotated)
    throw new Error('Revoked old token')
  }, 200_000), /Account changed/)
})

test('manual sync and a webhook burst share one import per owner and preserve every delivery digest', async t => {
  const { a, b, store, client } = await fixture(t)
  // Exercise both queue orders. The worker only needs one full read in either case.
  await store.enqueueSync(a)
  for (const owner of ['first', 'second']) {
    for (let i = 0; i < 40; i++) assert.equal(await store.enqueue(owner, 'created-' + i, 'w' + i), true)
  }
  assert.equal(await store.enqueueSync(b), true)
  const first = await store.claim(10)
  assert.ok(first && first.userId === a)
  assert.deepEqual(await store.syncState(a), { syncing: true })
  assert.equal(await store.enqueue('first', 'created-12', 'w12'), false)
  const second = await store.claim(10)
  assert.ok(second && second.userId === b)
  assert.equal(await store.claim(11), null)
  for (const job of [first, second]) {
    assert.equal(await store.replaceWorkouts(job.userId, [detailed], job), true)
    await store.finish(job)
    assert.equal((await store.syncState(job.userId)).syncing, false)
    const rows = (await client.execute('SELECT * FROM jobs WHERE user_id = ?', [job.userId])).rows
    assert.equal(rows.length, 40)
    for (const row of rows) {
      assert.match(String(row.event_id), /^[a-f0-9]{64}$/)
      assert.equal(row.done, 1)
      assert.equal(row.workout_id, '')
      assert.equal(row.lease, null)
    }
  }
  assert.equal(await store.claim(12), null)
  assert.equal(await store.enqueue('second', 'created-12', 'w12'), false)
  await store.disconnect(b)
  assert.equal((await client.execute('SELECT COUNT(*) AS n FROM jobs')).rows[0].n, 40)
})

test('requests arriving after claim get a fresh pass even after the first lease expires', async t => {
  const { a, store } = await fixture(t)
  await store.enqueue('first', 'before', 'w1')
  await store.enqueueSync(a)
  const before = await store.claim(1)
  assert.ok(before)
  await store.checkpoint(before, 1, 3, [detailed], 'catalog')
  assert.equal(await store.enqueueSync(a), true)
  assert.equal(await store.enqueue('first', 'during', 'w2'), true)
  const resumed = await store.claim(300_001)
  assert.ok(resumed && resumed.id === before.id)
  assert.notEqual(resumed.lease, before.lease)
  await store.finish(before)
  await store.retry(before, 500_000, 'count')
  assert.deepEqual(await store.checkpoints(resumed), [{ page: 1, total: 3, records: [detailed], catalogHash: 'catalog' }])
  await store.finish(resumed)
  assert.deepEqual(await store.syncState(a), { syncing: true })
  const after = await store.claim(300_002)
  assert.ok(after && after.id !== before.id)
  assert.deepEqual(await store.checkpoints(after), [])
  assert.equal(after.attempts, 1)
  await store.finish(after)
  assert.equal(await store.claim(300_003), null)
  assert.equal(await store.enqueue('first', 'during', 'w2'), false)
})

test('a failed claim rolls back the lease and all queue changes together', async t => {
  const { a, store, client } = await fixture(t)
  await store.enqueue('first', 'one', 'w1')
  await store.enqueueSync(a)
  await store.enqueue('first', 'two', 'w2')
  await client.execute(`CREATE TRIGGER fail_receipt BEFORE UPDATE OF done ON jobs
    WHEN NEW.done=1 BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END`)
  await assert.rejects(store.claim(1), /synthetic failure/)
  assert.equal((await client.execute(
    'SELECT COUNT(*) AS n FROM jobs WHERE done=0 AND attempts=0 AND lease IS NULL')).rows[0].n, 3)
  await client.execute('DROP TRIGGER fail_receipt')
  const recovered = await store.claim(2)
  assert.ok(recovered)
  await store.finish(recovered)
  assert.equal(await store.claim(3), null)
})

test('duplicate deliveries and concurrent sync requests preserve one follow-up and fence stale workers', async t => {
  const { store, a } = await fixture(t)
  assert.equal(await store.enqueue('first', 'e', 'w1'), true)
  assert.equal(await store.enqueue('first', 'e', 'w1'), false)
  const job = await store.claim(10)
  assert.ok(job)
  assert.equal(await store.enqueueSync(a), true)
  assert.equal(await store.enqueueSync(a), false)
  assert.equal(await store.claim(11), null)
  await store.finish(job)
  assert.equal(await store.enqueue('first', 'e', 'w1'), false)
  const manual = await store.claim(12)
  assert.ok(manual)
  assert.equal(await store.enqueueSync(a), true)
  await store.finish(manual)
  const next = await store.claim(13)
  assert.ok(next)
  await store.retry(next, 25)
  assert.ok((await store.syncState(a)).error)
  assert.equal(await store.claim(24), null)
  const retry = await store.claim(25)
  assert.ok(retry)
  assert.equal(await store.enqueueSync(a), true)
  const reclaimed = await store.claim(300_025)
  assert.ok(reclaimed)
  assert.equal(reclaimed.attempts, 3)
  await store.finish(retry)
  assert.equal(await store.replaceWorkouts(a, [workout], retry), false)
  assert.deepEqual(await store.syncState(a), { syncing: true })
  const started = Date.now()
  assert.equal(await store.replaceWorkouts(a, [workout], reclaimed), true)
  await store.finish(reclaimed)
  const pending = await store.claim(300_026)
  assert.ok(pending)
  await store.finish(pending)
  const state = await store.syncState(a)
  assert.equal(state.syncing, false)
  assert.ok(state.lastSyncedAt && state.lastSyncedAt >= started)
})

test('sync time belongs to the last complete snapshot, including a successful empty history', async t => {
  const { a, b, store } = await fixture(t)
  const clock = t.mock.method(Date, 'now', () => 1000)
  await store.saveWorkouts(a, [workout])
  assert.deepEqual(await store.syncState(a), { syncing: false })
  await store.replaceWorkouts(a, [workout])
  assert.deepEqual(await store.syncState(a), { syncing: false, lastSyncedAt: 1000 })
  assert.deepEqual(await store.syncState(b), { syncing: false })
  clock.mock.mockImplementation(() => 2000)
  await assert.rejects(store.replaceWorkouts(a, [{ ...workout, legs: -1 }]))
  assert.deepEqual(await store.syncState(a), { syncing: false, lastSyncedAt: 1000 })
  assert.deepEqual(await store.workouts(a), [workout])
  await store.replaceWorkouts(a, [])
  assert.deepEqual(await store.syncState(a), { syncing: false, lastSyncedAt: 2000 })
  assert.deepEqual(await store.workouts(a), [])
  assert.equal(await store.link('first', rotated), a)
  assert.equal((await store.syncState(a)).lastSyncedAt, 2000)
  await store.disconnect(a)
  const replacement = await store.link('first', original)
  assert.deepEqual(await store.syncState(replacement), { syncing: false })
})

test('retry time is the earliest future retry and never a lease expiry', async t => {
  const { a, b, store } = await fixture(t)
  await store.replaceWorkouts(a, [workout])
  const { lastSyncedAt } = await store.syncState(a)
  const active = { syncing: true, lastSyncedAt }
  await store.enqueueSync(a)
  const first = await store.claim(10)
  assert.ok(first)
  assert.deepEqual(await store.syncState(a, 11), active)
  await store.retry(first, 70)
  assert.equal((await store.syncState(a, 12)).retryAt, 70)
  assert.deepEqual(await store.syncState(b, 12), { syncing: false })
  await store.enqueue('first', 'second-event', 'w1')
  assert.deepEqual(await store.syncState(a, 13), active)
  const second = await store.claim(14)
  assert.ok(second)
  assert.deepEqual(await store.syncState(a, 15), active)
  await store.retry(second, 40)
  const delayed = await store.syncState(a, 16)
  assert.equal(delayed.lastSyncedAt, lastSyncedAt)
  assert.ok(delayed.error)
  assert.equal(delayed.retryAt, 40)
  assert.equal((await store.syncState(a, 40)).retryAt, undefined)
  const claimed = await store.claim(40)
  assert.ok(claimed)
  assert.deepEqual(await store.syncState(a, 41), active)
  await store.finish(claimed)
  assert.equal((await store.syncState(a, 42)).retryAt, 70)
})

test('retry reasons follow the next due import, including ties, and stay hidden during fresh work', async t => {
  const { a, b, store, client } = await fixture(t)
  await store.enqueue('first', 'initial', 'w1')
  const first = await store.claim(1)
  assert.ok(first)
  await assert.rejects(client.execute("UPDATE jobs SET retry_reason = 'unexpected' WHERE id = ?", [first.id]), /CHECK constraint failed/)
  await store.retry(first, 50, 'changed')
  assert.equal((await store.syncState(a, 2)).retryReason, 'changed')
  assert.deepEqual(await store.syncState(b, 2), { syncing: false })
  await store.enqueue('first', 'later', 'w2')
  assert.deepEqual(await store.syncState(a, 3), { syncing: true })
  const second = await store.claim(4)
  assert.ok(second)
  assert.deepEqual(await store.syncState(a, 5), { syncing: true })
  await store.retry(second, 20, 'count')
  assert.equal((await store.syncState(a, 6)).retryReason, 'count')
  assert.equal((await store.syncState(a, 20)).retryReason, 'count')
  const resumed = await store.claim(20)
  assert.ok(resumed && resumed.id === second.id)
  assert.deepEqual(await store.syncState(a, 21), { syncing: true })
  await store.retry(resumed, 50, 'limited')
  // Equal due times use insertion order, matching claim().
  assert.equal((await store.syncState(a, 22)).retryReason, 'changed')
  const older = await store.claim(50)
  assert.ok(older && older.id === first.id)
  await store.finish(older)
  assert.equal((await store.syncState(a, 51)).retryReason, 'limited')
  const last = await store.claim(51)
  assert.ok(last)
  await store.retry(last, 60)
  assert.equal('retryReason' in await store.syncState(a, 52), false)
  assert.equal((await client.execute('SELECT COUNT(*) AS n FROM jobs WHERE retry_reason IS NOT NULL')).rows[0].n, 0)
})

test('disconnect during a job cascades and old work cannot populate a reconnected account', async t => {
  const { a, b, store, client } = await fixture(t)
  const sid = await store.createSession(a, Date.now() + 60_000)
  await store.saveChoice(a, 'tram', 65, 'wait')
  await store.saveWorkouts(a, [workout])
  await store.enqueue('first', 'same-event', 'w1')
  await store.enqueue('second', 'same-event', 'w1')
  const job = await store.claim()
  assert.ok(job && job.userId === a)
  await store.disconnect(a)
  assert.equal(await store.session(sid), null)
  assert.equal(await store.tokens(a), null)
  assert.equal(await store.enqueue('first', 'new-event', 'w1'), false)
  for (const table of ['sessions', 'choices', 'workouts', 'jobs']) {
    assert.equal((await client.execute(`SELECT * FROM ${table} WHERE user_id = ?`, [a])).rows.length, 0)
  }
  const replacement = await store.link('first', original)
  assert.notEqual(replacement, a)
  assert.equal(await store.replaceWorkouts(a, [workout], job), false)
  assert.equal(await store.replaceWorkouts(replacement, [workout], job), false)
  await store.retry(job, 0)
  assert.deepEqual(await store.workouts(replacement), [])
  assert.equal((await store.claim())?.userId, b)
  assert.equal(await store.claim(), null)
})

test('a snapshot and checkpoint survive a restart and the runtime enables cascades', t => {
  const folder = mkdtempSync(join(tmpdir(), 'journey-sync-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const run = (body: string) => execFileSync(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict'
    import { openDatabase } from './server/database.ts'
    import { HevyStore } from './server/hevy/store.ts'
    const db = await openDatabase(process.argv[1])
    const store = new HevyStore(db.client, Buffer.alloc(32, 5))
    const workout = ${JSON.stringify(detailed)}
    try { ${body} } finally { db.close() }
  `, folder])
  run(`
    const id = await store.link('fixture', ${JSON.stringify(original)})
    await store.replaceWorkouts(id, [workout])
    await store.enqueueSync(id)
    await store.enqueue('fixture', 'coalesced', 'w2')
    const job = await store.claim()
    await store.checkpoint(job, 1, 2, [workout], 'catalog-a')
    await store.retry(job, 0, 'count')
  `)
  run(`
    const user = await store.userId('fixture')
    assert.equal((await store.syncState(user)).retryReason, 'count')
    const job = await store.claim()
    assert.ok(job)
    assert.deepEqual(await store.workouts(job.userId), [workout])
    assert.deepEqual(await store.checkpoints(job), [{ page: 1, total: 2, records: [workout], catalogHash: 'catalog-a' }])
    assert.ok((await store.syncState(job.userId)).lastSyncedAt)
    assert.equal((await store.tokens(job.userId)).accessToken, 'synthetic-access')
    assert.equal(await store.enqueue('fixture', 'coalesced', 'w2'), false)
    await store.finish(job)
    assert.equal(await store.claim(), null)
    await store.disconnect(job.userId)
    assert.equal((await db.client.execute('SELECT id FROM jobs')).rows.length, 0)
    assert.equal((await db.client.execute('SELECT job_id FROM import_pages')).rows.length, 0)
  `)
})
