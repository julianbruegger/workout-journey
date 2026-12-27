import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {day} from '../src/game/timeline.ts'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const now=Date.UTC(2026,5,10,12)
const linked={enabled:true,connected:true,view:'fixture',choices:{'rail-bike':{65:'wait'}}}
const start={at:now-day,recapKey:'session-a',legs:0,other:42000,sets:{chest:6}}
const climb={at:start.at,recapKey:'session-b',legs:48000,other:0,sets:{legs:12}}
const stored={at:now-1000,recapKey:'session-c',legs:1500,other:0,sets:{legs:2}}
const recap=(page:Page)=>page.getByRole('region',{name:'Workout recap'})
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})

async function snapshots(page:Page,initial:object){
  let snapshot=initial
  const writes:string[]=[]
  await page.route('**/api/**',r=>{
    if(r.request().method()!=='GET'||!r.request().url().endsWith('/api/account')){
      writes.push(r.request().method())
      return r.abort()
    }
    return r.fulfill({json:{...linked,...snapshot}})
  })
  const publish=async(next:object)=>{
    snapshot=next
    const reply=page.waitForResponse('**/api/account')
    await page.evaluate(()=>window.dispatchEvent(new Event('online')))
    await page.clock.fastForward(2600)
    expect(await (await reply).finished()).toBeNull()
  }
  return {publish,writes}
}

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
})

test('first import offers highlights and a route replay while reopening simply offers the last workout',async({page})=>{
  const {publish,writes}=await snapshots(page,{count:0,workouts:[],syncing:true,workoutRevision:0})
  await page.goto(base+'/?connection=connected')
  const strip=page.locator('.import-strip')
  await expect(strip).toContainText('Importing')
  await publish({count:2,workouts:[start,climb],lastSyncedAt:now,workoutRevision:1})
  await expect(strip).toContainText('2 workouts imported')
  await expect(strip.getByRole('button',{name:'Replay from Pilatus'})).toBeVisible()
  await expect(recap(page)).toHaveCount(0)
  await button(page,'Trip highlights').press('Enter')
  await expect(page.getByRole('dialog',{name:'Trip highlights'})).toBeVisible()
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(strip).toHaveCount(0)
  await expect(button(page,'Watch last workout')).toBeVisible()
  await expect(recap(page)).toHaveCount(0)
  expect(writes).toEqual([])
})

test('a paused sync keeps the last trip, then two additions have separate private films and one total',async({page})=>{
  const {publish,writes}=await snapshots(page,{count:1,workouts:[start],workoutRevision:1,lastSyncedAt:now-day})
  await page.goto(base)
  await expect(page.locator('.track strong')).toContainText('65 km')
  await publish({syncOnly:true,syncing:true,error:'Retry',retryReason:'changed',retryAt:now+day})
  await expect(page.locator('.import-strip')).toContainText('Automatic retry')
  await expect(recap(page)).toHaveCount(0)
  await publish({count:3,workouts:[start,climb,stored],workoutRevision:2,lastSyncedAt:now})
  const panel=recap(page)
  await expect(panel).toContainText('2 new workouts')
  await expect(panel).toContainText('5 km travelled · 160 m climbed')
  await expect(panel).toContainText('1.5 t in the tank')
  await expect(panel).toContainText('2 leg sets')
  await expect(panel).toContainText('Weighted non-leg sets turn the wheels')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button(page,'Watch last workout').press('Enter')
  await expect(page.getByRole('dialog',{name:'Workout 3'})).toBeVisible()
  await page.keyboard.press('Escape')
  await button(page,'Older workout').press('Enter')
  await expect(panel).toContainText('Workout 2')
  await expect(panel).toContainText('Cleared Hauenstein')
  await expect(panel).toContainText('5 km travelled from savings')
  await expect(panel).toContainText('48 t leg power used')
  await expect(panel).toContainText('12 sets counted')
  await button(page,'Watch this workout').press('Enter')
  await expect(page.getByRole('dialog',{name:'Workout 2'})).toContainText('5 km of travel came from savings')
  await page.keyboard.press('Escape')
  await button(page,'Newer workout').press('Enter')
  await expect(panel).toContainText('Workout 3')
  await page.clock.resume()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(axe.violations.map(v=>v.id)).toEqual([])
  await button(page,'Dismiss workout recap').press('Enter')
  await expect(panel).toHaveCount(0)
  await expect(page.locator('h1')).toBeFocused()
  await publish({count:3,workouts:[start,climb,stored],workoutRevision:3,lastSyncedAt:now})
  await expect(panel).toHaveCount(0)
  expect(await page.evaluate(()=>localStorage.length)).toBe(0)
  expect(writes).toEqual([])
})

test('older edits and deletions are distinct from new workouts and survive compact polls',async({page})=>{
  const {publish,writes}=await snapshots(page,{count:2,workouts:[start,climb],workoutRevision:1})
  await page.goto(base)
  await expect(page.locator('.track strong')).toContainText('70 km')
  const correction={...start,at:now-2*day,other:36000}
  await publish({count:2,workouts:[correction,climb],workoutRevision:2})
  await expect(recap(page)).toContainText('1 updated workout')
  await expect(recap(page)).toContainText('60 km travelled')
  await expect(recap(page)).not.toContainText('new workout')
  await publish({workoutsUnchanged:true,workoutRevision:2})
  await expect(recap(page)).toContainText('1 updated workout')
  await button(page,'Dismiss workout recap').press('Enter')
  await publish({count:1,workouts:[climb],workoutRevision:3})
  await expect(recap(page)).toContainText('1 workout removed')
  await expect(recap(page)).toContainText('Journey recalculated')
  await expect(recap(page).getByRole('button',{name:/Watch/})).toHaveCount(0)
  await expect(button(page,'Watch last workout')).toBeVisible()
  expect(writes).toEqual([])
})

test('a film closes on session change, and signing out discards the next rider’s recap too',async({page})=>{
  const {publish,writes}=await snapshots(page,{count:1,workouts:[start]})
  await page.goto(base)
  await expect(page.locator('.track strong')).toContainText('65 km')
  await publish({count:2,workouts:[start,climb]})
  await expect(recap(page)).toContainText('1 new workout')
  await button(page,'Watch last workout').press('Enter')
  await expect(page.getByRole('dialog',{name:'Workout 2'})).toBeVisible()
  await publish({view:'another',count:1,workouts:[start]})
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(recap(page)).toHaveCount(0)
  await publish({view:'another',count:2,workouts:[start,climb]})
  await expect(recap(page)).toContainText('1 new workout')
  await button(page,'Watch last workout').press('Enter')
  await expect(page.getByRole('dialog',{name:'Workout 2'})).toBeVisible()
  await publish({connected:false,view:undefined})
  await expect(button(page,'Add demo workout')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(recap(page)).toHaveCount(0)
  expect(writes).toEqual([])
})

test('a workout after arrival stays in Stats with no invented ride',async({page})=>{
  const finish={...start,other:2160000,legs:600000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}
  const {publish,writes}=await snapshots(page,{count:1,workouts:[finish]})
  await page.goto(base)
  await expect(page.locator('h1')).toHaveText('Welcome to Narvik!')
  await publish({count:2,workouts:[finish,stored]})
  await expect(recap(page)).toContainText('After arrival in Narvik')
  await expect(recap(page)).toContainText('1.5 t lifted · 2 sets counted · Included in Stats only')
  await expect(recap(page).getByRole('button',{name:/Watch/})).toHaveCount(0)
  await button(page,'View Stats').press('Enter')
  await button(page,'All time').press('Enter')
  await expect(page.locator('.totals dd:first-of-type').nth(1)).toHaveText('2')
  expect(writes).toEqual([])
})
