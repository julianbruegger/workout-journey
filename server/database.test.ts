import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import test from 'node:test'

test('the initial migration runs once and the runtime record survives reopening', async t => {
  mkdirSync('data', { recursive: true })
  const folder = mkdtempSync('data/test-')
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  // Separate processes model real restarts and release native SQLite handles on Windows.
  function start() {
    return execFileSync(process.execPath, ['--input-type=module', '-e', `
      import { openDatabase } from './server/database.ts'
      const db = await openDatabase(process.argv[1])
      console.log(db.starts, await db.ready())
      db.close()
    `, folder], { encoding: 'utf8' }).trim()
  }
  assert.equal(start(), '1 true')
  assert.equal(start(), '2 true')
})
