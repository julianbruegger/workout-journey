import assert from 'node:assert/strict'
import {copyFile,mkdir} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from '@playwright/test'

// Produce both public previews from the fictional 117 t pair in a clean demo.
const url=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3127/')
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname),'Use a local demo')
const proof=process.argv.includes('--proof')
const output='test-results/past'
await mkdir(output,{recursive:true})
const browser=await chromium.launch()
let encoder
try{
  const page=await browser.newPage({viewport:{width:1200,height:630},serviceWorkers:'block'})
  await page.route('**/*',route=>{
    const req=route.request(),target=new URL(req.url())
    if(req.method()!=='GET'||target.origin!==url.origin)return route.abort()
    if(target.pathname==='/api/account')return route.fulfill({json:{enabled:false,connected:false}})
    return target.pathname.startsWith('/api/')?route.abort():route.continue()
  })
  await page.goto(url.origin)
  await page.getByRole('button',{name:'Race Your Past Self'}).click()
  const race=page.locator('.past-race')
  await race.getByLabel('Race periods').selectOption('sample')
  await race.locator('.race-track[data-mode="3d"]').waitFor()
  assert.match(await race.locator('.past-story').innerText(),/117 tonnes/)
  const poster=await page.addStyleTag({content:`
    dialog.past-race{margin:0;width:1200px;height:630px;max-height:none;border-radius:0;overflow:hidden}
    .past-head,.past-source,.past-board,.past-detail,.lane-flags{display:none}
    .past-view .race-track{left:349px;width:1060px;height:630px}
    .past-invite{position:absolute;inset:0 auto 0 0;width:585px;clip-path:polygon(0 0,100% 0,87% 100%,0 100%);
      padding:70px 0 0 48px;background:var(--paper)}
    .past-invite .brand{font-size:42px}
    .past-invite strong{display:block;margin:68px 0 58px;font:800 84px/.93 var(--display);text-transform:uppercase}
    .past-invite strong span{color:var(--red)}
    .past-invite p{color:var(--ink);font-size:37px;font-weight:740;line-height:1.15;letter-spacing:-.04em}
    .past-invite::after{content:'';position:absolute;inset:0 -1px 0 auto;width:32px;transform-origin:top right;
      transform:skewX(-7deg);background:repeating-conic-gradient(var(--ink) 0 25%,var(--paper) 0 50%) 0 0/32px 32px;
      border-right:8px solid var(--gold)}
  `})
  await page.evaluate(async()=>{
    const label=document.createElement('div')
    label.className='past-invite'
    label.innerHTML='<strong>Race your<br><span>past self</span></strong><p>117 tonnes each.<br>Who gets closer<br>to Narvik?</p>'
    label.prepend(document.querySelector('.brand').cloneNode(true))
    document.querySelector('.past-race').append(label)
    await document.fonts.ready
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  })
  await page.screenshot({path:output+'/past-preview.jpg',quality:91,type:'jpeg'})
  await poster.evaluate(el=>el.remove())
  await page.locator('.past-invite').evaluate(el=>el.remove())
  await page.setViewportSize({width:720,height:720})
  await page.addStyleTag({content:`
    dialog.past-race{margin:0;width:720px;height:720px;max-height:none;border-radius:0;overflow:hidden}
    .past-race .past-head{padding:17px 26px}
    .past-head h2{font-size:43px}
    .past-head:after{content:'SAMPLE  /  28 DAYS';font-weight:750;color:var(--gold)}
    .past-head button,.past-source,.past-seek,.past-rule,.past-actions,.past-export{display:none}
    .past-view .race-track{height:300px}
    .lane-flags span,.past-gap{font-size:24px;padding:6px 12px}
    .past-lane{font-size:22px;padding:8px 0}
    .past-board small,.past-lane span{font-size:17px}
    .past-lane strong{min-width:142px}
    .past-story{padding-top:14px}
    .past-story h3{font-size:36px}
    .past-story p{font-size:21px;font-weight:600}
    .past-race:after{content:'NARVIK OR BUST';position:absolute;bottom:0;width:100%;text-align:center;background:var(--gold);
      padding:6px;font:italic 800 24px var(--display)}
  `})
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  if(!proof)encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','png','-i','-',
    '-c:v','libx264','-threads','2','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',output+'/past.mp4'],
    {windowsHide:true,stdio:['pipe','ignore','inherit']})
  const result=encoder&&once(encoder,'close')
  async function capture(name,copies=1){
    assert.ok(await race.evaluate(d=>d.querySelector('.past-story p').getBoundingClientRect().bottom<680))
    const bytes=await page.screenshot({path:name?output+'/'+name+'.png':undefined})
    if(encoder)for(let i=0;i<copies;i++)if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
  }
  await capture('start',42)
  await race.locator('.past-actions button',{hasText:'Start race'}).evaluate(b=>b.click())
  await page.clock.fastForward(20)
  // Each move plays for 21 frames and holds at the checkpoint for 15.
  for(let i=1;i<=6;i++){
    for(let f=1;f<=36;f++){
      await page.clock.fastForward(Math.round(f*1550/36)-Math.round((f-1)*1550/36))
      if(f===30)await capture('event-'+i,16)
      else if(!proof&&f<=20)await capture()
    }
  }
  await race.locator('.past-actions button',{hasText:'Results'}).evaluate(b=>b.click())
  assert.match(await race.locator('.past-story').textContent(),/45 km closer/)
  await capture('finish',78)
  if(encoder){
    encoder.stdin.end()
    assert.equal((await result)[0],0)
    for(const file of ['past-preview.jpg','past.mp4'])await copyFile(output+'/'+file,'public/'+file)
  }
  console.log(proof?'Preview frames ready':'past.mp4 · 336 frames at 24 fps')
}finally{
  if(encoder&&encoder.exitCode===null)encoder.kill()
  await browser.close()
}
