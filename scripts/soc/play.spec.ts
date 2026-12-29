import {test,expect} from '@playwright/test'
import {fresh} from '../../src/soc/watch/save.ts'
import {advance} from '../../src/soc/watch/engine.ts'
import {rooms} from '../../src/soc/watch/rules.ts'
import {palette} from '../../src/soc/watch/sprites.ts'
import AxeBuilder from '@axe-core/playwright'

test.use({timezoneId:'UTC',reducedMotion:'reduce'})
for(const [width,height] of [[390,844],[1440,900]]) {
  test('watch returns, lift, leave, workout and major at '+width,async({page},info)=>{
    test.setTimeout(90000)
    const errors:string[]=[]
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    page.on('pageerror',err=>errors.push(err.message))
    const start=Date.parse('2026-03-01T10:00:00Z')
    const now=(day:number)=>page.clock.setFixedTime(start+day*86400000)
    const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'})
    const bars=page.locator('.watch-bars')
    const desk=page.locator('.bp-room')
    const status=page.getByRole('status')
    async function capture(name:string,state:string) {
      await expect(desk).toHaveAttribute('data-state',state)
      await page.evaluate(()=>document.fonts.ready)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
      const undersized=await page.locator('.watch :is(button,a,summary,label):visible').evaluateAll(nodes=>
        nodes.filter(n=>n.clientWidth<44||n.getBoundingClientRect().height<44).map(n=>n.outerHTML.slice(0,90)))
      expect.soft(undersized).toEqual([])
      // Compare every rendered pixel, including the weather and train, with
      // the approved opaque atlas inks. Avoid sampling after CSS upscaling.
      const unexpected=await desk.locator('canvas').evaluate((el:HTMLCanvasElement,colours)=>{
        const data=el.getContext('2d')!.getImageData(0,0,el.width,el.height).data
        const samples=new Set<number>()
        for(let n=0;n<data.length;n+=4) samples.add(data[n+3]!==255?-1:(data[n]<<16)+(data[n+1]<<8)+data[n+2])
        if(samples.size<10) return ['empty room']
        return [...samples].filter(c=>!colours.includes(c)).map(c=>c.toString(16))
      },Object.values(palette).map(c=>parseInt(c.slice(1),16)))
      expect(unexpected).toEqual([])
      await page.screenshot({path:info.outputPath(name+'-'+width+'.png'),fullPage:true})
    }
    await page.setViewportSize({width,height})
    await now(0)
    await page.goto('/soc#watch')
    await expect(bars).toContainText('Health 80')
    await capture('new','warm')
    const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect.soft(scan.violations.map(v=>[v.id,v.nodes[0].failureSummary])).toEqual([])
    for(const target of rooms.slice(1)) {
      await button(target).press('Enter')
      await expect(button(target)).toHaveAttribute('aria-current','location')
      await expect(page.locator('.watch-map p')).toContainText(target+' →')
    }
    await page.locator('.watch-building button').filter({hasText:'Mail Gateway'}).click()
    await expect(page.getByRole('radio')).toHaveCount(4)
    await button('Desk').click()
    await button('Pet Cache').click()
    await expect(status).toContainText('mouse incidents')
    await button('Pet Cache').click()
    for(const day of [1,3,30]) {
      await now(day)
      await page.reload()
      await expect(status).toContainText(day===1?'1 day later':(day===3?'2':'27')+' days later')
      await expect(page.locator('.watch-slip')).toHaveCount(day===1?1:day===3?2:5)
      await capture('return-'+day,day===30?'dim':'busy')
    }
    await expect(bars).toContainText('Health 20')
    await expect(status).not.toContainText('5 affordable')
    await expect(status).toContainText('costs 120 credits')
    await expect(page.locator('.watch-price')).toHaveText(Array(5).fill('120 credits'))
    await button('Take leave').click()
    await capture('leave','leave')
    await now(45)
    await page.reload()
    await expect(bars).toContainText('Health 20')
    await expect(status).toContainText('On leave')
    await button('Log demo workout').click()
    await expect(status).toContainText('+140 credits')
    await expect(bars).toContainText('Health 50')
    await expect(page.locator('.watch-slip')).toHaveCount(1)
    await expect(page.locator('.watch-slip')).toContainText('Medium')
    await expect(status).toContainText('Crew cleared 4')
    await expect(status).toContainText('Health +30')
    await expect(status).toContainText('costs 60 credits')
    await expect(button('Log demo workout')).toHaveAccessibleDescription('Advances one day')
    await capture('delivery','busy')
    const save=fresh(start,null,0)
    save.watch.nextMajor=1
    advance(save.watch,save.watch.day,[{key:'example',day:save.watch.day,volume:0}])
    await page.evaluate(value=>localStorage.setItem('narvik.watch.v1.demo',JSON.stringify(value)),save)
    await now(1)
    await page.reload()
    await expect(button(/Major 1\/3/)).toBeVisible()
    await expect(status).toContainText('Major alert')
    await expect(page.locator('.watch-slip').first()).toContainText('Major')
    await capture('storm','storm')
    await button(/Major 1\/3/).click()
    await expect(page.getByRole('radio')).toHaveCount(4)
    await capture('investigate-major','storm')
    expect(errors).toEqual([])
  })
}

test('a shelf purchase recalculates the repair shortfall while investigation stays free',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  const start=Date.parse('2026-03-01T10:00:00Z')
  await page.clock.setFixedTime(start)
  await page.goto('/soc#watch')
  const status=page.getByRole('status')
  await expect(status).toContainText('Read for free')
  await page.clock.setFixedTime(start+86400000)
  await page.reload()
  await expect(status).toContainText('1 day later')
  await expect(status).toContainText('costs 30 credits')
  await page.getByRole('button',{name:/Equipment shelf/}).click()
  await page.getByRole('button',{name:/Mail sorter/}).click()
  await page.getByRole('button',{name:/Install · 200 credits/}).click()
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await expect(status).toContainText('needs 30 more credits')
  await expect(page.locator('.watch-price')).toContainText('30 short')
  await page.locator('.watch-slip').click()
  await expect(page.getByRole('radio')).toHaveCount(4)
  await expect(page.locator('.watch-timing')).toContainText('Rises to Medium in 3 days')
  await page.getByRole('radio').first().check()
  await expect(page.getByRole('button',{name:'Apply response'})).toBeDisabled()
  await expect(page.locator('.watch-bars')).toContainText('0 credits')
})

test('a change of shift in another tab retires the previous selection',async({page,context})=>{
  await page.goto('/soc#watch')
  await page.locator('.watch-slip').click()
  await page.getByRole('radio').first().check()
  await expect(page.getByRole('button',{name:'Apply response'})).toBeEnabled()
  const other=await context.newPage()
  await other.goto('/soc#watch')
  await other.getByRole('button',{name:'Take leave'}).click()
  await expect(page.locator('.watch-monitor')).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('On leave')
  await other.getByRole('button',{name:'End leave'}).click()
  await page.locator('.watch-slip').click()
  await expect(page.getByRole('radio',{checked:true})).toHaveCount(0)
  await expect(page.locator('.watch-bars')).toContainText('200 credits')
})

test('the demo warns about a day advancing and separates training rewards from overnight damage',async({page})=>{
  await page.goto('/soc#watch')
  const log=page.getByRole('button',{name:'Log demo workout'})
  await log.click()
  await expect(log).toHaveAccessibleDescription('Advances one day')
  await page.locator('.watch-log summary').click()
  await expect(page.locator('.watch-log')).toContainText('1 workout seen')
  await log.click()
  await expect(page.getByRole('status')).toContainText('1 day later. 1 workout delivered +140 credits. Health −1 from open reports.')
  await expect(page.locator('.watch-log')).toContainText('2 workouts seen')
  await expect(page.locator('#watch-desk')).toContainText('Day 2')
})
