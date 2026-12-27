import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test, { type TestContext } from 'node:test'

function fixture(t: TestContext) {
  const cwd = mkdtempSync(join(tmpdir(), 'journey-backup-'))
  const data = join(cwd, 'data')
  mkdirSync(data)
  cpSync('server/migrations', join(cwd, 'server/migrations'), { recursive: true })
  const live = join(data, 'journey.sqlite')
  const backups = join(data, 'backups')
  const run = (...args: string[]) => execFileSync(process.execPath,
    [resolve('server/backup.ts'), ...args], { cwd, encoding: 'utf8', stdio: 'pipe' }).trim()
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  return { cwd, data, live, backups, run }
}

test('online snapshot includes committed WAL transactions and restores into a separate database', t => {
  const { cwd, live, backups, run } = fixture(t)
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { openDatabase } from '${new URL('./database.ts', import.meta.url)}'
    const db = await openDatabase('data')
    db.close()
  `], { cwd })
  const writer = new DatabaseSync(live)
  try {
    writer.exec(`
      PRAGMA wal_autocheckpoint = 0;
      CREATE TABLE sample (id INTEGER PRIMARY KEY);
      INSERT INTO sample VALUES (1);
      BEGIN IMMEDIATE;
      INSERT INTO sample VALUES (2);
    `)
    assert.ok(statSync(live + '-wal').size > 0)
    const id = run('create')
    writer.exec('COMMIT')
    const snapshot = join(backups, id, 'journey.sqlite')
    const before = readFileSync(snapshot)
    assert.match(run('rehearse', id), /Restore verified/)
    assert.deepEqual(readFileSync(snapshot), before)
    const restored = readdirSync(backups).find(name => name.startsWith('rehearsal-'))
    assert.ok(restored)
    const copy = new DatabaseSync(join(backups, restored, 'journey.sqlite'), { readOnly: true })
    try {
      assert.equal(copy.prepare('SELECT count(*) AS n FROM sample').get()?.n, 1)
      assert.equal(copy.prepare('SELECT starts FROM runtime').get()?.starts, 2)
      assert.equal(copy.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok')
    } finally {
      copy.close()
    }
    assert.equal(writer.prepare('SELECT count(*) AS n FROM sample').get()?.n, 2)
    assert.equal(writer.prepare('SELECT starts FROM runtime').get()?.starts, 1)
    assert.notEqual(run('create'), id)
    assert.deepEqual(readFileSync(snapshot), before)
  } finally {
    writer.close()
  }
})

test('reject missing databases, malformed IDs, linked folders and damaged backups', t => {
  const { data, backups, run } = fixture(t)
  assert.throws(() => run('create'))
  assert.deepEqual(readdirSync(data), [])
  mkdirSync(backups)
  assert.throws(() => run('rehearse', '../journey.sqlite'), /Invalid snapshot ID/)
  const linked = 'snapshot-1234567890123-abcdef'
  symlinkSync(data, join(backups, linked), 'junction')
  assert.throws(() => run('rehearse', linked), /without symbolic links/)
  const damaged = 'snapshot-1234567890123-abcdeg'
  mkdirSync(join(backups, damaged))
  writeFileSync(join(backups, damaged, 'journey.sqlite'), 'corrupt')
  assert.throws(() => run('rehearse', damaged), /not a database/)
})
