import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8' }).trim()
}

// Pin the local image once so an unrelated rebuild cannot change the exercise midway.
const image = docker('image', 'inspect', '--format', '{{.Id}}', process.env.JOURNEY_REHEARSAL_IMAGE || 'workout-journey-app:latest')
const runId = randomUUID()
const label = 'journey.rehearsal'
const volumes = []

function assertOwned(name) {
  assert.equal(docker('volume', 'inspect', '--format', `{{index .Labels "${label}"}}`, name), runId)
}

function createVolume(role) {
  const name = `journey-recovery-${runId}-${role}`
  docker('volume', 'create', '--label', `${label}=${runId}`, name)
  assertOwned(name)
  volumes.push(name)
  return name
}

function run(volume, input, source) {
  const mounts = ['--mount', `type=volume,src=${volume},dst=/app/data`]
  if (source) mounts.push('--mount', `type=volume,src=${source},dst=/source,readonly`)
  return execFileSync('docker', [
    'run', '--rm', '--pull=never', '--network=none', '-i', ...mounts,
    image, 'node', '--input-type=module', '-',
  ], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] }).trim()
}

const fixture = `
  import assert from 'node:assert/strict'
  import { openDatabase } from './server/database.ts'
  import { HevyStore } from './server/hevy/store.ts'
  const db = await openDatabase('data')
  const store = new HevyStore(db.client, Buffer.alloc(32, 42))
  const tokens = { accessToken: 'fixture-a', refreshToken: 'fixture-b', expiresAt: 12345 }
  const workout = { id: 'synthetic', at: 42, legs: 48000, other: 42000, sets: { core: 8, legs: 2 },
    setBreakdown: { loaded: 9, setsOnly: 1, warmups: 2, unmapped: 1, skipped: 0 } }
`

try {
  const source = createVolume('source')
  const target = createVolume('target')
  const snapshot = run(source, fixture + `
    import { execFileSync } from 'node:child_process'
    import { statSync } from 'node:fs'
    assert.equal(db.starts, 1)
    const user = await store.link('fixture', tokens)
    await store.replaceWorkouts(user, [workout])
    await store.setVehicle(user, 'tram')
    await store.saveChoice(user, 'tram', 65, 'detour', 200, 125)
    await store.enqueueSync(user)
    assert.ok(await store.enqueue('fixture', 'event', 'synthetic'))
    const job = await store.claim(1000)
    assert.ok(job)
    await store.checkpoint(job, 1, 2, [workout], 'synthetic-catalog')
    await store.retry(job, 31000, 'count')
    assert.ok(statSync('data/journey.sqlite-wal').size > 0)
    const tx = await db.client.transaction('write')
    try {
      await tx.execute('UPDATE workouts SET legs = 999')
      const id = execFileSync(process.execPath, ['server/backup.ts', 'create'], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], timeout: 30000,
      })
      await tx.commit()
      assert.equal((await store.workouts(user))[0].legs, 999)
      console.log(id.trim())
    } finally {
      tx.close()
      db.close()
    }
  `)
  assert.match(snapshot, /^snapshot-\d{13}-[a-zA-Z0-9]{6}$/)

  run(target, `
    import assert from 'node:assert/strict'
    import { constants, copyFileSync, readdirSync } from 'node:fs'
    assert.deepEqual(readdirSync('data'), [])
    copyFileSync('/source/backups/${snapshot}/journey.sqlite', 'data/journey.sqlite', constants.COPYFILE_EXCL)
  `, source)

  // Boot from the restored file alone. The source volume is detached here.
  const result = run(target, fixture + `
    import { readMigrationFiles } from 'drizzle-orm/migrator'
    const expected = readMigrationFiles({ migrationsFolder: 'server/migrations' })
    const { rows } = await db.client.execute('SELECT hash FROM __drizzle_migrations ORDER BY created_at')
    assert.deepEqual(rows.map(row => row.hash), expected.map(migration => migration.hash))
    assert.equal(db.starts, 2)
    assert.equal(await db.ready(), true)
    assert.equal((await db.client.execute('PRAGMA integrity_check')).rows[0].integrity_check, 'ok')
    assert.equal((await db.client.execute('PRAGMA foreign_key_check')).rows.length, 0)
    const user = await store.userId('fixture')
    assert.ok(user)
    assert.deepEqual(await store.tokens(user), tokens)
    assert.deepEqual(await store.workouts(user), [workout])
    const pending = await store.syncState(user, 2000)
    assert.ok(pending.lastSyncedAt > 0)
    const compact = await store.accountSnapshot(user, { revision: '1', syncedAt: String(pending.lastSyncedAt) })
    assert.equal(compact.workoutsUnchanged, true)
    assert.equal(compact.vehicle, 'tram')
    assert.equal(compact.detourTimes.tram[65], 125)
    assert.equal(pending.retryAt, 31000)
    assert.equal(pending.retryReason, 'count')
    assert.equal(await store.enqueue('fixture', 'event', 'synthetic'), false)
    assert.equal(await store.claim(30999), null)
    const resumed = await store.claim(31000)
    assert.ok(resumed)
    assert.deepEqual(await store.checkpoints(resumed), [
      {page:1, total:2, records:[workout], catalogHash:'synthetic-catalog'},
    ])
    await store.finish(resumed)
    assert.equal((await store.syncState(user)).syncing, false)
    assert.deepEqual(await store.workouts(user), [workout])
    assert.equal(await store.vehicle(user), 'tram')
    assert.deepEqual(await store.decisions(user, 'tram'), {choices:{65:'detour'},detourTimes:{65:125}})
    db.close()
    console.log('Recovery passed across two Docker volumes with', expected.length, 'verified migrations.')
  `)
  console.log(result)
} finally {
  const errors = []
  for (const volume of volumes) {
    try {
      assertOwned(volume)
      docker('volume', 'rm', volume)
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length) throw new AggregateError(errors, 'Could not clean up rehearsal volumes')
}
