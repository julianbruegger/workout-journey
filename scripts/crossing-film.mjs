import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {copyFile,mkdir} from 'node:fs/promises'
import {chromium} from '@playwright/test'
import {obstacles,routeVersion} from '../src/game/engine.ts'
import {tour} from '../src/game/timeline.ts'

const url=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3000')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname),'Use a local demo')
const proof=process.argv.includes('--proof')
const finish=process.argv.includes('--finish')
const file=finish?'your-finish':'final-crossing'
const movie='test-results/'+file+'.mp4'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch()
let encoder
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  await page.route('**/*',route=>{
    const target=new URL(route.request().url())
    if(target.origin!==url.origin||route.request().method()!=='GET')return route.abort()
    if(target.pathname==='/api/account')return route.fulfill({json:{enabled:false,connected:false}})
    return target.pathname.startsWith('/api/')?route.abort():route.continue()
  })
  if(finish){
    const choices=Object.fromEntries(obstacles.map(o=>[o.km,o.km===65?'wait':'detour']))
    await page.addInitScript(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{
      key:'narvik.demo.v'+routeVersion,
      data:{vehicle:'rail-bike',workouts:tour,choices:{'rail-bike':choices},clock:tour.at(-1).at},
    })
  }
  await page.goto(url.origin)
  const button=name=>page.getByRole('button',{name,exact:true})
  if(!finish)await button('Route').click()
  await button(finish?'Watch your finish':'Preview the last 80 km').click()
  const dialog=page.getByRole('dialog',{name:finish?'Your finish':'Final crossing preview'})
  await dialog.locator('.pass-view[data-mode="3D"]').waitFor()
  const slider=dialog.locator('input[type=range]')
  assert.deepEqual(await dialog.locator('dd').allTextContents(),
    finish?['10 km on this stretch','54 t leg power']:['54 t leg power','48 t rolling power'])
  await page.addStyleTag({content:`
    .pass-preview .pass-title button,.pass-preview .pass-fares .lucide:last-of-type,
    .pass-preview .pass-timeline button{display:none}
    .pass-preview .pass-timeline input{position:absolute;opacity:0;width:1px}
    .pass-preview .pass-title .eyebrow{font-size:15px}
    .pass-preview .brand{font-size:35px;color:var(--paper)}
    .pass-preview .brand i{color:var(--gold)}
    .pass-controls{display:flex;align-items:center;gap:48px;height:90px;padding-block:12px}
    .pass-fares{flex:1;margin:0}
    .pass-preview .pass-fares label{border:0;padding:0;font-size:23px}
    .pass-preview .pass-fares dl{font-size:22px;gap:48px}
    .pass-preview .pass-fares dt{font-size:17px}
    .pass-timeline{order:1}
    .pass-timeline strong{width:150px;text-align:right;font-size:25px;color:var(--red)}
  `})
  await page.evaluate(async()=>{
    document.querySelector('.pass-title').append(document.querySelector('.brand').cloneNode(true))
    await document.fonts.ready
  })
  await page.mouse.move(0,0)
  const result=proof?null:once(encoder=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','24',
    '-i','pipe:0','-an','-c:v','libx264','-threads','2','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',movie],
    {stdio:['pipe','ignore','inherit'],windowsHide:true}),'close')
  async function capture(name,copies=1){
    const bytes=await page.screenshot({path:name?'test-results/'+(finish?'finish':'crossing')+'-'+name+'.png':undefined})
    if(encoder)for(let i=0;i<copies;i++)if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
  }
  await capture('pass',12)
  if(proof){
    for(const km of [20,40,60,80]){
      await slider.fill(String(km))
      await capture(km)
    }
  }else{
    const start=Date.UTC(2026,0,1)
    await page.clock.install({time:new Date(start)})
    await page.clock.pauseAt(new Date(start+60000))
    await dialog.locator('.pass-timeline button').evaluate(b=>b.click())
    await dialog.locator('button[aria-label="Pause crossing"]').waitFor({state:'attached'})
    await page.clock.fastForward(17)
    let elapsed=0
    for(let i=1;i<=288;i++){
      const at=Math.round(i*12000/288)
      await page.clock.fastForward(at-elapsed)
      elapsed=at
      if(i%72===0)console.log('Frame',i,'at',await slider.inputValue(),'km')
      await capture(i%72===0?i/72*20:undefined)
    }
    await page.clock.fastForward(50)
    assert.equal(await slider.inputValue(),'80')
    if(finish){
      assert.equal(await dialog.locator('h2').textContent(),'Narvik · Day 262')
      assert.equal(await dialog.locator('label span').innerText(),'Workout 64')
    }
    await capture('arrival',36)
    encoder.stdin.end()
    assert.equal((await result)[0],0)
    await copyFile(movie,'docs/'+file+'.mp4')
    console.log(file+' · 336 frames at 24 fps')
  }
}finally{
  if(encoder&&encoder.exitCode===null)encoder.kill()
  await browser.close()
}
