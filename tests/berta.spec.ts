import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3000').origin
const link=base+'/berta'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const lunch=(page:Page)=>page.getByRole('dialog',{name:'Beat Berta'})
const heading=(page:Page)=>lunch(page).locator('h3')
const picker=(page:Page)=>page.getByLabel('Race workout')
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))
test.use({viewport:{width:320,height:568},reducedMotion:'reduce'})
test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
})

async function audit(page:Page){
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(result.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
}

async function fits(page:Page,short=true){
  const size=await lunch(page).evaluate(d=>{
    const badlySized=[...d.querySelectorAll<HTMLElement>('h2,h3,button,strong,small')].filter(n=>n.scrollWidth>n.clientWidth+1)
    return [d.scrollWidth-d.clientWidth,badlySized.map(n=>n.textContent),d.scrollHeight-d.clientHeight]
  })
  expect(size.slice(0,2)).toEqual([0,[]])
  if(short)expect(size[2]).toBe(0)
}

test('the cow, freight train and dead heat have distinct results, keyboard navigation and a common finish',async({page,browserName})=>{
  await page.goto(base)
  await button(page,'Race the freight train').press('Enter')
  await button(page,'Beat Berta').press('Enter')
  await expect(heading(page)).toBeFocused()
  await expect(heading(page)).toHaveAccessibleDescription(/First to 5 m wins.*42 t/)
  if(browserName==='chromium')await expect(lunch(page).locator('.race-track')).toHaveAttribute('data-mode','3d')
  await fits(page)
  await audit(page)
  for(const [guess,title,train,cow] of [
    ['Train','Train wins by 4.048 m','5 m','95.24 cm'],
    ['Berta','Berta wins by 3.5 m','1.5 m','5 m'],
    ['Tie','Dead heat!','5 m','5 m'],
  ]){
    await button(page,guess).press('Enter')
    await expect(heading(page)).toHaveText(title)
    await expect(heading(page)).toBeFocused()
    await expect(heading(page)).toHaveAccessibleDescription(/Correct guess!/)
    await expect(lunch(page).locator('#lunch-finish b')).toHaveText([train,cow])
    await expect(button(page,'Show result')).toHaveCount(0)
    await fits(page)
    if(guess==='Berta')await audit(page)
    await button(page,'Next workout').press('Enter')
    await expect(picker(page)).toBeFocused()
  }
  await button(page,'Back to freight race').press('Enter')
  await expect(page.getByText('How far will it roll?')).toBeFocused()
  await expect(button(page,'26.25 m')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button(page,'Race the freight train')).toBeFocused()
  expect(await saved(page)).toBeNull()
})

test('a private result uses the real selection, keeps a workout record and sends only a sample invitation',async({page})=>{
  const writes:string[]=[]
  const volumes=[2400,8000,8000.01,0]
  const workouts=volumes.map((other,i)=>({at:Date.now()-10000+i,other,legs:48000}))
  await page.unroute('**/api/account')
  await page.route('**/api/**',r=>{
    if(r.request().method()!=='GET')writes.push(r.request().method())
    return r.fulfill({json:{connected:true,enabled:true,view:'synthetic',vehicle:'handcar',workouts,count:4,choices:{}}})
  })
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    share:{value:async(data:ShareData)=>{document.body.dataset.invite=JSON.stringify(data)}},
    canShare:{value:()=>true},clipboard:{value:{writeText:async(url:string)=>{document.body.dataset.url=url}}},
  }))
  await page.goto(base+'/?source=private')
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  await button(page,'Race the freight train').click()
  await button(page,'Beat Berta').click()
  await expect(picker(page).locator('option:checked')).toHaveText('Latest rolling workout · Hevy')
  await button(page,'Tie').click()
  await expect(heading(page)).toHaveText('Train wins by 6.25 µm')
  await expect(heading(page)).toHaveAccessibleDescription(/You called a tie.*≈5 m.*Hevy.*1 win · 1 tie · 1 loss/)
  await fits(page,false)
  await button(page,'Next workout').click()
  await expect(picker(page).locator('option:checked')).toHaveText('Previous rolling workout · Hevy')
  await button(page,'Tie').click()
  await expect(heading(page)).toHaveText('Dead heat!')
  await button(page,'Share Berta challenge').click()
  await button(page,'Copy link').click()
  await expect(page.locator('body')).toHaveAttribute('data-invite',JSON.stringify({
    title:'Beat Berta · Narvik or Bust',text:'A 400-tonne train against a hungry cow. Who gets lunch first?',url:link,
  }))
  await expect(page.locator('body')).toHaveAttribute('data-url',link)
  await picker(page).selectOption({label:'Sample workout · 8 t'})
  await button(page,'Tie').click()
  await expect(lunch(page).locator('#lunch-record')).not.toContainText('Hevy')
  await button(page,'Close race').click()
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  await page.goto(link)
  await expect(page).toHaveURL(base+'/')
  await expect(heading(page)).toBeFocused()
  await expect(lunch(page).locator('option')).toHaveText(['Sample workout · 42 t','Sample workout · 2.4 t','Sample workout · 8 t'])
  await button(page,'Train').click()
  await expect(lunch(page).locator('#lunch-record')).not.toContainText('Hevy')
  await button(page,'Close race').click()
  await expect(page.locator('.journey h1')).toBeFocused()
  expect(writes).toEqual([])
  expect(await saved(page)).toBeNull()
})

test('new and legacy cow links pick the same sample, discard score hints and return to Journey',async({page})=>{
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    share:{value:undefined},clipboard:{value:{writeText:async(url:string)=>{document.body.dataset.url=url}}},
  }))
  const opened:string[]=[]
  const thumbnails:string[]=[]
  page.on('request',req=>{
    const {pathname}=new URL(req.url())
    if(req.isNavigationRequest())opened.push(pathname)
    if(pathname.endsWith('-preview.jpg'))thumbnails.push(pathname)
  })
  for(const path of ['/freight#berta','/berta?from=test#score=3','/berta']){
    await page.goto(base+path)
    await expect(heading(page)).toBeFocused()
    await expect(page).toHaveURL(base+'/')
    await expect(lunch(page).locator('#race-instructions')).toContainText('42 t')
    await expect(lunch(page).locator('option')).toHaveCount(3)
    await expect(lunch(page).locator('#challenge-round')).toHaveCount(0)
    await button(page,'Berta').click()
    await button(page,'Copy Berta link').click()
    await expect(page.locator('body')).toHaveAttribute('data-url',link)
    await button(page,'Close race').click()
    await expect(page.locator('.journey h1')).toBeFocused()
  }
  await page.reload()
  await expect(page.locator('.journey h1')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(opened).toEqual(['/freight','/berta','/berta','/'])
  expect(thumbnails).toEqual([])
  expect(await saved(page)).toBeNull()
})

test('public invitations show the correct question and picture without scripts or account access',async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:568}})
  const calls:string[]=[]
  page.on('request',r=>{
    const url=new URL(r.url())
    if(url.origin!==base || url.pathname.startsWith('/api/'))calls.push(url.pathname)
  })
  try{
    for(const [slug,title] of [['berta','Beat Berta'],['freight','Race the freight train']]){
      await page.goto(base+'/'+slug+'/?from=sample')
      await expect(page).toHaveURL(base+'/'+slug)
      const intro=page.locator('.race-intro')
      await expect(intro.locator('h1')).toContainText(title)
      await expect(intro.locator('p').first()).toHaveText((await page.locator('meta[property="og:description"]').getAttribute('content'))!)
      await expect(intro.locator('p').last()).toBeVisible()
      const image=intro.locator('img')
      await expect(image).toHaveAttribute('src','/'+slug+'-preview.jpg')
      // Load has completed. Read dimensions synchronously, since script-free
      // pages in Firefox may never run asynchronous property checks.
      const picture=await image.evaluate((node:HTMLImageElement)=>{
        const {top,right,bottom,left}=node.getBoundingClientRect()
        return [node.naturalWidth,node.naturalHeight,top>=0&&right<=innerWidth&&bottom<=innerHeight&&left>=0]
      })
      expect(picture).toEqual([1200,630,true])
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
    }
    expect(calls).toEqual([])
    expect(await page.context().cookies()).toEqual([])
  }finally{await page.context().close()}
})

test('a landscape phone keeps the illustrated finish and the controls side by side',async({page})=>{
  await page.setViewportSize({width:667,height:375})
  await page.goto(base)
  await button(page,'2D').click()
  await button(page,'Race the freight train').click()
  await expect(button(page,'Beat Berta')).toBeInViewport()
  await button(page,'Beat Berta').click()
  await fits(page)
  const track=lunch(page).locator('.race-track')
  await expect(track).toBeInViewport({ratio:1})
  await expect(button(page,'Train')).toBeInViewport({ratio:1})
  await button(page,'Train').click()
  await fits(page)
  await expect(lunch(page).locator('#lunch-finish')).toBeInViewport({ratio:1})
  await expect(track).toBeInViewport({ratio:1})
  const picture=await track.boundingBox()
  const body=await lunch(page).locator('.race-body').boundingBox()
  expect(picture!.x+picture!.width).toBeLessThanOrEqual(body!.x+1)
  expect(picture!.width/picture!.height).toBeGreaterThan(1.52)
  await page.setViewportSize({width:812,height:375})
  await fits(page)
  await page.addStyleTag({content:'.race,.race :is(h2,h3,button,p,small,span,strong,b,select,div){font-size:24px !important}'})
  await fits(page,false)
  await button(page,'Rematch').click()
  await expect(heading(page)).toHaveText('Who gets lunch first?')
})

test('the five-metre dash finishes after graphics loss and returns to a usable landscape',async({page,browserName})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(link)
  const track=lunch(page).locator('.race-track')
  if(browserName==='chromium')await expect(track).toHaveAttribute('data-mode','3d')
  await picker(page).selectOption({label:'Sample workout · 2.4 t'})
  await button(page,'Berta').press('Enter')
  await expect(lunch(page).locator('.race-counters')).toBeVisible()
  if(browserName==='chromium'){
    await track.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>
      canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
    await expect(track).toHaveAttribute('data-mode','illustrated')
    await expect(track.locator('svg')).toBeVisible()
  }
  await expect(heading(page)).toHaveText('Berta wins by 3.5 m',{timeout:15000})
  await expect(lunch(page).locator('#lunch-finish b')).toHaveText(['1.5 m','5 m'])
  await button(page,'Close race').click()
  await button(page,'Add demo workout').click()
  await expect(page.locator('.journey h1')).toHaveText('Hauenstein')
})

test('the illustrated cow can be skipped, replayed, enlarged and shared manually without changing the demo',async({page})=>{
  await page.addInitScript(()=>Object.defineProperties(navigator,{share:{value:undefined},clipboard:{value:undefined}}))
  await page.goto(base)
  await button(page,'2D').click()
  await button(page,'Add demo workout').click()
  await expect(button(page,'Wait')).toBeVisible()
  const before=await saved(page)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await button(page,'Race the freight train').click()
  await button(page,'Beat Berta').click()
  await expect(lunch(page).locator('.race-track>svg')).toBeVisible()
  await expect(lunch(page).locator('canvas')).toHaveCount(0)
  await button(page,'Berta').click()
  await button(page,'Show result').press('Enter')
  await expect(heading(page)).toHaveText('Train wins by 4.048 m')
  await expect(lunch(page).locator('#lunch-record')).toContainText('1 win · 0 ties · 0 losses')
  await button(page,'Rematch').click()
  await button(page,'Train').press('Enter')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(lunch(page).locator('#lunch-fuel')).toContainText('Correct guess!')
  await button(page,'Copy Berta link').click()
  await expect(lunch(page).getByRole('textbox')).toHaveValue(link)
  await page.addStyleTag({content:'.race,.race :is(h2,h3,button,p,small,span,strong,b,select,div){font-size:24px !important}'})
  await fits(page,false)
  await button(page,'Close race').click()
  await expect(button(page,'Wait')).toBeVisible()
  expect(await saved(page)).toBe(before)
})
