import { test, expect } from '@playwright/test'

test('linked replay saves the historical choice and ends at the current rest day',async({page})=>{
  const at=Date.now()-20*86400000
  await page.clock.install({time:new Date(at+20*86400000-60000)})
  await page.clock.pauseAt(new Date(at+20*86400000))
  let replayAt:number|undefined
  await page.route('**/api/**',async route=>{
    if(route.request().url().endsWith('/choice')){
      replayAt=route.request().postDataJSON().replayAt
      return route.fulfill({json:{ok:true}})
    }
    await route.fulfill({json:{enabled:true,connected:true,view:'sample',count:1,workouts:[{at,legs:0,other:42000}],
      choices:replayAt?{'rail-bike':{65:'detour'}}:{},detourTimes:replayAt?{'rail-bike':{65:replayAt}}:{}}})
  })
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  const click=(name:string|RegExp)=>page.getByRole('button',{name,exact:true}).click()
  await click('Replay my trip')
  await click('Pause')
  await click('Next workout')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await click(/Take detour/)
  await expect(page.locator('h1')).toHaveText('Taking the scenic route')
  expect(replayAt).toBe(at)
  await click('Show current progress')
  await expect(page.locator('.journey .eyebrow')).toContainText('Cow on the tracks')
})

test('a private trip is isolated from local demo state and clears on sign-out',async ({page})=>{
  await page.setViewportSize({width:375,height:820})
  let connected=true
  let choice=''
  await page.route('**/api/**',async route=>{
    const req=route.request()
    const path=new URL(req.url()).pathname
    if(req.method()==='POST') expect(req.headers()['x-journey']).toBe('1')
    if(path==='/api/logout') connected=false
    if(path==='/api/choice') choice=req.postDataJSON().choice
    const data=connected?{enabled:true,connected:true,view:'sample',count:1,syncing:false,
      workouts:[{at:Date.now()-5000,other:42000,legs:0,sets:{chest:27}}],
      choices:{'rail-bike':choice?{65:choice}:{}}}:{enabled:true,connected:false}
    await route.fulfill({json:path==='/api/account'?data:{ok:true}})
  })
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await page.getByRole('button',{name:'Wait',exact:true}).click()
  await expect(page.getByText(/Saving your distance/)).toBeVisible()
  expect(choice).toBe('wait')
  expect(await page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))).toBeNull()
  await page.getByRole('button',{name:/My Hevy/}).click()
  await page.getByText('Sign out',{exact:true}).click()
  await expect(page.locator('h1')).toHaveText('Ready to roll?')
  await page.getByRole('button',{name:/Connect Hevy/}).click()
  await expect(page.getByRole('link',{name:'Continue to Hevy'})).toHaveAttribute('href','/api/hevy/connect')
  const disclosure=page.getByRole('dialog')
  await expect(disclosure).toContainText('check the workout count and look for recent edits and deletions')
  await disclosure.getByText('What Hevy shares').click()
  await expect(disclosure.locator('details[open] code')).toHaveText(['read-workout','read-exercise'])
  await expect(disclosure).toContainText('discard the username, photo link')
  await expect(disclosure).toContainText('Apps and AI plugins')
})

test('default local build explains the demo without a live account',async ({page})=>{
  await page.goto(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  await page.getByRole('button',{name:/Demo mode/}).click()
  await expect(page.getByRole('dialog')).toContainText('Privacy')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('signing out clears the imported history from other open tabs',async({page,context})=>{
  let signedIn=true
  const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
  await context.route('**/api/**',async route=>{
    if(route.request().url().endsWith('/logout')){
      expect(route.request().headers()['x-journey-view']).toBe('synthetic')
      signedIn=false
      return route.fulfill({json:{ok:true}})
    }
    return route.fulfill({json:signedIn?{enabled:true,connected:true,view:'synthetic',count:1,syncing:false,
      workouts:[{at:Date.now()-10000,legs:0,other:42000}],choices:{}}:{enabled:true,connected:false}})
  })
  const second=await context.newPage()
  for(const tab of [page,second]){
    await tab.goto(base)
    await expect(tab.locator('h1')).toHaveText('Hauenstein')
  }
  await second.getByRole('button',{name:/My Hevy/}).click()
  await second.getByText('Sign out',{exact:true}).click()
  await expect(page.locator('h1')).toHaveText('Ready to roll?')
  await expect(second.locator('h1')).toHaveText('Ready to roll?')
})
