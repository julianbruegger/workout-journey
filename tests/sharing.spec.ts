import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'

const base=process.env.JOURNEY_URL || 'http://127.0.0.1:3000'
const save=(page:Page)=>page.getByRole('button',{name:'Save postcard as PNG'})
const share=(page:Page)=>page.getByRole('button',{name:'Share postcard'})

test.beforeEach(async({page})=>{
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
  await page.addInitScript(()=>{
    localStorage.setItem('narvik.demo.v1',JSON.stringify({
      vehicle:'rail-bike',choices:{},workouts:[{at:0,other:80000,legs:48000}],
    }))
  })
})

async function openCards(page:Page){
  await page.goto(base)
  await page.getByRole('button',{name:'Trip log',exact:true}).click()
  await expect(page.locator('.postcards small')).toContainText('Day 1 · 128 t lifted')
}

test('native share opens during the click with the prepared PNG and only public text',async({page})=>{
  await page.addInitScript(()=>{
    const labels:string[]=[]
    const original=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(...args){
      labels.push(args[0])
      original.apply(this,args)
    }
    let clicking=false,probed: File | undefined
    window.addEventListener('click',()=>{clicking=true},true)
    window.addEventListener('click',()=>{clicking=false})
    Object.defineProperties(navigator,{
      canShare:{value:({files}:ShareData)=>{probed=files?.[0];return !!probed?.size}},
      share:{value:async(data:ShareData)=>{
        const file=data.files![0]
        const sameClick=clicking
        const bytes=new DataView(await file.arrayBuffer())
        document.body.dataset.sent=JSON.stringify({sameClick,sameFile:probed===file,fields:Object.keys(data),
          name:file.name,type:file.type,count:data.files!.length,size:file.size,signature:bytes.getUint32(0),
          width:bytes.getUint32(16),height:bytes.getUint32(20),labels:labels.join(' ').replace(/\s+/g,' ').trim()})
      }},
    })
  })
  await openCards(page)
  await share(page).click()
  await expect(page.locator('body')).toHaveAttribute('data-sent',/png/)
  const sent=JSON.parse((await page.locator('body').getAttribute('data-sent'))!)
  expect(sent).toMatchObject({sameClick:true,sameFile:true,fields:['files'],count:1,name:'narvik-100.png',
    type:'image/png',signature:0x89504e47,width:1200,height:630,
    labels:'02 / 20 KM 100 NARVIK OR BUST BASEL Three countries within reach. Still no sign of the other dumbbell.'})
  const downloaded=page.waitForEvent('download')
  await save(page).click()
  const png=await downloaded
  expect(png.suggestedFilename()).toBe(sent.name)
  expect((await readFile(await png.path())).length).toBe(sent.size)
})

test('a delayed station cannot overwrite the next card or a different vehicle',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.toBlob
    let delay=true
    HTMLCanvasElement.prototype.toBlob=function(callback,...args){
      if(!delay) return original.call(this,callback,...args)
      delay=false
      original.call(this,png=>{
        window.addEventListener('release-card',()=>callback(png),{once:true})
        document.body.dataset.delayed='yes'
      },...args)
    }
    Object.defineProperties(navigator,{
      canShare:{value:()=>true},
      share:{value:async({files}:ShareData)=>{
        const file=files![0]
        const image=new Image()
        image.src=URL.createObjectURL(file)
        await image.decode()
        URL.revokeObjectURL(image.src)
        const canvas=document.createElement('canvas')
        const ctx=canvas.getContext('2d')!
        ctx.drawImage(image,490,175,150,110,0,0,150,110)
        document.body.dataset.vehicle=canvas.toDataURL()
        document.body.dataset.station=file.name
      }},
    })
  })
  await openCards(page)
  const body=page.locator('body')
  await expect(body).toHaveAttribute('data-delayed','yes')
  await expect(save(page)).toBeDisabled()
  await page.locator('.postcards select').selectOption({label:'Lucerne'})
  await expect(share(page)).toBeEnabled()
  await page.evaluate(()=>window.dispatchEvent(new Event('release-card')))
  await share(page).click()
  await expect(body).toHaveAttribute('data-station','narvik-15.png')
  const bike=await body.getAttribute('data-vehicle')
  await page.getByRole('button',{name:'Journey',exact:true}).click()
  await page.getByLabel('Vehicle').selectOption('handcar')
  await page.getByRole('button',{name:'Trip log',exact:true}).click()
  await page.evaluate(()=>{delete document.body.dataset.station})
  await share(page).click()
  await expect(body).toHaveAttribute('data-station','narvik-15.png')
  expect((await body.getAttribute('data-vehicle'))===bike).toBe(false)
})

test('retry rendering, cancel quietly and offer a fallback when sharing fails',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob=function(callback){
      HTMLCanvasElement.prototype.toBlob=original
      callback(null)
    }
    let cancelled=false
    Object.defineProperties(navigator,{
      canShare:{value:()=>true},
      share:{value:async()=>{
        if(cancelled) throw new DOMException('Declined','NotAllowedError')
        cancelled=true
        throw new DOMException('Cancelled','AbortError')
      }},
    })
  })
  await openCards(page)
  const alert=page.getByRole('alert')
  await expect(alert).toContainText('prepare')
  await page.getByRole('button',{name:'Retry postcard'}).click()
  await share(page).click()
  await expect(share(page)).toBeEnabled()
  await expect(alert).toHaveCount(0)
  await share(page).click()
  await expect(alert).toContainText('Save the PNG')
  const downloaded=page.waitForEvent('download')
  await save(page).click()
  expect((await downloaded).suggestedFilename()).toBe('narvik-100.png')
  await expect(alert).toHaveCount(0)
})

test('a browser refusing file share still offers a download',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperties(navigator,{
      canShare:{value:()=>{throw new Error('Sharing unavailable')}},
      share:{value:()=>{throw new Error('No share expected')}},
    })
  })
  await openCards(page)
  await expect(save(page)).toBeEnabled()
  await expect(share(page)).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('the postcard shortcut focuses a legible stamped card and offers the current scene as a PNG',async({page,browserName})=>{
  await page.setViewportSize({width:320,height:568})
  await page.goto(base)
  await page.getByRole('button',{name:'Basel postcard'}).press('Enter')
  const card=page.locator('.souvenir')
  const picker=page.getByRole('combobox',{name:'Postcards (2)'})
  await expect(picker).toBeFocused()
  await expect(picker).toHaveAccessibleDescription(/Postcard 2 of 20 at km 100.*dumbbell/)
  await expect(card).toBeInViewport({ratio:1})
  await expect(save(page)).toBeInViewport({ratio:1})
  await expect(save(page)).toBeEnabled()
  if(browserName==='chromium')await expect(card).toHaveAttribute('data-art','3d')
  const photo=page.locator('.print canvas')
  const pixels=await photo.evaluate((el:HTMLCanvasElement)=>el.toDataURL())
  await picker.selectOption({label:'Lucerne'})
  await expect(save(page)).toBeEnabled()
  await expect(picker).toHaveAccessibleDescription(/Postcard 1 of 20 at km 15.*lake/)
  expect(await photo.evaluate((el:HTMLCanvasElement)=>el.toDataURL())===pixels).toBe(false)
  const download=page.waitForEvent('download')
  await save(page).click()
  const blob=await readFile(await (await download).path())
  // The actual saved file carries the exact view and stamp, including on 2D devices.
  const matches=await page.evaluate(async bytes=>{
    const image=new Image()
    image.src='data:image/png;base64,'+bytes
    await image.decode()
    return Array.from(document.querySelectorAll<HTMLCanvasElement>('.souvenir canvas')).map((source,i)=>{
      const copy=document.createElement('canvas')
      copy.width=source.width
      copy.height=source.height
      const ctx=copy.getContext('2d')!
      ctx.fillStyle='#fbf7ec'
      ctx.fillRect(0,0,copy.width,copy.height)
      ctx.drawImage(source,0,0)
      const expected=copy.toDataURL()
      ctx.drawImage(image,i?-875:0,i?-377:0)
      return expected===copy.toDataURL()
    })
  },blob.toString('base64'))
  expect(matches).toEqual([true,true])
  const scan=await new AxeBuilder({page}).include('.postcards').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(scan.violations.map(v=>v.id)).toEqual([])
})

test('unavailable station photography and the 2D preference keep the illustrated postcard usable',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,...args:Parameters<typeof original>){
      if(args[0]==='webgl2' && this.width===1200){
        document.body.dataset.stationTried='yes'
        return null
      }
      return original.apply(this,args)
    } as typeof original
  })
  await openCards(page)
  await expect(page.locator('body')).toHaveAttribute('data-station-tried','yes')
  await expect(page.locator('.souvenir')).toHaveAttribute('data-art','illustrated')
  await expect(save(page)).toBeEnabled()
  await page.getByRole('button',{name:'Journey',exact:true}).click()
  const view=page.locator('.scene')
  await expect(view).not.toHaveAttribute('data-mode','loading')
  if(await view.getAttribute('data-mode')==='on'){
    await page.getByRole('button',{name:'2D',exact:true}).click()
    await page.evaluate(()=>delete document.body.dataset.stationTried)
    await page.getByRole('button',{name:'Trip log',exact:true}).click()
    await expect(save(page)).toBeEnabled()
    await expect(page.locator('.souvenir')).toHaveAttribute('data-art','illustrated')
    await expect(page.locator('body')).not.toHaveAttribute('data-station-tried','yes')
  }
})
