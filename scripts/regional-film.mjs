import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {copyFile,mkdir} from 'node:fs/promises'
import {chromium} from '@playwright/test'

// Two-second excerpts from the same playhead used by the Route preview.
// Start the penultimate shot just before Riksgränsen to include the cut.
const excerpts=[0,222,720,1317,1800,3360,3485,3587]
const url=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3127')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname),'Use a local demo')
const proof=process.argv.includes('--proof')
const dir='test-results/regions'
const movie=dir+'/six-regions.mp4'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
let encoder
try{
  const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce',serviceWorkers:'block'})
  await page.route('**/*',r=>{
    const req=r.request(),target=new URL(req.url())
    if(target.origin!==url.origin||req.method()!=='GET')return r.abort()
    if(target.pathname==='/api/account')return r.fulfill({json:{enabled:false,connected:false}})
    return target.pathname.startsWith('/api/')?r.abort():r.continue()
  })
  await page.goto(url.origin)
  await page.getByRole('button',{name:'Route',exact:true}).click()
  await page.getByRole('button',{name:'Ride all six regions'}).click()
  const panel=page.locator('.regional-ride')
  const slider=panel.locator('input[type=range]')
  await panel.locator('.pass-view[data-mode="3D"]').waitFor()
  await page.addStyleTag({content:`
    .regional-ride .region-nav,.regional-ride .ride-stop,.regional-ride .region-title svg,
    .regional-ride .pass-controls {display:none!important}
    .regional-ride .pass-title{padding:5px 26px}
    .regional-ride .region-title{display:flex;align-items:center;gap:26px}
    .regional-ride .region-number{display:none}
    .regional-ride .region-title .eyebrow{font-size:12px}
    .regional-ride .brand{font-size:29px}
    .regional-ride .brand i{color:var(--gold)}
  `})
  await page.evaluate(async()=>{
    document.querySelector('.regional-ride .pass-title').append(document.querySelector('.brand').cloneNode(true))
    await document.fonts.ready
  })
  const result=proof?null:once(encoder=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','24',
    '-i','pipe:0','-an','-c:v','libx264','-threads','2','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',movie],
    {stdio:['pipe','ignore','inherit'],windowsHide:true}),'close')
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  let bytes
  for(const km of excerpts){
    await slider.evaluate((s,value)=>{
      s.valueAsNumber=value
      s.dispatchEvent(new Event('input',{bubbles:true}))
    },km)
    assert.equal(await slider.inputValue(),String(km))
    await panel.locator('.pass-timeline button').evaluate(b=>b.click())
    await page.clock.fastForward(17)
    for(let i=1;i<=48;i++){
      const delta=Math.round(2000*i/48)-Math.round(2000*(i-1)/48)
      await page.clock.fastForward(delta)
      if(proof&&i!==24&&i!==48)continue
      const path=i===24||i===48?dir+'/'+km+'-'+i+'.jpg':undefined
      bytes=await page.screenshot({type:'jpeg',quality:94,path})
      if(encoder&&!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
    }
    assert.equal(await panel.locator('.pass-view').getAttribute('data-mode'),'3D')
    console.log(km,'to',await slider.inputValue(),'km')
  }
  assert.equal(await slider.inputValue(),'3600')
  if(encoder){
    for(let i=0;i<24;i++)if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
    encoder.stdin.end()
    assert.equal((await result)[0],0)
    await copyFile(movie,'docs/six-regions.mp4')
  }
}finally{
  if(encoder&&encoder.exitCode===null)encoder.kill()
  await browser.close()
}
