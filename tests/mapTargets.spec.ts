import {expect, test, type Locator} from '@playwright/test'
import {routeVersion} from '../src/game/engine.ts'

const base = process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
test.use({hasTouch:true, reducedMotion:'reduce'})

async function checkTargets(map:Locator, kind:'stations'|'obstacles') {
  const pins = map.locator(kind === 'stations' ? '.terrain-pin' : '.map-obstacle')
  await expect(pins).toHaveCount(kind === 'stations' ? 21 : 16)
  await map.scrollIntoViewIfNeeded()
  await expect(map.locator('.map-here')).toBeVisible()
  const problems = await pins.evaluateAll(buttons => {
    const gold = document.querySelector('.map-here')!.getBoundingClientRect()
    const small:string[] = [], intercepted:string[] = [], covered:string[] = []
    for (const button of buttons) {
      const r = button.getBoundingClientRect()
      const name = button.getAttribute('aria-label')!
      const hit = document.elementFromPoint(r.left+r.width/2, r.top+r.height/2)
      if (hit?.closest('button') !== button) intercepted.push(name)
      if (r.width < 24 || r.height < 24) small.push(name)
      if (r.right>gold.left && r.left<gold.right && r.bottom>gold.top && r.top<gold.bottom) covered.push(name)
    }
    return {intercepted, covered, small}
  })
  expect.soft(problems, kind+' on the full route').toEqual({intercepted:[], covered:[], small:[]})
}

for (const {width,height,arctic} of [{width:320,height:568,arctic:false},{width:1280,height:800,arctic:true}]) {
  test('full route pins open the right stop and stay clear of the train at '+width+' px', async ({page,browserName}) => {
    test.setTimeout(60000)
    await page.setViewportSize({width,height})
    await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
    // Supply just enough fuel for the 1,544 m before the last pass.
    if (arctic) await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
      vehicle:'rail-bike', choices:{},
      workouts:[{at:0, other:3520*600, legs:463200, sets:{back:14,chest:10,core:8,arms:12,shoulders:9}}],
    })), 'narvik.demo.v'+routeVersion)
    await page.goto(base)
    if (browserName !== 'chromium' && !await page.evaluate(()=> {
      const gl = document.createElement('canvas').getContext('webgl2')
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
      return !!gl
    })) {
      await page.getByRole('button',{name:'Route',exact:true}).tap()
      await expect(page.locator('.map-stop')).toHaveCount(21)
      return
    }
    await page.evaluate(()=>document.fonts.ready)
    await expect(page.locator('.track strong')).toContainText(arctic ? '3,520 km' : '0 km')
    const tap = (name:string|RegExp)=>page.getByRole('button',{name,exact:true}).tap()
    const map = page.locator('.terrain[data-ready=true][data-overview=true]')
    await tap('Route')
    await tap('Full route')
    if(arctic){
      await expect(map.locator('.map-obstacle')).toHaveCount(16)
      await tap(/^Stations/)
    }
    await checkTargets(map,'stations')
    const north=map.locator('.map-north i')
    const initial=await north.getAttribute('style')
    await tap('Rotate terrain')
    await expect(north).not.toHaveAttribute('style',initial!)
    const rotated=await north.getAttribute('style')
    await tap(/^Obstacles/)
    await expect(map.locator('.map-obstacle')).toHaveCount(16)
    await expect(north).toHaveAttribute('style',rotated!)
    await tap('Reset map')
    await expect(north).toHaveAttribute('style',initial!)
    await checkTargets(map,'obstacles')
    await tap(/^Stations/)
    for (const [name,index] of (arctic ? [['Narvik','20']] : [['Pilatus Kulm','0'],['Copenhagen','11']])) {
      await expect(map.locator('.terrain-pin')).toHaveCount(21)
      await map.scrollIntoViewIfNeeded()
      // Send a real coordinate tap. A locator action can retry away from an obstructed centre.
      const box = (await map.getByRole('button',{name:'Inspect '+name,exact:true}).boundingBox())!
      await page.touchscreen.tap(box.x+box.width/2, box.y+box.height/2)
      await expect(page.locator('.terrain[data-overview=false][data-ready=true]')).toBeVisible()
      await expect.soft(page.getByLabel('Choose station')).toHaveValue(index)
      if (name === 'Pilatus Kulm') await tap('Full route')
    }
  })
}
