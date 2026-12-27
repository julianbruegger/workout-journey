import {expect,test} from '@playwright/test'
import {day} from '../src/game/timeline.ts'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'

test('a private journal illustrates a bypass between workouts and restores the selected trip',async({page})=>{
  await page.setViewportSize({width:320,height:568})
  const demo=JSON.stringify({vehicle:'rail-bike',choices:{},workouts:[
    {at:0,other:42000,legs:0},{at:21*day,other:27000,legs:0},
  ]})
  await page.addInitScript(value=>localStorage.setItem('narvik.demo.v1',value),demo)
  await page.goto(base)
  await page.getByRole('button',{name:'Trip log',exact:true}).press('Enter')
  const opener=page.getByRole('button',{name:'Weekly journal',exact:true})
  await opener.press('Enter')
  const journal=page.getByRole('dialog',{name:'Weekly journal'})
  await expect(journal).toContainText('45 km travelled')
  await expect(journal).toContainText('40 km on detours')
  await journal.getByLabel('Journal week').selectOption({label:'Day 15 – Day 21'})
  await expect(journal).toContainText('0 workouts')
  await expect(journal).toContainText('5 km from savings')
  await expect(journal).toContainText('Automatic detour around Hauenstein')
  await expect(journal.getByRole('img')).toHaveAccessibleName(/on a detour/)
  await expect(journal.getByRole('link')).toHaveCount(0)
  expect(await journal.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  expect(await page.evaluate(()=>localStorage.getItem('narvik.demo.v1'))).toEqual(demo)
})
