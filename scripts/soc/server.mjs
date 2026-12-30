// Use the real production server with a fresh, disposable database, even
// when the developer already has an app database or a Hevy configuration.
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const sandbox = mkdtempSync(join(tmpdir(), 'breach-press-'))
process.on('exit', () => {
  process.chdir(root)
  rmSync(sandbox, {recursive:true, force:true})
})
for (const dir of ['dist', 'server']) symlinkSync(join(root,dir), join(sandbox,dir), 'junction')
process.chdir(sandbox)
process.env.HOST = '127.0.0.1'
process.env.HEVY_ENABLED = 'false'
process.env.APP_URL = 'http://127.0.0.1:3000'
await import('../../server/index.ts')
