import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
const panel=(page:Page)=>page.locator('.workshop summary')
const teal=(page:Page)=>page.getByRole('radio',{name:'Lake teal'})
const painted=(page:Page)=>page.locator('.scene .rolling-stock [fill="#00746c"]').first()

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
})

test('a private nameplate and the Lucerne livery follow the selected vehicle without changing the demo',async({page,browserName})=>{
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(base)
  await panel(page).press('Enter')
  await expect(teal(page)).toBeDisabled()
  await expect(page.locator('.workshop')).toContainText('Reach Lucerne at km 15')
  await button(page,'Add demo workout').press('Enter')
  const before=await saved(page)
  await expect(page.locator('.workshop li')).toHaveCount(1)
  await expect(page.locator('.workshop li')).toContainText('Lake steamer')
  await expect(page.locator('.workshop li')).toContainText('Lucerne')
  await page.getByLabel('Rail bike name').fill('  Pine & Snow  ')
  await teal(page).check()
  await button(page,'Apply to rail bike').press('Enter')
  await expect(panel(page)).toBeFocused()
  await expect(page.locator('.nameplate')).toHaveText('Pine & Snow')
  await expect(painted(page)).toHaveCount(1)
  await expect(page.locator('.track strong')).toContainText('65 km')
  expect(await saved(page)).toEqual(before)
  if(browserName==='chromium'){
    await expect(page.locator('.scene')).toHaveAttribute('data-mode','on')
    await button(page,'2D').click()
    await expect(painted(page)).toBeVisible()
  }
  await page.getByLabel('Vehicle').selectOption('handcar')
  await expect(page.locator('.nameplate')).toHaveCount(0)
  await expect(painted(page)).toHaveCount(0)
  await panel(page).press('Enter')
  await expect(teal(page)).toBeDisabled()
  await page.getByLabel('Vehicle').selectOption('rail-bike')
  await expect(page.locator('.nameplate')).toHaveText('Pine & Snow')
  await panel(page).press('Enter')
  await expect(teal(page)).toBeChecked()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(axe.violations.map(v=>v.id)).toEqual([])
  await button(page,'Try a full trip').press('Enter')
  await expect(page.locator('.nameplate')).toHaveCount(0)
  await button(page,'End replay').press('Enter')
  await expect(page.locator('.nameplate')).toHaveText('Pine & Snow')
  await page.reload()
  await panel(page).press('Enter')
  await expect(page.getByLabel('Rail bike name')).toHaveValue('')
  await expect(teal(page)).not.toBeChecked()
  await expect(page.locator('.workshop li')).toHaveCount(1)
  await button(page,'Restart demo').press('Enter')
  await button(page,'Restart').press('Enter')
  await panel(page).press('Enter')
  await expect(page.locator('.workshop li')).toHaveCount(0)
})

test('all twenty souvenirs come from the current journey and another linked rider gets no private customisation',async({page})=>{
  const writes:string[]=[]
  let switched=false
  const at=Date.now()-1000
  const arrival={at,other:2160000,legs:600000,sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}
  await page.route('**/api/**',r=>{
    if(r.request().method()!=='GET'||!r.request().url().endsWith('/api/account')){
      writes.push(r.request().method())
      return r.abort()
    }
    return r.fulfill({json:{enabled:true,connected:true,count:1,choices:{},view:switched?'second':'first',
      workouts:[switched?{at,other:6000,legs:0}:arrival]}})
  })
  await page.goto(base)
  await panel(page).press('Enter')
  const collection=page.locator('.workshop li')
  await expect(collection).toHaveCount(20)
  await expect(collection.first()).toContainText('Narvik')
  await expect(collection.last()).toContainText('Lucerne')
  await page.getByLabel('Rail bike name').fill('Snowdrift')
  await teal(page).check()
  await button(page,'Apply to rail bike').press('Enter')
  await expect(page.locator('.nameplate')).toHaveText('Snowdrift')
  await expect(painted(page)).toHaveCount(1)
  expect(await saved(page)).toBeNull()
  expect(page.url()).not.toContain('Snowdrift')
  switched=true
  await page.evaluate(()=>window.dispatchEvent(new Event('online')))
  await expect(page.locator('.track strong')).toContainText('10 km')
  await expect(page.locator('.nameplate')).toHaveCount(0)
  await expect(painted(page)).toHaveCount(0)
  await panel(page).press('Enter')
  await expect(page.getByLabel('Rail bike name')).toHaveValue('')
  await expect(teal(page)).toBeDisabled()
  await expect(collection).toHaveCount(0)
  expect(writes).toEqual([])
})
