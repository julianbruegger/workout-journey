import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('a later detour keeps its day after reload and replay shows the wait',async({page})=>{
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  const click=(name:string|RegExp)=>page.getByRole('button',{name,exact:true}).click()
  await click('Add demo workout')
  await click('Wait')
  await click('Skip 8 demo days')
  await click('Skip 8 demo days')
  await click(/Take detour/)
  await page.reload()
  await click('Trip log')
  await expect(page.getByText(/Detour around Hauenstein/)).toContainText('Day 17')
  await click('Back to journey')
  await click('Replay my trip')
  await click('Pause')
  await click('Next workout')
  await expect(page.getByText(/You chose the detour on Day 17/)).toBeVisible()
  await click('Show current progress')
  await expect(page.locator('h1')).toHaveText('Taking the scenic route')
  await expect(page.getByRole('progressbar',{name:'Hauenstein detour'})).toContainText('40 km left')
})

test('explore the map and download only a reached postcard', async ({page}) => {
  await page.setViewportSize({width:375,height:812})
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  await page.getByRole('button',{name:'Add demo workout'}).click()
  await page.getByRole('button',{name:'Route',exact:true}).click()
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('0')
  await page.getByRole('button',{name:/^Stations/}).click()
  const station = page.getByLabel('Choose station')
  await expect(station).toHaveValue('1')
  await station.selectOption({label:'Narvik'})
  await expect(page.getByText(/Reach Narvik to collect/)).toBeVisible()
  await page.getByText('Last station reached').click()
  await expect(station).toHaveValue('1')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.getByRole('button',{name:'Trip log'}).click()
  await expect(page.locator('.postcards option')).toHaveCount(1)
  const file = page.waitForEvent('download',{timeout:10000})
  await page.getByText('Save postcard as PNG').click()
  const download = await file
  expect(download.suggestedFilename()).toBe('narvik-15.png')
  const bytes = await readFile(await download.path())
  expect(bytes.readUInt32BE(16)).toBe(1200)
  expect(bytes.readUInt32BE(20)).toBe(630)
  expect(bytes.length).toBeGreaterThan(30000)
})

test('tour stops, accepts choices, visits every landscape and leaves saved demo alone', async ({page})=>{
  test.setTimeout(90000)
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await click('Try a full trip')
  await click('Pause')
  await click('Next workout')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await page.clock.fastForward(3000)
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await click('Wait')
  await click('Next workout')
  await expect(page.locator('.track strong')).toContainText('70 km')
  await click('Play')
  const landscapes=['Alpine viaduct','Black Forest','northern German wind farms','Danish coast','Swedish lakeside','Arctic']
  const scenes=new Set<string>()
  let cow=false
  for(let i=0;i<95;i++){
    const name=await page.locator('.scene').getByRole('img').getAttribute('aria-label')
    if(await page.getByText('Welcome to Narvik!').isVisible()){
      expect(name).toContain('Narvik station')
      break
    }
    if(name?.includes('cow')) cow=true
    // The same landscape can have different gate, detour and rest descriptions.
    const landscape=landscapes.find(text=>name?.includes(text))
    expect(landscape, name ?? 'Missing scene description').toBeDefined()
    scenes.add(landscape!)
    if(await page.getByRole('button',{name:'Wait',exact:true}).isVisible()){
      await page.getByRole('button',{name:/Take detour/}).click()
    }
    // React installs the next timer after paint. Advance only until we observe
    // a new frame, including rest frames that keep the same workout count.
    const frame=()=>page.locator('.playbar b, .journey .eyebrow').allTextContents()
    const before=await frame()
    await expect.poll(async()=>{
      await page.clock.fastForward(1250)
      return frame()
    },{intervals:[25,50,100]}).not.toEqual(before)
  }
  await expect(page.locator('h1')).toHaveText('Welcome to Narvik!')
  await expect(page.getByRole('region',{name:'Arrival ticket'})).toContainText('Workouts64')
  expect(cow).toBe(true)
  expect([...scenes]).toEqual(landscapes)
  await click('Trip log')
  await expect(page.locator('.postcards option')).toHaveCount(20)
  await click('End replay')
  await click('Journey')
  await expect(page.locator('h1')).toHaveText('Ready to roll?')
})

test('station shortcut and map agree while paying for a detour',async({page})=>{
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  await page.getByText('Add demo workout').click()
  await page.getByRole('button',{name:/Take detour/}).click()
  await page.getByRole('button',{name:/Basel.*75 km/}).click()
  await expect(page.getByLabel('Choose station')).toHaveValue('2')
  await expect(page.locator('.map-note')).toContainText('75 km ahead')
  await page.getByRole('button',{name:/Explore Distelrasen ridge/}).click()
  await expect(page.locator('.stop-note')).toContainText('495 km ahead')
  await page.locator('.route-map a[href="#obstacle-520"]').click()
  await expect(page.locator('#obstacle-520')).toBeInViewport()
})
