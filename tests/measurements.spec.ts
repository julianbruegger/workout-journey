import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {readFile} from 'node:fs/promises'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
async function openLog(page:Page) {
  await page.goto(base)
  await button(page,'Stats').click()
  await button(page,'Measurements').click()
}
const file=(rows:string)=>({name:'sample.csv',mimeType:'text/csv',buffer:Buffer.from(rows)})

test('measurements stay local, fill gaps, chart changes and support corrections and deletion',async({page})=>{
  await page.setViewportSize({width:320,height:820})
  const writes:string[]=[]
  page.on('request',req=>{if(req.method()!=='GET') writes.push(req.url())})
  const click=(name:string)=>button(page,name).click()
  await openLog(page)
  await click('Save measurements')
  await expect(page.getByRole('alert')).toContainText('at least one')
  await page.getByLabel('Date',{exact:true}).fill('2025-12-02')
  await page.getByLabel('Weight (kg)').fill('77.25')
  await page.getByLabel('Body fat (%)').fill('18.5')
  await page.getByText('Left and right measurements').click()
  await page.getByLabel('Left arm (cm)').fill('32')
  await click('Save measurements')
  await click('Add measurements')
  await page.getByLabel('Date',{exact:true}).fill('2025-12-01')
  await page.getByLabel('Body fat (%)').fill('19')
  await click('Save measurements')
  await expect(page.locator('.measure-change')).toContainText('-0.5 percentage points')
  await page.getByLabel('Inspect reading').press('Home')
  await expect(page.locator('.reading')).toContainText('1 Dec 2025 · 19%')
  await page.reload()
  await click('Stats')
  await click('Measurements')
  await expect(page.locator('.latest')).toHaveCount(3)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await click('Edit 2025-12-02')
  await expect(page.getByLabel('Left arm (cm)')).toHaveValue('32')
  await page.getByLabel('Left arm (cm)').fill('')
  await click('Save measurements')
  await expect(page.locator('.latest')).toHaveCount(2)
  await click('Delete 2025-12-02')
  await click('Cancel')
  await expect(page.locator('.saved-date')).toHaveCount(2)
  await click('Delete 2025-12-02')
  await click('Confirm deletion')
  await expect(page.locator('.saved-date')).toHaveCount(1)
  await click('Delete all measurements')
  await click('Confirm deletion')
  await expect(page.locator('.measure-form')).toBeVisible()
  expect(await page.evaluate(()=>localStorage.getItem('narvik.measurements.v1'))).toBeNull()
  expect(writes).toEqual([])
})

test('CSV preview, atomic validation, export and linked date comparison',async({page})=>{
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:true,connected:true,view:'sample',
    count:1,workouts:[{at:new Date(2025,5,20,12).getTime(),legs:600,other:100,sets:{legs:3}}],choices:{}}}))
  await page.goto(base)
  await expect(page.getByRole('button',{name:/My Hevy/})).toBeVisible()
  const click=(name:string)=>button(page,name).click()
  await click('Stats')
  await click('Measurements')
  await click('Import CSV')
  const upload=page.getByLabel('Measurements CSV')
  await upload.setInputFiles(file('Date,Weight\n2025-06-17,73\n2025-06-22,-1'))
  await expect(page.getByRole('alert')).toContainText('Row 3')
  await expect(button(page,'Confirm import')).toHaveCount(0)
  await upload.setInputFiles(file('Date,Weight,Chest\n2025-06-17,73,103\n2025-06-22,75,104'))
  await expect(page.locator('.import-preview')).toContainText('2 new dates')
  expect(await page.evaluate(()=>localStorage.getItem('narvik.measurements.v1'))).toBeNull()
  await click('Confirm import')
  await expect(page.locator('.measure-change')).toContainText('+2 kg')
  await page.getByText('Compare with Hevy training').click()
  await expect(page.locator('.measure-trend')).toContainText('700 kg lifted and 3 working sets')
  const saved=page.waitForEvent('download')
  await click('Export CSV')
  expect(await readFile(await (await saved).path(),'utf8')).toContain('2025-06-17,73')
  await click('Journey')
  await click('Replay my trip')
  await click('Stats')
  await expect(button(page,'Measurements')).toHaveCount(0)
})

test('unavailable storage does not report a successful save',async({page})=>{
  await page.addInitScript(()=>{
    const original=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,value){
      if(key==='narvik.measurements.v1') throw new Error('storage unavailable')
      original.call(this,key,value)
    }
  })
  await openLog(page)
  await page.getByLabel('Weight (kg)').fill('71')
  await button(page,'Save measurements').click()
  await expect(page.getByRole('alert')).toContainText('Could not save changes')
  await expect(page.getByLabel('Weight (kg)')).toHaveValue('71')
})

test('stats views and the measurement chart pass automated accessibility checks',async({page})=>{
  test.setTimeout(90000)
  await page.goto(base)
  await button(page,'Stats').click()
  for(const view of ['Overview','Muscles','Breaks','Measurements','Chart']){
    if(view==='Chart'){
      await button(page,'Import CSV').click()
      await page.getByLabel('Measurements CSV').setInputFiles(file('Date,Weight\n2025-01-01,72\n2025-02-01,74'))
      await button(page,'Confirm import').click()
    } else await button(page,view).click()
    const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect.soft(violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>[n.target,n.failureSummary])]),view).toEqual([])
  }
})
