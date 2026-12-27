import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {day,tour} from '../src/game/timeline.ts'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const key='narvik.demo.v1'
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),key)
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const film=(page:Page)=>page.getByRole('dialog',{name:'Trip highlights'})
const open=(page:Page)=>button(page,'Trip highlights').press('Enter')
test.use({reducedMotion:'reduce',hasTouch:true,viewport:{width:320,height:568}})
test.beforeEach(async({page})=>{
  test.setTimeout(60_000)
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
})

async function arrived(page:Page){
  await page.addInitScript(({key,tour})=>localStorage.setItem(key,JSON.stringify({
    vehicle:'rail-bike',workouts:tour,choices:{'rail-bike':{65:'wait',240:'detour',680:'detour',2980:'detour'}},
  })),{key,tour})
  await page.goto(base)
  await expect(page.locator('.scene')).toHaveAttribute('data-mode',/^(on|failed)$/,{timeout:15000})
  await page.evaluate(()=>document.fonts.ready)
}

test('the four chapters revisit actual workouts and unlock only their own postcards',async({page,browserName})=>{
  await arrived(page)
  const original=await saved(page)
  await open(page)
  const d=film(page)
  await expect(d.locator('.scene')).toHaveAttribute('data-mode',browserName==='chromium'?'on':/^(on|failed)$/)
  const sameScene=await d.locator('.scene').elementHandle()
  await expect(d.locator('.film-play')).toHaveCount(0)
  await expect(button(page,'Previous highlight')).toBeDisabled()
  await expect(d.getByRole('heading',{name:'Longest ride, highlight 1 of 4'})).toBeVisible()
  await expect(d.locator('#film-source')).toHaveText('Workout 1 · Day 1 · Rail bike')
  await expect(button(page,'View Lucerne postcard')).toBeInViewport({ratio:.99})
  const nextButton=button(page,'Next highlight')
  const top=(await nextButton.boundingBox())!.y
  const next=async()=>{
    await nextButton.press('Enter')
    expect(Math.abs((await nextButton.boundingBox())!.y-top)).toBeLessThan(1)
  }
  await next()
  await expect(d.locator('#film-title')).toContainText('Savings at work')
  await expect(d.locator('dd')).toHaveText(['160 m','48 t','5 km'])
  await expect(d.locator('.film-stops')).toHaveCount(0)
  await d.getByRole('button',{name:/Before 65 km/i}).press('Enter')
  await expect(d.locator('.stop-signal')).toHaveCount(1)
  await next()
  await expect(d.locator('#film-source')).toContainText('Workout 58 · Day 238')
  await expect(d.locator('dd')).toHaveText(['350 m','105 t','58.33 km'])
  await expect(d.locator('#film-outcome')).toHaveText('Climbed to Gällivare')
  await expect(d.locator('.film-next')).toHaveText('Kiruna · 100 km ahead')
  expect(await sameScene!.evaluate(el=>el.isConnected)).toBe(true)
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  await next()
  await expect(button(page,'Next highlight')).toBeDisabled()
  await expect(d.locator('#film-source')).toContainText('Workout 64 · Day 262')
  await expect(d.locator('#film-story')).toContainText('56.67 km to spare')
  await expect(button(page,'View Narvik postcard')).toBeInViewport({ratio:.99})
  await page.keyboard.press('ArrowLeft')
  await expect(d.locator('#film-title')).toContainText('Biggest climb')
  await page.keyboard.press('ArrowRight')
  await expect(d.locator('#film-title')).toContainText('Last stop')
  await page.keyboard.press('Escape')
  await expect(button(page,'Trip highlights')).toBeFocused()
  await button(page,'Trip log').tap()
  await open(page)
  await button(page,'View Lucerne postcard').press('Enter')
  await expect(page.locator('.postcards select')).toHaveValue('15')
  expect(await saved(page)).toEqual(original)
})

test('the landscape film keeps the outcome in view and supports enlarged text',async({page})=>{
  await page.setViewportSize({width:667,height:375})
  await arrived(page)
  await open(page)
  const d=film(page)
  for(let i=0;i<4;i++){
    if(i)await button(page,'Next highlight').tap()
    await expect(d.locator('#film-outcome')).toBeInViewport({ratio:.99})
    await expect(d.locator('#film-story')).toBeInViewport({ratio:.99})
    await expect(d.locator('.film-controls')).toBeInViewport({ratio:.99})
  }
  await page.setViewportSize({width:320,height:568})
  await page.addStyleTag({content:'.workout-film :is(span,dt,button,small,p,b){font-size:24px!important}'})
  await button(page,'Previous highlight').tap()
  expect(await d.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  expect(await d.locator('dt,dd').evaluateAll(labels=>labels.filter(
    el=>el.scrollWidth>el.clientWidth+1).map(el=>el.textContent))).toEqual([])
  await expect(button(page,'Close highlights')).toBeInViewport()
  await button(page,'Close highlights').tap()
  await expect(d).toHaveCount(0)
})

test('a playing film advances, pauses for inspection, replays and respects motion changes',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(base)
  const flat=button(page,'2D')
  await expect(page.locator('.scene')).toHaveAttribute('data-mode',/^(on|failed)$/,{timeout:15000})
  if(await flat.count())await flat.press('Enter')
  await button(page,'Add demo workout').press('Enter')
  await expect(button(page,'Trip highlights')).toHaveCount(0)
  await button(page,'Wait').press('Enter')
  await button(page,'Add leg workout').press('Enter')
  const state=await saved(page)
  await open(page)
  const d=film(page)
  await expect(button(page,'Pause highlights')).toBeVisible()
  await expect(d.locator('#film-title')).toContainText('Biggest climb',{timeout:15000})
  await expect(d).toHaveAttribute('data-phase','after',{timeout:6000})
  await button(page,'Replay highlights').press('Enter')
  await expect(d.locator('#film-title')).toContainText('Longest ride')
  await button(page,'Pause highlights').press('Enter')
  await expect(d).toHaveAttribute('data-phase','after')
  await button(page,'Play highlights').press('Enter')
  await expect(d).toHaveAttribute('data-phase','intro')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(d.locator('.film-play')).toHaveCount(0)
  await expect(d).toHaveAttribute('data-phase','after')
  await button(page,'Next highlight').press('Enter')
  await d.getByRole('button',{name:/Before 65 km/i}).press('Enter')
  await expect(d).toHaveAttribute('data-phase','before')
  await button(page,'Close highlights').press('Enter')
  expect(await saved(page)).toEqual(state)
})

test('a paused replay exposes only the workouts reached and leaves the original demo alone',async({page})=>{
  await page.goto(base)
  const before=await saved(page)
  await button(page,'Try a full trip').press('Enter')
  await button(page,'Pause').press('Enter')
  await button(page,'Next workout').press('Enter')
  await expect(button(page,'Trip highlights')).toHaveCount(0)
  await button(page,'Wait').press('Enter')
  await button(page,'Next workout').press('Enter')
  await open(page)
  const d=film(page)
  await expect(d.getByRole('heading',{name:'Longest ride, highlight 1 of 2'})).toBeVisible()
  await button(page,'Next highlight').press('Enter')
  await expect(d.locator('#film-source')).toHaveText('Workout 2 · Day 5 · Rail bike')
  await expect(button(page,'Next highlight')).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(page.locator('.track strong')).toContainText('70 km')
  await button(page,'End replay').press('Enter')
  expect(await saved(page)).toEqual(before)
})

test('a linked film holds its own history across a sync, reloads on reopen and closes on sign-out',async({page})=>{
  const now=Date.UTC(2026,11,1)
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  const writes:string[]=[]
  let connected=true,changed=false
  const workouts=[
    {at:now-3*day,other:42_000,legs:0},
    {at:now-2*day,other:0,legs:48_000},
    {at:now-day,other:60_000,legs:0},
  ]
  await page.route('**/api/**',r=>{
    const req=r.request()
    if(req.method()!=='GET'||!req.url().endsWith('/api/account')){
      writes.push(req.method())
      return r.abort()
    }
    const rows=workouts.slice(0,changed?3:2)
    return r.fulfill({json:connected?{enabled:true,connected,workouts:rows,choices:{'rail-bike':{65:'wait'}},
      view:'test-view',syncing:!changed,vehicle:'rail-bike',count:rows.length,lastSyncedAt:rows.at(-1)!.at}:{enabled:true,connected:false}})
  })
  await page.goto(base)
  const original=await saved(page)
  await open(page)
  const d=film(page)
  await expect(d.locator('#film-title')).toContainText('Longest ride')
  changed=true
  await expect.poll(async()=>{
    await page.clock.fastForward(2600)
    return page.locator('.track strong').innerText()
  }).toContain('170 km')
  await expect(d.getByRole('heading',{name:'Longest ride, highlight 1 of 2'})).toBeVisible()
  await button(page,'Next highlight').press('Enter')
  await expect(d.locator('#film-source')).toContainText('Workout 2')
  await page.keyboard.press('Escape')
  await open(page)
  await expect(d.getByRole('heading',{name:'First departure, highlight 1 of 3'})).toBeVisible()
  connected=false
  await page.evaluate(()=>{
    const channel=new BroadcastChannel('narvik-account')
    channel.postMessage('signed-out')
    channel.close()
  })
  await expect(d).toHaveCount(0)
  await expect(button(page,'Add demo workout')).toBeVisible()
  expect(writes).toEqual([])
  expect(await saved(page)).toBe(original)
})
