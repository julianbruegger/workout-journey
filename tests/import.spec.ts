import { expect,test,type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const day = 86400000
const connected = {view:'sample',enabled:true,connected:true,choices:{},workouts:[],count:0}

// Advance the paused clock only until the expected request reaches the fixture.
async function nextPoll(page:Page,count:()=>number,expected:number) {
  await expect.poll(async()=>{
    if(count()<expected)await page.clock.fastForward(2600)
    return count()
  },{message:'Waiting for account request '+expected}).toBe(expected)
}

test('Route follows new stops after sync and holds a station picked by the player',async({page})=>{
  const now=Date.UTC(2026,11,15,12)
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  let polls=0
  const workouts=[
    {at:now-3*day,legs:0,other:42000},
    {at:now-2*day,legs:48000,other:102000,sets:{back:5}},
    {at:now-day,legs:0,other:6000,sets:{back:7}},
  ]
  await page.route('**/api/account',route=>{
    if(route.request().headers()['x-journey-poll'])polls++
    const rows=workouts.slice(0,polls+1)
    return route.fulfill({json:{...connected,syncing:polls<2,lastSyncedAt:rows.at(-1)!.at,
      count:rows.length,workouts:rows}})
  })
  await page.goto(base)
  await page.getByRole('button',{name:'Route',exact:true}).click()
  const sign=page.locator('.map-signal')
  await expect(sign).toContainText('Hauenstein')
  await nextPoll(page,()=>polls,1)
  await expect(sign).toContainText('7 more back sets')
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('1')
  await page.getByRole('button',{name:/^Stations/}).click()
  const station=page.getByLabel('Choose station')
  await station.selectOption({label:'Narvik'})
  await nextPoll(page,()=>polls,2)
  await expect(page.locator('.track strong')).toContainText('250 km')
  await expect(station).toHaveValue('20')
  await expect(page.locator('.map-note')).toContainText('3,350 km ahead')
  await expect(sign).toHaveCount(0)
})

test('first import offers a replay before historical detours and only after the complete sync',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  const now=Date.now()
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  const at=now-24*day
  const pollHeaders:string[]=[]
  await page.route('**/api/account',async route=>{
    const poll=route.request().headers()['x-journey-poll']
    if(poll) pollHeaders.push(poll)
    if(!poll && !pollHeaders.length) return route.fulfill({json:{...connected,syncing:true,progress:'Workouts · page 2 of 3'}})
    await route.fulfill({json:{...connected,count:1,lastSyncedAt:now,workouts:[{at,legs:0,other:42000}]}})
  })
  await page.goto(base+'/?connection=connected')
  const strip=page.locator('.import-strip')
  await expect(strip).toContainText('Workouts · page 2 of 3')
  await expect(strip.getByRole('button')).toHaveCount(0)
  await nextPoll(page,()=>pollHeaders.length,1)
  await expect(strip).toContainText('1 automatic detour')
  await page.clock.resume()
  expect(pollHeaders).toContain('sample')
  await expect(page.locator('h1')).toHaveText('Taking the scenic route')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(axe.violations.map(v=>v.id)).toEqual([])
  await strip.getByRole('button',{name:'Replay from Pilatus'}).click()
  await page.clock.fastForward(1300)
  await expect(page.getByRole('button',{name:'Wait',exact:true})).toBeVisible()
  await page.getByRole('button',{name:'End replay'}).click()
  await expect(strip).toHaveCount(0)
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Taking the scenic route')
  await expect(strip).toHaveCount(0)
})

test('retry timing retains the last trip until a complete refresh and handles expired sessions',async({page})=>{
  const now=Date.now()
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  let polls=0
  let endSession!:()=>void
  const expired=new Promise<void>(resolve=>{endSession=resolve})
  await page.route('**/api/account',route=>{
    polls++
    const snapshot={...connected,syncing:true,lastSyncedAt:now-day,count:1,workouts:[{at:now-day,legs:0,other:42000}]}
    if(polls===1) return route.fulfill({json:{...snapshot,error:'Retrying',retryAt:now+30000}})
    if(polls===2) return route.fulfill({json:{connected:true,view:'sample',syncOnly:true,syncing:true,progress:'Exercises · page 7 of 8'}})
    // Simulate the server ending the session only after the previous
    // snapshot was observed, even if another request is already waiting.
    return expired.then(()=>route.fulfill({json:{enabled:true,connected:false}}))
  })
  await page.goto(base)
  await expect(page.locator('.import-strip')).toContainText('Automatic retry')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await page.clock.fastForward(10000)
  expect(polls).toBe(1)
  await page.clock.fastForward(19000)
  expect(polls).toBe(1)
  await nextPoll(page,()=>polls,2)
  await expect(page.locator('.import-strip')).toContainText('Exercises · page 7 of 8')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  endSession()
  await nextPoll(page,()=>polls,3)
  await expect(page.getByRole('alert')).toContainText('session ended')
  await expect(page.locator('h1')).toHaveText('Ready to roll?')
  await expect(page.getByText(/Last workout/)).toHaveCount(0)
})

test('a failed account request can recover to an empty import without sample data',async({page})=>{
  let offline=true
  await page.route('**/api/account',route=>offline?route.abort():route.fulfill({json:connected}))
  await page.goto(base+'/?connection=connected')
  await expect(page.getByRole('alert')).toContainText('unavailable')
  offline=false
  await page.getByRole('button',{name:'Try again'}).click()
  await expect(page.locator('.import-strip')).toContainText('Hevy connected')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button',{name:'Got it'}).click()
  await expect(page.getByText(/No completed Hevy workouts/)).toBeVisible()
  await page.getByRole('button',{name:'Stats',exact:true}).click()
  await expect(page.getByText(/after Hevy imports your first workout/)).toBeVisible()
  await expect(page.locator('.totals')).toHaveCount(0)
})

test('a published trip appears while another sync waits, then compact polls retain it',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  const now=Date.now()
  // Wall time on a busy runner must not consume the next polling interval
  // before we have checked the response to the previous one.
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  const polls:string[]=[]
  await page.route('**/api/account',route=>{
    const headers=route.request().headers()
    if(headers['x-journey-poll']) polls.push(headers['x-journey-synced-at'])
    if(!polls.length) return route.fulfill({json:{...connected,syncing:true,error:'Retry',retryReason:'changed'}})
    if(polls.length===1) return route.fulfill({json:{...connected,syncing:true,progress:'Checking the workout count with Hevy…',
      lastSyncedAt:now,count:1,workouts:[{at:now-day,legs:0,other:42000}]}})
    return route.fulfill({json:{connected:true,view:'sample',syncOnly:true,syncing:true,
      error:'Retry',retryReason:'limited',retryAt:now+300000}})
  })
  await page.goto(base)
  const strip=page.locator('.import-strip')
  await expect(strip).toContainText('history changed during import')
  await nextPoll(page,()=>polls.length,1)
  await expect(strip).toContainText('Checking the workout count')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await nextPoll(page,()=>polls.length,2)
  await expect(strip).toContainText('request limit')
  await expect(strip).toContainText('Automatic retry')
  await expect(strip).toContainText(/\d{2}:\d{2}:\d{2} \(local time\)/)
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  expect(polls).toEqual(['0',String(now)])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('idle polls keep the workout list and accept updated routes and vehicles until the next publication',async({page})=>{
  const now=Date.UTC(2026,11,13,14)
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  const requests:string[]=[]
  const latest={enabled:true,connected:true,view:'sample',workoutRevision:5,lastSyncedAt:now-day}
  const rows=[{at:now-day,other:42000,legs:0}]
  await page.route('**/api/account',r=>{
    const h=r.request().headers()
    requests.push([h['x-journey-poll'],h['x-journey-synced-at'],h['x-journey-workout-revision']].join('/'))
    if(requests.length===1)return r.fulfill({json:{...latest,choices:{},workouts:rows,count:1}})
    if(requests.length===2)return r.fulfill({json:{...latest,workoutsUnchanged:true,vehicle:'handcar',choices:{}}})
    if(requests.length===3)return r.fulfill({json:{...latest,workoutsUnchanged:true,vehicle:'rail-bike',
      choices:{'rail-bike':{65:'detour'}},detourTimes:{'rail-bike':{65:now}}}})
    return r.fulfill({json:{...latest,workoutRevision:6,choices:{},workouts:[{...rows[0],other:44100}],count:1}})
  })
  await page.goto(base)
  const track=page.locator('.track strong')
  await expect(track).toContainText('65 km')
  const tick=async(n:number)=>{
    // Advance exactly one interval. Advancing again while the response is
    // in flight can time it out or skip the vehicle we are about to check.
    const reply=page.waitForResponse('**/api/account')
    await page.clock.fastForward(60001)
    expect(await (await reply).finished()).toBeNull()
    expect(requests).toHaveLength(n)
  }
  await tick(2)
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  await expect(track).toContainText('10.5 km')
  await tick(3)
  await expect(page.locator('#detour-remaining')).toContainText('40 km')
  await page.getByRole('button',{name:'Trip log',exact:true}).press('Enter')
  await expect(page.locator('.workout-history summary')).toHaveCount(1)
  await tick(4)
  await expect(page.locator('.list')).toContainText('8.5 km saved')
  expect(requests).toEqual(['//',...Array(3).fill('sample/'+(now-day)+'/5')])
  await page.reload()
  await expect(track).toContainText('65 km')
  expect(requests.at(-1)).toBe('//')
})

test('a hidden tab resumes with one current read and handles a second import while offline',async({page})=>{
  const now=Date.UTC(2026,11,12,14)
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  const revisions:string[]=[]
  let writes=0
  await page.route('**/api/**',r=>{
    const req=r.request()
    if(req.method()!=='GET'||!req.url().endsWith('/api/account')){
      writes++
      return r.abort()
    }
    revisions.push(req.headers()['x-journey-workout-revision']??'full')
    const workouts=[{at:now-2*day,other:42000,legs:0},{at:now-day,other:0,legs:48000}]
    if(revisions.length===1)return r.fulfill({json:{...connected,workouts:workouts.slice(0,1),
      count:1,workoutRevision:0,lastSyncedAt:now-2*day}})
    if(revisions.length===3)return r.abort()
    if(revisions.length>=4)workouts.push({at:now,other:6000,legs:0})
    return r.fulfill({json:{...connected,workouts,count:workouts.length,
      workoutRevision:workouts.length-1,lastSyncedAt:workouts.at(-1)!.at}})
  })
  const visible=(show:boolean)=>page.evaluate(show=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:!show})
    document.dispatchEvent(new Event('visibilitychange'))
  },show)
  await page.goto(base)
  const track=page.locator('.track strong')
  await expect(track).toContainText('65 km')
  await visible(false)
  await page.clock.fastForward(180000)
  expect(revisions).toEqual(['full'])
  await visible(true)
  await page.clock.fastForward(100)
  await expect(track).toContainText('70 km')
  await visible(false)
  await visible(true)
  await page.clock.fastForward(1200)
  expect(revisions).toEqual(['full','0'])
  await page.clock.fastForward(1500)
  await expect(page.getByRole('alert')).toContainText('out of date')
  await expect(track).toContainText('70 km')
  await page.evaluate(()=>window.dispatchEvent(new Event('online')))
  await page.clock.fastForward(2600)
  await expect(track).toContainText('80 km')
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(revisions).toEqual(['full','0','1','1'])
  expect(writes).toBe(0)
})

test('a mismatched compact reply cannot carry workouts across a session switch',async({page})=>{
  const now=Date.UTC(2026,11,11,14)
  await page.clock.install({time:new Date(now-60000)})
  await page.clock.pauseAt(new Date(now))
  const sent:(string|undefined)[]=[]
  await page.route('**/api/account',r=>{
    sent.push(r.request().headers()['x-journey-workout-revision'])
    const baseAccount={...connected,lastSyncedAt:now,workoutRevision:3}
    if(sent.length===1)return r.fulfill({json:{...baseAccount,count:1,workouts:[{at:now,other:42000,legs:0}]}})
    if(sent.length===2)return r.fulfill({json:{...baseAccount,view:'another',workoutsUnchanged:true}})
    return r.fulfill({json:{...baseAccount,view:'another'}})
  })
  await page.goto(base)
  await expect(page.locator('.track strong')).toContainText('65 km')
  await page.evaluate(()=>window.dispatchEvent(new Event('online')))
  await page.clock.fastForward(100)
  await expect.poll(()=>sent).toEqual([undefined,'3',undefined])
  await expect(page.locator('#journey-info')).toContainText('No completed Hevy workouts')
  await expect(page.locator('.track strong')).toContainText('0 km')
})
