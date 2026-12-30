import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import publication from '../../src/soc/watch/publications.json' with {type:'json'}
import {localCalendar} from '../../src/soc/watch/trends.ts'

process.env.TZ='UTC' // Match the calendar used for the page assertions.
test.use({timezoneId:'UTC',reducedMotion:'reduce'})
const cutoff=Date.parse(publication.until)
const ms=86400000

for(const width of [1440,390,320]) {
  test('public CVE calendar and labelled sample gym days at '+width,async({page},info)=>{
    test.setTimeout(60000)
    await page.clock.setFixedTime(cutoff+ms)
    await page.setViewportSize({width,height:width===1440?900:width===390?844:568})
    const failures:string[]=[]
    page.on('pageerror',err=>failures.push(err.message))
    page.on('console',msg=>{if(msg.type()==='error') failures.push(msg.text())})
    const button=(name:string)=>page.getByRole('button',{name,exact:true})
    await page.goto('/soc#watch')
    await expect(page.locator('.watch-bars')).toContainText('200 credits')
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('narvik.watch.v1.demo'))).toBeTruthy()
    const saved=await page.evaluate(()=>localStorage.getItem('narvik.watch.v1.demo'))
    await button('CVE trends').press('Enter')
    const dialog=page.getByRole('dialog')
    await expect(dialog).toContainText('Sample gym days · Real CVEs')
    await expect(dialog).toContainText('Pearson r')
    await expect(dialog.locator('.cve-plot button')).toHaveCount(7)
    await expect(dialog.locator('.cve-plot button').last()).toHaveAccessibleName(/\d+ CVEs .+ (gym|rest) day/)
    await page.evaluate(()=>document.fonts.ready)
    expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
    if(width===390) await expect(dialog.locator('summary')).toBeInViewport({ratio:1})
    await page.screenshot({path:info.outputPath('trends-'+width+'.png')})
    const series=localCalendar(publication)
    const max=Math.max(...series.slice(-84).map(day=>day.count))
    const checkWeek=async(back:number)=>{
      const days=series.slice(-7-back*7).slice(0,7)
      await expect(dialog.locator('.cve-scale')).toHaveText('Daily scale · 0–'+max.toLocaleString('en-US')+' CVEs')
      const bars=await dialog.locator('.cve-plot button i i').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().height))
      expect(bars).toEqual(days.map(day=>day.count?Math.max(1,Math.round(64*day.count/max)):0))
    }
    await checkWeek(0)
    const initial=await dialog.locator('.cve-day b').innerText()
    await button('Earlier week').click()
    await expect(dialog.locator('.cve-day b')).not.toHaveText(initial)
    await checkWeek(1)
    await button('Later week').click()
    await expect(dialog.locator('.cve-day b')).toHaveText(initial)
    await expect(button('Later week')).toBeDisabled()
    for(const weeks of [4,52]) {
      await button(weeks+' weeks').click()
      await expect(button(weeks+' weeks')).toHaveAttribute('aria-pressed','true')
      await expect(dialog.locator('.cve-means b').first()).toHaveText('Gym days · '+(3*weeks))
    }
    await dialog.locator('.cve-plot button').last().click()
    await expect(dialog.locator('.cve-day b')).toContainText(series.at(-1)!.count+' published')
    await expect(dialog.locator('.cve-source a')).toHaveAttribute('href',new RegExp(publication.release+'$'))
    await dialog.locator('summary').click()
    await expect(dialog).toContainText('No workout dates go to the CVE Program')
    const small=await dialog.locator('button,summary,a').evaluateAll(els=>els.filter(el=>
      el.getBoundingClientRect().height<44||el.getBoundingClientRect().width<44).map(el=>el.outerHTML.slice(0,90)))
    expect(small).toEqual([])
    if(width===390) {
      const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
      expect(scan.violations.map(v=>[v.id,v.nodes[0].failureSummary])).toEqual([])
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button('CVE trends')).toBeFocused()
    expect(await page.evaluate(()=>localStorage.getItem('narvik.watch.v1.demo'))).toEqual(saved)
    expect(failures).toEqual([])
  })
}

test('only real imported days are compared, locally, from the first logged date',async({page})=>{
  await page.clock.setFixedTime(cutoff+ms)
  const sends:string[]=[]
  const days=[15,10,8,2,2]
  let lifts=days.map((n,i)=>({key:String(i).repeat(43),at:cutoff-n*ms+3600000*i,volume:1200}))
  await page.route('**/api/**',route=>{
    const req=route.request()
    const path=new URL(req.url()).pathname
    sends.push(req.method()+' '+path)
    if(path==='/api/account') return route.fulfill({json:{
      enabled:true,connected:true,view:'view',count:0,choices:{},workouts:[],workoutRevision:1,
    }})
    if(path==='/api/soc/workouts') return route.fulfill({json:{scope:'t'.repeat(43),lifts}})
    return route.abort()
  })
  await page.goto('/soc#watch')
  const open=page.getByRole('button',{name:'CVE trends'})
  const dialog=page.getByRole('dialog')
  await open.click()
  await expect(dialog).toContainText('Hevy gym days · Real CVEs')
  await expect(dialog).toContainText('Gym days · 4')
  await expect(dialog).toContainText('Rest days · 11')
  await expect(dialog).toContainText('Pearson r')
  await expect(dialog.locator('.cve-day b')).toContainText('Gym')
  const average=localCalendar(publication).slice(-15).filter((_,i)=>days.includes(15-i))
    .reduce((n,d)=>n+d.count,0)/4
  await expect(dialog.locator('.cve-means strong').first()).toHaveText(average.toFixed(1))
  expect(sends).toEqual(['GET /api/account','GET /api/soc/workouts'])
  await page.getByRole('button',{name:'Close'}).click()
  lifts=[]
  await page.reload()
  await open.click()
  await expect(dialog).toContainText('No imported workout')
  await expect(dialog).not.toContainText('Sample gym')
  await expect(dialog.locator('.cve-means')).toHaveCount(0)
})

test('a missing calendar download leaves the shift available',async({page})=>{
  await page.route('**/Trends-*.js',route=>route.abort())
  await page.goto('/soc#watch')
  await page.getByRole('button',{name:'CVE trends'}).click()
  await expect(page.getByRole('dialog')).toContainText('The CVE calendar could not load')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button',{name:'Log demo workout'})).toBeEnabled()
})
