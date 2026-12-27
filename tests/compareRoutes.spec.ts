import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {obstacles} from '../src/game/engine.ts'
import {tour} from '../src/game/timeline.ts'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const day=86400000
const key='narvik.demo.v1'
const saved=(p:Page)=>p.evaluate(k=>localStorage.getItem(k),key)
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const modal=(p:Page)=>p.getByRole('dialog',{name:'The other track'})
const compare=(p:Page)=>button(p,'Compare routes')
const side=(p:Page,actual:boolean)=>modal(p).getByRole('button',{name:actual?/Your route/:/What if/})
const start={at:0,other:42000,legs:0}
const second={at:day,other:0,legs:48000}

test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:320,height:568})
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
})

async function open(page:Page,data?:object){
  if(data)await page.addInitScript(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key,data})
  await page.goto(base)
  await page.locator('.scene:not([data-mode=loading])').waitFor()
  await page.evaluate(()=>document.fonts.ready)
}

test('a short screen compares the signal and bypass, then the climb, without saving a choice',async({page,browserName})=>{
  await open(page)
  await expect(compare(page)).toHaveCount(0)
  await button(page,'Add demo workout').click()
  const before=await saved(page)
  await compare(page).press('Enter')
  const dial=modal(page)
  await expect(dial.getByRole('heading',{name:'Level at 65 km'})).toBeVisible()
  await expect(dial.locator('.comparison-check')).toHaveCount(0)
  await expect(dial).toContainText('40 km left to rejoin.')
  await expect(side(page,false)).toHaveAttribute('aria-pressed','true')
  await expect(dial.locator('.diversion')).toHaveCount(1)
  await side(page,true).press('Enter')
  await expect(dial.locator('.stop-signal')).toHaveCount(1)
  await expect(dial).toContainText('48 t more leg power')
  await expect(dial.locator('dd')).toHaveText(['5 km','0 kg','0 km'])
  if(browserName==='chromium'){
    await expect(dial.locator('.scene')).toHaveAttribute('data-mode','on')
    await expect(dial.locator('canvas')).toHaveAttribute('data-signal','65')
    await dial.getByRole('button',{name:'Ride',exact:true}).click()
    await expect(dial.locator('.scene')).toHaveAttribute('data-riding','true')
  }
  await page.keyboard.press('Escape')
  await expect(compare(page)).toBeFocused()
  expect(await saved(page)).toBe(before)
  await expect(page.locator('.scene')).toHaveAttribute('data-riding','false')
  await button(page,'Wait').click()
  await button(page,'Add leg workout').click()
  const after=await saved(page)
  await compare(page).click()
  await expect(dial).toContainText('Waiting leads by 5 km')
  await expect(dial.locator('dd')).toHaveText(['0 km','48 t','5 km'])
  await expect(dial.locator('.scene')).not.toHaveAttribute('data-mode','loading')
  expect(await dial.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])).toEqual([0,0])
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>[v.id,v.nodes[0]?.target])).toEqual([])
  await side(page,true).click()
  await expect(dial).toContainText('Climbed 160 m on Day 2.')
  await expect(dial).toContainText('Basel is 30 km ahead.')
  await expect(dial.locator('dd')).toHaveText(['0 km','0 kg','0 km'])
  await button(page,'Close route comparison').click()
  expect(await saved(page)).toBe(after)
  await expect(page.locator('.track strong')).toContainText('70 km')
})

test('an automatic detour can be reviewed on an illustrated trip from Trip log',async({page})=>{
  await open(page,{vehicle:'rail-bike',workouts:[start],choices:{},clock:14*day})
  await button(page,'2D').click()
  await button(page,'Trip log').click()
  const before=await saved(page)
  await compare(page).click()
  await expect(side(page,true)).toContainText('Auto detour')
  await expect(side(page,false)).toContainText('Wait')
  await expect(modal(page).locator('.scene')).toHaveAttribute('data-mode','off')
  await expect(modal(page).locator('dd')).toHaveText(['5 km','0 kg','0 km'])
  await side(page,true).click()
  await expect(modal(page)).toContainText('40 km left to rejoin.')
  await page.keyboard.press('Escape')
  expect(await saved(page)).toBe(before)
  await expect(compare(page)).toBeFocused()
})

test('inspect all 16 halts after arrival without adding the next session or creating a linked write',async({page})=>{
  let connected=true
  const requests:string[]=[]
  const now=Date.now()
  const all=obstacles.reduce((sum,o)=>sum+o.detour,3600)
  const workouts=[{...start,other:600*all,at:now-day},{...second,at:now-1000}]
  const choices={'rail-bike':Object.fromEntries(obstacles.map(o=>[o.km,'detour']))}
  await page.route('**/api/**',r=>{
    if(r.request().method()!=='GET'||!r.request().url().endsWith('/api/account')){
      requests.push(r.request().method())
      return r.abort()
    }
    return r.fulfill({json:connected?{enabled:true,connected,view:'synthetic',count:2,vehicle:'rail-bike',workouts,choices}:{enabled:true,connected}})
  })
  await open(page)
  await compare(page).click()
  await expect(modal(page)).toContainText('Rail bike · 1 workout')
  const selector=modal(page).getByLabel('Compare at stop')
  await expect(selector).toHaveValue('3520')
  await expect(selector.locator('option')).toHaveCount(16)
  await button(page,'Check all 16 stops').click()
  await expect(modal(page)).toContainText('No switch gets you there sooner')
  await expect(selector).toHaveValue('3520')
  for(const stop of obstacles){
    await selector.selectOption(String(stop.km))
    await expect(side(page,false)).toHaveAttribute('aria-pressed','true')
    await expect(side(page,false)).toContainText(stop.km.toLocaleString('en-US')+' km')
    await expect(modal(page).locator('p')).toContainText(stop.name+' needs')
    expect(await modal(page).evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
    await side(page,true).click()
    await expect(modal(page)).toContainText('Reached Narvik')
  }
  await selector.selectOption('65')
  await expect(modal(page)).toContainText('48 t more leg power')
  connected=false
  await page.evaluate(()=>{
    const channel=new BroadcastChannel('narvik-account')
    channel.postMessage('signed-out')
    channel.close()
  })
  await expect(modal(page)).toHaveCount(0)
  await expect(compare(page)).toHaveCount(0)
  await expect(button(page,'Add demo workout')).toBeVisible()
  expect(requests).toEqual([])
  expect(await saved(page)).toBeNull()
})

test('the route check picks the largest gain in the current history and leaves the saved trip alone',async({page})=>{
  await open(page,{vehicle:'rail-bike',workouts:tour.slice(0,18),
    choices:{'rail-bike':{65:'wait',240:'detour',680:'detour'}},clock:tour[17].at})
  const before=await saved(page)
  await button(page,'2D').click()
  await compare(page).click()
  const dial=modal(page)
  await dial.getByLabel('Compare at stop').selectOption('65')
  await expect(dial).toContainText('The detour leads by 5 km')
  await button(page,'Check all 3 stops').click()
  await expect(dial.getByLabel('Compare at stop')).toHaveValue('680')
  await expect(dial).toContainText('3 stops checked · Best switch')
  await expect(dial).toContainText('Waiting leads by 50 km')
  await expect(dial.locator('.comparison-switch span')).toHaveText(['950 km','1,000 km'])
  await side(page,true).click()
  await button(page,'Show best switch').click()
  await expect(side(page,false)).toHaveAttribute('aria-pressed','true')
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>[v.id,v.nodes[0]?.target])).toEqual([])
  await page.addStyleTag({content:'html,body,button,select{font-size:24px!important}'})
  expect(await dial.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  await page.keyboard.press('Escape')
  await expect(compare(page)).toBeFocused()
  expect(await saved(page)).toBe(before)
})

test('the shared race compares just the current replay frame and preserves the saved demo',async({page})=>{
  await open(page,{vehicle:'handcar',workouts:[start],choices:{}})
  const before=await saved(page)
  await page.goto(base+'/freight')
  await button(page,'26.25 m').click()
  await page.getByRole('button',{name:/Ride to the first climb/}).click()
  await compare(page).click()
  await expect(modal(page)).toContainText('Rail bike · 1 workout')
  await expect(modal(page)).toContainText('Level at 65 km')
  await button(page,'Close route comparison').click()
  await button(page,'Wait').click()
  await button(page,'Next workout').click()
  await compare(page).click()
  await expect(modal(page)).toContainText('Waiting leads by 5 km')
  await page.keyboard.press('Escape')
  await button(page,'End replay').click()
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  await expect(compare(page)).toHaveCount(0)
  expect(await saved(page)).toBe(before)
})

test('when both trains make Narvik, compare their arrival instead of declaring a tie',async({page})=>{
  const first={at:0,other:2232000,legs:463200,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}
  await open(page,{vehicle:'rail-bike',workouts:[first,{...second,legs:54000}],choices:{}})
  await compare(page).click()
  await expect(modal(page)).toContainText('The detour saves 1 workout')
  await expect(modal(page)).toContainText('Reached Narvik on Day 1.')
  await side(page,true).click()
  await expect(modal(page)).toContainText('Reached Narvik on Day 2.')
})
