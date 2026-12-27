import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {day,tour} from '../src/game/timeline.ts'
import {obstacles,routeVersion} from '../src/game/engine.ts'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const key='narvik.demo.v'+routeVersion
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const dialog=(page:Page)=>page.getByRole('dialog',{name:'Your finish'})
const saved=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),key)

test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

async function sample(page:Page){
  const choices=Object.fromEntries(obstacles.map(o=>[o.km,o.km===65?'wait':'detour']))
  await page.addInitScript(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{
    key,data:{workouts:tour,vehicle:'rail-bike',choices:{'rail-bike':choices},clock:tour.at(-1)!.at},
  })
  await page.goto(base)
  await expect(button(page,'Watch your finish')).toBeVisible()
}

test('the finish follows the workouts, starts still and keeps the arrival ticket intact',async({page,browserName})=>{
  await sample(page)
  const initial=await saved(page)
  const open=button(page,'Watch your finish')
  await open.press('Enter')
  const film=dialog(page)
  const slider=film.getByRole('slider')
  const picker=film.getByLabel('Choose finish ride')
  await expect(slider).toBeEnabled({timeout:15000})
  await expect(button(page,'Play crossing')).toBeVisible()
  await expect(button(page,'Close finish')).toBeFocused()
  await expect(film.getByLabel('Preview vehicle')).toHaveCount(0)
  if(browserName==='chromium')await expect(film.locator('canvas')).toBeVisible()
  await expect(picker.locator('option')).toHaveText([
    'Workout 62 · Day 254 · 10 km','Workout 63 · Day 258 · 61.67 km','Workout 64 · Day 262 · 8.33 km',
  ])
  await picker.selectOption('1')
  await expect(slider).toHaveValue('10')
  await expect(film.locator('dd')).toHaveText(['61.67 km on this stretch','54 t leg power'])
  await slider.press('ArrowLeft')
  await expect(picker).toHaveValue('0')
  await slider.press('End')
  await expect(picker).toHaveValue('2')
  await expect(film.getByRole('heading')).toHaveText('Narvik · Day 262')
  await expect(film.locator('.eyebrow')).toHaveText('Rail bike · 3,740 km travelled')
  await expect(film.locator('dd')).toHaveText(['8.33 km on this stretch','54 t leg power'])
  await page.evaluate(()=>document.fonts.ready)
  for(const [width,height] of [[320,568],[568,320],[375,812],[1366,768]]){
    await page.setViewportSize({width,height})
    expect(await film.evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])).toEqual([0,0])
    await expect(picker).toBeInViewport({ratio:.99})
  }
  const replay=button(page,'Replay crossing')
  const icon=await replay.evaluate(el=>getComputedStyle(el).color)
  await replay.hover()
  await expect(replay).toHaveCSS('color',icon)
  const scan=await new AxeBuilder({page}).include('.pass-preview').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await expect(page.getByRole('region',{name:'Arrival ticket'})).toContainText('3,740 km')
  expect(await saved(page)).toBe(initial)
})

test('loss of 3D preserves the selected ride and explicit 2D carries into a new finish',async({page,browserName})=>{
  await sample(page)
  const open=button(page,'Watch your finish')
  if(browserName==='chromium')await expect(page.locator('.scene')).toHaveAttribute('data-mode','on')
  await open.click()
  const film=dialog(page)
  const slider=film.getByRole('slider')
  await expect(slider).toBeEnabled({timeout:15000})
  await slider.fill('37')
  await film.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(film.locator('.pass-view>svg')).toBeVisible()
  await expect(slider).toHaveValue('37')
  await expect(film.getByLabel('Choose finish ride')).toHaveValue('1')
  await slider.press('End')
  await expect(film.getByRole('status')).toContainText('Illustrated view. Arrived in Narvik.')
  await button(page,'Close finish').click()
  if(browserName==='chromium'){
    await expect(page.locator('.scene')).toHaveAttribute('data-mode','on')
    await button(page,'2D').click()
    await open.click()
    await expect(film.locator('.pass-view>svg')).toBeVisible()
    await expect(slider).toHaveValue('0')
    await button(page,'Close finish').click()
    await expect(page.locator('.scene')).toHaveAttribute('data-mode','off')
  }
})

test('a linked detour credits saved distance on the real arrival date and closes on sign-out',async({page})=>{
  const at=Date.UTC(2026,0,1,12)
  const workouts=[
    {at,legs:463200,other:2232000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}},
    {at:at+5*day,legs:16000,other:3000},
  ]
  const date=await page.evaluate(time=>new Date(time).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),at+3*day)
  let connected=true
  const writes:string[]=[]
  await page.route('**/api/**',route=>{
    const req=route.request()
    if(req.method()!=='GET'||!req.url().endsWith('/api/account')){
      writes.push(req.method())
      return route.abort()
    }
    return route.fulfill({json:connected?{
      enabled:true,connected,view:'synthetic',count:2,workouts,
      choices:{'rail-bike':{3520:'detour'}},detourTimes:{'rail-bike':{3520:at+3*day}},
    }:{enabled:true,connected}})
  })
  await page.goto(base)
  await button(page,'Watch your finish').click()
  const film=dialog(page)
  await expect(film.getByRole('slider')).toBeEnabled({timeout:15000})
  await expect(film.getByRole('combobox')).toHaveCount(0)
  await expect(film.getByText('Saved distance')).toBeVisible()
  await expect(film.locator('dt')).toHaveText([date,'Detour'])
  await expect(film.locator('dd')).toHaveText(['80 km on this stretch','120 km extra'])
  await film.getByRole('slider').press('End')
  await expect(film.getByRole('heading')).toHaveText('Narvik · '+date)
  await expect(film.locator('.eyebrow')).toContainText('3,720 km travelled')
  connected=false
  await page.evaluate(()=>{
    const channel=new BroadcastChannel('narvik-account')
    channel.postMessage('signed-out')
    channel.close()
  })
  await expect(film).toHaveCount(0)
  await expect(button(page,'Add demo workout')).toBeVisible()
  await expect(button(page,'Watch your finish')).toHaveCount(0)
  expect(writes).toEqual([])
})
