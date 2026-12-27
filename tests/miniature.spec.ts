import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

// Require actual WebGL in Chromium. Other headless engines can ship without
// a graphics context, in which case check the corresponding interactive SVG.
async function canRender(page:Page,browserName:string){
  if(browserName==='chromium')return true
  const available=await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  })
  if(!available)test.info().annotations.push({type:'fallback',description:'Headless browser has no WebGL 2 context'})
  return available
}

test('Ride looks along the track, keeps the stop and restores each camera on a short phone',async({page,browserName})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:568})
  await page.goto(base)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const scene=page.locator('.scene')
  const ride=button('Ride')
  if(!await canRender(page,browserName)){
    await expect(scene).toHaveAttribute('data-mode','failed')
    await expect(ride).toHaveCount(0)
    return
  }
  await button('Add demo workout').click()
  await expect(scene.locator('canvas')).toHaveAttribute('data-signal','65')
  await expect(ride).toHaveAttribute('aria-pressed','false')
  const box=(await scene.boundingBox())!
  const photo=()=>page.screenshot({clip:{...box,height:box.height-44}})
  const valley=await photo()
  const data=await page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
  await ride.press('Enter')
  await expect(ride).toHaveAttribute('aria-pressed','true')
  await expect.poll(async()=>valley.equals(await photo())).toBe(false)
  const rear=await photo()
  await button('Turn left').click()
  await expect.poll(async()=>rear.equals(await photo())).toBe(false)
  await ride.click()
  await expect.poll(async()=>valley.equals(await photo())).toBe(true)
  await ride.click()
  await expect.poll(async()=>rear.equals(await photo())).toBe(false)
  await button('Reset camera').click()
  await expect.poll(async()=>rear.equals(await photo())).toBe(true)
  await button('Toggle close-up').click()
  await expect.poll(async()=>rear.equals(await photo())).toBe(false)
  await button('Expand landscape').click()
  await expect(scene).toHaveAttribute('data-expanded','true')
  await page.keyboard.press('Escape')
  await expect(scene).toHaveAttribute('data-expanded','false')
  const bar=await scene.locator('.lens').boundingBox()
  expect(bar && bar.x>=0 && bar.x+bar.width<=320).toBeTruthy()
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  await button('Trip log').click()
  await button('Journey').click()
  await expect(ride).toHaveAttribute('aria-pressed','true')
  await button('2D').click()
  await expect(ride).toHaveCount(0)
  await button('3D').click()
  await expect(ride).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))).toBe(data)
  await button('Wait').click()
  await button('Add leg workout').click()
  await expect(scene).toHaveAttribute('data-riding','true')
  await expect(scene.locator('canvas')).not.toHaveAttribute('data-signal','65')
  await expect(page.locator('.ascent')).toContainText('160 m climbed')
})

test('the miniature rotates, resets and respects a switch to illustration while navigating',async({page,browserName})=>{
  test.setTimeout(60000)
  await page.goto(base)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  if(!await canRender(page,browserName)){
    await expect(page.locator('.scene')).toHaveAttribute('data-mode','failed')
    await click('Trip log')
    await click('Journey')
    await expect(page.locator('.scene>svg')).toHaveCSS('opacity','1')
    await expect(page.locator('.scene')).toHaveAttribute('data-mode','failed')
    return
  }
  const view=page.locator('.scene[data-mode=on] canvas')
  await view.waitFor()
  // Compare the landscape above the buttons, independent of hover and focus rings.
  const box=(await view.boundingBox())!
  const picture=()=>page.screenshot({clip:{...box,height:box.height-65}})
  const original=await picture()
  expect(original.byteLength).toBeGreaterThan(30000)
  await page.getByRole('button',{name:'Turn left'}).press('Enter')
  await expect.poll(async()=>original.equals(await picture())).toBe(false)
  await click('Reset camera')
  await expect.poll(async()=>original.equals(await picture())).toBe(true)
  await click('Toggle close-up')
  await expect.poll(async()=>original.equals(await picture())).toBe(false)
  await click('Expand landscape')
  await expect.poll(async()=>(await view.boundingBox())!.height).toBeGreaterThan(box.height)
  await page.keyboard.press('Escape')
  await expect.poll(async()=>(await view.boundingBox())!.height).toBe(box.height)
  await click('2D')
  await expect(view).toHaveCount(0)
  await click('Trip log')
  await click('Journey')
  await expect(page.locator('.scene')).toHaveAttribute('data-mode','off')
  await click('3D')
  await view.waitFor()
  await click('Add demo workout')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await expect(view).toBeVisible()
})

test('a workout moves the railway to the signal, stops and honors reduced motion',async({page,browserName})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:1160,height:850})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(base)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  if(!await canRender(page,browserName)){
    await click('Add demo workout')
    await expect(page.locator('.scene svg .stop-signal')).toBeVisible()
    await click('Wait')
    await click('Add leg workout')
    await expect(page.locator('.ascent')).toContainText('160 m climbed · 48 t used')
    return
  }
  const canvas=page.locator('.scene[data-mode=on] canvas')
  await canvas.waitFor()
  const time=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(time)})
  await page.clock.pauseAt(new Date(time+60000))
  const box=(await canvas.boundingBox())!
  const frame=()=>page.screenshot({clip:{...box,height:box.height-55}})
  // The compositor can still be presenting the preceding WebGL image after a
  // clock step. Wait for the new pixels without advancing the paused clock.
  const changed=async(ms:number,previous:Buffer)=>{
    await page.clock.fastForward(ms)
    let next=previous
    await expect.poll(async()=>{
      next=await frame()
      return next.equals(previous)
    }).toBe(false)
    return next
  }
  const original=await frame()
  await click('Add demo workout')
  const early=await changed(120,original)
  const middle=await changed(430,early)
  const end=await changed(850,middle)
  await page.clock.fastForward(450)
  expect(end.equals(await frame())).toBe(true)
  await click('Wait')
  await page.clock.fastForward(200)
  expect(end.equals(await frame())).toBe(true)
  await page.emulateMedia({reducedMotion:'reduce'})
  await click('Add leg workout')
  const crest=await changed(100,end)
  await page.clock.fastForward(450)
  expect(crest.equals(await frame())).toBe(true)
  await expect(page.locator('.ascent')).toContainText('Hauenstein · 160 m climbed · 48 t used')
})

test('mobile relief map follows stations and drag, keeps names clear and offers a full route',async({page,browserName})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:375,height:812})
  const requests:string[]=[]
  page.on('request',request=>requests.push(request.url()))
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.goto(base)
  await click('Route')
  if(!await canRender(page,browserName)){
    await expect(page.locator('.map-stop')).toHaveCount(21)
    await page.getByLabel('Choose station').selectOption('20')
    await expect(page.locator('.map-note')).toContainText('Reach Narvik')
    await click('Last station reached')
    await expect(page.getByLabel('Choose station')).toHaveValue('0')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    return
  }
  const terrain=page.locator('.terrain[data-ready=true]')
  await terrain.waitFor()
  await expect(terrain.locator('.terrain-pin.selected span')).toHaveText('Pilatus Kulm')
  const checkLabels=async()=>{
    const overlap=await terrain.evaluate(el=>{
      const labels=Array.from(el.querySelectorAll('.terrain-pin span,.map-here,.lens'),s=>s.getBoundingClientRect())
      return labels.some((a,i)=>labels.slice(i+1).some(b=>a.right>b.left&&b.right>a.left&&a.bottom>b.top&&b.bottom>a.top))
    })
    expect(overlap).toBe(false)
  }
  await checkLabels()
  const north=terrain.locator('.map-north i')
  const initial=await north.getAttribute('style')
  const canvas=terrain.locator('canvas')
  const box=(await canvas.boundingBox())!
  await page.mouse.move(box.x+62,box.y+107)
  await page.mouse.down()
  await page.mouse.move(box.x+150,box.y+140,{steps:4})
  await page.mouse.up()
  await expect(north).not.toHaveAttribute('style',initial!)
  await click('Reset map')
  await expect(north).toHaveAttribute('style',initial!)
  await click('Full route')
  await expect(terrain.locator('.terrain-pin')).toHaveCount(21)
  await checkLabels()
  await terrain.getByRole('button',{name:'Inspect Narvik'}).locator('span').click()
  await expect(page.getByLabel('Choose station')).toHaveValue('20')
  await expect(terrain.locator('.terrain-pin')).toHaveCount(1)
  await expect(terrain.locator('.map-here')).toHaveCount(0)
  await click('Last station reached')
  await expect(terrain.locator('.map-here')).toBeVisible()
  await click('Atlas')
  await expect(page.getByRole('group',{name:/Main route. Current position/})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  expect(requests.filter(url=>url.endsWith('.bin'))).toHaveLength(3)
  expect(requests.filter(url=>url.startsWith('http')&&new URL(url).origin!==new URL(base).origin)).toEqual([])
})

test('a missing elevation file opens the atlas and retry preserves station selection',async({page,browserName})=>{
  await page.route('**/*.bin',route=>route.fulfill({status:503,body:'Temporarily unavailable'}))
  await page.goto(base)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await click('Route')
  await expect(page.getByText('3D unavailable. Showing the atlas.')).toBeVisible()
  await page.getByLabel('Choose station').selectOption('1')
  await page.unroute('**/*.bin')
  await click('3D terrain')
  if(await canRender(page,browserName)){
    await expect(page.locator('.terrain[data-ready=true] .terrain-pin.selected span')).toHaveText('Lucerne',{timeout:15000})
  }else{
    await expect(page.locator('.map-stop')).toHaveCount(21)
  }
  await expect(page.getByLabel('Choose station')).toHaveValue('1')
})

test('Ride recovers from a graphics interruption at the signal without resetting the trip',async({page,browserName})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:568})
  await page.goto(base)
  const scene=page.locator('.scene')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const retry=button('Retry 3D')
  if(!await canRender(page,browserName)){
    await expect(retry).toBeVisible()
    await retry.press('Enter')
    await expect(scene).toHaveAttribute('data-mode','failed')
    await expect(retry).toBeFocused()
    return
  }
  await button('Ride').click()
  await button('Add demo workout').click()
  await button('Expand landscape').click()
  await button('Turn left').focus()
  const state=()=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
  const saved=await state()
  await scene.locator('canvas').evaluate(canvas=>{
    const gl=(canvas as HTMLCanvasElement).getContext('webgl2')!
    const loss=gl.getExtension('WEBGL_lose_context')
    if(loss)loss.loseContext()
    else canvas.dispatchEvent(new Event('webglcontextlost'))
  })
  await expect(retry).toBeFocused()
  await expect(retry).toBeInViewport({ratio:.99})
  await expect(scene.locator('canvas')).toHaveCount(0)
  await expect(scene.locator('svg .stop-signal')).toBeVisible()
  await retry.press('Enter')
  await expect(scene).toHaveAttribute('data-riding','true',{timeout:15000})
  await expect(scene).toHaveAttribute('data-expanded','true')
  await expect(button('2D')).toBeFocused()
  await expect(scene.locator('canvas')).toHaveAttribute('data-signal','65')
  expect(await state()).toBe(saved)
  await page.keyboard.press('Escape')
  await button('Wait').focus()
  await scene.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(retry).toBeVisible()
  await expect(button('Wait')).toBeFocused()
  await button('Wait').press('Enter')
  await button('Add leg workout').click()
  await retry.click()
  await expect(scene).toHaveAttribute('data-riding','true',{timeout:15000})
  await expect(scene.locator('canvas')).not.toHaveAttribute('data-signal','65')
  await expect(page.locator('.ascent')).toContainText('160 m climbed')
})

const dioramaModule=/\/(assets\/diorama-[\w-]+\.js|src\/miniature\/diorama\.ts)(\?.*)?$/

for(const motion of ['no-preference','reduce'] as const){
  test('a workout before the 3D download finishes respects '+motion,async({page,browserName})=>{
    test.setTimeout(60000)
    await page.setViewportSize({width:375,height:812})
    await page.emulateMedia({reducedMotion:motion})
    let release!:()=>void
    const delayed=new Promise<void>(resolve=>{release=resolve})
    await page.route(dioramaModule,async route=>{await delayed;await route.continue()})
    await page.goto(base)
    const scene=page.locator('.scene')
    const saved=()=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
    const webgl=await canRender(page,browserName)
    let before
    try{
      await expect(scene.getByText('Loading 3D…')).toBeVisible()
      await page.getByRole('button',{name:'Add demo workout'}).click()
      await expect(scene.locator('svg .stop-signal')).toBeVisible()
      await expect(page.locator('h1')).toHaveText('Hauenstein')
      await page.getByRole('button',{name:'Wait',exact:true}).focus()
      before=await saved()
      if(webgl){
        const time=Date.UTC(2026,0,1)
        await page.clock.install({time:new Date(time)})
        await page.clock.pauseAt(new Date(time+60000))
      }
    }finally{release()}
    if(webgl){
      await expect.poll(async()=>{
        await page.clock.fastForward(32)
        return scene.getAttribute('data-mode')
      },{timeout:15000}).toBe('on')
      const canvas=scene.locator('canvas')
      await expect(canvas).toHaveAttribute('data-signal','65')
      const box=(await canvas.boundingBox())!
      const shot=()=>page.screenshot({clip:{...box,height:box.height-60}})
      const start=await shot()
      await page.clock.fastForward(460)
      if(motion==='reduce')expect(start.equals(await shot())).toBe(true)
      else await expect.poll(async()=>start.equals(await shot())).toBe(false)
      await page.clock.fastForward(950)
    }else await expect(scene).toHaveAttribute('data-mode','failed')
    await expect(page.getByRole('button',{name:'Wait',exact:true})).toBeFocused()
    await expect(page.locator('.track strong')).toContainText('65 km')
    expect(await saved()).toBe(before)
  })
}

test('a missing 3D module keeps the illustrated trip and gives a way back on reload',async({page,browserName})=>{
  await page.route(dioramaModule,route=>route.abort())
  await page.goto(base)
  await expect(page.getByText('Reload the page to retry 3D')).toBeVisible()
  await page.getByRole('button',{name:'Add demo workout'}).click()
  await expect(page.locator('.scene svg .stop-signal')).toBeVisible()
  await page.unroute(dioramaModule)
  await page.reload()
  await expect(page.locator('.scene')).toHaveAttribute('data-mode',await canRender(page,browserName)?'on':'failed',{timeout:15000})
  await expect(page.locator('h1')).toHaveText('Hauenstein')
})

test('a browser without WebGL keeps the journey and station navigation',async({page})=>{
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){
      return type.startsWith('webgl')?null:Reflect.apply(getContext,this,[type,...args])
    } as typeof getContext
  })
  await page.goto(base)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await expect(page.locator('.scene')).toHaveAttribute('data-mode','failed',{timeout:15000})
  await expect(page.getByRole('button',{name:'Ride',exact:true})).toHaveCount(0)
  await expect(page.getByText('3D unavailable',{exact:true})).toBeVisible()
  await click('Retry 3D')
  await expect(page.locator('.scene')).toHaveAttribute('data-mode','failed')
  await expect(page.locator('.scene>svg')).toHaveCSS('opacity','1')
  await click('Add demo workout')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await click('Route')
  await expect(page.getByText('3D unavailable. Showing the atlas.')).toBeVisible({timeout:15000})
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('0')
  await expect(page.locator('.stop-note')).toContainText('48 t more leg power')
  await page.getByRole('button',{name:/^Stations/}).click()
  await page.getByLabel('Choose station').selectOption('20')
  await expect(page.locator('.map-note')).toContainText('Reach Narvik')
  await expect(page.getByRole('link',{name:'Hauenstein details'})).toHaveCount(1)
})
