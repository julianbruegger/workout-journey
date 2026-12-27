import {expect,test,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3000').origin
const invite=base+'/freight'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const race=(page:Page)=>page.getByRole('dialog',{name:'Race the freight train'})
const heading=(page:Page)=>race(page).locator('h3')
const saved=(page:Page)=>page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))

test.use({viewport:{width:320,height:568},reducedMotion:'reduce'})
test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

async function layout(page:Page,short=true){
  const overflow=await race(page).evaluate(dialog=>{
    const errors=[]
    if(dialog.scrollWidth>dialog.clientWidth)errors.push('horizontal scroll')
    for(const control of dialog.querySelectorAll<HTMLElement>('h2,h3,button,.lens,.race-board dt,.race-board dd')){
      if(control.scrollWidth>control.clientWidth+1)errors.push(control.textContent||control.tagName)
    }
    const lens=dialog.querySelector('.lens')?.getBoundingClientRect()
    const scene=dialog.querySelector('.scene>svg')?.getBoundingClientRect()
    if(lens && scene && lens.top<scene.top+scene.height*.66)errors.push('Camera controls cover rider')
    return [errors,dialog.scrollHeight-dialog.clientHeight]
  })
  expect(overflow[0]).toEqual([])
  if(short)expect(overflow[1]).toBe(0)
}

async function audit(page:Page){
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(axe.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
}

async function finish(page:Page,first:string,second:string,third:string,short=true){
  const match=await race(page).locator('#challenge-round').count()
  for(const choice of [first,match?'Round 2 of 3':'Play for a score',second,'Last question',third,'Show my score']){
    await button(page,choice).press('Enter')
    await expect(heading(page)).toBeFocused()
    await layout(page,short)
  }
}

test('a keyboard player earns a ticket, shares the total and can ride from the score without changing the demo',async({page,browserName})=>{
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    share:{value:async(data:ShareData)=>{document.body.dataset.shared=JSON.stringify(data)}},
    canShare:{value:()=>true},
    clipboard:{value:{writeText:async(url:string)=>{document.body.dataset.link=url}}},
  }))
  await page.goto(base)
  await button(page,'Add demo workout').click()
  await page.getByLabel('Vehicle').selectOption('handcar')
  const before=await saved(page)
  await page.goto(invite+'?from=example')
  await button(page,'26.25 m').press('Enter')
  await button(page,'Play for a score').press('Enter')
  await expect(heading(page)).toHaveAccessibleDescription(/Round 2 of 3.*Hauenstein.*5 km.*45 km/)
  if(browserName==='chromium')await expect(race(page).locator('.scene')).toHaveAttribute('data-mode','on')
  await audit(page)
  await page.keyboard.press('Tab')
  await expect(button(page,'5 km')).toBeFocused()
  await button(page,'40 km').press('Enter')
  await expect(heading(page)).toContainText('Spot on! · 40 km')
  await expect(heading(page)).toHaveAccessibleDescription(/km 65/)
  await button(page,'Last question').press('Enter')
  await expect(heading(page)).toHaveAccessibleDescription(/Round 3 of 3.*Back at km 65/)
  await button(page,'km 70').press('Enter')
  await expect(heading(page)).toHaveAccessibleDescription(/160 m climb/)
  await button(page,'Show my score').press('Enter')
  await expect(heading(page)).toHaveAccessibleName('Stationmaster 3/3')
  await expect(heading(page)).toHaveAccessibleDescription(/Correct Freight.*Correct Detour.*Correct Leg day/)
  await layout(page)
  await audit(page)
  await button(page,'Share score challenge').press('Enter')
  await expect(page.locator('body')).toHaveAttribute('data-shared',JSON.stringify({
    title:'Race the freight train · Narvik or Bust',text:'I scored 3/3 on the Alpine railway. Can you match it?',url:invite+'#score=3',
  }))
  await button(page,'Copy link').press('Enter')
  await expect(page.locator('body')).toHaveAttribute('data-link',invite+'#score=3')
  await page.getByRole('button',{name:/Ride to the first climb/}).press('Enter')
  await expect(page.locator('h1')).toHaveText('Hauenstein')
  await button(page,'End replay').press('Enter')
  await expect(page.getByLabel('Vehicle')).toHaveValue('handcar')
  expect(await saved(page)).toBe(before)
})

test('a friend can tie zero, replay, win and send only the new result',async({page})=>{
  const writes:string[]=[]
  await page.route('**/api/**',r=>{
    if(r.request().method()!=='GET')writes.push(r.request().url())
    return r.fulfill({json:{enabled:true,connected:true,view:'synthetic',vehicle:'tram',count:1,
      workouts:[{at:Date.now(),other:42000,legs:0}],choices:{}}})
  })
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    share:{value:undefined},clipboard:{value:undefined},
  }))
  await page.goto(invite+'?discard=true#score=0')
  await expect(page).toHaveURL(base+'/')
  await expect(heading(page)).toHaveAccessibleDescription(/Round 1 of 3.*Friend · 0\/3.*42 t/)
  await expect(race(page).getByRole('combobox')).toHaveCount(0)
  await finish(page,'350 m','45 km','km 65')
  await expect(heading(page)).toHaveAccessibleName('It’s a tie! 0/3')
  await expect(race(page).locator('#ticket-stamps li[data-hit=false]')).toHaveCount(3)
  await button(page,'Play again').press('Enter')
  await expect(heading(page)).toBeFocused()
  await finish(page,'26.25 m','5 km','km 70')
  await expect(heading(page)).toHaveAccessibleName('You win! 2/3')
  await button(page,'Copy score link').press('Enter')
  await expect(race(page).getByRole('textbox')).toHaveValue(invite+'#score=2')
  await expect(race(page).getByRole('textbox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Vehicle')).toHaveValue('tram')
  await button(page,'Race the freight train').click()
  await button(page,'26.25 m').click()
  await expect(button(page,'Play for a score')).toHaveCount(0)
  await button(page,'Copy challenge link').click()
  await expect(race(page).getByRole('textbox')).toHaveValue(invite)
  expect(await saved(page)).toBeNull()
  expect(writes).toEqual([])
})

test('an illustrated race can lose by one point and a malformed score opens a normal invitation',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value:function(kind:string,...args:unknown[]){
      return kind==='webgl2'?null:Reflect.apply(original,this,[kind,...args])
    }})
  })
  await page.goto(invite+'#score=3')
  await expect(heading(page)).toHaveAccessibleDescription(/match your friend/)
  await finish(page,'350 m','40 km','km 70')
  await expect(heading(page)).toHaveAccessibleName('Your friend wins! 2/3')
  await expect(race(page).locator('.scene>svg')).toBeVisible()
  await expect(heading(page)).toHaveAccessibleDescription(/Friend · 3\/3.*Missed Freight.*Correct Detour/)
  await page.goto(invite+'#score=3&more')
  await expect(page.getByLabel('Race workout')).toBeVisible()
  await expect(race(page).locator('#challenge-round')).toHaveCount(0)
  await expect(page).toHaveURL(base+'/')
  await page.reload()
  await expect(race(page)).toHaveCount(0)
})

test('the full ticket and answers fit horizontally with larger text',async({page})=>{
  const enlarge=()=>page.addStyleTag({content:'.race,.race :is(h2,h3,button,p,small,span,b,dt,li,dd,select){font-size:24px !important}'})
  await page.goto(invite)
  await enlarge()
  await page.getByLabel('Race workout').selectOption({label:'Sample workout · 2.4 t'})
  await expect(page.locator('.race-source span')).toHaveText('Sample workout · 2.4 t')
  await expect(page.locator('.race-source span')).toBeVisible()
  await layout(page,false)
  await page.goto(invite+'#score=3')
  await enlarge()
  await layout(page,false)
  await finish(page,'350 m','45 km','km 70',false)
  await expect(heading(page)).toHaveAccessibleName('Your friend wins! 1/3')
  await button(page,'Play again').click()
  await expect(heading(page)).toHaveText('How far will it roll?')
})
