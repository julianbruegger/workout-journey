import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const open=(p:Page)=>button(p,'Preview the last 80 km')
const panel=(p:Page)=>p.getByRole('dialog',{name:'Final crossing preview'})
const saved=(p:Page)=>p.evaluate(()=>localStorage.getItem('narvik.demo.v1'))

test.beforeEach(async({page})=>{
  test.setTimeout(60000)
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
})

async function begin(page:Page){
  await page.goto(base)
  await button(page,'Add demo workout').click()
  await button(page,'Route').click()
  await expect(page.locator('.terrain[data-ready=true],.map-legend')).toBeVisible({timeout:15000})
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('0')
}

test('the last crossing compares four vehicles without spending fuel, changing a stop or saving',async({page,browserName})=>{
  await begin(page)
  const before=await saved(page)
  expect(before).toBeTruthy()
  await open(page).press('Enter')
  const dialog=panel(page)
  const range=dialog.getByRole('slider')
  await expect(range).toBeEnabled({timeout:15000})
  await expect(button(page,'Close preview')).toBeFocused()
  await expect(button(page,'Play crossing')).toBeVisible()
  await expect(range).toHaveValue('0')
  if(browserName==='chromium')await expect(dialog.locator('canvas')).toBeVisible()
  await range.press('ArrowRight')
  await expect(range).toHaveAttribute('aria-valuetext','1 of 80 km')
  await range.fill('36')
  const picker=dialog.getByLabel('Preview vehicle')
  await expect(picker).toHaveValue('rail-bike')
  for(const [vehicle,legs,rolling] of [['rail-bike','54','48'],['handcar','360','320'],['tram','10,800','9,600'],['freight','144,000','128,000']]){
    await picker.selectOption(vehicle)
    await expect(dialog.locator('dd')).toHaveText([legs+' t leg power',rolling+' t rolling power'])
    await expect(range).toHaveValue('36')
  }
  for(const [width,height] of [[320,568],[568,320],[375,812],[1366,768]]){
    await page.setViewportSize({width,height})
    const size=await dialog.evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    expect(size).toEqual([0,0])
    await expect(picker).toBeInViewport({ratio:.99})
  }
  await page.setViewportSize({width:568,height:320})
  const enlarged=await page.addStyleTag({content:`
    .pass-preview :is(dt,dd,strong,label,select,.eyebrow){font-size:24px!important}
  `})
  await expect(dialog.getByText('128,000 t rolling power')).toBeInViewport({ratio:.99})
  await expect(picker).toBeInViewport({ratio:.99})
  await expect(button(page,'Close preview')).toBeInViewport({ratio:.99})
  await enlarged.evaluate(n=>{n.parentNode?.removeChild(n)})
  const scan=await new AxeBuilder({page}).include('.pass-preview').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([])
  await range.press('End')
  await expect(button(page,'Replay crossing')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(open(page)).toBeFocused()
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('0')
  await expect(page.locator('.map-signal')).toContainText('48 t more leg power')
  expect(await saved(page)).toBe(before)
  await open(page).click()
  await expect(picker).toHaveValue('rail-bike')
  await expect(range).toHaveValue('0')
  await button(page,'Close preview').click()
  await expect(dialog).toHaveCount(0)
})

test('playback pauses for a motion preference change and can replay the finish',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await begin(page)
  await open(page).click()
  const range=panel(page).getByRole('slider')
  await expect(range).toBeEnabled({timeout:15000})
  await expect(range).not.toHaveValue('0',{timeout:8000})
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(button(page,'Play crossing')).toBeVisible()
  await range.fill('79')
  await button(page,'Play crossing').click()
  await expect(range).toHaveValue('80')
  await button(page,'Replay crossing').click()
  await expect(range).not.toHaveValue('80')
  await button(page,'Pause crossing').click()
  await expect(button(page,'Play crossing')).toBeVisible()
  await button(page,'Close preview').click()
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('0')
})

test('a lost preview context switches to the illustration at the same distance and leaves the map available',async({page,browserName})=>{
  await begin(page)
  await open(page).click()
  const preview=panel(page)
  const slider=preview.getByRole('slider')
  await slider.fill('45')
  if(browserName==='chromium')await expect(preview.locator('canvas')).toBeVisible()
  await preview.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(preview.locator('.pass-view>svg')).toBeVisible()
  await expect(slider).toHaveValue('45')
  await slider.press('End')
  await expect(preview.getByRole('img')).toHaveAccessibleName(/Narvik station/)
  await button(page,'Close preview').click()
  if(browserName==='chromium')await expect(page.locator('.terrain[data-ready=true]')).toBeVisible()
  await expect(page.getByLabel('Choose obstacle')).toHaveValue('0')
})

test('the atlas can preview the full approach with WebGL unavailable',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,...args:Parameters<typeof original>){
      return args[0]==='webgl2'?null:original.apply(this,args)
    } as typeof original
  })
  await begin(page)
  await expect(page.locator('.map-legend')).toBeVisible()
  await open(page).click()
  await expect(panel(page).locator('.pass-view>svg')).toBeVisible()
  await panel(page).getByRole('slider').fill('80')
  await expect(panel(page).getByRole('img')).toHaveAccessibleName(/Narvik station/)
  await page.keyboard.press('Escape')
  await expect(open(page)).toBeFocused()
})
