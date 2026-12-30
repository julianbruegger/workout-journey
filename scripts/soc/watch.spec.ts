import {expect,test} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.use({reducedMotion:'reduce'})
for(const [width,height] of [[390,844],[1440,900]]) {
  test('Mail Gateway investigation and retry at '+width,async({page},info)=>{
    test.setTimeout(60000)
    await page.setViewportSize({width,height})
    const errors:string[]=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',m=>{if(m.type()==='error') errors.push(m.location().url+' '+m.text())})
    const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'})
    const capture=async(label:string)=>{
      await page.evaluate(()=>document.fonts.ready)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
      await page.screenshot({path:info.outputPath(label+'-'+width+'.png'),fullPage:true})
    }
    await page.goto('/soc')
    await page.getByRole('link',{name:'Night watch'}).press('Enter')
    await expect(page.getByRole('heading',{name:/Night watch/})).toBeVisible()
    await expect(page.locator('.watch-bars')).toContainText('200 credits')
    await capture('handover')
    await button('Log demo workout').click()
    await expect(page.getByRole('status')).toContainText('+140 credits')
    await button(/The midnight payslip/).press('Enter')
    await expect(page.getByRole('radio')).toHaveCount(4)
    await expect(page.locator('.watch-monitor strong')).toHaveText(['30','30','30','30'])
    await expect(button('Apply response')).toBeDisabled()
    await expect(page.getByText(/zero clicks/)).toBeVisible()
    await expect(page.getByText(/MITRE ATT/)).toHaveCount(0)
    await capture('evidence')
    const widths=await page.locator('.watch-monitor label span').evaluateAll(nodes=>nodes.map(n=>n.clientWidth))
    expect(Math.min(...widths)).toBeGreaterThan(180)
    const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect.soft(scan.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary])).toEqual([])
    await page.getByRole('radio',{name:/Trust the familiar/}).press('Space')
    await expect(button('Apply response')).toBeInViewport({ratio:1})
    await expect(page.getByRole('radio',{checked:true})).toBeInViewport({ratio:1})
    await button('Apply response').press('Enter')
    await expect(page.getByText(/Copied artwork/)).toBeVisible()
    await expect(page.locator('.watch-points')).toHaveCount(0)
    await expect(page.getByText(/MITRE ATT/)).toHaveCount(0)
    await expect(page.locator('.watch-bars')).toContainText('332.5 credits')
    await button('Try again').click()
    await page.getByRole('radio',{name:/Quarantine all copies/}).check()
    await button('Apply response').click()
    await expect(page.getByRole('heading',{name:'Incident resolved'})).toBeVisible()
    await expect(page.getByText(/Compare sender domains/)).toBeVisible()
    await expect(page.locator('.watch-bars')).toContainText('302.5 credits')
    await expect(page.locator('.watch-bars')).toContainText('Health 85')
    await expect(page.locator('.watch-reference')).toContainText('T1566.002 · Spearphishing Link')
    await capture('result')
    await button('Return to desk').click()
    await expect(page.getByRole('heading',{name:'All clear'})).toBeVisible()
    await button('Station cases').click()
    await expect(button(/8 repair credits/)).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('the desk rotates through four reports and returns with new evidence',async({page})=>{
  await page.goto('/soc#watch')
  const press=async(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await press('Log demo workout')
  await page.getByRole('button',{name:/The midnight payslip/}).click()
  const asides:string[]=[]
  for(const [name,choice] of [
    ['The midnight payslip',/Quarantine all copies and warn/],
    ['A detour for receipts',/Preserve the rule details/],
    ['Parcel at platform six',/Quarantine all copies and check/],
    ['Double timetable',/Close with the dispatch records/],
  ] as const) {
    await expect(page.getByRole('heading',{name})).toBeVisible()
    await page.getByRole('radio',{name:choice}).check()
    await press('Apply response')
    await expect(page.getByRole('heading',{name:'Incident resolved'})).toBeVisible()
    await press('Return to desk')
    asides.push(await page.getByRole('status').innerText())
    await press('Next report')
  }
  expect(asides.filter(line=>line.includes('Cache wants his share.'))).toHaveLength(1)
  await expect(page.getByText(/One driver confirms/)).toBeVisible()
  await page.getByRole('radio',{name:/Remove all copies/}).check()
  await press('Apply response')
  await expect(page.getByText(/Expect a low incident in Identity Vault in 3 to 6 days/)).toBeVisible()
  await expect(page.locator('.watch-bars')).toContainText('70 credits')
  await expect(page.locator('.watch-points')).toContainText('+2 rank points')
  await press('Return to desk')
  await expect(page.getByRole('status')).toContainText(/1 follow-up in Identity Vault in [3-6] days/)
  await expect(page.getByRole('heading',{name:'No open reports'})).toBeVisible()
  await page.reload()
  await expect(page.getByRole('status')).not.toContainText('All clear')
  await expect(page.getByRole('status')).toContainText(/1 follow-up in Identity Vault in [3-6] days/)
})

test('a selected response remains marked after focus moves in forced colors',async({page})=>{
  await page.emulateMedia({forcedColors:'active'})
  await page.goto('/soc#watch')
  await page.locator('.watch-slip').click()
  await page.getByRole('radio').nth(1).press('Space')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button',{name:'Apply response'})).toBeFocused()
  const marks=await page.locator('.watch-monitor label b').evaluateAll(nodes=>
    nodes.map(el=>getComputedStyle(el,'::after').content.includes('✓')))
  expect(marks).toEqual([false,true,false,false])
})

test('touch selection leaves the choice and confirmation in view',async({browser,baseURL})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,baseURL})
  try {
    const page=await context.newPage()
    await page.goto('/soc#watch')
    await page.locator('.watch-slip').tap()
    await expect(page.getByRole('radio')).toHaveCount(4)
    for(const choice of await page.getByRole('radio').all()) {
      await choice.tap()
      await expect(choice).toBeChecked()
      await expect(choice).toBeInViewport({ratio:1})
      await expect(page.getByRole('button',{name:'Apply response'})).toBeInViewport({ratio:1})
    }
  } finally {await context.close()}
})

for(const workout of [false,true]) {
  test('a long debrief opens at the price and verdict on a short phone, workout '+workout,async({browser,baseURL})=>{
    const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,baseURL})
    try {
      const page=await context.newPage()
      await page.goto('/soc#watch')
      if(workout) await page.getByRole('button',{name:'Log demo workout'}).tap()
      await page.locator('.watch-slip').tap()
      await page.getByRole('radio',{name:/Hold the sender/}).tap()
      await page.getByRole('button',{name:'Apply response'}).tap()
      const cost=page.locator('.watch-result .watch-meta')
      await expect(cost).toContainText('−30 credits')
      await expect(cost).toBeInViewport({ratio:1})
      await expect(page.getByRole('heading',{name:'Contained for now'})).toBeInViewport({ratio:1})
      await expect(page.locator('.watch-screen')).toBeFocused()
      await expect(page.getByText(/Expect a low incident/)).toBeInViewport({ratio:1})
    } finally {await context.close()}
  })
}
