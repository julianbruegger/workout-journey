import {expect,test,type Page} from '@playwright/test'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const key='narvik.demo.v1'

test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:568})
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
})

test('an explicit wait puts up a tent, adds a garden and packs both away on leg day',async({page,browserName})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(base)
  const scene=page.locator('.scene')
  const camp=scene.locator('[data-camp]')
  const skip=button(page,'Skip 8 demo days')
  await button(page,'Add demo workout').click()
  await button(page,'Wait').click()
  await skip.press('Enter')
  await skip.press('Enter')
  await expect(camp).toHaveCount(0)
  await skip.press('Enter')
  await expect(camp).toHaveAttribute('data-camp','tent')
  await expect(page.getByText(/The conductor pitched a tent/)).toBeVisible()
  await skip.press('Enter')
  await expect(camp).toHaveAttribute('data-camp','garden')
  await expect(page.getByText(/inspecting the carrots/)).toBeVisible()
  await expect(button(page,'Rest day pass')).toBeVisible()
  await page.reload()
  await expect(scene.locator('svg').first()).toHaveAccessibleName(/tent and vegetable garden/)
  if(browserName==='chromium'){
    await button(page,'Ride').click()
    await button(page,'2D').click()
    await expect(camp).toBeVisible()
  }
  await button(page,'Add leg workout').press('Enter')
  await expect(camp).toHaveCount(0)
  await expect(page.getByText(/inspecting the carrots/)).toHaveCount(0)
  await expect(page.locator('.track strong')).toContainText('70 km')
})

test('a second workout during the approach finishes at the signal before lifting and moving away',async({page,browserName})=>{
  test.skip(browserName!=='chromium','Chromium requires WebGL. The illustration is checked in all browsers.')
  await page.goto(base)
  const canvas=page.locator('.scene[data-mode=on] canvas')
  await canvas.waitFor()
  const clock=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(clock)})
  await page.clock.pauseAt(new Date(clock+60_000))
  await button(page,'Add demo workout').press('Enter')
  await page.clock.fastForward(120)
  await button(page,'Wait').press('Enter')
  await button(page,'Add leg workout').press('Enter')
  await page.evaluate(()=>window.scrollTo(0,0))
  await expect(page.locator('.track strong')).toContainText('70 km')
  const box=(await canvas.boundingBox())!
  const photo=()=>page.screenshot({clip:{...box,height:box.height-42}})
  async function step(ms:number,previous:Buffer){
    await page.clock.fastForward(ms)
    let shot=previous
    await expect.poll(async()=>{
      shot=await photo()
      return shot.equals(previous)
    }).toBe(false)
    return shot
  }
  const approach=await photo()
  const red=await step(24,approach)
  const lifting=await step(156,red)
  const green=await step(200,lifting)
  await page.clock.fastForward(65)
  expect(green.equals(await photo())).toBe(true)
  const moving=await step(140,green)
  const end=await step(1150,moving)
  await page.clock.fastForward(500)
  expect(end.equals(await photo())).toBe(true)
  await expect(page.locator('.scene>svg')).toHaveAccessibleName(/gate open at Hauenstein/)
  await expect(page.locator('.last-ride')).toContainText('5 km')
})

for(const other of [39000,42000])test('the 2D gate opens before '+(other===39000?'a stationary result':'using 5 km of savings'),async({page})=>{
  await page.addInitScript(({key,other})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      vehicle:'rail-bike',choices:{'rail-bike':{65:'wait'}},workouts:[{at:0,other,legs:0}],
    }))
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){
      return type.startsWith('webgl')?null:Reflect.apply(get,this,[type,...args])
    } as typeof get
    // Hold each Web Animation at the first frame, including its delay.
    const animate=Element.prototype.animate
    Element.prototype.animate=function(...args){
      const animation=animate.apply(this,args)
      animation.pause()
      return animation
    }
  },{key,other})
  await page.goto(base)
  const svg=page.locator('.scene[data-mode=failed]>svg')
  await expect(svg.locator('.stop-signal')).toBeVisible()
  await button(page,'Add leg workout').press('Enter')
  await expect(svg.locator('.open-signal')).toBeVisible()
  const pose=(ms:number)=>svg.evaluate((svg,ms)=>{
    for(const animation of svg.getAnimations({subtree:true}))animation.currentTime=ms
    const arm=svg.querySelector<SVGGElement>('.barrier')!.getCTM()!
    const spokes=svg.querySelector('.spokes')!
    return {
      x:arm.e,y:arm.f,angle:Math.round(Math.atan2(arm.b,arm.a)*180/Math.PI),
      lamp:getComputedStyle(svg.querySelector('.lens-glass')!).fill,
      wheels:getComputedStyle(spokes).transform,
    }
  },ms)
  const start=await pose(0),mid=await pose(180),green=await pose(400),move=await pose(720)
  expect([start.angle,mid.angle,green.angle].map(n=>Math.abs(n))).toEqual([0,45,90])
  expect([mid.x,mid.y]).toEqual([start.x,start.y])
  expect(mid.lamp).toBe(start.lamp)
  expect(green.lamp).not.toBe(start.lamp)
  expect(green.wheels).toBe(start.wheels)
  if(other===39000){
    expect(move).toEqual(green)
    await expect(page.locator('.track strong')).toContainText('65 km')
  }else{
    expect(move.x).toBeLessThan(start.x)
    expect(move.wheels).not.toBe(green.wheels)
    await expect(page.locator('.track strong')).toContainText('70 km')
  }
  await page.reload()
  await expect(svg.locator('.open-signal')).toBeVisible()
  expect(await svg.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0)
  await button(page,'Watch last workout').press('Enter')
  const film=page.getByRole('dialog')
  await expect(film).toHaveAttribute('data-phase','moving',{timeout:15000})
  await button(page,'Skip to result').click()
  await expect(film.locator('.open-signal')).toBeVisible()
  if(other===39000)await expect(film).toContainText('the wheels stayed still')
  expect(await film.locator('.scene>svg').evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0)
})
