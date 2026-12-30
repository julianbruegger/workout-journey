import {expect,test,type Page} from '@playwright/test'

const base=process.env.JOURNEY_URL||'http://127.0.0.1:3000'

test.use({
  viewport:{width:320,height:568},reducedMotion:'reduce',
  launchOptions:async({browserName},use)=>{
    await use(browserName==='chromium'?{
      executablePath:process.env.SOC_CHROMIUM,
      args:['--blink-settings=minimumFontSize=24'],
    }:{})
  },
})

async function checkLayout(page:Page){
  const issues=await page.evaluate(()=>{
    const issues:string[]=[]
    if(document.documentElement.scrollWidth>innerWidth)issues.push('Horizontal scroll')
    for(const el of document.querySelectorAll<HTMLElement>('.mast button,.scene .lens,.playbar button,.journey button,.vehicle select,.track strong')){
      const rect=el.getBoundingClientRect()
      if(rect.left<0||rect.right>innerWidth||el.scrollWidth>el.clientWidth+1){
        issues.push(el.innerText||el.getAttribute('aria-label')||el.className)
      }
    }
    const distance=document.querySelector('.track strong')!.getBoundingClientRect()
    const progress=document.querySelector('.routebar')!.getBoundingClientRect()
    if(distance.top<progress.top||distance.bottom>progress.bottom)issues.push('Distance outside progress bar')
    for(const label of document.querySelectorAll('.routebar>span')){
      const range=new Range()
      range.selectNodeContents(label)
      for(const r of range.getClientRects()){
        if(r.left<distance.right&&r.right>distance.left&&r.top<distance.bottom&&r.bottom>distance.top){
          issues.push('Distance overlaps '+label.textContent)
        }
      }
    }
    const caret=document.querySelector('.vehicle .caret')!.getBoundingClientRect()
    const vehicle=document.querySelector('.vehicle select')!.getBoundingClientRect()
    if(caret.top<vehicle.top||caret.bottom>vehicle.bottom||caret.right>vehicle.right)issues.push('Detached vehicle arrow')
    return issues
  })
  expect(issues).toEqual([])
}

test('large map labels stay inside the terrain and leave the active signal reachable',async({page,browserName})=>{
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(base)
  if(browserName!=='chromium')await page.addStyleTag({content:`
    .route-map :is(button,small,select,span){font-size:24px!important}
  `})
  await page.getByRole('button',{name:'Add demo workout'}).click()
  await page.getByRole('button',{name:'Route',exact:true}).click()
  await page.evaluate(()=>document.fonts.ready)
  await expect(page.locator('.terrain[data-ready=true],.map-legend')).toBeVisible({timeout:15000})
  const terrain=page.locator('.terrain')
  if(await terrain.count()){
    await expect(terrain.locator('.map-obstacle.selected span')).toHaveText('160 m')
    await expect(terrain.locator('.map-obstacle.selected span')).toHaveCSS('font-size','24px')
    const problems=await terrain.evaluate(map=>{
      const bounds=map.getBoundingClientRect()
      const pins=[...map.querySelectorAll('.map-obstacle,.terrain-pin,.lens,.map-here,.map-north')]
      const labels=[...map.querySelectorAll('.map-obstacle span,.terrain-pin span')]
      return labels.flatMap(label=>{
        const a=label.getBoundingClientRect()
        if(a.left<bounds.left||a.right>bounds.right||a.top<bounds.top||a.bottom>bounds.bottom)
          return ['clipped '+label.textContent]
        return [...pins,...labels].filter(other=>{
          const b=other.getBoundingClientRect()
          return other!==label&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
        }).map(other=>label.textContent+' overlaps '+other.className)
      })
    })
    expect(problems).toEqual([])
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
  await page.locator('.map-signal').press('Enter')
  await expect(page.getByLabel('Choose obstacle')).toBeFocused()
  await expect(page.locator('.stop-note')).toContainText('48 t more leg power')
})

test('enlarged text keeps both Hauenstein paths, vehicle controls and replay within reach',async({page,browserName})=>{
  test.setTimeout(60000)
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(base)
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('Add demo workout').waitFor()
  if(browserName!=='chromium'){
    // Emulate enlarged labels on engines without Blink's minimum-font switch.
    await page.addStyleTag({content:`
      .mast,.mast button,.tools span,.routebar,.routebar .track strong,.lens button,.playbar button,
      .journey .row,.journey .row strong,.vehicle select,.actions button,
      .route-comparison :is(button,b,span,select,dt,dd,p){font-size:24px!important}
      @media(min-height:631px){.routebar>span{font-size:24px!important}}
    `})
  }
  await page.evaluate(()=>document.fonts.ready)
  await expect(button('Stats')).toHaveCSS('font-size','24px')
  await checkLayout(page)
  await button('Add demo workout').click()
  await checkLayout(page)
  await button('Wait').click()
  await button('Add leg workout').click()
  await expect(page.locator('.track strong')).toContainText('70 km')
  await button('Compare routes').click()
  const tracks=page.getByRole('dialog',{name:'The other track'})
  await expect(tracks.locator('.scene')).not.toHaveAttribute('data-mode','loading')
  expect(await tracks.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  const lens=tracks.locator('.scene[data-mode=on] .lens')
  if(await lens.count()){
    const ride=lens.getByRole('button',{name:'Ride',exact:true})
    expect(await ride.evaluate(el=>el.scrollHeight<=44 && el.scrollWidth<=el.clientWidth+1)).toBe(true)
  }
  await tracks.getByRole('button',{name:/Your route/}).press('Enter')
  await page.keyboard.press('Escape')
  await expect(button('Compare routes')).toBeFocused()
  await page.getByRole('combobox').selectOption('freight')
  await expect(page.locator('.track strong')).toContainText('26.25 m')
  await checkLayout(page)
  await page.setViewportSize({width:420,height:810})
  await checkLayout(page)
  await page.setViewportSize({width:390,height:844})
  await button('Try a full trip').click()
  await button('Wait').waitFor()
  await checkLayout(page)
  await button('Take detour (+45 km)').click()
  await button('End replay').click()
  await expect(page.locator('.track strong')).toContainText('26.25 m')
})

test('station names fit at a 24 px minimum on a short phone',async({page,browserName})=>{
  const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
  const board=(page:Page)=>page.getByRole('region',{name:'Your timetable'})
  await page.clock.install({time:new Date(Date.UTC(2026,5,10,12))})
  await page.clock.pauseAt(new Date(Date.UTC(2026,5,10,12,1)))
  await page.route('**/api/account',r=>r.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(base)
  await button(page,'Try a full trip').click()
  await button(page,'Next decision').click()
  await button(page,'Wait').click()
  await button(page,'Next decision').click()
  await button(page,'Your timetable').click()
  await button(page,'Show all 17 stations').click()
  if(browserName!=='chromium')await page.addStyleTag({content:'.timetable,.timetable *{font-size:24px!important}'})
  await page.evaluate(()=>document.fonts.ready)
  await expect(board(page).getByRole('rowheader')).toHaveCount(17)
  await expect(board(page).locator('tbody td span').first()).toBeVisible()
  const clipped=await board(page).evaluate(el=>[...el.querySelectorAll<HTMLElement>('button,summary,tbody th,td')].filter(e=>
    e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth||
    (e.tagName==='TH' && e.clientHeight>1.8*parseFloat(getComputedStyle(e).fontSize))
  ).map(e=>e.innerText))
  expect(clipped).toEqual([])
})
