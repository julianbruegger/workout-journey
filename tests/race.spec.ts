import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3000').origin
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const key='narvik.demo.v1'
const title='Race the freight train'
const saved=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),key)
const dialog=(page:Page)=>page.getByRole('dialog',{name:title})
const sampleUrl=base+'/freight'

test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

async function check(page:Page){
  const bounds=await dialog(page).evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
  expect(bounds).toEqual([0,0])
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(axe.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
}

test('a short screen fits the question, the result and a second race without changing the demo',async({page,browserName})=>{
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    share:{value:async()=>{}},canShare:{value:()=>true},
    clipboard:{value:{writeText:async(url:string)=>{document.body.dataset.copied=url}}},
  }))
  await page.goto(base)
  const start=button(page,title)
  await start.press('Enter')
  const track=dialog(page).locator('.race-track')
  if(browserName==='chromium')await expect(track).toHaveAttribute('data-mode','3d')
  await expect(dialog(page)).toContainText('400-tonne train')
  await check(page)
  await button(page,'26.25 m').press('Enter')
  const answer=dialog(page).getByRole('heading',{name:'Freight train · 26.25 m'})
  await expect(answer).toBeFocused()
  await expect(dialog(page)).toContainText('Spot on!')
  await expect(dialog(page).locator('dd')).toHaveText(['70 km','10.5 km','350 m'])
  await expect(dialog(page).getByText(/station Wi-Fi/)).toBeVisible()
  await expect(button(page,'Show result')).toHaveCount(0)
  await expect(button(page,'Share challenge')).toBeVisible()
  await button(page,'Copy link').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied',sampleUrl)
  await expect(button(page,'Link copied')).toBeVisible()
  await check(page)
  await button(page,'Next race').press('Enter')
  await expect(page.getByLabel('Race workout')).toBeFocused()
  await expect(dialog(page).locator('p')).toContainText('2.4 t')
  await button(page,'30 cm').click()
  await expect(dialog(page)).toContainText('Your guess · 30 cm')
  await expect(dialog(page)).toContainText('Freight train · 1.5 m')
  await page.keyboard.press('Escape')
  await expect(start).toBeFocused()
  await expect(page.locator('.track strong')).toContainText('0 km')
  expect(await saved(page)).toBeNull()
})

test('race a full sample tour on a phone and leave the journey untouched',async({page})=>{
  await page.goto(base)
  await button(page,title).click()
  await button(page,'Race all 82 sample workouts').press('Enter')
  await expect(page.getByLabel('Race workout')).toBeFocused()
  await expect(dialog(page).locator('#race-instructions')).toContainText('82 workouts')
  await expect(dialog(page).locator('#race-instructions')).toContainText('2,922 t')
  await button(page,'24.35 km').press('Enter')
  const result=dialog(page).locator('h3')
  await expect(result).toBeFocused()
  await expect(result).toHaveAccessibleDescription(/Your guess · 24.35 km.*13.17 km to Lucerne.*cow passed the train.*Pilatus Kulm.*Lucerne · 15 km.*4,870 km.*82 workouts/)
  await expect(dialog(page).locator('dd')).toHaveText(['4,870 km','730.5 km','24.35 km'])
  await check(page)
  await page.addStyleTag({content:'.race,.race :is(h2,h3,button,p,small,span,strong,b,dt,dd,select){font-size:24px !important}'})
  expect(await dialog(page).evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  await button(page,'Next race').click()
  await expect(button(page,'26.25 m')).toBeVisible()
  await button(page,'Close race').click()
  expect(await saved(page)).toBeNull()
})

test('the demo train reaches the first station exactly and the race preserves the saved trip',async({page})=>{
  await page.addInitScript(k=>{
    const workouts=Array.from({length:600},(_,i)=>({at:i*86400000,legs:0,other:40000}))
    localStorage.setItem(k,JSON.stringify({vehicle:'freight',workouts,choices:{}}))
  },key)
  await page.goto(base)
  const before=await saved(page)
  await button(page,title).click()
  await button(page,'Race all 600 workouts').click()
  await expect(dialog(page).locator('h3')).toHaveText('Can it reach Lucerne?')
  await button(page,'15 km').click()
  await expect(dialog(page).locator('h3')).toHaveText('Freight train · 15 km')
  await expect(dialog(page).locator('h3')).toHaveAccessibleDescription(/Lucerne reached/)
  await expect(dialog(page).locator('.race-rails div')).toHaveAttribute('style',/width:\s*100%/)
  await button(page,'Close race').click()
  expect(await saved(page)).toBe(before)
})

test('linked rounds use only the rolling volume, and the copied link opens sample rounds even for a linked visitor',async({page})=>{
  const writes:string[]=[]
  const now=Date.now()
  const workouts=[{at:now-30000,legs:0,other:20000},{at:now-20000,legs:6500,other:8000},{at:now-10000,legs:3000,other:0}]
  await page.route('**/api/**',r=>{
    if(r.request().method()!=='GET')writes.push(r.request().url())
    return r.fulfill({json:{enabled:true,connected:true,view:'synthetic',count:3,vehicle:'handcar',workouts,choices:{}}})
  })
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    share:{value:async()=>{}},canShare:{value:()=>false},
    clipboard:{value:{writeText:(url:string)=>{document.body.dataset.copied=url}}},
  }))
  await page.goto(base+'/?from=private')
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  const original=await page.locator('.track strong').innerText()
  await button(page,title).click()
  await expect(dialog(page).locator('p')).toContainText('8 t')
  await button(page,'5 m').click()
  await expect(dialog(page)).toContainText('Freight train · 5 m')
  await expect(page.locator('.race-hill')).toHaveCount(0)
  await page.getByLabel('Race workout').selectOption({label:'Most rolling power · Hevy'})
  await expect(dialog(page).locator('p')).toContainText('20 t')
  await button(page,'12.5 m').click()
  await button(page,'Race all 3 workouts').click()
  await expect(dialog(page).locator('p')).toContainText('28 t')
  await button(page,'17.5 m').click()
  await expect(dialog(page)).toContainText('14.98 km to Lucerne')
  await expect(button(page,'Play for a score')).toHaveCount(0)
  await check(page)
  await button(page,'Copy challenge link').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied',sampleUrl)
  await button(page,'Close race').click()
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  await expect(page.locator('.track strong')).toHaveText(original)
  await page.goto(sampleUrl)
  await expect(dialog(page).locator('option')).toHaveText(['Sample workout · 42 t','Sample workout · 2.4 t'])
  await expect(button(page,'Race all 3 workouts')).toHaveCount(0)
  await expect(button(page,'26.25 m')).toBeVisible()
  await button(page,'Close race').click()
  await expect(page.locator('.journey h1')).toBeFocused()
  await expect(page).toHaveURL(base+'/')
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  expect(writes).toEqual([])
  expect(await saved(page)).toBeNull()
})

test('follow a shared race by keyboard to the first climb, inspect the cost and return to the saved demo',async({page})=>{
  await page.goto(base)
  await button(page,'Add demo workout').click()
  await page.getByLabel('Vehicle').selectOption('handcar')
  const previous=await saved(page)
  const distance=await page.locator('.track strong').innerText()
  await page.goto(sampleUrl)
  await expect(page.getByRole('group',{name:'How far will it roll?'})).toHaveAccessibleDescription(/400-tonne train.*42 t/)
  await button(page,'350 m').press('Enter')
  await expect(dialog(page).locator('h3')).toHaveAccessibleDescription(/Your guess · 350 m.*station Wi-Fi.*70 km.*2,667/)
  await page.keyboard.press('Tab')
  await expect(button(page,'Play for a score')).toBeFocused()
  await page.keyboard.press('Tab')
  const ride=page.getByRole('button',{name:/Ride to the first climb.*Demo/})
  await expect(ride).toBeFocused()
  await ride.press('Enter')
  await expect(dialog(page)).toHaveCount(0)
  const heading=page.locator('.journey h1')
  await expect(heading).toBeFocused()
  await expect(heading).toHaveText('Hauenstein')
  await expect(heading).toHaveAccessibleDescription(/48 t.*160 m.*5 km saved/)
  await expect(page.locator('.playbar b')).toHaveText('Replay · 1 / 82')
  await expect(button(page,'Wait')).toBeInViewport({ratio:1})
  await expect(button(page,'Take detour (+45 km)')).toBeInViewport({ratio:1})
  await page.keyboard.press('Tab')
  await expect(button(page,'Wait')).toBeFocused()
  await page.getByRole('button',{name:/Hauenstein.*160 m climb/}).press('Enter')
  await expect(page.getByLabel('Choose obstacle')).toBeFocused()
  await button(page,'Back to train').press('Enter')
  await expect(heading).toBeFocused()
  await button(page,'Wait').press('Enter')
  await button(page,'Next workout').press('Enter')
  await expect(page.locator('.track strong')).toContainText('70 km')
  await button(page,'End replay').press('Enter')
  await expect(heading).toBeFocused()
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  await expect(page.locator('.track strong')).toHaveText(distance)
  expect(await saved(page)).toBe(previous)
})

test('the climb from the shared race is temporary on a linked account',async({page})=>{
  const writes:string[]=[]
  await page.route('**/api/**',r=>{
    if(r.request().method()!=='GET')writes.push(r.request().url())
    return r.fulfill({json:{enabled:true,connected:true,view:'synthetic',count:1,vehicle:'tram',
      workouts:[{at:Date.now(),legs:0,other:42000}],choices:{}}})
  })
  await page.goto(base+'/#freight')
  await expect(page).toHaveURL(base+'/')
  await button(page,'26.25 m').click()
  await page.getByRole('button',{name:/Ride to the first climb.*Demo/}).click()
  await button(page,'Take detour (+45 km)').click()
  await expect(page.getByRole('progressbar',{name:'Hauenstein detour'})).toContainText('40 km left')
  await button(page,'End replay').click()
  await expect(page.getByLabel('Vehicle')).toHaveValue('tram')
  await expect(page.locator('.track strong')).toContainText('350 m')
  await button(page,title).click()
  await button(page,'26.25 m').click()
  await expect(page.locator('.race-hill')).toHaveCount(0)
  expect(writes).toEqual([])
  expect(await saved(page)).toBeNull()
})

test('an illustrated round can be skipped and shared manually from a blocked journey',async({page})=>{
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    share:{value:async()=>{}},canShare:{value:()=>{throw new Error('Unsupported')}},
    clipboard:{value:undefined},
  }))
  await page.goto(base)
  await button(page,'2D').click()
  await button(page,'Add demo workout').click()
  const before=await saved(page)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await button(page,title).click()
  await expect(dialog(page).locator('canvas')).toHaveCount(0)
  await expect(dialog(page).locator('svg[viewBox="120 0 960 380"]')).toBeVisible()
  await button(page,'350 m').click()
  await button(page,'Show result').press('Enter')
  await expect(dialog(page)).toContainText('Your guess · 350 m')
  await button(page,'Copy challenge link').click()
  await expect(dialog(page).getByRole('textbox')).toHaveValue(sampleUrl)
  await button(page,'Close race').click()
  await expect(button(page,'Wait')).toBeVisible()
  await expect(page.locator('.track strong')).toContainText('65 km')
  expect(await saved(page)).toBe(before)
})

test('native sharing sends only the sample, keeps a cancelled round and offers a manual fallback',async({page})=>{
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:true,connected:true,view:'synthetic',
    vehicle:'tram',count:1,workouts:[{at:Date.now(),legs:6500,other:8000}],choices:{}}}))
  await page.addInitScript(()=>{
    let count=0
    Object.defineProperties(navigator,{
      canShare:{value:(data:ShareData)=>!!data.url},
      share:{value:async(data:ShareData)=>{
        if(++count===1)throw new DOMException('Cancelled','AbortError')
        if(count===2){document.body.dataset.shared=JSON.stringify(data);return}
        throw new DOMException('Unavailable','NotAllowedError')
      }},
    })
  })
  await page.goto(base+'/?from=private')
  await button(page,title).click()
  await button(page,'5 m').click()
  const share=button(page,'Share challenge')
  await expect(share).toHaveAccessibleDescription(/only shares the 42 t sample/)
  await check(page)
  await share.press('Enter')
  await expect(share).toBeFocused()
  await expect(dialog(page).getByRole('textbox')).toHaveCount(0)
  await share.press('Enter')
  await expect(page.locator('body')).toHaveAttribute('data-shared',JSON.stringify({
    title:'Race the freight train · Narvik or Bust',text:'You lifted 42 tonnes. How far will a 400-tonne train roll?',url:sampleUrl,
  }))
  await share.press('Enter')
  await expect(share).toHaveCount(0)
  await expect(button(page,'Copy challenge link')).toBeVisible()
  await expect(dialog(page).getByRole('textbox')).toHaveValue(sampleUrl)
  await expect(dialog(page).getByRole('textbox')).toBeFocused()
  await expect(dialog(page)).toContainText('Freight train · 5 m')
})

test('the moving race finishes after graphics loss, leaving the original landscape usable',async({page,browserName})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(base)
  await button(page,title).click()
  const track=dialog(page).locator('.race-track')
  if(browserName==='chromium'){
    await expect(track).toHaveAttribute('data-mode','3d')
    await track.locator('canvas').evaluate((c:HTMLCanvasElement)=>c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
    await expect(track).toHaveAttribute('data-mode','illustrated')
  }
  await button(page,'26.25 m').click()
  await expect(dialog(page).locator('.race-counters')).toBeVisible()
  await expect(dialog(page).getByText('Spot on!')).toBeVisible({timeout:15000})
  await button(page,'Close race').click()
  await button(page,'Add demo workout').click()
  await expect(page.locator('h1')).toHaveText('Hauenstein')
})
