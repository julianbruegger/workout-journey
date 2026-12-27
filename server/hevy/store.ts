import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Client, InStatement, Row } from '@libsql/client'
import type { Vehicle, Workout } from '../../src/game/engine.ts'
import { masses, routeVersion } from '../../src/game/engine.ts'

export type Tokens = { accessToken: string, refreshToken: string, expiresAt: number }
export type Job = {
  id: string, userId: string, workoutId: string, kind: 'sync' | 'delete',
  attempts: number, lease: string
}
type SavedWorkout = Workout & { id: string }
type Choice = 'wait' | 'detour'
export type PreviousChoice = { choice: Choice, detourAt?: number } | null
export type RetryReason = 'count' | 'changed' | 'limited'
type SyncState = { syncing: boolean, error?: string, lastSyncedAt?: number, retryAt?: number, retryReason?: RetryReason }
type Refresh = (refreshToken: string) => Promise<Tokens>
export class Revoked extends Error {}

// State, preferences and the optional workout list must describe the same
// commit, including when a worker publishes another history during a read.
// A due time is also a lease expiry. Only report a retry when every
// pending job has failed and none is running or newly queued.
const syncQuery = `
      SELECT a.synced_at, a.workout_revision, a.vehicle, COUNT(j.id) AS pending,
        CASE WHEN MIN(j.attempts) > 0 AND COUNT(j.lease) = 0 THEN MIN(j.due) END AS retry_at,
        (SELECT retry_reason FROM jobs pending WHERE pending.user_id = a.id AND pending.done = 0
          ORDER BY due, rowid LIMIT 1) AS retry_reason
      FROM accounts a LEFT JOIN jobs j ON j.user_id = a.id AND j.done = 0
      WHERE a.id = ? GROUP BY a.id`

function syncStatus(row:Row|undefined,now:number):SyncState {
  if (!row) return { syncing: false }
  const state: SyncState = { syncing: Number(row.pending) > 0 }
  if (row.synced_at !== null) state.lastSyncedAt = Number(row.synced_at)
  if (row.retry_at !== null) {
    state.error = 'Sync interrupted. Retrying automatically.'
    if (row.retry_reason !== null) state.retryReason = row.retry_reason as RetryReason
    if (Number(row.retry_at) > now) state.retryAt = Number(row.retry_at)
  }
  return state
}

function workoutData(row:Row):Workout {
  return {
    at:Number(row.at), legs:Number(row.legs), other:Number(row.other),
    sets:JSON.parse(String(row.sets)),
    ...(row.set_breakdown===null?{}:{setBreakdown:JSON.parse(String(row.set_breakdown))}),
  }
}

function routeChoices(rows:Row[]) {
  return {
    choices:Object.fromEntries(rows.map(row=>[Number(row.km),row.choice as Choice])),
    detourTimes:Object.fromEntries(rows.filter(row=>row.choice==='detour'&&row.detour_at!==null)
      .map(row=>[Number(row.km),Number(row.detour_at)])),
  }
}

const digest = (value: string) => createHash('sha256').update(value).digest('hex')

export class HevyStore {
  private client: Client
  #key: Buffer
  #inFlight = new Map<string, Promise<Tokens>>()

  constructor(client: Client, key: Buffer) {
    if (key.length !== 32) throw new Error('Expected a 32-byte encryption key')
    this.client = client
    this.#key = Buffer.from(key)
  }

  #seal(hevyId: string, tokens: Tokens) {
    if (!tokens.accessToken || !tokens.refreshToken || !Number.isSafeInteger(tokens.expiresAt)) {
      throw new Error('Invalid token response')
    }
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', this.#key, iv)
    cipher.setAAD(Buffer.from(hevyId))
    const payload = JSON.stringify({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, expiresAt: tokens.expiresAt })
    return Buffer.concat([iv, cipher.update(payload), cipher.final(), cipher.getAuthTag()]).toString('base64')
  }

  async #read(userId: string) {
    const [row] = (await this.client.execute('SELECT hevy_id, token_box FROM accounts WHERE id = ?', [userId])).rows
    if (!row) return null
    const hevyId = String(row.hevy_id)
    const box = String(row.token_box)
    const encrypted = Buffer.from(box, 'base64')
    const cipher = createDecipheriv('aes-256-gcm', this.#key, encrypted.subarray(0, 12))
    cipher.setAAD(Buffer.from(hevyId))
    cipher.setAuthTag(encrypted.subarray(-16))
    const clear = Buffer.concat([cipher.update(encrypted.subarray(12, -16)), cipher.final()])
    return { hevyId, box, tokens: JSON.parse(clear.toString()) as Tokens }
  }

  async link(hevyId: string, tokens: Tokens) {
    if (!hevyId) throw new Error('Missing Hevy account')
    const result = await this.client.execute(`
      INSERT INTO accounts (id, hevy_id, token_box) VALUES (?, ?, ?)
      ON CONFLICT (hevy_id) DO UPDATE SET token_box = excluded.token_box RETURNING id`,
    [randomUUID(), hevyId, this.#seal(hevyId, tokens)])
    return String(result.rows[0].id)
  }

  async userId(hevyId: string) {
    const result = await this.client.execute('SELECT id FROM accounts WHERE hevy_id = ?', [hevyId])
    return result.rows.length ? String(result.rows[0].id) : null
  }

  async tokens(userId: string) {
    return (await this.#read(userId))?.tokens ?? null
  }

  freshTokens(userId: string, refresh: Refresh, now = Date.now(), rejectedAccess?: string): Promise<Tokens> {
    const active = this.#inFlight.get(userId)
    if (active) return active
    const request = this.#rotate(userId, refresh, now, rejectedAccess).finally(() => this.#inFlight.delete(userId))
    this.#inFlight.set(userId, request)
    return request
  }

  async #rotate(userId: string, refresh: Refresh, now: number, rejectedAccess?: string) {
    const saved = await this.#read(userId)
    if (!saved) throw new Error('Account disconnected')
    if (saved.tokens.accessToken !== rejectedAccess && saved.tokens.expiresAt > now + 60_000) return saved.tokens
    let updated: Tokens
    try {
      updated = await refresh(saved.tokens.refreshToken)
    } catch (error) {
      // A rejected old token must not revoke a newer login for the same account.
      if (error instanceof Revoked) {
        const deleted = await this.client.execute('DELETE FROM accounts WHERE id = ? AND token_box = ?', [userId, saved.box])
        if (!deleted.rowsAffected) throw new Error('Account changed during refresh')
      } else if ((await this.#read(userId))?.box !== saved.box) throw new Error('Account changed during refresh')
      throw error
    }
    const result = await this.client.execute(
      'UPDATE accounts SET token_box = ? WHERE id = ? AND token_box = ?',
      [this.#seal(saved.hevyId, updated), userId, saved.box],
    )
    if (!result.rowsAffected) throw new Error('Account changed during refresh')
    return updated
  }

  async createSession(userId: string, expiresAt: number) {
    const token = randomBytes(32).toString('base64url')
    await this.client.batch([
      { sql: 'DELETE FROM sessions WHERE expires_at <= ?', args: [Date.now()] },
      { sql: 'INSERT INTO sessions (digest, user_id, expires_at) VALUES (?, ?, ?)', args: [digest(token), userId, expiresAt] },
    ])
    return token
  }

  async session(token: string, now = Date.now()) {
    const result = await this.client.execute('SELECT user_id FROM sessions WHERE digest = ? AND expires_at > ?', [digest(token), now])
    return result.rows.length ? String(result.rows[0].user_id) : null
  }

  async logout(token: string) {
    await this.client.execute('DELETE FROM sessions WHERE digest = ?', [digest(token)])
  }

  async disconnect(userId: string) {
    await this.client.execute('DELETE FROM accounts WHERE id = ?', [userId])
  }

  async saveWorkouts(userId: string, workouts: readonly SavedWorkout[]) {
    return this.#write(userId, workouts, false)
  }

  async replaceWorkouts(userId: string, workouts: readonly SavedWorkout[], job?: Job) {
    return this.#write(userId, workouts, true, job)
  }

  async #write(userId: string, workouts: readonly SavedWorkout[], replace: boolean, job?: Job) {
    // Check account generation and lease in the same atomic batch as the replacement.
    const guard = job
      ? 'SELECT user_id FROM jobs WHERE user_id = ? AND id = ? AND lease = ? AND done = 0'
      : 'SELECT id FROM accounts WHERE id = ?'
    const args = job ? [userId, job.id, job.lease] : [userId]
    const batch: InStatement[] = [{ sql: guard, args }]
    if (replace) batch.push({ sql: `DELETE FROM workouts WHERE user_id IN (${guard})`, args })
    for (const w of workouts) {
      if (!w.id || !Number.isSafeInteger(w.at) || !Number.isFinite(w.legs) || !Number.isFinite(w.other)) {
        throw new Error('Invalid normalized workout')
      }
      batch.push({
        sql: `INSERT INTO workouts (id, at, legs, other, sets, set_breakdown, user_id) SELECT ?, ?, ?, ?, ?, ?, account.*
              FROM (${guard}) AS account WHERE true ON CONFLICT (user_id, id) DO UPDATE SET
              at = excluded.at, legs = excluded.legs, other = excluded.other, sets = excluded.sets,
              set_breakdown = excluded.set_breakdown`,
        args: [w.id, w.at, w.legs, w.other, JSON.stringify(w.sets ?? {}),
          w.setBreakdown === undefined ? null : JSON.stringify(w.setBreakdown), ...args],
      })
    }
    // One revision per successful write, even for same-millisecond edits,
    // a completed empty import or an update that leaves the count unchanged.
    if (replace || workouts.length) batch.push({
      sql: `UPDATE accounts SET workout_revision=workout_revision+1${replace?', synced_at=?':''}
            WHERE id IN (${guard})`,
      args: replace?[Date.now(), ...args]:args,
    })
    return (await this.client.batch(batch, 'write'))[0].rows.length > 0
  }

  async removeWorkout(userId: string, workoutId: string) {
    await this.client.batch([
      {sql:'UPDATE accounts SET workout_revision=workout_revision+1 WHERE id=? AND EXISTS (SELECT 1 FROM workouts WHERE user_id=? AND id=?)',
        args:[userId,userId,workoutId]},
      {sql:'DELETE FROM workouts WHERE user_id=? AND id=?',args:[userId,workoutId]},
    ],'write')
  }

  async workouts(userId: string): Promise<SavedWorkout[]> {
    const result = await this.client.execute('SELECT id, at, legs, other, sets, set_breakdown FROM workouts WHERE user_id = ? ORDER BY at, id', [userId])
    return result.rows.map(row=>({id:String(row.id),...workoutData(row)}))
  }

  async vehicle(userId:string):Promise<Vehicle> {
    const [row]=(await this.client.execute('SELECT vehicle FROM accounts WHERE id=?',[userId])).rows
    return row.vehicle as Vehicle
  }

  async setVehicle(userId:string,vehicle:Vehicle) {
    await this.client.execute('UPDATE accounts SET vehicle=? WHERE id=?',[vehicle,userId])
  }

  async saveChoice(userId: string, vehicle: Vehicle, km: number, choice: Choice, at = Date.now(), effectiveAt = at,
    {revision,previous}: {revision?: number,previous?: PreviousChoice} = {}) {
    // Check the displayed history in the write itself. An import must not
    // slip between reading the revision and inserting or replacing a choice.
    const result = await this.client.execute(`
      INSERT INTO choices (user_id, vehicle, km, choice, decided_at, route_version, detour_at)
      SELECT owner.id, ?, ?, ?, ?, ?, ? FROM accounts AS owner
      LEFT JOIN choices AS prior ON prior.user_id=owner.id AND prior.vehicle=? AND prior.km=? AND prior.route_version=?
      WHERE owner.id=? AND (? IS NULL OR owner.workout_revision=?)
        AND (?=0 OR (prior.choice IS ? AND prior.detour_at IS ?))
      ON CONFLICT (user_id, vehicle, km) DO UPDATE SET choice = excluded.choice, detour_at = excluded.detour_at,
      route_version=excluded.route_version, decided_at = excluded.decided_at WHERE excluded.decided_at >= choices.decided_at
      RETURNING detour_at`,
    [vehicle, km, choice, at, routeVersion, choice==='detour'?effectiveAt:null,
      vehicle, km, routeVersion, userId, revision??null, revision??null,
      previous===undefined?0:1, previous?.choice??null, previous?.detourAt??null])
    const row = result.rows[0]
    if (!row) return null // Superseded by an import or a newer decision.
    return { detourAt: row.detour_at === null ? null : Number(row.detour_at) }
  }

  async decisions(userId: string, vehicle: Vehicle) {
    const result = await this.client.execute('SELECT km, choice, detour_at FROM choices WHERE user_id = ? AND vehicle = ? AND route_version=?', [userId, vehicle,routeVersion])
    return routeChoices(result.rows)
  }

  async enqueue(hevyId: string, eventId: string, workoutId: string, kind: Job['kind'] = 'sync') {
    const result = await this.client.execute(`
      INSERT INTO jobs (id, user_id, event_id, workout_id, kind)
      SELECT ?, id, ?, ?, ? FROM accounts WHERE hevy_id = ?
      ON CONFLICT (user_id, event_id) DO NOTHING`, [randomUUID(), digest(eventId), workoutId, kind, hevyId])
    return result.rowsAffected === 1
  }

  async enqueueSync(userId: string) {
    // An event arriving during an active sync needs one more pass after it completes.
    const result = await this.client.execute(`
      INSERT INTO jobs (id, user_id, workout_id, kind)
      SELECT ?, id, '', 'sync' FROM accounts WHERE id = ? AND NOT EXISTS (
        SELECT 1 FROM jobs WHERE user_id = ? AND event_id IS NULL AND attempts = 0)`,
    [randomUUID(), userId, userId])
    return result.rowsAffected === 1
  }

  async claim(now = Date.now()): Promise<Job | null> {
    // A fresh full import covers every sync already waiting for this account.
    // Keep one durable job through retries and retain the other delivery digests.
    // Never fold a fresh request into an attempt that may resume saved pages.
    const lease = randomUUID()
    const covered = `kind = 'sync' AND done = 0 AND attempts = 0 AND lease IS NULL AND due <= ?
      AND user_id IN (SELECT user_id FROM jobs WHERE done = 0 AND lease = ? AND attempts = 1 AND kind = 'sync')`
    const [result] = await this.client.batch([
      {
        sql: `UPDATE jobs SET lease = ?, due = ?, attempts = attempts + 1 WHERE id = (
          SELECT j.id FROM jobs j WHERE done = 0 AND due <= ?
          AND NOT EXISTS (SELECT 1 FROM jobs busy WHERE busy.user_id = j.user_id
            AND busy.done = 0 AND busy.lease IS NOT NULL AND busy.due > ?)
          ORDER BY lease IS NULL, due, rowid LIMIT 1)
          RETURNING id, user_id, workout_id, kind, attempts, lease`,
        args: [lease, now + 300_000, now, now],
      },
      { sql: `DELETE FROM jobs WHERE event_id IS NULL AND ${covered}`, args: [now, lease] },
      { sql: `UPDATE jobs SET done = 1, workout_id = '' WHERE event_id IS NOT NULL AND ${covered}`, args: [now, lease] },
    ], 'write')
    const row = result.rows[0]
    return row ? {
      id: String(row.id), userId: String(row.user_id), workoutId: String(row.workout_id),
      kind: row.kind as Job['kind'], attempts: Number(row.attempts), lease: String(row.lease),
    } : null
  }

  async checkpoint(job: Job, page: number, total: number, records: SavedWorkout[], catalogHash?: string) {
    const guard = 'SELECT id FROM jobs WHERE user_id = ? AND id = ? AND lease = ? AND done = 0'
    const args = [job.userId, job.id, job.lease]
    const output = await this.client.batch([
      { sql: `DELETE FROM import_pages WHERE job_id IN (${guard}) AND page >= ?`, args: [...args, page] },
      {
        sql: `INSERT INTO import_pages (job_id, page, total, summaries, catalog_hash)
              SELECT id, ?, ?, ?, ? FROM (${guard})`,
        args: [page, total, JSON.stringify(records), catalogHash ?? null, ...args],
      },
    ], 'write')
    if (!output[1].rowsAffected) throw new Error('Import no longer active')
  }

  async checkpoints(job: Job) {
    const pages = await this.client.execute(`
      SELECT page, total, summaries, catalog_hash FROM import_pages JOIN jobs ON jobs.id = job_id
      WHERE user_id = ? AND job_id = ? AND lease = ? ORDER BY page`, [job.userId, job.id, job.lease])
    return pages.rows.map(row => ({
      page: Number(row.page), total: Number(row.total),
      records: JSON.parse(String(row.summaries)) as SavedWorkout[],
      ...(row.catalog_hash === null ? {} : { catalogHash: String(row.catalog_hash) }),
    }))
  }

  async finish(job: Job) {
    await this.client.batch([
      { sql: 'DELETE FROM import_pages WHERE job_id IN (SELECT id FROM jobs WHERE user_id=?) AND EXISTS (SELECT 1 FROM jobs WHERE id=? AND lease=?)',args:[job.userId,job.id,job.lease] },
      { sql: 'DELETE FROM jobs WHERE id = ? AND lease = ? AND event_id IS NULL', args: [job.id, job.lease] },
      { sql: "UPDATE jobs SET done = 1, lease = NULL, workout_id = '', retry_reason = NULL WHERE id = ? AND lease = ?", args: [job.id, job.lease] },
    ])
  }

  async retry(job: Job, nextAttemptAt: number, reason?: RetryReason) {
    await this.client.execute('UPDATE jobs SET lease = NULL, due = ?, retry_reason = ? WHERE id = ? AND lease = ?',
      [nextAttemptAt, reason ?? null, job.id, job.lease])
  }

  async syncState(userId:string,now=Date.now()):Promise<SyncState> {
    return syncStatus((await this.client.execute(syncQuery,[userId])).rows[0],now)
  }

  async accountSnapshot(userId:string,known?:{revision:string,syncedAt:string},recapKey?:(id:string)=>string) {
    // Resolve the account once inside the subquery. When both markers match,
    // the indexed lookup has a null key and reads no workout rows.
    const [state,decisions,history]=await this.client.batch([
      {sql:syncQuery,args:[userId]},
      {sql:'SELECT vehicle, km, choice, detour_at FROM choices WHERE user_id=? AND route_version=?',
        args:[userId,routeVersion]},
      {sql:`SELECT id, at, legs, other, sets, set_breakdown FROM workouts
        WHERE user_id=(SELECT id FROM accounts WHERE id=? AND
          (CAST(workout_revision AS TEXT)<>? OR CAST(COALESCE(synced_at,0) AS TEXT)<>?))
        ORDER BY at, id`,args:[userId,known?.revision??'',known?.syncedAt??'']},
    ],'read')
    const row=state.rows[0]
    if(!row)return null
    const sync=syncStatus(row,Date.now())
    const workoutRevision=Number(row.workout_revision)
    const unchanged=known?.revision===String(workoutRevision)&&known.syncedAt===String(sync.lastSyncedAt??0)
    const routes=Object.keys(masses).map(vehicle=>({
      vehicle,...routeChoices(decisions.rows.filter(d=>d.vehicle===vehicle)),
    }))
    return {
      sync,workoutRevision,vehicle:row.vehicle as Vehicle,
      choices:Object.fromEntries(routes.map(d=>[d.vehicle,d.choices])),
      detourTimes:Object.fromEntries(routes.map(d=>[d.vehicle,d.detourTimes])),
      ...(unchanged?{workoutsUnchanged:true as const}:{count:history.rows.length,workouts:history.rows.map(row=>({
        ...workoutData(row),
        ...(recapKey?{recapKey:recapKey(String(row.id))}:{}),
      }))}),
    }
  }
}
