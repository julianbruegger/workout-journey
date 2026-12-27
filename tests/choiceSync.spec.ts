import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const day=86_400_000
const clock=Date.UTC(2026,5,10,12)
const start={at:clock-3*day,other:42000,legs:0}
const trip={enabled:true,connected:true,view:'synthetic',vehicle:'rail-bike',choices:{},count:1,workouts:[start]}
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const detour=(page:Page)=>page.getByRole('button',{name:/Take detour/})
const heading=(page:Page)=>page.locator('.journey h1')
// The miniature may still announce loading when the user chooses a track.
const savingStatus=(page:Page)=>page.locator('.journey').getByRole('status')
const route=(page:Page)=>page.locator('.track strong')
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))

function gate(){
  let release!:()=>void
  const pending=new Promise<void>(resolve=>{release=resolve})
  return {release,pending}
}

test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.clock.install({time:new Date(clock)})
})

test('one linked choice survives repeated keys, competing taps and a failed refresh',async({page})=>{
  const response=gate()
  let reads=0
  const writes:string[]=[]
  await page.route('**/api/account',r=>++reads===1?r.fulfill({json:trip}):r.fulfill({status:503}))
  await page.route('**/api/choice',async r=>{
    writes.push(r.request().postDataJSON().choice)
    await response.pending
    await r.fulfill({json:{ok:true,detourAt:clock-day}})
  })
  await page.goto(base)
  const take=detour(page)
  await take.press('Enter')
  await expect(savingStatus(page)).toHaveText('Saving your detour…')
  await expect(take).toBeFocused()
  await expect(take).toBeDisabled()
  await expect(button(page,'Wait')).toBeDisabled()
  await page.keyboard.press('Enter')
  await button(page,'Wait').evaluate((el:HTMLButtonElement)=>el.click())
  await expect(heading(page)).toHaveText('Hauenstein')
  await expect.poll(()=>writes).toEqual(['detour'])
  response.release()
  await expect(page.getByRole('alert')).toContainText('account service is unavailable')
  await expect(heading(page)).toBeFocused()
  await expect(heading(page)).toHaveAccessibleDescription(/Hauenstein detour.*5 km of 45 km covered.*40 km left/)
  await expect(page.getByRole('progressbar',{name:'Hauenstein detour'})).toHaveAttribute('aria-valuenow','5')
  await button(page,'Trip log').click()
  const date=await page.evaluate(at=>new Date(at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),clock-day)
  await expect(page.getByText(/Detour around Hauenstein/)).toContainText(date)
  expect(writes).toEqual(['detour'])
  expect(await saved(page)).toBeNull()
})

test('a failed choice is retryable in place and a later success respects new focus',async({page})=>{
  const success=gate()
  let calls=0,confirmed=false
  await page.route('**/api/account',r=>r.fulfill({json:confirmed?{...trip,choices:{'rail-bike':{65:'wait'}}}:trip}))
  await page.route('**/api/choice',async r=>{
    if(++calls===1)return r.fulfill({status:503,body:'unavailable'})
    await success.pending
    confirmed=true
    await r.fulfill({json:{ok:true,detourAt:null}})
  })
  await page.goto(base)
  const wait=button(page,'Wait')
  await wait.press('Enter')
  await expect(page.getByRole('alert')).toContainText('Couldn’t confirm your choice')
  await expect(wait).toBeEnabled()
  await expect(wait).toBeFocused()
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  await wait.press('Enter')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(savingStatus(page)).toHaveText('Saving your choice to wait…')
  const vehicle=page.getByLabel('Vehicle')
  await vehicle.focus()
  success.release()
  await expect(page.getByText('Waiting for a workout')).toBeVisible()
  await expect(vehicle).toBeFocused()
  await expect(detour(page)).toBeEnabled()
  expect(calls).toBe(2)
  expect(await saved(page)).toBeNull()
})

test('a late detour preserves a newer import and the current vehicle',async({page})=>{
  const response=gate()
  let reads=0,vehicle='rail-bike'
  const history=[start,{...start,at:clock-day,other:6000}]
  await page.route('**/api/account',r=>{
    if(++reads===1)return r.fulfill({json:trip})
    if(reads===2)return r.fulfill({json:{...trip,vehicle,count:2,workouts:history}})
    return r.fulfill({status:503})
  })
  await page.route('**/api/sync',r=>r.fulfill({json:{ok:true}}))
  await page.route('**/api/vehicle',r=>{
    vehicle=r.request().postDataJSON().vehicle
    return r.fulfill({json:{ok:true}})
  })
  await page.route('**/api/choice',async r=>{
    await response.pending
    await r.fulfill({json:{ok:true,detourAt:clock}})
  })
  await page.goto(base)
  await detour(page).press('Enter')
  await expect(savingStatus(page)).toContainText('Saving your detour')
  const picker=page.getByLabel('Vehicle')
  await picker.selectOption('handcar')
  await expect.poll(()=>vehicle).toBe('handcar')
  await page.getByRole('button',{name:/My Hevy/}).press('Enter')
  await button(page,'Sync now').press('Enter')
  await expect(route(page)).toContainText('12 km')
  await page.keyboard.press('Escape')
  response.release()
  await expect(page.getByRole('alert')).toContainText('account service is unavailable')
  await expect(picker).toHaveValue('handcar')
  await expect(route(page)).toContainText('12 km')
  await picker.selectOption('rail-bike')
  await expect(page.getByRole('progressbar',{name:'Hauenstein detour'})).toHaveAttribute('aria-valuenow','15')
  expect(await saved(page)).toBeNull()
})

test('a new account can choose at the same stop before an obsolete reply',async({page})=>{
  const response=gate()
  const oldDone=gate()
  const views:string[]=[]
  let next=false,waited=false
  await page.route('**/api/account',r=>r.fulfill({json:next?{...trip,view:'second',
    workouts:[{...start,other:48000}],choices:waited?{'rail-bike':{65:'wait'}}:{}}:trip}))
  await page.route('**/api/choice',async r=>{
    const view=r.request().headers()['x-journey-view']
    views.push(view)
    if(view==='synthetic'){
      await response.pending
      try{await r.fulfill({status:409})}finally{oldDone.release()}
    }else{
      waited=true
      await r.fulfill({json:{ok:true,detourAt:null}})
    }
  })
  await page.goto(base)
  await detour(page).press('Enter')
  await expect.poll(()=>views).toEqual(['synthetic'])
  next=true
  await page.evaluate(()=>{
    const channel=new BroadcastChannel('narvik-account')
    channel.postMessage('signed-in')
    channel.close()
  })
  await expect(heading(page)).toHaveAccessibleDescription(/15 km saved/)
  const wait=button(page,'Wait')
  await expect(wait).toBeEnabled()
  await wait.press('Enter')
  await expect(page.getByText('Waiting for a workout')).toBeVisible()
  response.release()
  await oldDone.pending
  await expect(heading(page)).toHaveAccessibleDescription(/Waiting for a workout.*15 km saved/)
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(views).toEqual(['synthetic','second'])
  expect(await saved(page)).toBeNull()
})

test('an edit ends only the linked replay even when count, timestamp and session match',async({page})=>{
  await page.clock.pauseAt(new Date(clock+60000))
  const writes:string[]=[]
  let edited=false
  await page.route('**/api/account',r=>r.fulfill({json:{...trip,lastSyncedAt:clock,workoutRevision:edited?2:1,
    workouts:[{...start,other:edited?30000:42000}]}}))
  await page.route('**/api/choice',r=>{writes.push(r.request().method());return r.fulfill({status:412})})
  await page.goto(base)
  await button(page,'Replay my trip').press('Enter')
  await button(page,'Next decision').press('Enter')
  await expect(detour(page)).toBeEnabled()
  await button(page,'Wait').focus()
  edited=true
  await page.clock.fastForward(60001)
  await expect(page.getByRole('alert')).toContainText('Your Hevy workouts changed')
  await expect(route(page)).toContainText('50 km')
  await expect(heading(page)).toBeFocused()
  await expect(button(page,'End replay')).toHaveCount(0)
  await expect(button(page,'Wait')).toHaveCount(0)
  await expect(detour(page)).toHaveCount(0)
  await button(page,'Dismiss').click()

  await button(page,'Try a full trip').press('Enter')
  await button(page,'Next decision').press('Enter')
  await expect(detour(page)).toBeEnabled()
  edited=false
  await page.clock.fastForward(60001)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(button(page,'End replay')).toBeVisible()
  await button(page,'Wait').click()
  await button(page,'End replay').click()
  await expect(route(page)).toContainText('65 km')
  expect(writes).toEqual([])
  expect(await saved(page)).toBeNull()
})

test('identical workouts keep the replay frame and save against the republished revision',async({page})=>{
  await page.clock.pauseAt(new Date(clock+60000))
  let reads=0,chosen=false
  const polls:string[]=[]
  const revisions:string[]=[]
  await page.route('**/api/account',r=>{
    const revision=r.request().headers()['x-journey-workout-revision']
    if(revision)polls.push(revision)
    return r.fulfill({json:{...trip,workoutRevision:++reads===1?0:1,
      choices:chosen?{'rail-bike':{65:'wait'}}:{}}})
  })
  await page.route('**/api/choice',r=>{
    revisions.push(r.request().headers()['x-journey-workout-revision'])
    chosen=true
    return r.fulfill({json:{ok:true,detourAt:null}})
  })
  await page.goto(base)
  await button(page,'Replay my trip').press('Enter')
  await button(page,'Next decision').press('Enter')
  await expect(button(page,'Wait')).toBeVisible()
  // A later poll includes the revision accepted by the previous one. Allow
  // the browser to finish processing the response before its next timer.
  await expect.poll(async()=>{
    if(polls.length<2)await page.clock.fastForward(60001)
    return polls
  }).toEqual(['0','1'])
  await expect(button(page,'End replay')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await button(page,'Wait').press('Enter')
  await expect(page.getByText('Waiting for a workout')).toBeVisible()
  expect(revisions).toEqual(['1'])
  await expect(button(page,'End replay')).toBeVisible()
})

test('a newer server choice takes precedence over an outdated replay write',async({page})=>{
  await page.clock.pauseAt(new Date(clock+60000))
  let conflict=false
  await page.route('**/api/account',r=>r.fulfill({json:conflict?{...trip,choices:{'rail-bike':{65:'wait'}}}:trip}))
  await page.route('**/api/choice',r=>{
    conflict=true
    return r.fulfill({status:412})
  })
  await page.goto(base)
  await button(page,'Replay my trip').press('Enter')
  await button(page,'Next decision').press('Enter')
  await detour(page).press('Enter')
  await expect(page.getByRole('alert')).toContainText('newer route choice')
  await expect(button(page,'End replay')).toHaveCount(0)
  await expect(page.getByText('Waiting for a workout')).toBeVisible()
  await expect(detour(page)).toBeEnabled()
  await expect(page.getByRole('progressbar',{name:'Hauenstein detour'})).toHaveCount(0)
})

test('a missing reply times out and an account read can confirm the saved wait',async({page})=>{
  const response=gate()
  let sent=false,reads=0
  await page.route('**/api/account',r=>{
    reads++
    return r.fulfill({json:sent?{...trip,choices:{'rail-bike':{65:'wait'}}}:trip})
  })
  await page.route('**/api/choice',async r=>{
    sent=true
    await response.pending
    return r.abort()
  })
  await page.goto(base)
  await button(page,'Wait').press('Enter')
  await expect.poll(()=>sent).toBe(true)
  await expect(detour(page)).toBeDisabled()
  try{
    await page.clock.fastForward(15500)
    await expect(page.getByText('Waiting for a workout')).toBeVisible()
    await expect(detour(page)).toBeEnabled()
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(reads).toBe(2)
  }finally{response.release()}
})
