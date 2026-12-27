import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {cpSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const dir=mkdtempSync(join(tmpdir(),'journey-demo-'))
const project='narvik-smoke-'+randomUUID()
const env={...process.env,COMPOSE_PROFILES:'',JOURNEY_PORT:'0',APP_URL:'https://railway.example'}
delete env.COMPOSE_ENV_FILES
delete env.COMPOSE_FILE
function compose(...args){
  return execFileSync('docker',['compose','-p',project,'-f','compose.yaml',...args],{
    cwd:dir,env,encoding:'utf8',stdio:['ignore','pipe','inherit']
  }).trim()
}
let started=false
try{
  for(const item of ['compose.yaml','.dockerignore','Dockerfile','package.json','package-lock.json','index.html','vite.config.ts','tsconfig.json','server','src','public']){
    cpSync(item,join(dir,item),{recursive:true,filter:name=>!/(^|[\\/])\.env|\.(sqlite|db)/.test(name)})
  }
  assert.equal(compose('config','--services'),'app')
  started=true
  compose('up','--build','-d','--wait','app')
  const endpoint=compose('port','app','3000')
  assert.match(endpoint,/^127\.0\.0\.1:\d+$/)
  const base='http://'+endpoint
  const read=async (route,encoding='identity')=>{
    const response=await fetch(base+route,{
      headers:{'Accept-Encoding':encoding},redirect:'error',signal:AbortSignal.timeout(10000),
    })
    assert.equal(response.status,200,route)
    return response
  }
  assert.deepEqual(await (await read('/api/health')).json(),{ok:true})
  const account=await read('/api/account','gzip, br')
  assert.match(account.headers.get('cache-control')??'',/no-store/)
  assert.equal(account.headers.get('content-encoding'),null)
  assert.deepEqual(await account.json(),{enabled:false,connected:false})
  const privacy=await read('/privacy')
  assert.equal(privacy.headers.get('set-cookie'),null)
  assert.match(await privacy.text(),/Hevy sign-in is currently off/)
  const home=await read('/')
  assert.equal(home.headers.get('cache-control'),'no-cache')
  const html=await home.text()
  const assets=new Set(Array.from(html.matchAll(/(?:href|src)="(\/assets\/[\w.-]+)"/g),m=>m[1]))
  for(const name of ['freight','berta','past']){
    const challenge=await read('/'+name)
    assert.equal(challenge.headers.get('set-cookie'),null)
    assert.equal(challenge.headers.get('cache-control'),'no-cache')
    const invitation=await challenge.text()
    const imagePath='/'+name+'-preview.jpg'
    assert.ok(invitation.includes('property="og:image" content="https://railway.example'+imagePath+'"'))
    assert.ok(invitation.includes('property="og:url" content="https://railway.example/'+name+'"'))
    assert.match(invitation,name==='past'?/<noscript>.*Race Your Past Self.*117 tonnes/s:
      name==='berta'?/<noscript>.*Beat Berta.*hungry cow/s:/<noscript>.*400-tonne train/s)
    assert.ok(!html.includes(imagePath))
    const image=await read(imagePath)
    assert.match(image.headers.get('content-type')??'',/^image\/jpeg/)
    assert.equal(image.headers.get('cache-control'),'no-cache')
    assert.equal(image.headers.get('set-cookie'),null)
    assert.ok(Buffer.from(await image.arrayBuffer()).equals(readFileSync(join(dir,'public',imagePath.slice(1)))))
    for(const asset of assets)assert.ok(invitation.includes(asset),name+' challenge is missing '+asset)
    const slash=await fetch(base+'/'+name+'/',{redirect:'manual',signal:AbortSignal.timeout(10000)})
    assert.equal(slash.status,302)
    assert.equal(slash.headers.get('location'),'/'+name)
  }
  assert.ok([...assets].some(asset=>asset.endsWith('.js')) && [...assets].some(asset=>asset.endsWith('.css')))
  const sources=new Map([
    ['atlas.svg','src/atlas.svg'],
    ...['alps','arctic','europe'].map(name=>[name+'.bin','src/miniature/'+name+'.bin']),
  ])
  const clip=await read('/past.mp4')
  assert.match(clip.headers.get('content-type')??'',/^video\/mp4/)
  assert.ok(Buffer.from(await clip.arrayBuffer()).equals(readFileSync(join(dir,'public','past.mp4'))))
  const modules=new Set(['diorama','relief','raceScene','stationPhoto','PastRacePlayer','alpineFilm','regionalFilm','passFilm'])
  // Follow Vite's local chunk references, including circular imports. The first
  // HTML page alone doesn't reference the 3D models or elevation grids.
  for(const path of assets){
    const response=await read(path)
    const bytes=Buffer.from(await response.arrayBuffer())
    assert.ok(bytes.length,path+' is empty')
    const name=path.slice('/assets/'.length).replace(/-[\w-]+(?=\.)/,'')
    const type=response.headers.get('content-type')??''
    const immutable='public, max-age=31536000, immutable'
    assert.equal(response.headers.get('cache-control'),immutable,path)
    assert.equal(response.headers.get('content-encoding'),null,path)
    assert.equal(response.headers.get('vary'),'Accept-Encoding',path)
    // Node fetch decodes the body but preserves the wire length in the headers.
    for(const encoding of ['br','gzip']){
      const encoded=await read(path,encoding)
      assert.equal(encoded.headers.get('content-type'),type,path)
      assert.equal(encoded.headers.get('cache-control'),immutable,path)
      assert.equal(encoded.headers.get('content-encoding'),encoding,path)
      assert.equal(encoded.headers.get('vary'),'Accept-Encoding',path)
      const size=Number(encoded.headers.get('content-length'))
      assert.ok(size>0&&size<bytes.length,path+' should shrink with '+encoding)
      assert.ok(Buffer.from(await encoded.arrayBuffer()).equals(bytes),encoding+' changed '+path)
    }
    if(path.endsWith('.css'))assert.match(type,/^text\/css\b/,path)
    if(path.endsWith('.js')){
      assert.match(type,/^(text|application)\/javascript\b/,path)
      modules.delete(name.slice(0,-3))
      for(const match of bytes.toString().matchAll(/(?:assets\/|\.\/)([\w-]+\.(?:js|css|bin|svg))\b/g)){
        assets.add('/assets/'+match[1])
      }
    }
    if(sources.has(name)){
      assert.ok(bytes.equals(readFileSync(join(dir,sources.get(name)))),path+' differs from its source')
      sources.delete(name)
    }
  }
  assert.deepEqual([...modules],[],'Missing 3D modules')
  assert.deepEqual([...sources.keys()],[],'Missing map assets')
  console.log('Verified original, gzip and Brotli delivery for '+assets.size+' assets.')
  console.log('Clean local Compose boot passed with three race pages and images, journey, relief, regional rides, race and postcard modules, atlas and three original elevation grids.')
} finally {
  try {if(started) compose('down','--volumes','--rmi','local')}
  finally{rmSync(dir,{recursive:true,force:true})}
}
