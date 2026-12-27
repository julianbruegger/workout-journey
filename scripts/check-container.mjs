import { execFileSync } from 'node:child_process'
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'

// No live volume, provider traffic, host port or operator credentials.
const dir=mkdtempSync(join(tmpdir(),'journey-settings-'))
try {
  writeFileSync(join(dir,'hevy_client'),'synthetic')
  writeFileSync(join(dir,'journey_key'),randomBytes(32).toString('base64'))
  const script=`
    import { readSettings } from './server/hevy/provider.ts'
    import { accountRoutes } from './server/hevy/routes.ts'
    import { openDatabase } from './server/database.ts'
    import assert from 'node:assert/strict'
    const db=await openDatabase('data')
    const {api}=accountRoutes(db.client,readSettings())
    assert.deepEqual(await (await api.request('/account')).json(),{enabled:true,connected:false})
    const r=await api.request('/hevy/connect')
    assert.equal(new URL(r.headers.get('location')).searchParams.get('redirect_uri'),'https://test.invalid/callback')
    assert.match(r.headers.get('set-cookie'),/Secure/)
    db.close()
  `
  execFileSync('docker',['run','--rm','--network','none','--mount','type=bind,src='+dir+',dst=/run/secrets,readonly',
    '-e','HEVY_ENABLED=true','-e','HEVY_CLIENT_ID=synthetic','-e','APP_URL=https://test.invalid',
    process.env.JOURNEY_REHEARSAL_IMAGE || 'workout-journey-app:latest','node','--input-type=module','-e',script],{stdio:'inherit'})
  console.log('Offline container account configuration passed')
} finally {rmSync(dir,{force:true,recursive:true})}
