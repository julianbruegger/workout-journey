import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from '@playwright/test'

// Render the same opening frame guests see, with no account or shared workout data.
const url=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3127/')
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname),'Use a local app')
const lunch=process.argv.includes('--berta')
const route=lunch?'berta':'freight'
const path='public/'+route+'-preview.jpg'
const browser=await chromium.launch()
try{
  const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce',serviceWorkers:'block'})
  await page.route('**/*',route=>{
    const request=route.request(),target=new URL(request.url())
    if(request.method()!=='GET'||target.origin!==url.origin)return route.abort()
    if(target.pathname==='/api/account')return route.fulfill({json:{enabled:false,connected:false}})
    return target.pathname.startsWith('/api/')?route.abort():route.continue()
  })
  await page.goto(url.origin+'/'+route)
  const race=page.locator('dialog.race')
  await race.locator('.race-track[data-mode="3d"]').waitFor()
  assert.match(await race.locator('#race-instructions').innerText(),/\b400-tonne train\b.*\b42\s+t\b/)
  assert.equal(await race.locator('h2').textContent(),lunch?'Beat Berta':'Race the freight train')
  // Move each pair of racers into the right half without cropping the foreground subject.
  await page.addStyleTag({content:`
    dialog.race{width:1200px;height:630px;max-height:none;border-radius:0;overflow:hidden}
    .race-header,.race-source,.race-body{display:none}
    .race-track{left:262px;width:1050px;height:630px}
    .poster{
      position:absolute;inset:0 auto 0 0;width:602px;
      clip-path:polygon(0 0,100% 0,87% 100%,0 100%);
      background:var(--paper);padding:85px 0 0 50px
    }
    .poster .brand{font-size:44px}
    .poster strong{
      display:block;margin:62px 0 48px -2px;
      font:800 106px/.9 var(--display);letter-spacing:-.02em;text-transform:uppercase
    }
    .poster strong span{color:var(--red)}
    .poster p{color:var(--ink);font-size:42px;font-weight:740;line-height:1.13;letter-spacing:-.045em}
    dialog.race[data-lunch=true]{margin:0}
    .race[data-lunch=true] .race-track{left:480px;width:1220px;height:630px}
    .race[data-lunch=true] .poster strong{font-size:91px;margin:67px 0 57px -2px;line-height:.98}
    .poster::after{
      content:'';position:absolute;inset:0 -1px 0 auto;width:32px;transform-origin:top right;transform:skewX(-7deg);
      background:repeating-conic-gradient(var(--ink) 0 25%,var(--paper) 0 50%) 0 0/32px 32px;
      border-right:8px solid var(--gold)
    }
  `})
  await page.evaluate(async lunch=>{
    const poster=document.createElement('div')
    poster.className='poster'
    poster.innerHTML=lunch
      ? '<strong>Can you<br><span>beat Berta?</span></strong><p>A 400-tonne train.<br>One hungry cow.</p>'
      : '<strong>You lifted<br><span>42 tonnes.</span></strong><p>How far will a<br>400-tonne train roll?</p>'
    poster.prepend(document.querySelector('.brand').cloneNode(true))
    document.querySelector('dialog.race').append(poster)
    await document.fonts.ready
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  },lunch)
  assert.ok(await race.locator('.race-track[data-mode="3d"] canvas').isVisible())
  const bytes=await page.screenshot({type:'jpeg',quality:91})
  assert.ok(bytes.length<200_000,'Keep the preview below 200 kB')
  await mkdir('public',{recursive:true})
  await writeFile(path,bytes)
  console.log(`${path} · 1200 × 630 · ${bytes.length} bytes`)
}finally{
  await browser.close()
}
