import {expect,test} from '@playwright/test'

type Metrics={ready:number,frames:number,elapsed:number,fps:number}
type TimedPage=Window & {roomSample?:Metrics}

test('G8 cold production entry and room animation, median of five',async({browser,browserName,baseURL})=>{
  test.setTimeout(150000)
  expect(browserName).toBe('chromium')
  const samples:Metrics[]=[]
  for(let run=1;run<=5;run++) {
    const context=await browser.newContext({baseURL,viewport:{width:390,height:844},reducedMotion:'no-preference'})
    try {
      const page=await context.newPage()
      const errors:string[]=[]
      page.on('pageerror',e=>errors.push(e.message))
      const client=await context.newCDPSession(page)
      await client.send('Emulation.setCPUThrottlingRate',{rate:4})
      await page.addInitScript(()=>{
        // Count actual foreground composites, at most one per browser paint.
        // An idle requestAnimationFrame loop cannot pass the frame test.
        let painted=false
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(...args:unknown[]) {
          Reflect.apply(draw,this,args)
          if(this.canvas.isConnected&&this.canvas.matches('.watch .bp-room canvas')) painted=true
        }
        let ready=0,begin=0,frames=0
        function measure(time:number) {
          if(!ready&&painted) {
            const action=document.querySelector<HTMLButtonElement>('.watch-slip')
            if(action&&!action.disabled&&action.offsetHeight>0) ready=performance.now()
          }
          if(ready&&time>=ready+500) {
            if(begin===0) begin=time
            else if(painted) frames++
            const elapsed=time-begin
            if(elapsed>=3000) {
              const target=window as TimedPage
              target.roomSample={ready,frames,elapsed,fps:1000*frames/elapsed}
              return
            }
          }
          painted=false
          requestAnimationFrame(measure)
        }
        requestAnimationFrame(measure)
      })
      await page.goto('/soc#watch')
      await page.waitForFunction(()=>!!(window as TimedPage).roomSample,null,{timeout:20000})
      const sample=await page.evaluate(()=>(window as TimedPage).roomSample!)
      console.log('G8 run',run,JSON.stringify(sample))
      samples.push(sample)
      await page.locator('.watch-slip').first().click()
      await expect(page.getByRole('radio')).toHaveCount(4)
      expect(errors).toEqual([])
    } finally {await context.close()}
  }
  const median=(key:keyof Metrics)=>samples.map(s=>s[key]).sort((a,b)=>a-b)[2]
  console.log('G8 median',median('ready').toFixed(1),'ms,',median('fps').toFixed(2),'fps')
  expect.soft(median('ready')).toBeLessThan(3000)
  expect(median('fps')).toBeGreaterThanOrEqual(50)
})
