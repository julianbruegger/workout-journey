import assert from 'node:assert/strict'
import {copyFile,mkdir} from 'node:fs/promises'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {chromium} from '@playwright/test'

// Run the real challenge on a synthetic browser with no external requests.
const url=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3000/')
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname),'Use a local app')
const proof=process.argv.includes('--proof')
const lunch=process.argv.includes('--berta')
const file=lunch?'beat-berta.mp4':'freight-race.mp4'
const path='test-results/'+file
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch()
let encoder
try{
  const page=await browser.newPage({viewport:{width:600,height:750},deviceScaleFactor:1.8,reducedMotion:'no-preference'})
  await page.route('**/*',route=>{
    const req=route.request()
    const target=new URL(req.url())
    if(req.method()!=='GET'||target.origin!==url.origin)return route.abort()
    if(target.pathname==='/api/account')return route.fulfill({json:{enabled:false,connected:false}})
    return target.pathname.startsWith('/api/')?route.abort():route.continue()
  })
  await page.goto(url.origin+(lunch?'/berta':'/freight'))
  const race=page.locator('dialog.race')
  await race.locator('.race-track[data-mode="3d"]').waitFor()
  if(lunch)await race.getByLabel('Race workout').selectOption({label:'Sample workout · 2.4 t'})
  // Keep the camera in one place as the question gives way to the scoreboard.
  await page.addStyleTag({content:`
    dialog.race[open]{inset:0;margin:0;width:600px;height:750px;max-height:none;border-radius:0;--edge:30px;overflow:hidden}
    .race .race-header{padding:14px 30px 18px;justify-content:center}
    .race .race-header h2{font-size:47px}
    .race .race-source,.race .race-header button,.race .race-footer,.race .race-hill,.race .secondary{display:none}
    .race .race-track{height:295px}
    .race .race-extras,.race-verdict button,.lunch-result .lunch-actions,.lunch-result .race-invite{display:none}
    .race .race-body:has(.lunch-result){padding-block:14px 0}
    #lunch-record{margin:10px 0 0;font-size:17px}
    #lunch-finish strong{font-size:20px}
    #lunch-finish b{font-size:32px}
    .lunch-result h3{font-size:44px}
    .race .race-body{padding:20px 30px}
    .race .race-body:has(.race-verdict){padding-block:10px 6px}
    .race .race-body p{font-size:21px;font-weight:550;line-height:1.3}
    .race .race-options button{font-size:34px}
    .race .race-options button:hover{background:var(--ink);color:var(--paper);border-color:var(--ink)}
    .race .race-body small{max-width:50ch;text-wrap:balance}
    .race .race-counters span{font-size:22px;padding:10px 0}
    .race .race-counters b{font-size:42px}
    .race .race-board{margin:8px 0;padding:7px 0}
    .race .race-board dt,.race .race-verdict,.race .race-body small{font-size:16px}
    .film-label,.film-cue{display:flex;align-items:center;justify-content:space-between;padding:0 30px;font-size:15px;font-weight:800;letter-spacing:.07em}
    .film-label{height:64px;color:var(--ink)}
    .film-label .brand{font-size:28px}
    .film-cue{background:var(--gold);position:absolute;inset:auto 0 0;height:52px}
  `})
  await page.evaluate(async lunch=>{
    const target=document.querySelector('dialog.race')
    const top=document.createElement('div'),cue=document.createElement('div')
    top.className='film-label'
    top.append(document.querySelector('.brand').cloneNode(true),'SAMPLE WORKOUT')
    cue.className='film-cue'
    cue.textContent=lunch?'2.4 TONNES LIFTED':'42 TONNES LIFTED'
    const track=document.createElement('span')
    track.textContent=lunch?'5 METRE DASH':'FLAT TRACK'
    cue.append(track)
    target.prepend(top)
    target.append(cue)
    await document.fonts.ready
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  },lunch)
  if(!proof){
    encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','png','-i','-',
      '-c:v','libx264','-threads','4','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',path],
      {windowsHide:true,stdio:['pipe','ignore','inherit']})
  }
  const result=encoder&&once(encoder,'close')
  async function capture(name,copies=1){
    if(name)assert.ok(await page.evaluate(()=>{
      const body=document.querySelector('.race-body'),cue=document.querySelector('.film-cue')
      return body.getBoundingClientRect().bottom<=cue.getBoundingClientRect().top&&body.scrollWidth<=body.clientWidth
    }),'Check the '+name+' layout')
    const bytes=await page.screenshot({path:name?'test-results/'+(lunch?'berta':'race')+'-film-'+name+'.png':undefined})
    if(encoder)for(let i=0;i<copies;i++)if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
  }
  await capture('question',60)
  const guess=race.getByRole('button',{name:lunch?'Berta':'26.25 m',exact:true})
  await guess.hover()
  await capture('guess',12)
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  await guess.click()
  await page.mouse.move(0,0)
  await race.locator('.race-counters').waitFor()
  let elapsed=0
  for(let i=1;i<=96;i++){
    const name=({1:'launch',48:'halfway',80:'coasting'})[i]
    if(proof&&!name)continue
    const at=Math.floor(i*4000/96)
    await page.clock.fastForward(at-elapsed)
    elapsed=at
    await capture(name)
  }
  await page.clock.fastForward(4050-elapsed)
  if(lunch){
    await race.locator('.lunch-result').waitFor()
    assert.equal(await race.locator('h3').textContent(),'Berta wins by 3.5 m')
    assert.deepEqual(await race.locator('#lunch-finish b').allTextContents(),['1.5 m','5 m'])
  }else{
    await race.locator('.race-verdict').waitFor()
    assert.equal(await race.locator('#race-verdict').innerText(),'Spot on!')
    assert.deepEqual(await race.locator('dd').allTextContents(),['70 km','10.5 km','350 m'])
  }
  await capture('result',72)
  if(encoder){
    encoder.stdin.end()
    assert.equal((await result)[0],0)
    await copyFile(path,'docs/'+file)
  }
  console.log(proof?'Six race frames captured':file+' · 240 frames at 24 fps')
}finally{
  if(encoder && encoder.exitCode===null)encoder.kill()
  await browser.close()
}
