import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const demo=JSON.stringify({vehicle:'rail-bike',choices:{},workouts:[{at:0,legs:0,other:42000}]},null,2)
const linked=()=>({enabled:true,connected:true,view:'synthetic',count:1,choices:{},
  workouts:[{at:Date.now()-1000,legs:1500,other:0}]})
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
const opening=(page:Page)=>page.getByRole('status').filter({hasText:/Checking your Hevy sign-in|Opening your journey/})

function hold(){
  let release!:()=>void
  const pending=new Promise<void>(resolve=>{release=resolve})
  return {pending,release}
}

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:690})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(value=>localStorage.setItem('narvik.demo.v1',value),demo)
})

test('a slow sign-in never offers a choice on the saved demo',async({page})=>{
  const response=hold()
  await page.route('**/api/account',async route=>{
    await response.pending
    await route.fulfill({json:linked()})
  })
  await page.goto(base+'/?connection=connected')
  await expect(opening(page)).toHaveText('Checking your Hevy sign-in…')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('button')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText('Hauenstein')
  await expect(page.getByRole('navigation')).toHaveCount(0)
  expect(await saved(page)).toBe(demo)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  response.release()
  await expect(page.getByRole('heading',{name:'Fuel on board'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Replay from Pilatus'})).toBeVisible()
  await expect(opening(page)).toHaveCount(0)
  expect(await saved(page)).toBe(demo)
})

test('another tab signing in replaces the old trip only after a fresh check',async({page,context})=>{
  const response=hold()
  let signedIn=false
  await page.route('**/api/account',async route=>{
    if(!signedIn) return route.fulfill({json:{enabled:true,connected:false}})
    await response.pending
    await route.fulfill({json:linked()})
  })
  await page.goto(base)
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await page.getByRole('button',{name:'Restart demo'}).click()
  await expect(page.getByText(/Clear all demo workouts/)).toBeVisible()
  signedIn=true
  const second=await context.newPage()
  await second.route('**/api/account',route=>route.fulfill({json:linked()}))
  await second.goto(base+'/?connection=connected')
  await expect(second.locator('h1')).toHaveText('Fuel on board')
  await expect(opening(page)).toHaveText('Opening your journey…')
  await expect(page.getByRole('button')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText('Hauenstein')
  response.release()
  await expect(page.locator('h1')).toHaveText('Fuel on board')
  await expect(page.getByText(/Clear all demo workouts/)).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Replay from Pilatus'})).toHaveCount(0)
  expect(await saved(page)).toBe(demo)
})

test('an outage labels the local demo and retry waits for the linked trip',async({page})=>{
  const response=hold()
  let offline=true
  await page.route('**/api/account',async route=>{
    if(offline) return route.abort()
    await response.pending
    await route.fulfill({json:linked()})
  })
  await page.goto(base)
  await expect(page.getByRole('alert')).toContainText('You’re using the local demo.')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await page.getByRole('button',{name:/Demo mode/}).click()
  await expect(page.getByRole('dialog')).toContainText('Try again')
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'Wait',exact:true}).click()
  const updated=await saved(page)
  expect(JSON.parse(updated!).choices).toEqual({'rail-bike':{65:'wait'}})
  offline=false
  await page.getByRole('button',{name:'Try again'}).click()
  await expect(opening(page)).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('button')).toHaveCount(0)
  response.release()
  await expect(page.locator('h1')).toHaveText('Fuel on board')
  expect(await saved(page)).toBe(updated)
})
