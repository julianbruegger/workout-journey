import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const button=(page:Page,name:string|RegExp)=>page.getByRole('button',{name,exact:true})
const marker=(page:Page)=>page.getByRole('progressbar',{name:/detour$/})

test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:320,height:568})
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
})

async function preview(page:Page,kg:string,reps:string,sets:string){
  await button(page,'Custom workout').click()
  const form=page.getByRole('dialog')
  await form.getByLabel('Muscle group').selectOption('chest')
  await form.getByLabel('Kg per rep').fill(kg)
  await form.getByLabel('Reps').fill(reps)
  await form.getByLabel('Sets',{exact:true}).fill(sets)
  return form.locator('output')
}

test('the bypass marker moves while the route stays at 65 km, including exact decimal payments',async({page})=>{
  await page.goto(base)
  await button(page,'Add demo workout').click()
  await button(page,/Take detour/).click()
  const branch=marker(page)
  await expect(branch).toHaveAccessibleName('Hauenstein detour')
  await expect(branch).toHaveAttribute('aria-valuenow','5')
  await expect(branch).toHaveAttribute('aria-valuemax','45')
  await expect(branch).toHaveAttribute('aria-valuetext','5 km of 45 km covered. 40 km left to rejoin at 65 km.')
  await expect(button(page,'Add demo workout')).toBeInViewport({ratio:1})
  await expect(page.locator('.scene svg .diversion')).toHaveCount(1)
  await expect(page.locator('.scene').getByRole('img')).toHaveAccessibleName(/on a detour/)
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  const result=await preview(page,'179.85','11','8')
  await expect(result).toContainText('31.38 km of 45 km covered. 13.62 km left')
  await button(page,'Add to demo').click()
  await page.reload()
  await expect(branch).toContainText('13.62 km left')
  await expect(page.locator('.track strong')).toContainText('65 km')
  await preview(page,'145.95','7','8')
  await expect(result).toContainText('13.62 km on the Hauenstein detour. Rejoined at 65 km.')
  await expect(result).not.toContainText('65 km → 65 km')
  await button(page,'Add to demo').click()
  await expect(branch).toHaveCount(0)
  await expect(page.locator('.scene svg .diversion')).toHaveCount(0)
  await expect(page.locator('.effects')).toContainText('Back on the main line')
  await expect(page.locator('.track strong')).toContainText('65 km')
  await expect(page.locator('.eyebrow')).toContainText('175 km')
  await button(page,'Trip log').click()
  await expect(page.getByText('110 km travelled, including 45 km on detours.')).toBeVisible()
})

test('a break spends saved kilometres on the automatic bypass without rewriting the workout',async({page})=>{
  await page.goto(base)
  for(const action of ['Add demo workout','Skip 8 demo days','Skip 6 demo days'])await button(page,action).click()
  await expect(marker(page)).toContainText('40 km left')
  await expect(page.locator('.scene svg .diversion')).toHaveCount(0)
  await expect(page.locator('.scene').getByRole('img')).toHaveAccessibleName(/cow on the tracks/)
  await button(page,'Trip log').click()
  await expect(page.getByText('70 km travelled, including 5 km on detours.')).toBeVisible()
  await expect(page.getByText(/Hauenstein detour · 5 km of 45 km covered/)).toBeVisible()
  const history=page.getByRole('region',{name:'Trip workouts'})
  await history.locator('summary').click()
  await expect(history.locator('dl')).toContainText('Distance saved5 km')
  await button(page,'Journey').click()
  const result=await preview(page,'100','10','24')
  await expect(result).toContainText('40 km on the Hauenstein detour. Rejoined at 65 km.')
  await button(page,'Add to demo').click()
  await expect(marker(page)).toHaveCount(0)
})

test('a nearly complete muscle bypass stays distinct from the train position in both map views',async({page,browserName})=>{
  await page.addInitScript(()=>localStorage.setItem('narvik.demo.v1',JSON.stringify({
    vehicle:'rail-bike',choices:{'rail-bike':{240:'detour'}},
    workouts:[{at:0,legs:48000,other:270*600-1}],
  })))
  await page.goto(base)
  await expect(marker(page)).toHaveAccessibleName('Fallen Black Forest fir detour')
  await expect(marker(page)).toContainText('Almost 30 km')
  await expect(marker(page)).toContainText('1.67 m left')
  await button(page,/Detour.*1.67 m remaining/).click()
  await expect(page.locator('.stop-note')).toContainText('Almost 30 km covered. 1.67 m left')
  await expect(page.locator('.terrain[data-ready=true], .map-legend')).toBeVisible({timeout:15000})
  if(browserName==='chromium'||await page.locator('.terrain').count()){
    await button(page,'Expand map').click()
    const panel=page.getByRole('dialog')
    await expect(panel.locator('header small')).toHaveText('240 km · Detour · 1.67 m left')
    await panel.getByLabel('Explore location').selectOption('train')
    await expect(panel.locator('header small')).toHaveText('240 km · Detour · 1.67 m left')
    await panel.getByLabel('Explore location').selectOption('stop-2')
    await expect(panel.locator('header small')).toHaveText('520 km · 180 m climb')
    await button(page,'Reduce map').click()
  }
  await button(page,'Atlas').click()
  await page.getByLabel('Choose obstacle').selectOption('1')
  await expect(page.locator('.stop-note')).toContainText('Almost 30 km covered. 1.67 m left')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
})

test('a long detour name and multi-muscle workout leave the next action reachable',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('narvik.demo.v1',JSON.stringify({
    vehicle:'rail-bike',choices:{'rail-bike':{2130:'detour'}},
    workouts:[{at:0,legs:298200,other:2135*600,sets:{back:12,chest:10,core:8}}],
  })))
  await page.goto(base)
  await expect(marker(page)).toHaveAccessibleName('Södertälje hand-cranked bridge detour')
  await page.evaluate(()=>document.fonts.ready)
  await expect(button(page,'Add demo workout')).toBeInViewport({ratio:1})
  await expect(page.locator('.ascent')).toContainText('994 m climbed')
  await expect(page.locator('.effects')).toContainText('8 core sets')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
})
