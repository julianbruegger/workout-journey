import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'

const url=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3127')
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Use a loopback preview')
const account=await fetch(url.origin+'/api/account',{redirect:'error'})
assert.deepEqual(await account.json(),{enabled:false,connected:false},'Use the isolated demo with Hevy disabled')

async function measure(browser){
  const context=await browser.newContext({
    viewport:{width:375,height:812},deviceScaleFactor:2,isMobile:true,hasTouch:true,
  })
  try{
    const page=await context.newPage()
    const network=await context.newCDPSession(page)
    await network.send('Network.enable')
    await network.send('Network.emulateNetworkConditions',{
      offline:false,latency:90,downloadThroughput:200000,uploadThroughput:100000,
    })
    await page.addInitScript(()=>{
      const times=window.journeyTimes={}
      const watch=new MutationObserver(()=>{
        if(!times.controls&&document.querySelector('.journey button'))times.controls=Math.round(performance.now())
        if(document.querySelector('.scene[data-mode=on]')){
          times.scene=Math.round(performance.now())
          watch.disconnect()
        }
      })
      watch.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-mode']})
    })
    await page.goto(url.origin,{waitUntil:'domcontentloaded'})
    await page.locator('.scene[data-mode=on]').waitFor()
    const result=await page.evaluate(async()=>{
      await document.fonts.ready
      const resources=performance.getEntriesByType('resource')
      return {
        ...window.journeyTimes,
        transferred:resources.reduce((total,r)=>total+r.transferSize,0),
        encoded:resources.reduce((total,r)=>total+r.encodedBodySize,0),
        decoded:resources.reduce((total,r)=>total+r.decodedBodySize,0),
      }
    })
    assert.ok(result.encoded>0&&result.decoded>=result.encoded,'Check browser resource timing support')
    assert.ok(result.controls&&result.scene,'Expected the demo controls and a 3D frame')
    return result
  }finally{await context.close()}
}

// Each run starts with an empty browser cache. The Docker host stays warm.
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const samples=[]
  for(let i=0;i<3;i++)samples.push(await measure(browser))
  console.table(samples)
  const median=field=>samples.map(r=>r[field]).sort((a,b)=>a-b)[1]
  console.log('Median controls '+median('controls')+' ms, 3D frame '+median('scene')+' ms, resource transfer '+median('transferred')+' bytes.')
}finally{await browser.close()}
