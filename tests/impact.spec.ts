import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const connected={enabled:true,connected:true,view:'sample',choices:{}}
const empty={loaded:0,setsOnly:0,warmups:0,unmapped:0,skipped:0}
const noVolume={at:Date.UTC(2026,0,1),legs:0,other:0,sets:{}}
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const log=(page:Page)=>page.getByRole('region',{name:'Trip workouts'})

async function checkLayout(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
}

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:700})
  await page.emulateMedia({reducedMotion:'reduce'})
})

test('workout details distinguish rolling power, saved kilometres and climbing on a narrow screen',async({page})=>{
  await page.goto(base)
  await button(page,'Add demo workout').press('Enter')
  const heading=page.locator('.journey h1')
  await expect(heading).toHaveAccessibleDescription(/5 km saved.*70 km earned.*65 km travelled/)
  await button(page,'Wait').press('Enter')
  await button(page,'Add leg workout').press('Enter')
  await expect(heading).toHaveAccessibleDescription(/5 km travelled from savings.*160 m climbed/)
  await button(page,'Trip log').click()
  const days=log(page).locator('li')
  await expect(days).toHaveCount(2)
  const latest=days.first()
  await expect(latest.locator('summary')).toContainText('5 km')
  await latest.locator('summary').press('Enter')
  await expect(latest.locator('.session-details')).toBeVisible()
  await expect(latest.locator('dl div')).toHaveText([
    'Rolling power earned0 km','Saved distance used5 km','Climbed160 m','Leg power used48 t',
    'Route position70 km','Distance saved0 km','Leg tank left0 kg',
  ])
  await days.last().locator('summary').click()
  await expect(days.last().locator('summary')).toContainText('65 km')
  await expect(days.last().locator('dl')).toContainText('Rolling power earned70 km')
  await expect(days.last().locator('dl')).toContainText('Distance saved5 km')
  await expect(log(page).locator('.set-details')).toHaveCount(0)
  await checkLayout(page)
})

test('a detour payment is part of travel and leaves the route marker at the pass',async({page})=>{
  await page.goto(base)
  await button(page,'Add demo workout').click()
  await page.getByRole('button',{name:/Take detour/}).click()
  await expect(page.locator('.last-ride')).toContainText('70 km travelled · 5 km on detours')
  await button(page,'Trip log').click()
  await log(page).locator('summary').click()
  await expect(log(page).locator('summary')).toContainText('70 km')
  await expect(log(page).locator('dl')).toContainText('Travel on detours5 km')
  await expect(log(page).locator('dl')).toContainText('Route position65 km')
  await expect(log(page).locator('dl')).toContainText('Distance saved0 km')
  await button(page,'Journey').click()
  await button(page,'Add demo workout').click()
  await expect(page.locator('.last-ride')).toContainText('45 km travelled · 40 km on detours · Back on the main line')
  await expect(page.locator('.track strong')).toContainText('70 km')
})

test('clearing the fir in place explains the unchanged kilometre marker',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('narvik.demo.v1',JSON.stringify({
    vehicle:'rail-bike',choices:{},workouts:[{at:0,other:144000,legs:48000,sets:{back:11}}],
  })))
  await page.goto(base)
  await button(page,'Wait').click()
  await button(page,'Add working sets').click()
  await expect(page.locator('.track strong')).toContainText('240 km')
  await expect(page.locator('.last-ride')).toContainText('Cleared Fallen Black Forest fir in place · 1 back set')
  await button(page,'Trip log').click()
  await log(page).locator('summary').first().click()
  await expect(log(page).locator('dl').first()).toContainText('Cleared in placeFallen Black Forest fir')
  await checkLayout(page)
})

test('a linked session at a detour deadline excludes earlier automatic travel',async({page})=>{
  const at=Date.now()-60000
  const workouts=[{at:at-14*86400000,other:360000,legs:102000},{at,other:30000,legs:0}]
  await page.route('**/api/account',r=>r.fulfill({json:{...connected,vehicle:'rail-bike',count:2,workouts}}))
  await page.goto(base)
  await expect(page.locator('.track strong')).toContainText('620 km')
  await expect(page.locator('.last-ride')).toHaveText('Last workout · 50 km travelled')
  await button(page,'Watch last workout').click()
  await expect(page.locator('#film-travel')).toHaveText('50 km travelled')
})

test('unmatched sets are explained at sign-in, in My Hevy and per session',async({page})=>{
  const workouts=[
    {...noVolume,setBreakdown:{...empty,warmups:1,unmapped:1}},
    {...noVolume,at:noVolume.at+3600000,setBreakdown:{...empty,skipped:2,unmapped:3}},
  ]
  await page.route('**/api/account',r=>r.fulfill({json:{...connected,count:2,workouts}}))
  await page.goto(base+'/?connection=connected')
  await expect(page.locator('.import-strip')).toContainText('4 sets left out')
  await expect(page.getByText(/No working sets counted toward this trip/)).toBeVisible()
  await page.getByRole('button',{name:/My Hevy/}).click()
  await page.locator('.account-sets summary').press('Enter')
  await expect(page.locator('.account-sets dl div')).toHaveText(['Counted sets0','Excluded sets7',
    'Warm-ups1','Unmatched exercise or muscle4','Incomplete or unsupported2'])
  await checkLayout(page)
  await page.getByRole('dialog').getByRole('button',{name:'Close'}).click()
  await button(page,'See last workout').press('Enter')
  const row=log(page).locator('li').first()
  await expect(row.locator('summary')).toBeFocused()
  await expect(row.locator('summary')).toBeInViewport()
  await expect(row.locator('summary')).toContainText('No eligible working sets')
  await expect(row.locator('.set-details')).toBeVisible()
  await expect(row.locator('.set-details')).toContainText('Excluded sets5')
  await expect(row.locator('.set-details')).toContainText('Unmatched exercise or muscle3')
  await expect(log(page).locator('details[open]')).toHaveCount(1)
  await expect(page.getByRole('heading',{name:'Travel history'})).toHaveCount(0)
  await checkLayout(page)
  await button(page,'Back to journey').click()
  await button(page,'Trip log').click()
  await expect(log(page).locator('details[open]')).toHaveCount(0)
})

test('older imported totals never imply zero exclusions, even in a mixed snapshot',async({page})=>{
  const workouts=[{...noVolume,at:Date.now()-16*86400000,sets:{back:4}}]
  const more={...noVolume,at:workouts[0].at+3600000,setBreakdown:{...empty,warmups:2}}
  let mixed=false
  await page.route('**/api/account',r=>r.fulfill({json:{...connected,count:mixed?2:1,workouts:mixed?[...workouts,more]:workouts}}))
  await page.goto(base)
  await expect(page.getByText(/outside the 14-day window/)).toBeVisible()
  await expect(page.getByText(/Weighted non-leg sets turn the wheels/)).toBeVisible()
  await page.getByRole('button',{name:/My Hevy/}).click()
  await expect(page.getByRole('dialog')).toContainText('Sync now for a complete set breakdown.')
  await expect(page.locator('.account-sets')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await button(page,'Trip log').click()
  await log(page).locator('summary').click()
  await expect(log(page)).toContainText('4 back sets')
  await expect(log(page)).toContainText('Sync in My Hevy')
  mixed=true
  await page.reload()
  await page.getByRole('button',{name:/My Hevy/}).click()
  await expect(page.getByRole('dialog')).toContainText('Set counts cover 1 of 2 workouts')
})

test('a stationary Hevy trip distinguishes stored fuel from a paid climb without touching the account',async({page})=>{
  const writes:string[]=[]
  const workout={...noVolume,at:Date.now()-60000,legs:1500,sets:{legs:3},setBreakdown:{...empty,loaded:3}}
  await page.route('**/api/**',route=>{
    if(route.request().method()!=='GET') writes.push(route.request().url())
    return route.fulfill({json:{...connected,count:1,workouts:[workout]}})
  })
  await page.goto(base)
  await expect(page.locator('h1')).toHaveText('Fuel on board')
  const journey=page.locator('.journey section')
  await expect(journey).toContainText('1.5 t stored. Hauenstein needs 46.5 t more.')
  await expect(journey).toContainText('Weighted non-leg sets turn the wheels.')
  await expect(button(page,'Try a full trip')).toBeVisible()
  await checkLayout(page)
  await button(page,'Preview a workout').click()
  const result=page.locator('output')
  await expect(result).toContainText('0 km → 2.5 km')
  await page.getByLabel('Muscle group').selectOption('legs')
  await expect(result).toContainText('Pilatus Kulm · 0 km')
  await expect(result).toContainText('3 t stored. Hauenstein needs 45 t more.')
  await page.getByLabel('Kg per rep').fill('100')
  await page.getByLabel('Reps').fill('15')
  await page.getByLabel('Sets',{exact:true}).fill('31')
  await expect(result).toContainText('48 t stored. Enough for Hauenstein.')
  await button(page,'Close preview').click()
  await expect(journey).toContainText('1.5 t stored. Hauenstein needs 46.5 t more.')
  await button(page,'See last workout').click()
  await expect(log(page).locator('.session-details')).toContainText('Leg tank left1.5 t')
  await expect(log(page).locator('.set-details')).toContainText('With lifting volume3')
  expect(writes).toEqual([])
})
