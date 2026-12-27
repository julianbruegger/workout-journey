import {expect, test} from '@playwright/test'
import {day} from '../src/game/timeline.ts'

const url=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'

test.beforeEach(async({page})=>{
  const now=Date.UTC(2026,10,15)
  await page.clock.install({time:new Date(now-60_000)})
  await page.clock.pauseAt(new Date(now))
})

test('jump through four choices on a short phone without changing the demo',async({page})=>{
  await page.setViewportSize({width:320,height:568})
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(url)
  const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:true})
  await button('Try a full trip').click()
  await page.evaluate(()=>document.fonts.ready)
  const jump=button('Next decision')
  const bar=page.locator('.playbar')
  for(const [count,name] of [[1,'Hauenstein'],[5,'Fallen Black Forest fir'],[13,'Dransfeld ramp'],[52,'Snowdrift near Boden']] as const){
    await expect(jump).toBeInViewport({ratio:1})
    expect(await bar.evaluate(el=>el.clientHeight)).toBeLessThan(90)
    await jump.click()
    await expect(page.locator('h1')).toHaveText(name)
    await expect(bar).toContainText('Replay · '+count+' / 82')
    await expect(jump).toHaveCount(0)
    await expect(button('Next workout')).toBeDisabled()
    await expect(button('Wait')).toBeInViewport({ratio:1})
    await expect(button(/Take detour/)).toBeInViewport({ratio:1})
    await button(count===1?'Wait':/Take detour/).click()
    await page.clock.fastForward(3_000)
    await expect(bar).toContainText('Replay · '+count+' / 82')
  }
  await jump.click()
  const ticket=page.getByRole('region',{name:'Arrival ticket'})
  await expect(ticket).toContainText('3,740 km')
  await expect(ticket).toContainText('Workouts64')
  await button('Compare routes').click()
  const comparison=page.getByRole('dialog',{name:'The other track'})
  const stop=comparison.getByLabel('Compare at stop')
  await expect(stop).toHaveValue('2980')
  await expect(stop.locator('option')).toHaveCount(4)
  const check=comparison.getByRole('button',{name:'Check all 4 stops'})
  await check.press('Enter')
  await expect(stop).toHaveValue('680')
  await expect(comparison).toContainText('4 stops checked · 4 days earlier')
  await expect(comparison.locator('.comparison-switch span')).toHaveText(['Day 262','Day 258'])
  await expect(comparison).toContainText('Waiting saves 1 workout')
  await expect(comparison).toContainText('Reached Narvik on Day 258.')
  await expect(comparison.locator('dd').last()).toHaveText('90 km')
  await comparison.getByRole('button',{name:/Your route/}).click()
  await expect(comparison).toContainText('Reached Narvik on Day 262.')
  await expect(comparison.locator('dd').last()).toHaveText('140 km')
  await stop.selectOption('240')
  await expect(comparison).toContainText('Fallen Black Forest fir needs')
  await stop.selectOption('65')
  await expect(comparison).toContainText('Same arrival in Narvik')
  await button('Show best switch').click()
  await expect(stop).toHaveValue('680')
  await expect(comparison).toContainText('Reached Narvik on Day 258.')
  expect(await comparison.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  await button('Close route comparison').click()
  await expect(ticket).toContainText('Workouts64')
  await button('End replay').click()
  await expect(page.locator('.track strong')).toContainText('0 km')
})

for(const jump of [true,false]) test('linked '+(jump?'jump':'playback')+' catches a decision between workouts before automatic detour',async({page})=>{
  const at=Date.UTC(2026,6,1)
  const workouts=[{at,other:600000,legs:0},{at:at+60*day,other:0,legs:0,sets:{back:12}}]
  const requests:number[]=[]
  await page.route('**/api/**',route=>{
    if(route.request().method()!=='GET'){
      requests.push(route.request().postDataJSON().replayAt)
      return route.fulfill({json:{ok:true}})
    }
    return route.fulfill({json:{enabled:true,connected:true,view:'synthetic',count:2,workouts,
      choices:{'rail-bike':{65:'detour'}},detourTimes:{'rail-bike':{65:at+16*day}}}})
  })
  await page.goto(url)
  const click=(name:string|RegExp)=>page.getByRole('button',{name,exact:true}).click()
  await click('Replay my trip')
  await click('Pause')
  if(jump)await click('Next decision')
  else {
    await click('Next workout')
    await click('Next workout')
    await expect(page.locator('.journey .eyebrow')).toContainText('Cow')
    await click('Next workout')
  }
  await expect(page.locator('.playbar')).toContainText('Replay · 1 / 2')
  await expect(page.locator('h1')).toHaveText('Fallen Black Forest fir')
  expect(requests).toEqual([])
  await click(/Take detour/)
  await expect.poll(()=>requests).toEqual([at+16*day])
})
