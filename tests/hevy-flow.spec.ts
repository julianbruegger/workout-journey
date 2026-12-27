import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:https'
import { join } from 'node:path'
import { getRequestListener } from '@hono/node-server'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { Hono } from 'hono'
import { html } from 'hono/html'
import { accountRoutes } from '../server/hevy/routes.ts'

// A fresh self-signed certificate, kept in memory and used only by this test.
function certificate() {
  const gitSSL = join(process.env.ProgramFiles ?? '', 'Git', 'usr', 'bin', 'openssl.exe')
  const openssl = process.platform === 'win32' && existsSync(gitSSL) ? gitSSL : 'openssl'
  return execFileSync(openssl, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
    '-subj', '/CN=localhost', '-keyout', '-'], { stdio: ['ignore', 'pipe', 'pipe'] })
}

function fakeHevy() {
  const history={reportedTotal:1,weight:100,editDuringCount:false}
  const end_time=new Date(Date.now()-60000).toISOString()
  const provider: typeof fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/token' && (init?.body as URLSearchParams).get('code') === 'accepted') {
      return Response.json({ user_id: 'synthetic', access_token: 'access', refresh_token: 'refresh', expires_in: 3600 })
    }
    if (new Headers(init?.headers).get('Authorization') !== 'Bearer access') return new Response(null, {status:401})
    if (url.pathname === '/v1/exercise_templates') return Response.json({
      page_count: 1, exercise_templates: [{id:'press', primary_muscle_group:'chest', type:'weight_reps'}],
    })
    if (url.pathname === '/v1/workouts/count') {
      if(history.editDuringCount){
        history.weight=105
        history.editDuringCount=false
      }
      return Response.json({workout_count:history.reportedTotal})
    }
    const workout={id:'first',end_time,exercises:[
        {exercise_template_id:'press', sets:[
          ...Array(42).fill({type:'normal', weight_kg:history.weight, reps:10}),
          {type:'warmup',weight_kg:50,reps:10}, {type:'normal',reps:10}, {type:'normal',reps:0},
        ]},
        {exercise_template_id:'missing',sets:[{type:'normal',weight_kg:200,reps:10}]},
      ]}
    if (url.pathname === '/v1/workouts/events') return Response.json({page:1,page_count:1,events:[{type:'updated',workout}]})
    if (url.pathname === '/v1/workouts') return Response.json({page_count:1,workouts:[workout]})
    throw Error('Unexpected provider request')
  }
  return {history,provider}
}

test.use({ignoreHTTPSErrors:true})

test('HTTPS journey connects, imports, resumes after sign-out and deletes only after confirmation', async ({page, context})=>{
  test.setTimeout(60000)
  const assets = new URL(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  if (!['127.0.0.1','localhost','[::1]'].includes(assets.hostname)) throw Error('Use a loopback JOURNEY_URL')
  const app = new Hono()
  const pem = certificate()
  const server = createServer({cert:pem,key:pem},getRequestListener(app.fetch,{overrideGlobalObjects:false}))
  const db = createClient({url:'file::memory:'})
  try {
    await migrate(drizzle(db), {migrationsFolder:'server/migrations'})
    await db.execute('PRAGMA foreign_keys = ON')
    const rows = async (table:string) => (await db.execute('SELECT COUNT(*) AS n FROM '+table)).rows[0].n
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('Missing HTTPS test port')
    const origin = 'https://127.0.0.1:'+address.port
    const consentOrigin = 'https://localhost:'+address.port
    const {history,provider}=fakeHevy()
    const {api, callback, processJob} = accountRoutes(db, {origin,clientId:'example',secret:'synthetic',key:randomBytes(32)},provider)
    app.get('/callback',callback!)

    // Keep the production state cookie and redirect parameters. Only the consent page is local.
    app.use('/api/hevy/connect', async (c,next)=>{
      await next()
      const target = new URL(c.res.headers.get('location')!)
      if (target.origin+target.pathname !== 'https://hevy.com/oauth/authorize') return c.text('Invalid redirect',500)
      c.res.headers.set('location',consentOrigin+'/consent'+target.search)
    })
    app.get('/consent', c=>{
      const callback = c.req.query('redirect_uri')
      if (callback !== origin+'/callback' || c.req.query('client_id') !== 'example' || c.req.header('cookie')) {
        return c.text('Invalid consent request',400)
      }
      return c.html(html`<form action="${callback}">
        <input type="hidden" name="state" value="${c.req.query('state')}">
        <button name="error" value="access_denied">Decline</button>
        <button name="code" value="accepted">Allow</button>
      </form>`)
    })
    app.route('/api',api)
    app.get('*', async c=>{
      const url = new URL(assets.origin)
      url.pathname = c.req.path
      if (url.pathname.startsWith('/api/')) return c.notFound()
      const asset = await fetch(url,{redirect:'error'})
      return new Response(asset.body,{status:asset.status,headers:{'Content-Type':asset.headers.get('content-type')!}})
    })
    await context.route('**/*',route=>[origin,consentOrigin].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort())
    const cookies = ()=>context.cookies(origin)
    const click = (name:string|RegExp)=>page.getByRole('button',{name,exact:true}).click()
    const signedOut = page.getByRole('button',{name:/Connect Hevy/})
    const connect = async (answer:'Allow'|'Decline')=>{
      await signedOut.click()
      await page.getByRole('link',{name:'Continue to Hevy'}).click()
      await expect(page.getByRole('button',{name:answer})).toBeVisible()
      expect(await cookies()).toMatchObject([{name:'__Host-hevy-state',httpOnly:true,secure:true,sameSite:'Lax'}])
      // Wait for the account check before inspecting the hydrated controls.
      const [account]=await Promise.all([
        page.waitForResponse(origin+'/api/account'),
        click(answer),
      ])
      expect(account.status()).toBe(200)
      expect(await account.json()).toMatchObject({enabled:true,connected:answer==='Allow'})
      if (answer === 'Allow') await expect(page.getByRole('button',{name:/My Hevy/})).toBeVisible()
      else await expect(signedOut).toBeVisible()
    }

    await page.goto(origin)
    await connect('Decline')
    await expect(page.getByRole('alert')).toContainText('sign-in was cancelled')
    expect(await cookies()).toHaveLength(0)
    expect(await rows('accounts')).toBe(0)
    await connect('Allow')
    expect(await cookies()).toMatchObject([{name:'__Host-journey',httpOnly:true,secure:true,sameSite:'Lax'}])
    expect(await page.evaluate(()=>document.cookie)).toBe('')
    await expect(page.locator('.import-strip')).toContainText('Importing your Hevy workouts')
    await expect(page).toHaveURL(origin+'/')
    await processJob!()
    await expect(page.locator('h1')).toHaveText('Hauenstein',{timeout:10000})
    await expect(page.locator('.import-strip')).toContainText('1 workout imported')
    await expect(page.locator('.import-strip')).toContainText('1 set left out')
    await click('Dismiss')
    await expect(page.locator('.import-strip')).toHaveCount(0)
    // Exercise the compact protocol with the real account handler, SQLite
    // and the browser that accepted the complete import.
    const [check]=await Promise.all([
      page.waitForResponse(r=>r.url()===origin+'/api/account'&&r.request().headers()['x-journey-workout-revision']==='1'),
      page.evaluate(()=>window.dispatchEvent(new Event('online'))),
    ])
    const idle=await check.json()
    expect(idle).toMatchObject({workoutsUnchanged:true,workoutRevision:1,syncing:false,vehicle:'rail-bike'})
    expect(idle.workouts).toBeUndefined()
    await click('Trip log')
    await page.locator('.workout-history summary').click()
    const counts=page.locator('.workout-history .set-details dl div')
    await expect(counts).toHaveText(['Counted sets43','With lifting volume42','Muscle checks only1',
      'Excluded sets3','Warm-ups1','Unmatched exercise or muscle1','Incomplete or unsupported1'])
    await expect(page.locator('.session-details')).toContainText('Distance saved5 km')
    await click('Journey')
    await click(/My Hevy/)
    history.reportedTotal=2
    await click('Sync now')
    const dialog=page.getByRole('dialog')
    await expect(dialog).toContainText('Checking for workout changes')
    await processJob!()
    await expect(dialog).toContainText('didn’t match Hevy’s count',{timeout:10000})
    await expect(dialog).toContainText('Automatic retry')
    await click('Close')
    await expect(page.locator('.import-strip')).toContainText('last complete trip')
    await expect(page.locator('h1')).toHaveText('Hauenstein')
    // The next count matches, but the lifter edits a set just before the final check.
    history.reportedTotal=1
    history.editDuringCount=true
    await db.execute('UPDATE jobs SET due=0')
    await processJob!()
    await page.reload()
    await expect(page.locator('.import-strip')).toContainText('last complete trip')
    await click(/My Hevy/)
    await expect(dialog).toContainText('history changed during import')
    await click('Close')
    await click('Trip log')
    await expect(page.locator('.session-details')).toContainText('Distance saved5 km')
    await click('Journey')
    // Publish the edited workout after the click, before the choice reaches
    // the actual route handler. A late response must not record the bypass.
    await page.route(origin+'/api/choice',async request=>{
      await db.execute('UPDATE jobs SET due=0')
      await processJob!()
      await request.continue()
    },{times:1})
    const [late]=await Promise.all([page.waitForResponse(origin+'/api/choice'),click(/Take detour/)])
    expect(late.request().headers()['x-journey-workout-revision']).toBe('1')
    expect(late.status()).toBe(412)
    expect(await rows('choices')).toBe(0)
    await expect(page.getByRole('alert')).toContainText('Choice not saved')
    await expect(page.locator('#journey-info')).toContainText('8.5 km saved')
    await click('Dismiss')
    await expect(page.locator('h1')).toHaveText('Hauenstein')
    await expect(page.locator('.import-strip')).toHaveCount(0)
    await click('Trip log')
    await expect(page.locator('.session-details')).toContainText('Distance saved8.5 km')
    await click('Journey')
    // Two tabs saw an unanswered signal after the import. The second
    // request arrives after the first tab has committed a wait.
    const other=await context.newPage()
    await other.goto(origin)
    const otherChoice=other.getByRole('button',{name:/Take detour/})
    await expect(otherChoice).toBeVisible()
    const [waited]=await Promise.all([page.waitForResponse(origin+'/api/choice'),click('Wait')])
    expect(waited.request().headers()['x-journey-workout-revision']).toBe('2')
    expect(await waited.json()).toEqual({ok:true,detourAt:null})
    await expect(page.getByText('Waiting for a workout')).toBeVisible()
    const [superseded]=await Promise.all([other.waitForResponse(origin+'/api/choice'),otherChoice.click()])
    expect(superseded.request().postDataJSON().previous).toBeNull()
    expect(superseded.status()).toBe(412)
    await expect(other.getByText('Waiting for a workout')).toBeVisible()
    await expect(other.getByRole('alert')).toContainText('Choice not saved')
    expect((await db.execute('SELECT choice FROM choices')).rows[0].choice).toBe('wait')
    await other.close()
    await page.reload()
    await expect(page.getByText('Waiting for a workout')).toBeVisible()
    const [bypassed]=await Promise.all([page.waitForResponse(origin+'/api/choice'),click(/Take detour/)])
    expect(bypassed.request().postDataJSON().previous).toEqual({choice:'wait'})
    const stored=await db.execute("SELECT choice, detour_at FROM choices WHERE vehicle='rail-bike' AND km=65")
    expect(stored.rows).toHaveLength(1)
    expect(stored.rows[0].choice).toBe('detour')
    expect(Number(stored.rows[0].detour_at)).toBeGreaterThan(0)
    expect(await bypassed.json()).toEqual({ok:true,detourAt:Number(stored.rows[0].detour_at)})
    await expect(page.locator('h1')).toHaveText('Taking the scenic route')
    await click(/My Hevy/)
    await expect(page.getByRole('dialog')).toContainText('Last synced on')
    await page.locator('.account-sets summary').click()
    await expect(page.locator('.account-sets')).toContainText('Counted sets43')
    await expect(page.locator('.account-sets')).toContainText('Excluded sets3')
    await click('Sign out')
    await expect(signedOut).toBeVisible()
    await expect(page.locator('.set-details')).toHaveCount(0)
    expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('setBreakdown')
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(await cookies()).toHaveLength(0)
    expect(await rows('sessions')).toBe(0)
    expect(await rows('workouts')).toBe(1)

    await connect('Allow')
    await expect(page.locator('h1')).toHaveText('Taking the scenic route')
    await click(/My Hevy/)
    await click('Disconnect & erase')
    await click('Cancel')
    expect(await rows('accounts')).toBe(1)
    expect(await rows('jobs')).toBe(1)
    await click('Disconnect & erase')
    await click('Confirm & erase')
    await expect(signedOut).toBeVisible()
    expect(await cookies()).toHaveLength(0)
    for(const table of ['accounts','sessions','workouts','choices','jobs']) expect(await rows(table)).toBe(0)
  } finally {
    server.close()
    server.closeAllConnections()
    db.close()
  }
})
