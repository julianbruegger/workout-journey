import {expect,test} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {fresh} from '../../src/soc/watch/save.ts'
import {advance,balance,buy,openIncident,respond} from '../../src/soc/watch/engine.ts'
import {prices} from '../../src/soc/watch/rules.ts'
import {assignOpen} from '../../src/soc/watch/save.ts'

test.use({reducedMotion:'reduce',timezoneId:'UTC'})
for(const [width,height] of [[390,844],[1440,900]]) {
  test('equip the room and check earned pins at '+width,async({page},info)=>{
    test.setTimeout(90000)
    const start=Date.parse('2026-10-01T12:00:00Z')
    await page.clock.setFixedTime(start)
    await page.setViewportSize({width,height})
    const errors:string[]=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'})
    const dialog=page.getByRole('dialog')
    const capture=async(label:string,check=false)=>{
      await page.evaluate(()=>document.fonts.ready)
      if(check) {
        const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
        expect.soft(scan.violations.map(v=>[v.id,v.nodes[0].failureSummary])).toEqual([])
        expect(await dialog.evaluate(node=>node.scrollWidth-node.clientWidth)).toBe(0)
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
      await page.screenshot({path:info.outputPath(label+'-'+width+'.png'),fullPage:true})
    }
    await page.goto('/soc#watch')
    await button(/Equipment shelf/).press('Enter')
    await expect(dialog).toContainText('Desk fern')
    await expect(dialog.getByRole('button',{pressed:true})).toHaveCount(1)
    await expect(dialog).toContainText('50 left after purchase')
    await capture('shop',true)
    if(width===390) {
      const scale=await dialog.locator('.watch-shelf canvas').evaluateAll(items=>
        items.map(el=>el.getBoundingClientRect().width/(el as HTMLCanvasElement).width))
      expect(scale).toEqual(Array(12).fill(4))
    }
    await button(/Midnight globe/).click()
    await expect(button(/Install ·/)).toBeDisabled()
    await button(/Mail sorter/).click()
    await expect(dialog).toContainText('too little for 1 open report')
    await button(/Desk fern/).press('Enter')
    await button('Install · 150 credits').press('Enter')
    await expect(dialog).toContainText('Installed on the shelf')
    await expect(button('Desk fern, installed')).toBeVisible()
    await expect(button('Desk fern, installed')).toBeFocused()
    await expect(button('Desk fern, installed')).toBeInViewport({ratio:1})
    await page.keyboard.press('Tab')
    await expect(button(/Mail sorter/)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button(/Equipment shelf/)).toBeFocused()
    await page.reload()
    await expect(page.locator('.watch-bars')).toContainText('50 credits')
    await page.locator('.watch-log summary').click()
    await expect(page.locator('.watch-log li').first()).toContainText('Desk fern')
    await page.locator('.watch-log summary').click()
    await button(/The midnight payslip/).click()
    await page.getByRole('radio',{name:/Quarantine all/}).check()
    await button('Apply response').click()
    await expect(page.locator('.watch-points')).toHaveText('+3 rank points · 3 to Watch Assistant')
    await expect(page.locator('.watch-earned')).toContainText('Postmaster')
    await button('Return to desk').click()
    await button(/Career wall/).click()
    await expect(dialog).toContainText('Rank 1 of 8 · 3 points')
    await expect(dialog).toContainText('Achievements · 3 of 20')
    await expect(dialog.locator('li')).toHaveCount(20)
    await capture('wall',true)
    await button('Close').click()
    // Populate the second view by playing, preserving actual costs and rank rules.
    const save=fresh(start,null,0)
    const s=save.watch
    s.seed=34
    for(let day=0;day<364;day++) {
      if(day>=90&&day<180) continue
      advance(s,s.started+day,day%2===0?[{day:s.started+day,key:'workout'+day,volume:0}]:[])
      while(s.open.length) {
        const i=s.open[0]
        if(!day) expect(respond(s,i.id,'wrong')).toBe(true)
        expect(respond(s,i.id,'best')).toBe(true)
      }
      while(s.equipment.length<prices.length&&balance(s)>=prices[s.equipment.length]+500)
        expect(buy(s,s.equipment.length)).toBe(true)
    }
    assignOpen(save)
    await page.evaluate(state=>localStorage.setItem('narvik.watch.v1.demo',JSON.stringify(state)),save)
    await page.reload()
    await expect(button(/Equipment shelf/)).toContainText('12 installed')
    await expect(button(/Career wall/)).toContainText('Head of Security')
    await capture('furnished')
    await button(/Career wall/).click()
    await expect(dialog).toContainText('20 of 20')
    await expect(dialog).toContainText('2 for each best decision with the Case printer')
    await button('Close').click()
    expect(errors).toEqual([])
  })
}

test('the shelf warns when prices fit separately but the two repairs no longer fit together',async({page})=>{
  const start=Date.parse('2026-03-01T10:00:00Z')
  const save=fresh(start,null,0)
  openIncident(save.watch,'Low','routine','Cloud Deck')
  assignOpen(save)
  await page.clock.setFixedTime(start)
  await page.addInitScript(s=>localStorage.setItem('narvik.watch.v1.demo',JSON.stringify(s)),save)
  await page.goto('/soc#watch')
  await page.getByRole('button',{name:/Equipment shelf/}).click()
  const dialog=page.getByRole('dialog')
  await expect(dialog).toContainText('50 left after purchase')
  await expect(dialog).toContainText('One response per open report costs 60 credits. You’d be 10 short.')
})

test.describe('short phone purchases',()=>{
  test.use({hasTouch:true,viewport:{width:320,height:568}})
  test('the selected tool and full purchase terms fit together',async({page})=>{
    await page.goto('/soc#watch')
    await page.getByRole('button',{name:/Equipment shelf/}).tap()
    const dialog=page.getByRole('dialog')
    await page.evaluate(()=>document.fonts.ready)
    const sorter=dialog.getByRole('button',{name:/Mail sorter/})
    await sorter.tap()
    const targets=await dialog.locator('button').evaluateAll(buttons=>buttons.map(b=>{
      const {width,height}=b.getBoundingClientRect()
      return Math.min(width,height)
    }))
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(44)
    await expect(sorter).toBeInViewport({ratio:1})
    await expect(dialog.getByText(/too little for 1 open report/)).toBeInViewport({ratio:1})
    await expect(dialog.getByRole('button',{name:/Install · 200/})).toBeInViewport({ratio:1})
    await expect(dialog.getByText('0 left after purchase')).toBeInViewport({ratio:1})
    expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toEqual(0)
  })
})
