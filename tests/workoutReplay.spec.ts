import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type {Workout} from '../src/game/engine.ts'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const key='narvik.demo.v1'
const day=86_400_000
const start={at:0,other:42000,legs:0}
const climb={at:day,other:0,legs:48000}
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),key)
const modal=(page:Page,n:number)=>page.getByRole('dialog',{name:'Workout '+n,exact:true})

async function demo(page:Page,workouts:Workout[],choice='wait'){
  await page.addInitScript(({workouts,key,choice})=>localStorage.setItem(key,JSON.stringify({
    vehicle:'rail-bike',workouts,choices:{'rail-bike':{65:choice}},
  })),{workouts,key,choice})
  await page.goto(base)
  // On the short viewport the first action is below the fold. Wait for
  // the landscape and final text metrics before scrolling to that action.
  await expect(page.locator('.scene')).toHaveAttribute('data-mode',/^(on|failed)$/,{timeout:15000})
  await page.evaluate(()=>document.fonts.ready)
}

test.beforeEach(async({page})=>{
  test.setTimeout(60_000)
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
})

test('a compact replay shows the climb shortfall and opens the earned postcard without spending the bank',async({page,browserName})=>{
  await page.goto(base)
  await button(page,'Add demo workout').click()
  const state=await saved(page)
  await button(page,'Watch last workout').press('Enter')
  const film=modal(page,1)
  await expect(film).toHaveAttribute('data-phase','after')
  await expect(film.locator('.scene')).toHaveAttribute('data-mode',browserName==='chromium'?'on':/^(on|failed)$/)
  await expect(film.getByRole('button',{name:/After 65 km/i})).toHaveAttribute('aria-pressed','true')
  await expect(film.locator('.film-play')).toHaveCount(0)
  await expect(film).toContainText('5 km went into savings. The 160 m climb needs 48 t more leg power.')
  await expect(film.locator('dl div')).toHaveText(['Rolling power70 km','Saved after5 km','Non-leg lifts42 t'])
  await film.getByRole('button',{name:/Before/}).press('Enter')
  await expect(film.locator('.stop-signal')).toHaveCount(0)
  await film.getByRole('button',{name:/After/}).click()
  await expect(film.locator('.stop-signal')).toHaveCount(1)
  expect(await film.evaluate(el=>el.scrollWidth===el.clientWidth&&el.scrollHeight===el.clientHeight)).toBe(true)
  const ids=await page.locator('[id]').evaluateAll(els=>els.map(e=>e.id))
  expect(new Set(ids).size).toBe(ids.length)
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  await button(page,'View Lucerne postcard').click()
  await expect(film).toHaveCount(0)
  await expect(page.locator('.postcards select')).toBeFocused()
  await expect(page.locator('.postcards select')).toHaveValue('15')
  expect(await saved(page)).toBe(state)
})

test('a linked climb spends earlier savings and closes on session change without writing to the account',async({page,browserName})=>{
  let connected=true
  const writes:string[]=[]
  const at=Date.now()-1000
  const workouts=[{...start,at},{...climb,at,sets:{legs:18}}]
  await page.route('**/api/**',r=>{
    const req=r.request()
    if(req.method()!=='GET'||!req.url().endsWith('/api/account')){
      writes.push(req.method())
      return r.abort()
    }
    return r.fulfill({json:connected?{enabled:true,connected,count:2,workouts,vehicle:'rail-bike',
      choices:{'rail-bike':{65:'wait'}},view:'synthetic'}:{connected,enabled:true}})
  })
  await page.goto(base)
  const initial=await saved(page)
  const open=button(page,'Watch last workout')
  await expect(open).toHaveClass(/primary/)
  await open.press('Enter')
  const film=modal(page,2)
  await expect(film).toContainText('5 km of travel came from savings.')
  await expect(film).toContainText('18 leg sets')
  await expect(film.locator('dl div')).toHaveText(['Climbed160 m','Fuel used48 t','Savings used5 km'])
  await film.getByRole('button',{name:/Before 65 km/i}).click()
  if(browserName==='chromium'){
    await film.getByRole('button',{name:'Ride',exact:true}).click()
    await expect(film.locator('.scene')).toHaveAttribute('data-riding','true')
    await expect(film.locator('canvas')).toHaveAttribute('data-signal','65')
    await film.getByRole('button',{name:'2D',exact:true}).click()
    await expect(film.locator('.scene')).toHaveAttribute('data-mode','off')
  }
  await film.getByRole('button',{name:/After 70 km/i}).click()
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  // The native dialog restores focus before its close event unmounts the film.
  await expect(page.locator('dialog.workout-film')).toHaveCount(0)
  await expect(page.locator('.scene')).toHaveAttribute('data-riding','false')
  if(browserName==='chromium')await expect(page.locator('.scene')).toHaveAttribute('data-mode','on')
  await open.click()
  await expect(film).toBeVisible()
  connected=false
  await page.evaluate(()=>{
    const channel=new BroadcastChannel('narvik-account')
    channel.postMessage('signed-out')
    channel.close()
  })
  await expect(film).toHaveCount(0)
  await expect(button(page,'Add demo workout')).toBeVisible()
  expect(await saved(page)).toBe(initial)
  expect(writes).toEqual([])
})

test('a past workout in the log selects its own station in an existing collection',async({page})=>{
  const later=Array.from({length:18},(_,i)=>({at:day*(i+3),other:0,legs:100}))
  await demo(page,[start,climb,{at:day*2,other:30000,legs:0},...later])
  await button(page,'Trip log').click()
  const picker=page.locator('.postcards select')
  await expect(picker).toHaveValue('100')
  await button(page,'Older').click()
  const first=page.locator('.workout-history li').last()
  await first.locator('summary').click()
  await first.getByRole('button',{name:'Watch this workout'}).click()
  await expect(modal(page,1)).toContainText('Day 1')
  await button(page,'View Lucerne postcard').press('Enter')
  await expect(picker).toHaveValue('15')
  await expect(picker).toBeFocused()
  await expect(picker).toBeInViewport()
  await picker.selectOption('100')
  await expect(picker).toHaveValue('100')
})

test('a set-only workout can clear the signal in place without animating a journey',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await demo(page,[
    {at:0,other:144000,legs:48000,sets:{back:11}},
    {at:day,other:0,legs:0,sets:{back:1}},
  ])
  await button(page,'Watch last workout').click()
  const film=modal(page,2)
  await expect(film).toHaveAttribute('data-phase','after')
  await expect(film.locator('#film-outcome')).toHaveText('Cleared Fallen Black Forest fir')
  await expect(film.locator('#film-travel')).toHaveText('Held at 240 km')
  await expect(film.locator('.film-play,.film-stops')).toHaveCount(0)
  await film.getByRole('button',{name:/Before 11 back sets/i}).click()
  await expect(film.locator('.stop-signal')).toHaveCount(1)
  await film.getByRole('button',{name:/After 12 back sets/i}).click()
  await expect(film.locator('.stop-signal')).toHaveCount(0)
})

test('the finishing ride excludes surplus distance and workouts after Narvik',async({page})=>{
  await demo(page,[
    {at:0,other:2232000,legs:463200,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}},
    {at:day,other:18000,legs:54000},
    {at:day*2,other:6000,legs:0},
  ])
  await button(page,'Watch final workout').click()
  const film=modal(page,2)
  await expect(film.locator('#film-travel')).toHaveText('80 km travelled')
  await expect(film.locator('dl div')).toHaveText(['Climbed180 m','Fuel used54 t','Savings used50 km'])
  await button(page,'View Narvik postcard').click()
  await expect(page.locator('.postcards select')).toHaveValue('3600')
  await expect(page.locator('.workout-history li')).toHaveCount(2)
})

test('a detour and a fuel-only workout show useful comparisons at the same kilometre',async({page})=>{
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,...args:Parameters<typeof getContext>){
      return args[0]==='webgl2'?null:getContext.apply(this,args)
    } as typeof getContext
  })
  await demo(page,[start,{at:day,other:6000,legs:0},{at:day*2,other:0,legs:400}],'detour')
  await button(page,'Watch last workout').click()
  const fuel=modal(page,3)
  await expect(fuel.locator('canvas')).toHaveCount(0)
  await expect(fuel).toContainText('Held at 65 km')
  await expect(fuel.getByRole('button',{name:/After 400 kg fuel/i})).toBeVisible()
  await button(page,'Close workout replay').click()
  await button(page,'Trip log').click()
  const row=page.locator('.workout-history li').nth(1)
  await row.locator('summary').click()
  await row.getByRole('button',{name:'Watch this workout'}).click()
  const film=modal(page,2)
  await expect(film.getByRole('button',{name:/Before 40 km left/i})).toBeVisible()
  await expect(film.getByRole('button',{name:/After 30 km left/i})).toBeVisible()
  await expect(film).toContainText('10 km travelled')
  await expect(film.locator('.film-stops')).toHaveCount(0)
  await expect(film.locator('svg .diversion')).toHaveCount(1)
})

test('a moving workout plays once, supports skipping and respects a change to reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await demo(page,[start,climb])
  const state=await saved(page)
  await button(page,'Watch last workout').click()
  const film=modal(page,2)
  await expect(film).toBeVisible()
  await expect(film).toHaveAttribute('data-phase','moving',{timeout:15000})
  await expect(film).toHaveAttribute('data-phase','after',{timeout:10000})
  await button(page,'Play workout').click()
  await button(page,'Skip to result').click()
  await expect(film).toHaveAttribute('data-phase','after')
  await button(page,'Play workout').click()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(film).toHaveAttribute('data-phase','after')
  await expect(film.locator('.film-play')).toHaveCount(0)
  await button(page,'Close workout replay').click()
  expect(await saved(page)).toBe(state)
})
