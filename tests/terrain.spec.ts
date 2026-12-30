import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
test.use({hasTouch:true,reducedMotion:'reduce'})
test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

async function openRoute(page:Page,browser:string){
  await page.goto(base)
  const hasGL=browser==='chromium'||await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  })
  await page.getByRole('button',{name:'Route',exact:true}).tap()
  if(!hasGL){
    test.info().annotations.push({type:'fallback',description:'No WebGL 2, verified the interactive atlas'})
    await expect(page.locator('.map-stop')).toHaveCount(21)
    await expect(page.getByRole('button',{name:'Expand map'})).toHaveCount(0)
    await page.getByLabel('Choose station').selectOption('20')
    await expect(page.locator('.map-note')).toContainText('Narvik')
    return false
  }
  await expect(page.locator('.terrain[data-ready=true]')).toBeVisible({timeout:15000})
  await page.evaluate(()=>document.fonts.ready)
  return true
}

async function verifyFrame(page:Page){
  const panel=page.getByRole('dialog',{name:'Explore the route'})
  await expect(panel).toBeVisible()
  const size=await panel.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
  expect(size).toEqual([0,0])
  await expect(panel.getByLabel('Reduce map')).toBeInViewport({ratio:.99})
  await expect(panel.locator('.lens')).toBeInViewport({ratio:.99})
}

test('expanded terrain samples a snowy slope, follows a pass and returns focus to the inline map',async({page,browserName})=>{
  await page.setViewportSize({width:375,height:812})
  if(!await openRoute(page,browserName))return
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const canvas=page.locator('.terrain canvas')
  const original=await canvas.elementHandle()
  await button('Expand map').tap()
  await verifyFrame(page)
  const picker=page.getByLabel('Explore location')
  await expect(picker).toHaveValue('train')
  await expect(button('Reduce map')).toBeFocused()
  await expect.poll(()=>canvas.evaluate(el=>(el as HTMLCanvasElement).width/el.clientWidth)).toBeGreaterThanOrEqual(.99)
  const box=(await canvas.boundingBox())!
  const x=box.x+box.width*.31,y=box.y+box.height*.34
  await page.touchscreen.tap(x,y)
  const reading=page.locator('.terrain-reading')
  await expect(reading).toContainText('Terrain elevation')
  const height=Number((await reading.locator('strong').innerText()).replace(/\D/g,''))
  expect(height).toBeGreaterThan(1500)
  expect(height).toBeLessThan(4700)
  const point=page.locator('.terrain-point')
  const centre=()=>point.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return [r.left+r.width/2,r.top+r.height/2]
  })
  const [a,b]=await centre()
  expect(Math.hypot(x-a,y-b)).toBeLessThan(3)
  await button('Rotate terrain').tap()
  await expect.poll(centre).not.toEqual([a,b])
  await button('Clear elevation').tap()
  await expect(point).toHaveCount(0)
  await picker.selectOption('all')
  await expect(page.locator('.terrain-pin')).toHaveCount(21)
  await picker.selectOption('stop-15')
  await expect(page.locator('.terrain-dialog header')).toContainText('Riksgränsen Pass')
  await expect(page.locator('.terrain-dialog header')).toContainText('180 m climb')
  await expect(page.locator('.map-obstacle.selected')).toBeVisible()
  await page.setViewportSize({width:667,height:320})
  await verifyFrame(page)
  await page.keyboard.press('Escape')
  await expect(button('Expand map')).toBeFocused()
  expect(await original?.evaluate(el=>el.isConnected)).toBe(true)
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('15')
  await expect(page.locator('.track strong')).toContainText('0 km')
})

test('pinch zoom, keyboard pan and reset keep camera actions separate from sampling',async({page,browserName})=>{
  await page.setViewportSize({width:1000,height:740})
  if(!await openRoute(page,browserName))return
  const terrain=page.locator('.terrain')
  const canvas=terrain.locator('canvas')
  const marker=terrain.locator('.map-here')
  const style=await marker.getAttribute('style')
  await canvas.evaluate(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    const touch=(type:string,id:number,offset:number)=>el.dispatchEvent(new PointerEvent('pointer'+type,{
      pointerId:id,pointerType:'touch',isPrimary:id===1,clientX:x+width/2+offset,clientY:y+height/2,bubbles:true,
    }))
    touch('down',1,-45)
    touch('down',2,45)
    touch('move',1,-90)
    touch('move',2,90)
    touch('up',2,90)
    touch('up',1,-90)
  })
  await expect(marker).not.toHaveAttribute('style',style!)
  const point=terrain.locator('.terrain-point')
  await expect(point).toHaveCount(0)
  await canvas.focus()
  await page.keyboard.press('Enter')
  await expect(point).toBeVisible()
  const prev=(await point.boundingBox())!
  await page.keyboard.press('ArrowLeft')
  const w=(await canvas.boundingBox())!.width
  await expect.poll(async()=>Math.abs((await point.boundingBox())!.x-prev.x-w*.12)).toBeLessThan(1)
  await page.keyboard.press('Home')
  await expect(point).toHaveCount(0)
  await expect(marker).toHaveAttribute('style',style!)
  await page.getByLabel('Expand map').click()
  const scan=await new AxeBuilder({page}).include('.terrain-dialog').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
  await page.getByLabel('Reduce map').click()
  await expect(page.getByLabel('Expand map')).toBeFocused()
})

test('local station targets are reachable on a short phone and context loss closes the dialog',async({page,browserName})=>{
  await page.setViewportSize({width:320,height:568})
  if(!await openRoute(page,browserName))return
  const map=page.locator('.terrain')
  await map.scrollIntoViewIfNeeded()
  for(const name of ['Pilatus Kulm','Lucerne']){
    const pin=map.getByRole('button',{name:'Inspect '+name,exact:true})
    const box=(await pin.boundingBox())!
    expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(24)
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
    await expect(page.getByLabel('Choose station')).toHaveValue(name==='Lucerne'?'1':'0')
    // Pilatus is already station 0. Its tap scrolls the note into view on
    // the next frame, moving Lucerne before we measure its tap position.
    if(name==='Pilatus Kulm'){
      await expect(page.getByRole('button',{name:'Last station reached'})).toBeEnabled()
      await expect(page.locator('.map-note')).toBeInViewport({ratio:.99})
    }
  }
  await page.getByLabel('Expand map').tap()
  await verifyFrame(page)
  await expect(page.getByLabel('Explore location')).toHaveValue('station-1')
  await map.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(page.locator('.map-stop')).toHaveCount(21)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByLabel('Choose station')).toHaveValue('1')
  expect(await page.evaluate(()=>getComputedStyle(document.documentElement).overflow)).not.toBe('hidden')
  await expect(page.getByRole('button',{name:'3D terrain'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(map.locator('.terrain-pin.selected span')).toHaveText('Lucerne',{timeout:15000})
  await page.getByRole('button',{name:'Full route'}).click()
  await expect(map).toHaveAttribute('data-overview','true')
  await expect(map).toHaveAttribute('data-ready','true')
  await map.locator('canvas').focus()
  await map.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(page.getByRole('button',{name:'Full route'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(map).toHaveAttribute('data-overview','true')
  await expect(map).toHaveAttribute('data-ready','true',{timeout:15000})
  await expect(page.getByLabel('Choose station')).toHaveValue('1')
})

test('the Alpine ridge clears the top of both landscape views at the first stop',async({page,browserName})=>{
  await page.setViewportSize({width:667,height:375})
  await page.goto(base)
  const tap=(name:string)=>page.getByRole('button',{name,exact:true}).tap()
  await tap('Add demo workout')
  await tap('Route')
  const map=page.locator('.terrain[data-ready=true]')
  if(browserName!=='chromium'){
    await expect(map.or(page.locator('.map-legend'))).toBeVisible({timeout:15000})
    if(!await map.count()){
      test.info().annotations.push({type:'fallback',description:'No WebGL 2, verified the atlas at Hauenstein'})
      await expect(page.locator('.map-signal')).toContainText('Hauenstein')
      return
    }
  }
  await expect(map.locator('.map-obstacle.selected span')).toHaveText('160 m',{timeout:15000})
  await page.evaluate(()=>document.fonts.ready)
  const summit=async (bytes:string)=>{
    const png=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))
    const image=await createImageBitmap(new Blob([png],{type:'image/png'}))
    const probe=document.createElement('canvas')
    const w=probe.width=image.width
    probe.height=image.height
    const ctx=probe.getContext('2d')!
    ctx.drawImage(image,0,0)
    image.close()
    // Compare the middle third with the map background. The compass sits
    // outside this strip. Sample the background on each row so a fractional
    // edge on the element screenshot cannot masquerade as a summit.
    const {data}=ctx.getImageData(0,0,w,probe.height)
    for(let y=0;y<probe.height;y++)for(let x=Math.floor(w/3);x<2*w/3;x++){
      const bg=(y*w+5)*4,i=(y*w+x)*4
      if(Math.abs(data[i]-data[bg])+Math.abs(data[i+1]-data[bg+1])+Math.abs(data[i+2]-data[bg+2])>24)return y
    }
    return -1
  }
  for(const expanded of [false,true]){
    if(expanded)await tap('Expand map')
    await map.scrollIntoViewIfNeeded()
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    const png=await map.screenshot({scale:'css'})
    const margin=await page.evaluate(summit,png.toString('base64'))
    expect(margin).toBeGreaterThanOrEqual(6)
    expect(margin).toBeLessThan(60)
  }
})
