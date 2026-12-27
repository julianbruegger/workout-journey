import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {day} from '../src/game/timeline.ts'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const now=Date.UTC(2026,5,10,12)
const button=(page:Page,name:string|RegExp)=>page.getByRole('button',{name,exact:true})
const board=(page:Page)=>page.getByRole('region',{name:'Your timetable'})
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))

test.use({viewport:{width:320,height:568},reducedMotion:'reduce',timezoneId:'UTC'})
test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
})

test('a five-workout replay shows the local gain and keeps the decision open',async({page})=>{
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(base)
  const b=(name:string|RegExp)=>button(page,name)
  await b('Try a full trip').click()
  await b('Next decision').click()
  await expect(b('Your timetable')).toHaveCount(0)
  await b('Wait').click()
  await b('Next decision').click()
  const before=await saved(page)
  await b('Your timetable').press('Enter')
  const preview=board(page)
  await expect(preview.getByRole('heading')).toBeFocused()
  await expect(preview.getByRole('heading')).toBeInViewport()
  await expect(preview).toContainText('last 17 days')
  await expect(preview).toContainText('Automatic 30 km detour on Day 31')
  const row=(name:string)=>preview.getByRole('row').filter({hasText:name})
  await expect(row('Karlsruhe').getByRole('cell')).toHaveText(['Day 31',/^4\b/])
  await b('Wait here').click()
  await expect(preview.getByRole('status')).toContainText('12 back sets in 14 days')
  await expect(preview.getByRole('table')).toHaveCount(0)
  await b('Detour now').click()
  await expect(preview).toContainText('Karlsruhe 5 days earlier. Same finish in Narvik.')
  await expect(row('Karlsruhe').getByRole('cell')).toHaveText(['Day 26',/^3\b/])
  await expect(row('Narvik').getByRole('cell')).toHaveText(['Day 251',/^69\b/])
  await b('Show all 17 stations').click()
  await expect(preview.getByRole('rowheader')).toHaveCount(17)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
  await b('Show fewer stations').click()
  await b('Back to train').click()
  await expect(page.locator('h1')).toHaveText('Fallen Black Forest fir')
  await expect(page.locator('h1')).toBeFocused()
  await expect(page.locator('.playbar')).toContainText('5 / 82')
  await expect(b('Wait')).toBeEnabled()
  await b('Your timetable').click()
  await expect(b('Your route')).toHaveAttribute('aria-pressed','true')
  expect(await saved(page)).toEqual(before)
})

test('a linked train can finish on saved distance without writing a preview choice',async({page})=>{
  const workouts=[
    {at:now-13*day,legs:463200,other:2232000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}},
    {at:now,legs:0,other:0},
  ]
  const linked={enabled:true,connected:true,view:'fixture',vehicle:'rail-bike',count:2,workouts,
    choices:{'rail-bike':{3520:'detour'}},detourTimes:{'rail-bike':{3520:now+.75*day}}}
  const writes:string[]=[]
  page.on('request',req=>{if(req.method()!=='GET')writes.push(req.method())})
  await page.route('**/api/account',r=>r.fulfill({json:linked}))
  await page.goto(base)
  await button(page,'Your timetable').click()
  const preview=board(page)
  await expect(preview).toContainText('Zero means saved distance')
  await expect(preview.getByRole('cell')).toHaveText(['11 Jun 2026',/^0\b/])
  await button(page,'Wait here').click()
  await expect(preview.getByRole('cell')).toHaveText(['11 Jun 2026',/^1\b/])
  await button(page,'Detour now').click()
  await expect(preview.getByRole('cell')).toHaveText(['10 Jun 2026',/^0\b/])
  // Axe schedules asynchronous checks. Resume after the date assertions.
  await page.clock.resume()
  const {violations}=await new AxeBuilder({page}).include('.timetable').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(violations.map(v=>v.id)).toEqual([])
  await button(page,'Back to train').click()
  await expect(page.locator('.journey')).toContainText('You chose the detour on 11 Jun 2026')
  expect(writes).toEqual([])
})

test('an empty train and a century of freight avoid a false finish date',async({page})=>{
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(base)
  await button(page,'Trip log').click()
  await expect(page.locator('.list')).toContainText('14 days of history')
  await expect(board(page)).toHaveCount(0)
  await page.evaluate(day=>{
    const workouts=[0,89].map(n=>({at:n*day,legs:0,other:10}))
    localStorage.setItem('narvik.demo.v1',JSON.stringify({workouts,choices:{},clock:89*day,vehicle:'freight'}))
  },day)
  await page.reload()
  await button(page,'Your timetable').click()
  await expect(board(page)).toContainText('5,200 weeks')
  await expect(board(page).getByRole('table')).toHaveCount(0)
})
