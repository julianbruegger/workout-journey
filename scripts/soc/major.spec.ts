import {test,expect} from '@playwright/test'
import {fresh} from '../../src/soc/watch/save.ts'
import {advance} from '../../src/soc/watch/engine.ts'
import {majors} from '../../src/soc/watch/briefs.ts'

for(const [n,story] of majors.entries()) {
  test('follow '+story[0].major+' across three rooms',async({page},info)=>{
    await page.clock.setFixedTime(new Date('2026-03-06T12:00:00Z'))
    await page.setViewportSize(n%2?{width:1440,height:900}:{width:390,height:844})
    const save=fresh(Date.parse('2026-03-05T12:00:00Z'),null,0)
    save.watch.majors=n
    save.watch.nextMajor=1
    advance(save.watch,save.watch.day,[{key:'fixture',volume:0,day:save.watch.day}])
    await page.addInitScript(state=>localStorage.setItem('narvik.watch.v1.demo',JSON.stringify(state)),save)
    await page.goto('/soc#watch')
    await page.getByRole('button',{name:/Major 1\/3/}).click()
    for(const [stage,item] of story.entries()) {
      await expect(page.getByRole('heading',{name:item.title})).toBeVisible()
      await expect(page.locator('.watch-meta')).toContainText(item.room)
      await expect(page.locator('.watch-monitor strong')).toHaveText(['80','80','80','80'])
      await page.screenshot({path:info.outputPath('stage-'+(stage+1)+'.png'),fullPage:true,animations:'disabled'})
      const answer=item.variants[0].responses.find(r=>r.grade==='best')!
      await page.getByRole('radio',{name:new RegExp(answer.text.replace(/[.]/g,'[.]'))}).check()
      await page.getByRole('button',{name:'Apply response'}).click()
      await expect(page.getByText(answer.why)).toBeVisible()
      await expect(page.locator('.watch-points')).toContainText(stage<2?'+1 rank point ·':'+3 rank points ·')
      await page.getByRole('button',{name:stage<2?'Next stage':'Return to desk'}).click()
    }
    await expect(page.locator('.watch-bars')).toContainText('100 credits')
    await expect(page.getByRole('button',{name:/Major/})).toHaveCount(0)
  })
}
