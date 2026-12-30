import {test,expect} from '@playwright/test'
import {fresh} from '../../src/soc/watch/save.ts'
import {advance} from '../../src/soc/watch/engine.ts'
import {rooms} from '../../src/soc/watch/rules.ts'
import {radio} from '../../src/soc/watch/radio.ts'
import {palette} from '../../src/soc/watch/sprites.ts'
import AxeBuilder from '@axe-core/playwright'

test.use({timezoneId:'UTC',reducedMotion:'reduce'})
for(const [width,height] of [[390,844],[1440,900]]) {
  test('watch returns, lift, leave, workout and major at '+width,async({page},info)=>{
    test.setTimeout(90000)
    const errors:string[]=[]
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    page.on('pageerror',err=>errors.push(err.message))
    const start=Date.parse('2026-03-01T10:00:00Z')
    const now=(day:number)=>page.clock.setFixedTime(start+day*86400000)
    const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'})
    const bars=page.locator('.watch-bars')
    const desk=page.locator('.bp-room')
    const status=page.getByRole('status')
    async function capture(name:string,state:string) {
      await expect(desk).toHaveAttribute('data-state',state)
      await page.evaluate(()=>document.fonts.ready)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
      const undersized=await page.locator('.watch :is(button,a,summary,label):visible').evaluateAll(nodes=>
        nodes.filter(n=>n.clientWidth<44||n.getBoundingClientRect().height<44).map(n=>n.outerHTML.slice(0,90)))
      expect.soft(undersized).toEqual([])
      // Compare every rendered pixel, including the weather and train, with
      // the approved opaque atlas inks. Avoid sampling after CSS upscaling.
      const unexpected=await desk.locator('canvas').evaluate((el:HTMLCanvasElement,colours)=>{
        const data=el.getContext('2d')!.getImageData(0,0,el.width,el.height).data
        const samples=new Set<number>()
        for(let n=0;n<data.length;n+=4) samples.add(data[n+3]!==255?-1:(data[n]<<16)+(data[n+1]<<8)+data[n+2])
        if(samples.size<10) return ['empty room']
        return [...samples].filter(c=>!colours.includes(c)).map(c=>c.toString(16))
      },Object.values(palette).map(c=>parseInt(c.slice(1),16)))
      expect(unexpected).toEqual([])
      await page.screenshot({path:info.outputPath(name+'-'+width+'.png'),fullPage:true})
    }
    await page.setViewportSize({width,height})
    await now(0)
    await page.goto('/soc#watch')
    await expect(bars).toContainText('Health 80')
    await capture('new','warm')
    const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect.soft(scan.violations.map(v=>[v.id,v.nodes[0].failureSummary])).toEqual([])
    for(const target of rooms.slice(1)) {
      await button(target).press('Enter')
      await expect(button(target)).toHaveAttribute('aria-current','location')
      await expect(page.locator('.watch-map p')).toContainText(target+' →')
      await expect(page.locator('.watch-map p')).toBeInViewport({ratio:1})
      await expect(button(target)).toBeInViewport({ratio:1})
    }
    await page.locator('.watch-building button').filter({hasText:'Mail Gateway'}).click()
    await expect(page.getByRole('radio')).toHaveCount(4)
    await button('Desk').click()
    await button('Pet Cache').click()
    await expect(status).toContainText('mouse incidents')
    await button('Pet Cache').click()
    for(const day of [1,3,30]) {
      await now(day)
      await page.reload()
      await expect(status).toContainText(day===1?'1 day later':(day===3?'2':'27')+' days later')
      await expect(page.locator('.watch-slip')).toHaveCount(day===1?1:day===3?2:5)
      await capture('return-'+day,day===30?'dim':'busy')
    }
    await expect(bars).toContainText('Health 20')
    await expect(status).not.toContainText('5 affordable')
    await expect(status).toContainText('costs 120 credits')
    await expect(status).toContainText('waiting for space')
    await expect(page.locator('.watch-price')).toHaveText(Array(5).fill('120 credits'))
    await button('Take leave').click()
    await capture('leave','leave')
    await now(45)
    await page.reload()
    await expect(bars).toContainText('Health 20')
    await expect(status).toContainText('On leave')
    await button('Log demo workout').click()
    await expect(status).toContainText('+140 credits')
    await expect(bars).toContainText('Health 50')
    await expect(page.locator('.watch-slip')).toHaveCount(1)
    await expect(page.locator('.watch-slip')).toContainText('Medium')
    await expect(status).toContainText('Crew cleared 4')
    await expect(status).toContainText(/plus [1-5] queued/)
    await expect(status).not.toContainText('waiting for space')
    await expect(status).toContainText('Health +30')
    await expect(status).toContainText('costs 60 credits')
    await expect(button('Log demo workout')).toHaveAccessibleDescription('Advances one day')
    await capture('delivery','busy')
    const save=fresh(start,null,0)
    save.watch.nextMajor=1
    advance(save.watch,save.watch.day,[{key:'example',day:save.watch.day,volume:0}])
    await page.evaluate(value=>localStorage.setItem('narvik.watch.v1.demo',JSON.stringify(value)),save)
    await now(1)
    await page.reload()
    await expect(button(/Major 1\/3/)).toBeVisible()
    await expect(status).toContainText('Major alert')
    await expect(page.locator('.watch-slip').first()).toContainText('Major')
    await capture('storm','storm')
    await button(/Major 1\/3/).click()
    await expect(page.getByRole('radio')).toHaveCount(4)
    await capture('investigate-major','storm')
    expect(errors).toEqual([])
  })
}

test('a shelf purchase recalculates the repair shortfall while investigation stays free',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  const start=Date.parse('2026-03-01T10:00:00Z')
  await page.clock.setFixedTime(start)
  await page.goto('/soc#watch')
  const status=page.getByRole('status')
  await expect(status).toContainText('Read for free')
  await page.clock.setFixedTime(start+86400000)
  await page.reload()
  await expect(status).toContainText('1 day later')
  await expect(status).toContainText('costs 30 credits')
  await page.getByRole('button',{name:/Equipment shelf/}).click()
  await page.getByRole('button',{name:/Mail sorter/}).click()
  await page.getByRole('button',{name:/Install · 200 credits/}).click()
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await expect(status).toContainText('needs 30 more credits')
  await expect(page.locator('.watch-price')).toContainText('30 short')
  await page.locator('.watch-slip').click()
  await expect(page.getByRole('radio')).toHaveCount(4)
  await expect(page.locator('.watch-timing')).toContainText('Rises to Medium in 3 days')
  await page.getByRole('radio').first().check()
  await expect(page.getByRole('button',{name:'Apply response'})).toBeDisabled()
  await expect(page.locator('.watch-bars')).toContainText('0 credits')
})

test('a change of shift in another tab retires the previous selection',async({page,context})=>{
  await page.goto('/soc#watch')
  await page.locator('.watch-slip').click()
  await page.getByRole('radio').first().check()
  await expect(page.getByRole('button',{name:'Apply response'})).toBeEnabled()
  const other=await context.newPage()
  await other.goto('/soc#watch')
  await other.getByRole('button',{name:'Take leave'}).click()
  await expect(page.locator('.watch-monitor')).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('On leave')
  await expect(page.getByRole('status')).toContainText('Shift updated in another tab')
  await other.getByRole('button',{name:'End leave'}).click()
  await page.locator('.watch-slip').click()
  await expect(page.getByRole('radio',{checked:true})).toHaveCount(0)
  await expect(page.locator('.watch-bars')).toContainText('200 credits')
})

test('the demo warns about a day advancing and separates training rewards from overnight damage',async({page})=>{
  await page.goto('/soc#watch')
  const log=page.getByRole('button',{name:'Log demo workout'})
  await log.click()
  await expect(log).toHaveAccessibleDescription('Advances one day')
  await page.locator('.watch-log summary').click()
  await expect(page.locator('.watch-log')).toContainText('1 workout seen')
  await log.click()
  await expect(page.getByRole('status')).toContainText('1 day later. 1 workout delivered +140 credits. Health −1 from open reports.')
  await expect(page.locator('.watch-log')).toContainText('2 workouts seen')
  await expect(page.locator('#watch-desk')).toContainText('Day 2')
  for(let n=3;n<=5;n++) await log.click()
  await expect(page.getByRole('status')).toContainText('1 workout delivered +40 credits.')
  await expect(page.getByRole('status')).toContainText('1 reduced reward after 4 full rewards in 7 days')
  await expect(page.locator('.watch-log')).toContainText('Reduced rewards don’t extend the limit')
  await expect(page.locator('.watch-bars')).toContainText('800 credits')
})

for(const [width,height] of [[390,844],[320,568]]) {
  test('phone skip shows the new handover, day and health at '+width,async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto('/soc#watch')
    const note=page.getByRole('status')
    const heading=page.locator('#watch-desk')
    const bars=page.locator('.watch-bars')
    await expect(heading).toContainText('Day 1')
    await page.evaluate(()=>document.fonts.ready)
    let day=1
    for(const days of [1,1,7,7,7]) {
      await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
      await page.getByRole('button',{name:days===1?'Skip a day':'Skip a week'}).click()
      day+=days
      await expect(heading).toContainText('Day '+day)
      await expect(note).toContainText(days===1?'1 day later':'7 days later')
      await expect(note).toBeInViewport({ratio:1})
      await expect(bars).toBeInViewport({ratio:1})
      await expect(heading).toBeInViewport({ratio:1})
      await expect(page.locator('.bp-dialogue')).toBeFocused()
    }
    await expect(page.locator('.watch-slip')).toHaveCount(5)
    await expect(bars).toContainText('Health 20')
  })
}

test('petting Cache keeps the delivery visible and varies the reply on the next visit',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/soc#watch')
  await page.getByRole('button',{name:'Log demo workout'}).click()
  const note=page.getByRole('status')
  const pet=page.getByRole('button',{name:'Pet Cache'})
  await expect(note).toContainText('+140 credits')
  const original=await note.innerText()
  await pet.click()
  await expect(note).toContainText(original)
  await expect(note).toContainText('mouse incidents')
  await expect(page.locator('.watch-cat-reply')).toBeInViewport({ratio:1})
  await pet.click()
  await expect(note).toHaveText(original)
  await page.reload()
  await pet.click()
  await expect(page.locator('.watch-cat-reply')).toBeVisible()
  await expect(note).not.toContainText('mouse incidents')
})

for(const direct of [false,true]) {
  test('the return price is explained before and after a workout '+(direct?'on leave':'after leave'),async({page})=>{
    await page.setViewportSize({width:390,height:844})
    const press=async(name:string)=>page.getByRole('button',{name,exact:true}).click()
    const status=page.getByRole('status')
    await page.goto('/soc#watch')
    await press('Log demo workout')
    await press('Take leave')
    await press('Skip a week')
    await expect(status).not.toContainText('Medium')
    await press('Skip a week')
    await expect(status).toContainText('Your next workout leaves one Medium report (60 credits)')
    if(!direct) {
      await press('End leave')
      await expect(page.locator('.watch-slip')).toContainText('30 credits')
      await expect(status).toContainText('Your next workout leaves one Medium report (60 credits)')
    }
    await press('Log demo workout')
    await expect(status).toContainText('14-day return rule sets the last report to Medium')
    await expect(status).not.toContainText('rose to')
    await expect(page.locator('.watch-bars')).toContainText('Health 80')
    await expect(page.locator('.watch-slip')).toContainText('60 credits')
  })
}

for(const [width,height] of [[390,844],[1440,900]]) {
  test.describe('workout from an investigation at '+width,()=>{
    test.use({viewport:{width,height},hasTouch:width===390})
    test('the whole briefing stays in view with the monitor still open',async({page})=>{
      await page.goto('/soc#watch')
      await page.locator('.watch-slip').click()
      const status=page.getByRole('status')
      const workout=page.getByRole('button',{name:'Log demo workout'})
      await page.evaluate(()=>document.fonts.ready)
      for(let n=1;n<=5;n++) {
        await workout.evaluate(b=>b.scrollIntoView({block:'start'}))
        await expect(status).not.toBeInViewport()
        if(width===390) await workout.tap()
        else await workout.click()
        await expect(status).toContainText(n===5?'+40 credits':'+140 credits')
        await expect(status).toBeInViewport({ratio:1})
        await expect(workout).toBeInViewport({ratio:1})
        await expect(page.getByRole('heading',{name:'The midnight payslip'})).toBeVisible()
        await expect(page.getByRole('radio')).toHaveCount(4)
      }
      await expect(status).toContainText('Full reward returns on Day 8')
      await expect(status).toContainText('This report costs 60 credits')
    })
  })
}

test('Pip identifies an escalated report and quotes the open one in the same room',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  const start=Date.parse('2026-03-01T10:00:00Z')
  const save=fresh(start,null,0)
  save.watch.seed=1
  await page.clock.setFixedTime(start+4*86400000)
  await page.addInitScript(s=>localStorage.setItem('narvik.watch.v1.demo',JSON.stringify(s)),save)
  await page.goto('/soc#watch')
  const status=page.getByRole('status')
  await expect(status).toContainText('The midnight payslip rose to Medium')
  await expect(status).toContainText('The midnight payslip costs 60 credits')
  await page.getByRole('button',{name:/Double timetable/}).click()
  await expect(status).toContainText('The midnight payslip rose to Medium')
  await expect(status).toContainText('This report costs 30 credits')
  await expect(status).not.toContainText('costs 60 credits')
  await expect(page.locator('.watch-monitor strong')).toHaveText(['30','30','30','30'])
  await page.getByRole('button',{name:'Desk',exact:true}).click()
  await expect(status).toContainText('The midnight payslip costs 60 credits')
})

test('the radio advances as demo days pass and resumes with the following line',async({page})=>{
  await page.goto('/soc#watch')
  const line=page.locator('.watch-radio')
  const heard=new Set<string>()
  for(let day=0;day<12;day++) {
    await page.getByRole('button',{name:'Log demo workout'}).click()
    await expect(page.locator('#watch-desk')).toContainText('Day '+(day+1))
    await expect(line).toContainText(radio(day).line)
    heard.add(await line.innerText())
  }
  await page.reload()
  await expect(line).toContainText('Cache brought us a duck')
  heard.add(await line.innerText())
  expect(heard.size).toBe(13)
  for(let i=13;i<=15;i++) {
    await page.getByRole('button',{name:'Skip a day'}).click()
    await expect(line).toContainText(radio(i).line)
    heard.add(await line.innerText())
  }
  await expect(line).toContainText('Dispatch requests cake')
  expect(heard.size).toBe(16)
})

test('a phone reader sees why another tab closed the monitor',async({page,context})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/soc#watch')
  await page.locator('.watch-slip').click()
  await page.getByRole('radio').last().check()
  const status=page.getByRole('status')
  await expect(status).not.toBeInViewport()
  const other=await context.newPage()
  await other.goto('/soc#watch')
  await other.getByRole('button',{name:'Skip a week'}).click()
  await page.bringToFront()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await expect(status).toContainText('Shift updated in another tab')
  await expect(page.locator('.bp-dialogue')).toBeFocused()
  await expect(status).toBeInViewport({ratio:1})
  await expect(page.locator('#watch-desk')).toBeInViewport({ratio:1})
})

test('shift log debits and credits stay in the same column',async({page})=>{
  await page.goto('/soc#watch')
  await page.locator('.watch-slip').click()
  await page.getByRole('radio',{name:/Hold the sender/}).check()
  await page.getByRole('button',{name:'Apply response'}).click()
  await page.getByRole('button',{name:'Return to desk'}).click()
  await page.locator('.watch-log summary').click()
  await page.evaluate(()=>document.fonts.ready)
  await expect(page.locator('.watch-log li strong')).toHaveText(['-30','+200'])
  for(const width of [1440,851,390,320]) {
    await page.setViewportSize({width,height:900})
    const rows=await page.locator('.watch-log li').evaluateAll(items=>items.map(li=>{
      const label=li.querySelector('span')!.getBoundingClientRect()
      const amount=li.querySelector('strong')!.getBoundingClientRect()
      return {
        right:amount.right,aligned:Math.abs(label.top-amount.top)<2&&label.right<amount.left,
        fits:li.scrollWidth===li.clientWidth,
      }
    }))
    expect(rows[0].right).toEqual(rows[1].right)
    expect(rows.every(row=>row.aligned&&row.fits)).toBe(true)
  }
})
