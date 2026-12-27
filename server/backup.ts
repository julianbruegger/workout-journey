import { constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'

const root = join('data', 'backups')
const filename = 'journey.sqlite'

function requireDirectory(path: string) {
  if (!lstatSync(path).isDirectory()) throw new Error('Expected a directory without symbolic links')
}

function requireDatabase(path: string) {
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.nlink !== 1) throw new Error('Expected a regular database file without links')
}

function verify(file: string) {
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    if (db.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok' ||
        db.prepare('PRAGMA foreign_key_check').get() ||
        !db.prepare('SELECT starts FROM runtime WHERE id = 1').get()) {
      throw new Error('Database integrity or runtime check failed')
    }
  } finally {
    db.close()
  }
}

async function create() {
  const live = join('data', filename)
  requireDatabase(live)
  mkdirSync(root, { recursive: true, mode: 0o700 })
  requireDirectory(root)
  const folder = mkdtempSync(join(root, `snapshot-${Date.now()}-`))
  const file = join(folder, filename)
  const source = new DatabaseSync(live, { readOnly: true, timeout: 5000 })
  try {
    await backup(source, file)
  } finally {
    source.close()
  }
  // Make the snapshot independent of WAL sidecars before exporting it.
  const snapshot = new DatabaseSync(file)
  try {
    snapshot.exec('PRAGMA journal_mode = DELETE')
  } finally {
    snapshot.close()
  }
  verify(file)
  console.log(basename(folder))
}

async function rehearse(id: string) {
  if (!/^snapshot-\d{13}-[a-zA-Z0-9]{6}$/.test(id)) throw new Error('Invalid snapshot ID')
  requireDirectory(root)
  const folder = join(root, id)
  requireDirectory(folder)
  const entries = readdirSync(folder)
  if (entries.length !== 1 || entries[0] !== filename) throw new Error('Expected a standalone snapshot')
  const source = join(folder, filename)
  requireDatabase(source)
  const target = mkdtempSync(join(root, 'rehearsal-'))
  const copy = join(target, filename)
  copyFileSync(source, copy, constants.COPYFILE_EXCL)
  verify(copy)
  // Exercise startup and migrations on the disposable copy only.
  const { openDatabase } = await import('./database.ts')
  const db = await openDatabase(target)
  try {
    if (!await db.ready()) throw new Error('Restore readiness check failed')
  } finally {
    db.close()
  }
  console.log('Restore verified in', target)
}

const [action, id, ...extra] = process.argv.slice(2)
requireDirectory('data')
if (action === 'create' && id === undefined) await create()
else if (action === 'rehearse' && id && !extra.length) await rehearse(id)
else throw new Error('Usage: node server/backup.ts create | rehearse <snapshot-id>')
