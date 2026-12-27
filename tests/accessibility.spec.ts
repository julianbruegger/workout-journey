import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('readable and labelled journey, route, trip log, stats and account controls',async({page})=>{
  test.setTimeout(60000)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  for(const action of ['Add demo workout','Route','Trip log','Stats','Demo mode']){
    await page.getByRole('button',{name:action,exact:action!=='Demo mode'}).click()
    await page.evaluate(()=>document.fonts.ready)
    const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect.soft(violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])]),action).toEqual([])
  }
})

test('a keyboard can open route details and return to the trip', async({page})=>{
  await page.goto(process.env.JOURNEY_URL||'http://127.0.0.1:3000')
  await page.getByRole('button',{name:'Route',exact:true}).press('Enter')
  const link=page.getByRole('link',{name:'Hauenstein details'})
  await link.focus()
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#obstacle-65')).toBeInViewport()
  await page.getByRole('button',{name:'Journey',exact:true}).press('Enter')
  await expect(page.locator('h1')).toHaveText('Ready to roll?')
  await expect(page).toHaveURL(/\/$/)
})
