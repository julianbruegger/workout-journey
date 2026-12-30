import {expect, test} from '@playwright/test'

test.use({reducedMotion:'reduce', locale:'en-US', timezoneId:'UTC'})
for (const [width,height] of [[390,844],[1440,900]]) {
  test('a visit to Breach Press preserves the Hauenstein decision at '+width, async ({page}) => {
    await page.setViewportSize({width,height})
    await page.clock.setFixedTime(new Date('2026-12-20T12:00:00Z'))
    const gameFiles:string[]=[]
    page.on('request',req=>{
      const path=new URL(req.url()).pathname
      if(/^\/assets\/(Soc|WatchRoom)-[\w-]+\.(js|css)$/.test(path)) gameFiles.push(path)
    })
    const writes:string[] = []
    await page.route('**/api/**', route=>{
      if (route.request().method() !== 'GET') writes.push(route.request().method())
      return route.fulfill({json:{enabled:false,connected:false}})
    })
    const button = (name:string)=>page.getByRole('button',{name,exact:true})
    const saved = ()=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
    await page.goto('/')
    await button('Add demo workout').click()
    await expect(page.locator('.track strong')).toContainText('65 km')
    await button('Wait').click()
    await expect(button('Add leg workout')).toBeVisible()
    const fixture = await saved()
    expect(gameFiles).toEqual([])
    expect(fixture).toBeTruthy()
    await page.getByRole('link',{name:'Breach Press'}).click()
    await expect(page).toHaveURL('/soc')
    await expect(page.getByRole('banner')).toContainText('Breach Press')
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:test.info().outputPath('soc-'+width+'.png'),animations:'disabled'})
    expect(gameFiles.some(path=>path.startsWith('/assets/Soc-'))).toBe(true)
    expect(gameFiles.some(path=>path.startsWith('/assets/WatchRoom-'))).toBe(false)
    gameFiles.length=0
    await page.getByRole('link',{name:'Back to Journey'}).click()
    await expect(button('Add leg workout')).toBeVisible()
    expect(await saved()).toBe(fixture)
    // The illustrated trip is interactive while WebGL is still loading.
    // Both reference images show the 3D scene at the closed signal.
    const signal=page.locator('.scene[data-mode=on] canvas')
    await signal.waitFor()
    await expect(signal).toHaveAttribute('data-signal','65')
    await page.evaluate(()=>document.fonts.ready)
    await expect(page).toHaveScreenshot('narvik-'+width+'.png',{animations:'disabled',maxDiffPixels:0})
    await button('Add leg workout').click()
    await expect(page.locator('.track strong')).toContainText('70 km')
    await expect(page.locator('.ascent')).toHaveText('Hauenstein · 160 m climbed · 48 t used')
    expect(gameFiles).toEqual([])
    expect(writes).toEqual([])
  })
}
