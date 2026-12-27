import {expect,test,type Page} from '@playwright/test'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const account=(vehicle:string,other=42000,view='synthetic')=>({
  enabled:true,connected:true,count:1,choices:{},view,vehicle,
  workouts:[{at:Date.now()-10000,legs:0,other}],
})
function hold(){
  let release!:()=>void
  const waiting=new Promise<void>(resolve=>{release=resolve})
  return {waiting,release}
}
async function sync(page:Page){
  await page.getByRole('button',{name:/My Hevy/}).click()
  const request=page.waitForRequest('**/api/account')
  await page.getByRole('button',{name:'Sync now'}).click()
  await request
  await page.keyboard.press('Escape')
}

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/api/sync',route=>route.fulfill({json:{ok:true}}))
})

test('a delayed refresh updates the workout but keeps the newly saved vehicle',async({page})=>{
  const old=hold()
  let reads=0
  await page.route('**/api/account',async route=>{
    const read=++reads
    if(read===2) await old.waiting
    await route.fulfill({json:account(read<3?'rail-bike':'tram',read===1?42000:46000)})
  })
  await page.route('**/api/vehicle',route=>route.fulfill({json:{ok:true}}))
  await page.goto(base)
  const picker=page.getByLabel('Vehicle')
  await expect(picker).toHaveValue('rail-bike')
  await sync(page)
  const write=page.waitForResponse('**/api/vehicle')
  await picker.selectOption('handcar')
  const request=(await write).request()
  expect(request.postDataJSON()).toEqual({vehicle:'handcar'})
  expect(request.headers()['x-journey-view']).toBe('synthetic')
  await expect(page.locator('.track strong')).toContainText('10.5 km')
  old.release()
  await expect(page.locator('.track strong')).toContainText('11.5 km')
  await expect(picker).toHaveValue('handcar')
  // A subsequent account read can see a preference saved by another tab.
  await sync(page)
  await expect(picker).toHaveValue('tram')
  await expect(page.locator('.track strong')).toContainText('383.33 m')
})

test('rapid changes preserve the newest selection while saving and recover the last confirmed vehicle on failure',async({page})=>{
  const first=hold()
  const writes:string[]=[]
  let reads=0
  await page.route('**/api/account',route=>{
    if(++reads>2) return route.abort()
    return route.fulfill({json:account('rail-bike',reads===1?42000:48000)})
  })
  await page.route('**/api/vehicle',async route=>{
    writes.push(route.request().postDataJSON().vehicle)
    if(writes.length===1){
      await first.waiting
      return route.fulfill({json:{ok:true}})
    }
    await route.fulfill({status:503})
  })
  await page.goto(base)
  const picker=page.getByLabel('Vehicle')
  await picker.selectOption('handcar')
  await expect.poll(()=>writes).toEqual(['handcar'])
  await picker.selectOption('tram')
  await picker.selectOption('freight')
  await sync(page)
  await expect(page.locator('.track strong')).toContainText('30 m')
  await expect(picker).toHaveValue('freight')
  expect(writes).toEqual(['handcar'])
  first.release()
  await expect(page.getByText(/The vehicle could not be saved/)).toBeVisible()
  await expect(page.getByText(/account service is unavailable/)).toBeVisible()
  expect(writes).toEqual(['handcar','freight'])
  await expect(picker).toHaveValue('handcar')
  await expect(page.locator('.track strong')).toContainText('12 km')
})

test('changing account drops queued saves and ignores the old response',async({page})=>{
  const first=hold()
  const writes:string[]=[]
  let reads=0
  await page.route('**/api/account',route=>route.fulfill({json:++reads===1?account('rail-bike'):account('tram',12000,'another')}))
  await page.route('**/api/vehicle',async route=>{
    const view=route.request().headers()['x-journey-view']
    writes.push(view+' '+route.request().postDataJSON().vehicle)
    if(view==='synthetic'){
      await first.waiting
      return route.fulfill({status:409})
    }
    await route.fulfill({json:{ok:true}})
  })
  await page.goto(base)
  const picker=page.getByLabel('Vehicle')
  await picker.selectOption('handcar')
  await expect.poll(()=>writes).toEqual(['synthetic handcar'])
  await picker.selectOption('freight')
  await sync(page)
  await expect(picker).toHaveValue('tram')
  const oldResponse=page.waitForResponse('**/api/vehicle')
  first.release()
  await oldResponse
  const fresh=page.waitForResponse('**/api/vehicle')
  await picker.selectOption('handcar')
  await fresh
  await expect(page.locator('.track strong')).toContainText('3 km')
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(reads).toBe(2)
  expect(writes).toEqual(['synthetic handcar','another handcar'])
})

test('an expired session stops the save queue and restores the local demo',async({page})=>{
  const first=hold()
  const writes:string[]=[]
  let connected=true
  await page.route('**/api/account',route=>route.fulfill({json:connected?account('tram'):{enabled:true,connected:false}}))
  await page.route('**/api/vehicle',async route=>{
    writes.push(route.request().postDataJSON().vehicle)
    await first.waiting
    connected=false
    await route.fulfill({status:401})
  })
  await page.goto(base)
  const picker=page.getByLabel('Vehicle')
  await picker.selectOption('handcar')
  await expect.poll(()=>writes).toEqual(['handcar'])
  await picker.selectOption('freight')
  first.release()
  await expect(page.getByRole('button',{name:/Connect Hevy/})).toBeVisible()
  await expect(picker).toHaveValue('rail-bike')
  await expect(page.getByRole('button',{name:'Add demo workout'})).toBeVisible()
  expect(writes).toEqual(['handcar'])
  expect(await page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))).toBeNull()
})
