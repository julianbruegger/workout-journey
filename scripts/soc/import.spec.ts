import {test,expect} from '@playwright/test'

test.use({viewport:{width:390,height:844},reducedMotion:'reduce'})

test('linked shift keeps credit through duplicate, edited, deleted and failed imports',async({page})=>{
  test.setTimeout(60000)
  const now=Date.parse('2026-04-01T12:00:00Z')
  await page.clock.setFixedTime(now)
  let view='view-1',scope='s'.repeat(43),failed=false
  const first={at:now-1000,volume:1234567,key:'a'.repeat(43)}
  let lifts=[first]
  const writes:string[]=[]
  await page.route('**/api/**',route=>{
    const req=route.request()
    if(req.method()!=='GET') writes.push(req.method())
    if(req.url().endsWith('/api/account')) return route.fulfill({json:{
      enabled:true,connected:true,view,count:0,choices:{},workouts:[],workoutRevision:1,
    }})
    if(req.url().endsWith('/api/soc/workouts')&&req.headers()['x-journey-view']===view)
      return failed?route.fulfill({status:503}):route.fulfill({json:{scope,lifts}})
    return route.abort()
  })
  await page.goto('/soc#watch')
  const balance=page.locator('.watch-bars')
  await expect(balance).toContainText('200 credits')
  await expect(page.getByRole('button',{name:'Log demo workout'})).toHaveCount(0)
  const slot='narvik.watch.v1.'+scope
  const saved=()=>page.evaluate(key=>localStorage.getItem(key),slot)
  await expect.poll(saved).toBeTruthy()
  const next={at:now+60000,volume:1234567,key:'b'.repeat(43)}
  await page.clock.setFixedTime(now+70000)
  lifts=[first,next,next]
  await page.reload()
  await expect(balance).toContainText('340 credits')
  await expect(page.getByRole('status')).toContainText('+140 credits')
  const paid=await saved()
  expect(paid).not.toContain('1234567')
  expect(paid).not.toContain('view-1')
  await page.clock.setFixedTime(now+86400000)
  lifts=[{...next,at:now+86400000,volume:12}]
  view='view-2'
  await page.reload()
  await expect(balance).toContainText('340 credits')
  lifts=[]
  await page.reload()
  await expect(balance).toContainText('340 credits')
  const before=await saved()
  failed=true
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Workout import unavailable')
  expect(await saved()).toEqual(before)
  failed=false
  await page.getByRole('button',{name:'Retry import'}).click()
  await expect(balance).toContainText('340 credits')
  scope='c'.repeat(43)
  view='view-3'
  await page.reload()
  await expect(balance).toContainText('200 credits')
  expect(await saved()).toEqual(before)
  expect(writes).toEqual([])
})

test('migration carries over station repairs without touching either previous save',async({page})=>{
  const actions=JSON.stringify([1048,'sample'])
  const clock=JSON.stringify({day:20500,live:false,demo:0,pending:[],quiet:0,answered:0,serial:0})
  await page.addInitScript(({actions,clock})=>{
    localStorage.setItem('narvik.soc.v1',actions)
    localStorage.setItem('narvik.soc.shift.v1',clock)
  },{actions,clock})
  await page.goto('/soc#watch')
  await page.getByText(/Shift log ·/).click()
  await expect(page.locator('.watch-log')).toContainText('1 station repairs carried over')
  await page.getByRole('button',{name:'Log demo workout'}).click()
  await expect(page.locator('.watch-bars')).toContainText('340 credits')
  const values=await page.evaluate(()=>({...localStorage}))
  expect(values['narvik.soc.v1']).toBe(actions)
  expect(values['narvik.soc.shift.v1']).toBe(clock)
  expect(values['narvik.demo.v1']).toBeUndefined()
  await page.goto('/soc')
  await expect(page.locator('.watch-bars')).toContainText('340 credits')
  await page.getByRole('button',{name:/The midnight payslip/}).click()
  await page.getByRole('radio',{name:/Quarantine all/}).check()
  await page.getByRole('button',{name:'Apply response'}).click()
  await expect(page.locator('.watch-bars')).toContainText('310 credits')
  await page.reload()
  await expect(page.getByText('All clear',{exact:true})).toBeVisible()
  await expect(page.locator('.watch-bars')).toContainText('310 credits')
})

test('an unreadable save survives temporary play',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('narvik.watch.v1.demo','{oops'))
  await page.goto('/soc#watch')
  await expect(page.getByRole('alert')).toContainText('untouched')
  await page.getByRole('button',{name:'Log demo workout'}).click()
  await expect(page.locator('.watch-bars')).toContainText('340 credits')
  expect(await page.evaluate(()=>localStorage.getItem('narvik.watch.v1.demo'))).toBe('{oops')
})

test('explicit erasure is confined to Night watch and cancellation is safe',async({page})=>{
  await page.goto('/soc#watch')
  await page.getByText(/Shift log ·/).click()
  const press=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.evaluate(()=>{
    localStorage.setItem('narvik.watch.v1.another','synthetic')
    localStorage.setItem('narvik.soc.v1','[1048]')
  })
  await press('Erase Night watch saves')
  await press('Cancel')
  expect(await page.evaluate(()=>localStorage.getItem('narvik.watch.v1.demo'))).toBeTruthy()
  await press('Erase Night watch saves')
  await press('Confirm erase')
  await expect(page).toHaveURL('/soc#stations')
  const saved=await page.evaluate(()=>({...localStorage}))
  expect(saved['narvik.soc.v1']).toBe('[1048]')
  expect(Object.keys(saved).filter(k=>k.startsWith('narvik.watch.')||k==='narvik.soc.mode')).toEqual([])
})

test('erasing saves retires other open shifts before they can recreate the save',async({page,context})=>{
  const second=await context.newPage()
  const slots=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('narvik.watch.')||k==='narvik.soc.mode'))
  await page.goto('/soc#watch')
  await page.getByRole('button',{name:'Log demo workout'}).click()
  await second.goto('/soc#watch')
  await expect(second.locator('.watch-bars')).toContainText('340 credits')
  await second.getByRole('button',{name:'CVE trends'}).click()
  await expect(second.getByRole('dialog')).toContainText('Sample gym days')
  await page.getByText(/Shift log ·/).click()
  await page.getByRole('button',{name:'Erase Night watch saves'}).click()
  await page.getByRole('button',{name:'Confirm erase'}).click()
  await expect(page).toHaveURL('/soc#stations')
  await expect(second).toHaveURL('/soc#stations')
  await expect(second.getByRole('button',{name:/8 repair credits/})).toBeVisible()
  await second.evaluate(()=>window.dispatchEvent(new Event('focus')))
  expect(await slots()).toEqual([])
  await second.reload()
  await expect(second.getByRole('button',{name:/8 repair credits/})).toBeVisible()
  expect(await slots()).toEqual([])
})

test('a returning tab sees a missing save even before the storage event',async({page})=>{
  await page.goto('/soc#watch')
  await page.getByRole('button',{name:'Log demo workout'}).click()
  await expect(page.locator('.watch-bars')).toContainText('340 credits')
  // Removing here models visibility of a deletion before cross-tab notification.
  await page.evaluate(()=>{
    localStorage.removeItem('narvik.watch.v1.demo')
    window.dispatchEvent(new Event('focus'))
    window.dispatchEvent(new Event('focus'))
  })
  await expect(page).toHaveURL('/soc#stations')
  expect(await page.evaluate(()=>localStorage.getItem('narvik.watch.v1.demo'))).toBeNull()
})

test('a damaged pending report is preserved, including after a calendar change',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  const now=Date.parse('2026-05-20T09:00:00Z')
  await page.clock.setFixedTime(now)
  await page.goto('/soc#watch')
  await page.getByRole('button',{name:'Log demo workout'}).click()
  await expect(page.locator('.watch-bars')).toContainText('340 credits')
  const damaged=await page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('narvik.watch.v1.demo')!)
    data.watch.pending.push(null)
    const raw=JSON.stringify(data)
    localStorage.setItem('narvik.watch.v1.demo',raw)
    return raw
  })
  await page.clock.setFixedTime(now+86400000)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('untouched')
  await page.getByRole('button',{name:'Skip a week'}).click()
  await expect(page.locator('#watch-desk')).toContainText('Day 8')
  expect(await page.evaluate(()=>localStorage.getItem('narvik.watch.v1.demo'))).toBe(damaged)
  expect(errors).toEqual([])
})

test('prefetching public Night watch assets waits for the session before selecting a save',async({page})=>{
  const scope='z'.repeat(43)
  let release!:()=>void
  const pending=new Promise<void>(resolve=>{release=resolve})
  const calls:string[]=[]
  await page.route('**/api/**',async route=>{
    const req=route.request()
    const path=new URL(req.url()).pathname
    calls.push(req.method()+' '+path)
    if(path==='/api/account') {
      await pending
      return route.fulfill({json:{enabled:true,connected:true,view:'session',count:0,choices:{},workouts:[],workoutRevision:1}})
    }
    if(path==='/api/soc/workouts'&&req.headers()['x-journey-view']==='session')
      return route.fulfill({json:{scope,lifts:[]}})
    return route.abort()
  })
  const keys=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('narvik.watch.')))
  const asset=page.waitForResponse(r=>/\/assets\/WatchRoom-[\w-]+\.js$/.test(r.url())&&r.ok())
  try {
    await page.goto('/soc#watch')
    await asset
    await expect(page.getByRole('status')).toHaveText('Loading Breach Press…')
    expect(await keys()).toEqual([])
    expect(calls).toEqual(['GET /api/account'])
  } finally {release()}
  await expect(page.locator('.watch-bars')).toContainText('200 credits')
  await expect(page.locator('#watch-desk')).toContainText('Hevy')
  await expect.poll(keys).toContain('narvik.watch.v1.'+scope)
  expect(await keys()).not.toContain('narvik.watch.v1.demo')
  expect(calls).toEqual(['GET /api/account','GET /api/soc/workouts'])
})
