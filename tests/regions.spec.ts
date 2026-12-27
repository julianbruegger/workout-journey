import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {chapters,rideStops} from '../src/game/regionalRide.ts'

const url=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const dialog=(page:Page)=>page.getByRole('dialog',{name:'Ride all six regions'})
const opener=(page:Page)=>button(page,'Ride all six regions')
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))

test.use({viewport:{width:320,height:568},hasTouch:true,reducedMotion:'reduce'})
test.beforeEach(async({page})=>{
  test.setTimeout(90000)
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

async function begin(page:Page){
  await page.goto(url)
  await button(page,'Add demo workout').click()
  const before=await saved(page)
  await button(page,'Route').click()
  await opener(page).press('Enter')
  await expect(dialog(page).getByRole('slider')).toBeEnabled({timeout:30000})
  return before
}

test('six regions, every station and the Arctic finish share one read-only distance',async({page,browserName})=>{
  const before=await begin(page)
  const panel=dialog(page),slider=panel.getByRole('slider')
  const chapter=panel.getByLabel('Ride chapter')
  const station=panel.getByLabel('Jump to station or pass')
  await expect(button(page,'Play ride')).toBeVisible()
  await expect(slider).toHaveValue('0')
  for(const [index,c] of chapters.entries()){
    await chapter.selectOption(String(index))
    await expect(slider).toHaveValue(String(c.km))
    await expect(slider).toHaveAttribute('aria-valuetext',new RegExp(c.name))
    if(browserName==='chromium')await expect(panel.locator('canvas')).toBeVisible()
  }
  await button(page,'Previous chapter').tap()
  await expect(slider).toHaveValue('2950')
  await button(page,'Next chapter').tap()
  await expect(slider).toHaveValue('3520')
  for(const stop of rideStops){
    await station.selectOption(String(stop.km))
    await expect(panel.locator('.ride-stop>span')).toContainText(stop.name)
    await expect(slider).toHaveValue(String(stop.km))
  }
  await expect(button(page,'Replay ride')).toBeVisible()
  await expect(panel.getByRole('status')).toContainText('Arrived in Narvik')
  await slider.press('Home')
  await slider.fill('35')
  await expect(panel.locator('.ride-stop>span')).toContainText('Inside the tunnel')
  await button(page,'Skip tunnel').tap()
  await expect(panel.locator('.pass-view')).toHaveAttribute('data-tunnel','false')
  await slider.fill('1840')
  for(const vehicle of ['tram','handcar','freight','rail-bike']){
    await panel.getByLabel('Preview vehicle').selectOption(vehicle)
    await expect(slider).toHaveValue('1840')
    await expect(chapter).toHaveValue('4')
  }
  await page.keyboard.press('Escape')
  await expect(opener(page)).toBeFocused()
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('0')
  expect(await saved(page)).toEqual(before)
})

test('the Alpine preview continues with the same vehicle and playback crosses both cuts',async({page})=>{
  await page.goto(url)
  await button(page,'Route').click()
  const alpine=button(page,'Preview the first 65 km')
  await alpine.tap()
  const first=page.getByRole('dialog',{name:'Alpine ride preview'})
  await first.getByLabel('Preview vehicle').selectOption('tram')
  await expect(first.getByRole('slider')).toBeEnabled({timeout:30000})
  await first.getByRole('slider').press('End')
  await expect(first.getByRole('slider')).toHaveValue('65')
  await button(page,'Continue to Narvik').tap()
  const panel=dialog(page),slider=panel.getByRole('slider')
  await expect(slider).toHaveValue('65')
  await expect(slider).toBeEnabled({timeout:30000})
  await expect(panel.getByLabel('Preview vehicle')).toHaveValue('tram')
  await panel.getByLabel('Playback speed').selectOption('4')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await slider.fill('63')
  await button(page,'Play ride').tap()
  await expect(panel.getByLabel('Ride chapter')).toHaveValue('1',{timeout:15000})
  await button(page,'Pause ride').tap()
  await slider.fill('3518')
  await button(page,'Play ride').tap()
  await expect(panel.getByLabel('Ride chapter')).toHaveValue('6')
  await expect(slider).toHaveValue('3600',{timeout:15000})
  await button(page,'Replay ride').tap()
  await expect(panel.getByLabel('Ride chapter')).toHaveValue('0')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(button(page,'Play ride')).toBeVisible()
  await button(page,'Close ride').tap()
  await expect(alpine).toBeFocused()
  expect(await saved(page)).toBeNull()
})

test('graphics loss and retry keep the stop, vehicle, keyboard controls and compact layout',async({page,browserName})=>{
  await begin(page)
  const panel=dialog(page),slider=panel.getByRole('slider')
  await slider.fill('960')
  await panel.getByLabel('Preview vehicle').selectOption('freight')
  await panel.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(panel.locator('.regional-illustration')).toBeVisible()
  await expect(slider).toHaveValue('960')
  await expect(panel.getByLabel('Preview vehicle')).toHaveValue('freight')
  await expect(panel.getByRole('img')).toHaveAccessibleName(/freight train/)
  await slider.press('End')
  await expect(panel.getByRole('img')).toHaveAccessibleName(/Narvik station/)
  await button(page,'Retry 3D').tap()
  await expect(slider).toBeEnabled({timeout:30000})
  await expect(slider).toHaveValue('3600')
  if(browserName==='chromium'){
    await expect(panel.locator('canvas')).toBeVisible()
    await button(page,'2D').tap()
    await expect(panel.locator('.regional-illustration')).toBeVisible()
    await button(page,'3D').tap()
    await expect(panel.locator('canvas')).toBeVisible({timeout:15000})
  }
  for(const [width,height] of [[320,568],[568,320],[375,812],[844,390],[1024,720]]){
    await page.setViewportSize({width,height})
    for(const km of [0,755,3520]){
      await slider.fill(String(km))
      expect(await panel.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])).toEqual([0,0])
      await expect(panel.getByLabel('Jump to station or pass')).toBeInViewport({ratio:.98})
      await expect(button(page,'Close ride')).toBeInViewport({ratio:.98})
    }
  }
  const check=await new AxeBuilder({page}).include('.regional-ride')
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(check.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
})

test('a missing Arctic grid leaves all six regions and arrival available in illustration',async({page})=>{
  await page.route(/arctic[^/]*\.bin/,r=>r.abort())
  const before=await begin(page)
  const panel=dialog(page),slider=panel.getByRole('slider')
  await expect(panel.locator('.regional-illustration')).toBeVisible()
  for(const chapter of chapters){
    await slider.fill(String(chapter.km))
    await expect(panel.getByRole('img')).toBeVisible()
  }
  await slider.press('End')
  await expect(panel.getByRole('img')).toHaveAccessibleName(/Narvik station/)
  await button(page,'Close ride').tap()
  expect(await saved(page)).toEqual(before)
})

test('a single 3D canvas reuses its buffers across repeated crossings and releases them on close',async({page,browserName})=>{
  test.skip(browserName!=='chromium','Measure the WebGL path in Chromium')
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype
    const create=gl.createBuffer,remove=gl.deleteBuffer
    const live=new Set<WebGLBuffer>()
    function count(canvas:HTMLCanvasElement){
      canvas.dataset.buffers=String(live.size)
      document.body.dataset.rideBuffers=String(live.size)
    }
    gl.createBuffer=function(){
      const buffer=create.call(this)
      if(buffer&&this.canvas instanceof HTMLCanvasElement&&this.canvas.closest('.regional-ride')){
        live.add(buffer)
        count(this.canvas)
      }
      return buffer
    }
    gl.deleteBuffer=function(buffer){
      if(buffer&&live.delete(buffer)&&this.canvas instanceof HTMLCanvasElement)count(this.canvas)
      remove.call(this,buffer)
    }
  })
  await begin(page)
  const panel=dialog(page),slider=panel.getByRole('slider')
  const canvas=panel.locator('canvas')
  await expect(canvas).toBeVisible()
  const original=await canvas.elementHandle()
  const counts:number[]=[]
  for(let i=0;i<5;i++){
    for(const position of [0,75,240,790,1340,1840,2170,3370,3520,3600]){
      await slider.fill(String(position))
    }
    await expect(canvas).toBeVisible()
    const count=Number(await canvas.getAttribute('data-buffers'))
    expect(count).toBeGreaterThan(0)
    counts.push(count)
  }
  expect(new Set(counts).size).toEqual(1)
  expect(await original!.evaluate(c=>c.isConnected)).toBe(true)
  await button(page,'Close ride').click()
  await expect(page.locator('body')).toHaveAttribute('data-ride-buffers','0')
})
