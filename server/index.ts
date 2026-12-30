import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { readFileSync } from 'node:fs'
import { challengePage } from './challenge.ts'
import { openDatabase } from './database.ts'
import { accountRoutes, callbackPath } from './hevy/routes.ts'
import { readSettings } from './hevy/provider.ts'
import { privacyPage } from './privacy.ts'

const db = await openDatabase('data')
const app = new Hono()
app.get('/api/health', async c => {
  const ok = await db.ready().catch(() => false)
  c.header('Cache-Control', 'no-store')
  return c.json({ ok }, ok ? 200 : 503)
})
const settings=readSettings()
app.get('/privacy',privacyPage(process.env,settings!==null))
app.get('/privacy/',c=>c.redirect('/privacy'))
const shell=readFileSync('dist/index.html','utf8')
const socShell=shell.replace(/<title>.*?<\/title>/,'<title>Breach Press · Lift heavy. Patch often.</title>')
  .replace('</head>', '<link rel="icon" href="/soc-icon.svg" type="image/svg+xml"></head>')
  .replace(/<meta name="description"[^>]*>/,'<meta name="description" content="Lift heavy. Patch often. Turn workouts into repair credits and resolve 48 simulated vulnerabilities across six railway stations." />')
app.get('/soc',c=>{
  c.header('Cache-Control','no-cache')
  return c.html(socShell)
})
app.get('/soc/',c=>c.redirect('/soc'))
for(const race of ['freight','berta','past'] as const){
  app.get('/'+race,challengePage(shell,process.env.APP_URL,race))
  app.get('/'+race+'/',c=>c.redirect('/'+race))
}
const {api,callback,processJob,reconcile}=accountRoutes(db.client,settings)
if(callback) app.get(callbackPath,callback)
app.route('/api',api)
const timer=processJob && setInterval(()=>void processJob().catch(()=>console.error('Job processing failed')),2000)
const syncTimer=reconcile && setInterval(()=>void reconcile().catch(()=>console.error('Reconciliation failed')),6*3600000)
if(reconcile) await reconcile()
app.use('*', serveStatic({
  root:'./dist',
  precompressed:true,
  onFound(_file,c){
    const path=c.req.path
    // A new build gives changed Vite assets new names. HTML and public
    // pictures keep their URLs and must pick up changes on the next visit.
    const versioned=/^\/assets\/[\w.-]+-[\w-]{8}\.(js|css|woff2|bin|svg)$/.test(path)
    c.header('Cache-Control',versioned?'public, max-age=31536000, immutable':'no-cache')
    // serveStatic sets Vary for compressed responses. Include identity too.
    if(versioned&&!path.endsWith('.woff2'))c.header('Vary','Accept-Encoding')
  },
}))

const server = serve({
  fetch: app.fetch,
  hostname: process.env.HOST || '127.0.0.1',
  port: 3000,
}, () => console.log('Journey listening on port 3000. Database startup count:', db.starts))

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    if (timer) clearInterval(timer)
    if (syncTimer) clearInterval(syncTimer)
    server.close(() => db.close())
  })
}
