import {expect,test,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import {day} from '../src/game/timeline.ts'
import {routeVersion} from '../src/game/engine.ts'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const key='narvik.demo.v'+routeVersion
const saved=(p:Page)=>p.evaluate(key=>localStorage.getItem(key),key)
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const ticket=(p:Page)=>button(p,'Rest day pass')
const dialog=(p:Page)=>p.getByRole('dialog',{name:'Rest day pass'})

test.use({reducedMotion:'reduce',hasTouch:true,viewport:{width:320,height:568}})
test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

async function rest(page:Page){
  await page.goto(base)
  await button(page,'Add demo workout').click()
  await expect(ticket(page)).toHaveCount(0)
  await button(page,'Skip 8 demo days').press('Enter')
  await expect(ticket(page)).toBeInViewport({ratio:.99})
  await expect(ticket(page)).toBeFocused()
}

test('skip to Berta, stamp and download the public PNG, then find it again after leg day',async({page})=>{
  const requests:string[]=[]
  page.on('request',request=>{if(request.url().includes('/rest-day-pass.png'))requests.push(request.url())})
  await rest(page)
  const initial=await saved(page)
  expect(requests).toEqual([])
  await page.keyboard.press('Enter')
  const pass=dialog(page)
  await expect(button(page,'Close rest day pass')).toBeFocused()
  await expect(pass.getByRole('img')).toHaveAccessibleName(/Please excuse this lifter. I was on the tracks/)
  await expect(button(page,'Save PNG')).toHaveCount(0)
  await button(page,'Stamp my pass').press('Enter')
  await expect(button(page,'Save PNG')).toBeFocused()
  await expect(pass.getByRole('status')).toContainText('Approved')
  await expect(pass.locator('.rest-seal')).toHaveCSS('animation-name','none')
  expect(requests).toEqual([new URL('/rest-day-pass.png',base).href])
  for(const [width,height] of [[320,568],[568,320],[390,844],[1280,660]]){
    await page.setViewportSize({width,height})
    expect(await pass.evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])).toEqual([0,0])
    await expect(button(page,'Save PNG')).toBeInViewport({ratio:.99})
  }
  const scan=await new AxeBuilder({page}).include('.rest-pass').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
  const downloading=page.waitForEvent('download')
  await button(page,'Save PNG').click()
  const file=await downloading
  expect(file.suggestedFilename()).toBe('rest-day-pass.png')
  const image=await readFile(await file.path())
  expect([image.readUInt32BE(16),image.readUInt32BE(20)]).toEqual([1080,1350])
  expect(image.equals(await readFile('public/rest-day-pass.png'))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(ticket(page)).toBeFocused()
  expect(await saved(page)).toBe(initial)
  await button(page,'Wait').click()
  await button(page,'Add leg workout').click()
  await expect(ticket(page)).toHaveCount(0)
  await expect(page.locator('.track strong')).toContainText('70 km')
  await button(page,'Trip log').click()
  await ticket(page).click()
  await expect(button(page,'Stamp my pass')).toBeVisible()
  await button(page,'Close rest day pass').click()
  await expect(ticket(page)).toBeFocused()
})

test('a linked break offers only the fixed image, handles chooser cancellation and closes on sign-out',async({page})=>{
  const at=Date.now()-10*day
  let connected=true
  const writes:string[]=[]
  await page.route('**/api/**',route=>{
    if(route.request().method()!=='GET'){writes.push(route.request().method());return route.abort()}
    return route.fulfill({json:connected?{enabled:true,connected,view:'synthetic',count:1,choices:{},
      workouts:[{at,legs:333,other:3000}]}:{connected,enabled:true}})
  })
  await page.addInitScript(()=>{
    let clicking=false,calls=0,prepared:File|undefined
    window.addEventListener('click',()=>{clicking=true},true)
    window.addEventListener('click',()=>{clicking=false})
    Object.defineProperties(navigator,{
      canShare:{value:({files}:ShareData)=>{prepared=files?.[0];return !!prepared}},
      share:{value:(data:ShareData)=>{
        const file=data.files![0]
        document.body.dataset.sent=JSON.stringify({clicking,same:prepared===file,fields:Object.keys(data),
          count:data.files!.length,filename:file.name,type:file.type,size:file.size})
        if(++calls===1)throw new DOMException('Dismissed','AbortError')
        throw new Error('Chooser failed')
      }},
    })
  })
  await page.goto(base)
  await ticket(page).tap()
  await button(page,'Stamp here').tap()
  await button(page,'Share pass').tap()
  await expect(dialog(page).getByRole('alert')).toHaveCount(0)
  const size=(await readFile('public/rest-day-pass.png')).length
  expect(await page.evaluate(()=>JSON.parse(document.body.dataset.sent!))).toEqual({
    clicking:true,same:true,fields:['files'],count:1,filename:'rest-day-pass.png',type:'image/png',size,
  })
  await button(page,'Share pass').click()
  await expect(dialog(page).getByRole('alert')).toContainText('Save the PNG')
  await expect(button(page,'Save PNG')).toBeEnabled()
  connected=false
  await page.evaluate(()=>{
    const channel=new BroadcastChannel('narvik-account')
    channel.postMessage('signed-out')
    channel.close()
  })
  await expect(dialog(page)).toHaveCount(0)
  await expect(ticket(page)).toHaveCount(0)
  await expect(button(page,'Add demo workout')).toBeVisible()
  expect(writes).toEqual([])
})

test('the pass works without WebGL, retries a broken image and tolerates an unavailable share API',async({page})=>{
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){
      return type==='webgl2'?null:Reflect.apply(get,this,[type,...args])
    } as typeof get
    Object.defineProperties(navigator,{
      canShare:{value:()=>{throw new Error('Unsupported')}},
      share:{value:()=>{}},
    })
  })
  await page.route('**/rest-day-pass.png',route=>route.fulfill({contentType:'image/png',body:'invalid'}),{times:1})
  await rest(page)
  await expect(page.locator('.scene')).toHaveAttribute('data-mode','failed')
  await ticket(page).click()
  await expect(dialog(page).getByRole('alert')).toBeVisible()
  await button(page,'Retry pass').click()
  await expect(button(page,'Stamp my pass')).toBeFocused()
  await button(page,'Stamp my pass').click()
  await expect(button(page,'Save PNG')).toBeVisible()
  await expect(button(page,'Share pass')).toHaveCount(0)
})

test('opening the ticket during a replay holds the train at the break until play resumes',async({page})=>{
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  await page.addInitScript(({key,day})=>localStorage.setItem(key,JSON.stringify({
    vehicle:'rail-bike',choices:{},clock:10*day,
    workouts:[{at:0,other:6000,legs:0},{at:10*day,other:6000,legs:0}],
  })),{key,day})
  await page.goto(base)
  const initial=await saved(page)
  await button(page,'Replay my trip').click()
  // WebKit can show the first movement before React installs its next
  // timer. Step until the break is visible and keep playback running.
  await expect.poll(async()=>{
    if(!await ticket(page).isVisible())await page.clock.fastForward(1250)
    return ticket(page).isVisible()
  },{intervals:[50,100]}).toBe(true)
  await expect(page.locator('.track strong')).toContainText('10 km')
  await expect(button(page,'Pause')).toBeVisible()
  await ticket(page).click()
  await button(page,'Stamp my pass').click()
  await page.clock.fastForward(8000)
  await button(page,'Close rest day pass').click()
  await expect(button(page,'Play')).toBeVisible()
  await expect(page.locator('.track strong')).toContainText('10 km')
  await button(page,'Play').click()
  await page.clock.fastForward(1400)
  await expect(page.locator('.track strong')).toContainText('20 km')
  await expect(ticket(page)).toHaveCount(0)
  await button(page,'End replay').click()
  expect(await saved(page)).toBe(initial)
})
