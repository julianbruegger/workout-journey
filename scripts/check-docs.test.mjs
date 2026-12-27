import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('documentation gate checks local, staged and CI changes independently', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'journey-docs-'))
  t.after(() => rmSync(cwd, {recursive:true, force:true}))
  const git = (...args) => execFileSync('git', args, { cwd, encoding:'utf8' }).trim()
  const write = (file, text) => writeFileSync(join(cwd,file), text)
  function check(expected, mode=[], base='') {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('./check-docs.mjs', import.meta.url)), ...mode],
      {cwd, encoding:'utf8', env:{...process.env, BASE_SHA:base}})
    assert.equal(result.status, expected, result.stderr)
  }
  git('init','-q')
  git('config','core.autocrlf','false')
  mkdirSync(join(cwd,'docs'))
  write('docs/status.md','Available')
  check(0)
  write('app.ts','export const version = 1')
  check(1)
  const changelog = '# Changelog\n\n## Unreleased\n\n- Added version\n\n## 0.1\n'
  write('CHANGELOG.md',changelog)
  check(1)
  git('add','.')
  write('docs/runtime.md','The app exposes a version for support.')
  check(0)
  check(1,['--staged'])
  git('add','.')
  check(0,['--staged'])
  write('CHANGELOG.md','# Changelog\n## Unreleased\n\n## 0.1\n- Previous release\n')
  check(1)
  check(0,['--staged'])
  const commit = () => git('-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','--no-gpg-sign','-qm','fixture')
  commit()
  check(0,['--ci'],'0'.repeat(40))
  const base = git('rev-parse','HEAD')
  write('app.ts','export const version = 2')
  write('docs/runtime.md','The app exposes the version and build date for support.\n')
  write('CHANGELOG.md',changelog+'- A correction to the previous release\n')
  git('add','.')
  check(1,['--staged'])
  commit()
  check(1,['--ci'],base)
  write('CHANGELOG.md',changelog.replace('## 0.1','### Changed\n- Added date\n\n## 0.1'))
  check(1,['--ci'],base)
  write('app.ts','export const version = 3')
  write('docs/runtime.md','The version and date are shown in the footer.\n')
  check(0)
  git('add','.')
  check(0,['--staged'])
  commit()
  check(0,['--ci'],base)
})
