import {expect,test} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
test.use({viewport:{width:320,height:568},reducedMotion:'reduce'})

test('the first 65 km preserve the trip and keep a shared playhead on a graphics interruption',async({page,browserName})=>{
  test.setTimeout(75000)
  await page.goto(base)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('Add demo workout').click()
  const saved=()=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
  const before=await saved()
  await button('Route').click()
  const opener=button('Preview the first 65 km')
  await opener.press('Enter')
  const dialog=page.getByRole('dialog',{name:'Alpine ride preview'})
  const slider=dialog.getByRole('slider')
  await expect(slider).toBeEnabled({timeout:30000})
  await expect(slider).toHaveValue('0')
  if(browserName==='chromium')await expect(dialog.locator('canvas')).toBeVisible()
  await slider.fill('15')
  await expect(dialog.locator('.pass-place')).toHaveText('Lucerne')
  await slider.fill('35')
  await expect(dialog.locator('.pass-place')).toHaveText('Inside the tunnel')
  const sound=dialog.getByRole('button',{name:/Railway sounds/})
  await expect(sound).toHaveAttribute('aria-pressed','false')
  await sound.click()
  if(await page.evaluate(()=>typeof AudioContext==='function')){
    await expect(sound).toHaveAttribute('aria-pressed','true')
    await sound.click()
  }else{
    await expect(sound).toBeDisabled()
    await expect(sound).toContainText('Sound unavailable')
  }
  await button('Skip tunnel').click()
  await expect(dialog.locator('.pass-place')).toHaveText('Open track')
  for(const [vehicle,kg] of [['handcar','320'],['tram','9,600'],['freight','128,000'],['rail-bike','48']]){
    await dialog.getByLabel('Preview vehicle').selectOption(vehicle)
    await expect(dialog.locator('dd').first()).toHaveText(kg+' t leg power')
    await expect(slider).toHaveValue('35')
  }
  await button('Skip tunnel').click()
  await expect(dialog.locator('.pass-place')).toHaveText('Inside the tunnel')
  await dialog.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(dialog.locator('.pass-view>svg')).toBeVisible()
  await expect(slider).toHaveValue('35')
  await slider.press('End')
  await expect(dialog.locator('.pass-place')).toHaveText('Hauenstein')
  await expect(dialog.locator('.stop-signal')).toBeVisible()
  expect(await dialog.evaluate(d=>d.scrollWidth-d.clientWidth)).toBe(0)
  await expect(sound).toBeInViewport({ratio:1})
  const scan=await new AxeBuilder({page}).include('.pass-preview').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  expect(await saved()).toBe(before)
})

test('Journey starts muted, sounds the wheels and bell on request and goes quiet on hiding',async({page})=>{
  await page.addInitScript(()=>{
    if(typeof AudioContext!=='function')return
    const original=AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator=function(){
      document.body.dataset.strikes=String(Number(document.body.dataset.strikes??0)+1)
      return original.call(this)
    }
  })
  await page.goto(base)
  const sound=page.getByRole('button',{name:'Railway sounds'})
  const count=()=>page.evaluate(()=>Number(document.body.dataset.strikes??0))
  await expect(sound).toHaveAttribute('aria-pressed','false')
  expect(await count()).toBe(0)
  await sound.click()
  if(!await page.evaluate(()=>typeof AudioContext==='function')){
    await expect(sound).toBeDisabled()
    await page.getByRole('button',{name:'Add demo workout'}).click()
    await expect(page.locator('.track strong')).toContainText('65 km')
    await page.getByRole('button',{name:'Skip 8 demo days'}).click()
    await expect(page.getByRole('button',{name:'Rest day pass'})).toBeVisible()
    expect(await count()).toBe(0)
    return
  }
  await expect.poll(count).toBeGreaterThan(0)
  const start=await count()
  await page.getByRole('button',{name:'Add demo workout'}).click()
  await expect.poll(count).toBeGreaterThan(start)
  const arrive=await count()
  await page.getByRole('button',{name:'Skip 8 demo days'}).click()
  await expect.poll(count).toBeGreaterThan(arrive)
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(sound).toHaveAttribute('aria-pressed','false')
})
