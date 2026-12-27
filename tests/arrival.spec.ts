import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {day} from '../src/game/timeline.ts'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'

test('arrival by detour keeps its date, ticket and trip workouts while Stats includes later sessions',async({page})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:780})
  await page.emulateMedia({reducedMotion:'reduce'})
  const at=Date.UTC(2026,0,1,12)
  await page.clock.install({time:new Date(at+60*day-60000)})
  const workouts=[
    {at,legs:463200,other:2232000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}},
    {at:at+5*day,legs:16000,other:3000},
  ]
  const arrivalDate=await page.evaluate(time=>new Date(time).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),at+3*day)
  await page.route('**/api/account',route=>route.fulfill({json:{
    enabled:true,connected:true,view:'synthetic',count:2,workouts,
    choices:{'rail-bike':{3520:'detour'}},detourTimes:{'rail-bike':{3520:at+3*day}}
  }}))
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.goto(base)
  const ticket=page.getByRole('region',{name:'Arrival ticket'})
  await expect(ticket).toContainText(arrivalDate)
  await expect(ticket).toContainText('3,720 km')
  await expect(ticket).toContainText('1,544 m climbed')
  await expect(ticket.locator('dd')).toHaveText(['1','2,695.2 t','15','1'])
  await expect(page.locator('.scene').getByRole('img')).toHaveAccessibleName(/Narvik station/)
  await expect(page.getByText(/Cow on the tracks/)).toHaveCount(0)
  await page.evaluate(()=>document.fonts.ready)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(axe.violations.map(v=>v.id)).toEqual([])
  await click('Narvik postcard')
  await expect(page.getByText(/1,544 m climbed/)).toBeVisible()
  await expect(page.getByText('Greetings from Narvik')).toBeVisible()
  await expect(page.locator('.postcards small')).toContainText('Reached '+arrivalDate+' · 2,695.2 t lifted')
  await expect(page.getByText(/Stats includes 1 more workout after arrival/)).toBeVisible()
  await expect(page.locator('.workout-history li')).toHaveCount(1)
  await click('Stats')
  await click('All time')
  await expect(page.locator('.totals dd:first-of-type').nth(1)).toHaveText('2')
  await click('Journey')
  // Let the accessibility scan use real animation frames, then step replay by hand.
  await page.clock.pauseAt(new Date(at+60*day))
  await click('Replay my trip')
  await click('Pause')
  await click('Next workout')
  await expect(page.getByText('You chose the detour on '+arrivalDate+'.')).toBeVisible()
  await click('Next workout')
  await expect(ticket).toContainText(arrivalDate)
  await expect(page.locator('.playbar b')).toHaveText('Arrived · '+arrivalDate)
  await click('Stats')
  await click('All time')
  await expect(page.locator('.totals dd:first-of-type').nth(1)).toHaveText('1')
  await click('End replay')
  await expect(page.locator('.totals dd:first-of-type').nth(1)).toHaveText('2')
})

test('large trip log stays navigable with a bounded workout list',async({page})=>{
  const now=Date.now()
  const workouts=Array.from({length:1001},(_,i)=>({at:now-(1001-i)*60000,legs:i+1,other:0}))
  await page.route('**/api/account',route=>route.fulfill({json:{
    enabled:true,connected:true,view:'synthetic',count:workouts.length,workouts,choices:{}
  }}))
  await page.goto(base)
  await page.getByRole('button',{name:'Trip log'}).click()
  const log=page.getByRole('region',{name:'Trip workouts'})
  await expect(log.getByRole('status')).toHaveText('1–20 of 1,001')
  await expect(log.locator('li')).toHaveCount(20)
  await expect(log.locator('li').first()).toContainText('1,001 kg leg power')
  const older=log.getByRole('button',{name:'Older'})
  const newer=log.getByRole('button',{name:'Newer'})
  await expect(newer).toBeDisabled()
  await older.press('Enter')
  await expect(log.getByRole('heading')).toBeFocused()
  await expect(log.getByRole('status')).toHaveText('21–40 of 1,001')
  await expect(log.locator('li').first()).toContainText('981 kg leg power')
  await newer.click()
  await expect(newer).toBeDisabled()
  await page.getByRole('button',{name:'Back to journey'}).click()
  await page.getByRole('button',{name:'See last workout'}).press('Enter')
  await expect(log.locator('summary').first()).toBeFocused()
  await expect(log.locator('details[open]')).toHaveCount(1)
  await expect(log.locator('details[open]')).toContainText('Leg tank left501,501 kg')
  await expect(log.locator('li')).toHaveCount(20)
})
