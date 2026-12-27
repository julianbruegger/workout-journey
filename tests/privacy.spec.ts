import { expect,test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.JOURNEY_URL || 'http://127.0.0.1:3000'

test('privacy is accessible from the dialog and loads without reading an account',async({page,context})=>{
  await page.setViewportSize({width:320,height:780})
  await page.goto(base)
  await page.getByRole('button',{name:/Demo mode/}).click()
  const requests:string[]=[]
  context.on('request',r=>requests.push(r.url()))
  const tab=page.waitForEvent('popup')
  await page.getByRole('link',{name:/Privacy & data/}).click()
  const privacy=await tab
  await privacy.setViewportSize({width:320,height:780})
  await expect(privacy.getByRole('heading',{level:1})).toHaveText('Privacy & data')
  await privacy.getByRole('link',{name:'Hevy',exact:true}).click()
  await expect(privacy.locator('#hevy')).toBeInViewport()
  await expect(privacy.locator('#hevy code')).toHaveText(['read-workout','read-exercise'])
  await expect(privacy.locator('#hevy')).toContainText('never downloads the picture')
  await privacy.getByRole('link',{name:'Delete data'}).click()
  await expect(privacy.locator('#delete')).toBeInViewport()
  await expect(privacy.locator('#delete')).toContainText('Confirm & erase')
  await expect(privacy.locator('#delete')).toContainText('Apps and AI plugins')
  await privacy.evaluate(()=>document.fonts.ready)
  expect(await privacy.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  expect(requests.every(url=>new URL(url).origin===new URL(base).origin && !url.includes('/api/'))).toBe(true)
  const result=await new AxeBuilder({page:privacy}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(result.violations.map(v=>v.id)).toEqual([])
})

test('privacy and erase instructions are readable with JavaScript disabled',async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}})
  try {
    const response=await page.goto(base+'/privacy')
    expect(response?.status()).toBe(200)
    expect(response?.headers()['cache-control']).toContain('no-store')
    await page.getByRole('link',{name:'Measurements',exact:true}).click()
    await expect(page.locator('#measurements')).toBeInViewport()
    await expect(page.locator('#hevy')).toContainText('pinned notes')
    await expect(page.locator('#sharing')).toContainText('responses pass through Cloudflare')
    await expect(page.getByText('Disconnect & erase',{exact:true})).toBeVisible()
    await expect(page.locator('#operator')).toContainText('Backup retention')
  } finally { await page.close() }
})
