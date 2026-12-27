import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const open=(page:Page)=>page.getByRole('button',{name:'Race Your Past Self',exact:true}).first()
const panel=(page:Page)=>page.getByRole('dialog',{name:'Race Your Past Self'})
const button=(page:Page,name:string)=>panel(page).getByRole('button',{name,exact:true})
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))

test.use({viewport:{width:320,height:568},reducedMotion:'reduce'})
test.beforeEach(()=>test.setTimeout(60000))

test('a shared sample reveals only the fixed link and public files, even with a linked account',async({page})=>{
  const now=Date.now()
  const workouts=[{at:now-35*86400000,legs:0,other:5400},{at:now-2*86400000,legs:0,other:3300}]
  await page.route('**/api/account',route=>route.fulfill({json:{
    enabled:true,connected:true,view:'viewer',vehicle:'tram',choices:{},workouts,count:2,
  }}))
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{value:async(data:ShareData)=>{
      document.body.dataset.invitation=JSON.stringify(data)
      throw new DOMException('Cancelled','AbortError')
    }})
  })
  await page.goto(new URL('/past?utm_source=ignored#score=1',base).href)
  const dialog=panel(page)
  await expect(dialog).toContainText('Sample · Day 3')
  expect(page.url()).toBe(new URL('/',base).href)
  await button(page,'Race Your Past Self').click()
  await button(page,'Results').click()
  await button(page,'Invite').click()
  await button(page,'Share invitation').click()
  const url=new URL('/past',base).href
  expect(await page.evaluate(()=>JSON.parse(document.body.dataset.invitation!))).toEqual({
    url,title:'Race Your Past Self · Narvik or Bust',text:'Two rail bikes. Both riders lifted 117 tonnes. Who gets closer to Narvik?',
  })
  await expect(dialog.getByRole('link',{name:'Save postcard'})).toHaveAttribute('href','/past-preview.jpg')
  await expect(dialog.getByLabel('Sample race link')).toHaveValue(url)
  await button(page,'Back to result').click()
  await expect(button(page,'Invite')).toBeFocused()
  await page.keyboard.press('Escape')
  await open(page).click()
  await expect(dialog.getByLabel('Race periods')).toHaveValue('personal')
})

test('the sample explains savings, the fork and the distance gap without changing the demo',async({page,browserName})=>{
  await page.goto(base)
  await page.getByRole('button',{name:'Add demo workout'}).click()
  await page.getByRole('button',{name:'Wait',exact:true}).click()
  const before=await saved(page)
  await open(page).press('Enter')
  const dialog=panel(page)
  await expect(dialog).toContainText('Leg day cleared Hauenstein')
  await expect(dialog).toContainText('160 m climbed · 5 km from savings')
  await button(page,'Race Your Past Self').click()
  await expect(dialog).toContainText('Both riders lifted 117 tonnes')
  await expect(button(page,'Results')).toBeInViewport({ratio:1})
  const slider=dialog.getByRole('slider')
  await slider.press('ArrowRight')
  await expect(dialog).toContainText('Day 1 · Earlier leads')
  await slider.press('ArrowRight')
  await expect(dialog).toContainText('Day 2 · Level')
  await slider.press('ArrowRight')
  await expect(dialog).toContainText('Day 3 · Current leads')
  await button(page,'Results').click()
  await expect(dialog).toContainText('45 km closer to Narvik')
  await expect(dialog).toContainText('Both rode 115 km')
  await expect(dialog.locator('.past-lane strong')).toHaveText(['70 km','115 km'])
  await expect(button(page,'Why?')).toBeInViewport({ratio:1})
  await button(page,'Why?').click()
  await expect(dialog).toContainText('Day 15')
  await expect(dialog).toContainText('5 km spent, 40 km left')
  if(browserName==='chromium')await expect(dialog.locator('[data-mode="3d"]')).toBeVisible({timeout:15000})
  await dialog.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(dialog.locator('.race-track>svg')).toBeVisible()
  await expect(dialog.locator('.earlier')).toContainText('5 km detour')
  await slider.press('End')
  const scan=await new AxeBuilder({page}).include('.past-race').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
  for(const [width,height] of [[320,568],[667,375],[390,844],[1280,800]]){
    await page.setViewportSize({width,height})
    expect(await dialog.evaluate(d=>d.scrollWidth-d.clientWidth)).toBe(0)
    await expect(button(page,'Why?')).toBeInViewport({ratio:1})
  }
  await dialog.getByLabel('Race periods').selectOption('personal')
  await expect(button(page,'Try the sample')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(open(page)).toBeFocused()
  expect(await saved(page)).toBe(before)
})

test('the two riders can pause, skip, replay and respect a motion preference change',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(base)
  await open(page).click()
  await expect(panel(page)).toContainText('You saved 5 km here last time.')
  await button(page,'Race Your Past Self').click()
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  await button(page,'Start race').press('Enter')
  await page.clock.fastForward(50)
  await page.clock.fastForward(150)
  await expect(panel(page).getByRole('slider')).not.toHaveValue('0')
  await button(page,'Pause').press('Enter')
  await button(page,'Fork').press('Enter')
  await expect(panel(page)).toContainText('Day 15')
  await button(page,'Play').press('Enter')
  for(let i=0;i<26;i++)await page.clock.fastForward(210)
  await expect(button(page,'Replay')).toBeVisible({timeout:22000})
  await button(page,'Replay').press('Enter')
  await expect(button(page,'Pause')).toBeVisible()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(button(page,'Why?')).toBeVisible()
  await button(page,'Close past race').press('Enter')
  expect(await saved(page)).toBeNull()
})

test('a linked race reads a frozen history including training after arrival and closes on account change',async({page})=>{
  const now=new Date(2026,4,22,12)
  await page.clock.setFixedTime(now)
  const workout=(month:number,date:number,other:number)=>({at:new Date(2026,month,date,11).getTime(),legs:0,other})
  const allSets={arms:10,back:12,chest:10,core:8,shoulders:12}
  const history=[{...workout(0,1,3000000),legs:2000000,sets:allSets},
    ...Array.from({length:9996},()=>workout(1,1,600)),workout(2,30,6000),workout(3,15,3000),workout(4,14,12000)]
  const account={enabled:true,connected:true,vehicle:'rail-bike',workouts:history,workoutRevision:1,
    view:'a',lastSyncedAt:+now,choices:{'rail-bike':{65:'wait'}},count:history.length}
  const writes:string[]=[]
  await page.route('**/api/**',route=>{
    if(route.request().method()!=='GET')writes.push(route.request().method())
    return route.fulfill({json:account})
  })
  await page.goto(base)
  await expect(page.locator('h1')).toContainText('Welcome to Narvik')
  await open(page).click()
  const dialog=panel(page)
  await expect(dialog).toContainText('Partial final day')
  await button(page,'Results').click()
  await expect(dialog.locator('.past-lane strong')).toHaveText(['15 km','20 km'])
  const sync=async()=>{
    const response=page.waitForResponse('**/api/account')
    await page.evaluate(()=>window.dispatchEvent(new Event('online')))
    await response
  }
  account.workoutRevision++
  history[history.length-1].other=24000
  await sync()
  await expect(dialog.locator('.current strong')).toHaveText('20 km')
  await page.keyboard.press('Escape')
  await open(page).click()
  await button(page,'Results').click()
  await expect(dialog.locator('.current strong')).toHaveText('40 km')
  await dialog.getByLabel('Race periods').selectOption('year')
  await expect(button(page,'Try the sample')).toBeVisible()
  await dialog.getByLabel('Race periods').selectOption('months')
  await expect(dialog).toContainText('Most lifted')
  await dialog.getByLabel('Earlier month').selectOption('2026-02')
  await button(page,'Results').click()
  await expect(dialog.locator('.current strong')).toHaveText('40 km')
  account.view='b'
  await sync()
  await expect(dialog).toHaveCount(0)
  expect(writes).toEqual([])
  expect(await saved(page)).toBeNull()
  expect(new URL(page.url()).pathname+new URL(page.url()).search+new URL(page.url()).hash).toBe('/')
})
