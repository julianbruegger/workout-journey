import assert from 'node:assert/strict'
import {mkdir,copyFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from '@playwright/test'
import {simulate,obstacles,routeVersion} from '../src/game/engine.ts'
import {day,tour} from '../src/game/timeline.ts'

// Photograph the live WebGL view at each camera angle. No 2D image transforms.
const url=new URL(process.env.JOURNEY_URL||'http://127.0.0.1:3000/')
if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Use a local app')
const shots=[
  {count:1,km:65,title:'Hauenstein',copy:'Spend 48 t of leg power to climb 160 m or take the 45 km detour.',from:[-128,-20],to:[62,0],ride:true},
  {count:2,km:70,title:'Over the crest',copy:'Leg day clears the pass. The 5 km saved at the signal carry you up the track.',from:[-95,-18],to:[70,10],ride:true,forward:true},
  {count:7,km:342,title:'Black Forest',copy:'Eight days off. A cow keeps your place on the tracks.',from:[108,8],to:[-160,-66]},
  {count:61,km:3472,title:'Riksgränsen Pass',copy:'One last climb. Your rail bike has enough leg power for all 180 metres.',from:[108,-10],to:[-72,-23],map:true},
  {count:64,km:3600,title:'Narvik',copy:'64 workouts. 20 postcards. You made it to the Arctic.',from:[-136,-42],to:[94,10]},
]
const choices=Object.fromEntries(obstacles.map(o=>[o.km,o.km===65?'wait':'detour']))
const proof=process.argv.includes('--proof')
const frames=proof?3:96
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch()
const path='test-results/miniature.mp4'
const encoder=proof?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','png','-i','-',
  '-c:v','libx264','-threads','4','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',path],
  {windowsHide:true,stdio:['pipe','ignore','inherit']})
const result=encoder&&once(encoder,'close')
try{
  for(const [index,shot] of shots.entries()){
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:shot.ride?'no-preference':'reduce'})
    await page.route('**/*',route=>{
      const request=route.request()
      const target=new URL(request.url())
      if(target.origin!==url.origin||request.method()!=='GET')return route.abort()
      if(target.pathname==='/api/account')return route.fulfill({json:{enabled:false,connected:false}})
      return target.pathname.startsWith('/api/')?route.abort():route.continue()
    })
    const workouts=tour.slice(0,shot.count)
    const clock=workouts.at(-1).at+(shot.count===7?8*day:0)
    const trip=simulate(workouts,choices,'rail-bike',clock)
    assert.equal(Math.round(trip.km),shot.km)
    await page.addInitScript(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{
      key:'narvik.demo.v'+routeVersion,data:{workouts:shot.ride?workouts.slice(0,-1):workouts,clock,vehicle:'rail-bike',choices:{'rail-bike':choices}},
    })
    await page.goto(url.origin)
    await page.locator('.scene[data-mode=on]').waitFor()
    if(shot.forward)await page.getByRole('button',{name:'Ride',exact:true}).click()
    if(shot.ride){
      // Let the real demo workout drive the wheels. Sample the approach in
      // slow motion so the camera, spokes and pedals stay in sync.
      const epoch=Date.UTC(2026,0,1)
      await page.clock.install({time:new Date(epoch)})
      await page.clock.pauseAt(new Date(epoch+60000))
      await page.getByRole('button',{name:shot.forward?'Add leg workout':'Add demo workout'}).click()
      if(shot.forward){
        await page.locator('.scene[data-riding=true] canvas:not([data-signal])').waitFor()
        assert.match(await page.locator('.ascent').innerText(),/160 m climbed/)
      }else await page.locator('canvas[data-signal="65"]').waitFor()
      await page.evaluate(()=>window.scrollTo(0,0))
    }
    if(shot.map){
      await page.getByRole('button',{name:/Riksgränsen Pass.*180 m climb/}).click()
      await page.locator('.terrain[data-ready=true] .map-obstacle.selected').waitFor()
      await page.getByRole('button',{name:'Zoom in'}).click()
    }
    await page.addStyleTag({content:`
      body{overflow:hidden}
      .lens,.map-north,.terrain-pin span,.map-obstacle span{display:none}
      .scene,.terrain{position:fixed;inset:76px 0 auto;width:1280px;height:500px;max-height:none;z-index:6}
      .terrain-pin,.map-here,.map-obstacle{pointer-events:none}
      #film-top,#film-base{position:fixed;left:0;right:0;background:var(--paper);z-index:7;display:flex;align-items:center;justify-content:space-between;padding:0 54px}
      #film-top{top:0;height:76px}
      #film-base{bottom:0;height:144px}
      #film-top strong,#film-base b{font-size:17px;letter-spacing:.13em;color:var(--red)}
      #film-base h1{font:italic 800 62px/1 var(--display);margin:4px 0 0;text-transform:uppercase}
      #film-base p{width:552px;margin:0;font-size:25px;font-weight:600;line-height:1.3}
    `})
    await page.evaluate(async({shot,index,total})=>{
      const top=document.createElement('div'),base=document.createElement('div')
      top.id='film-top'
      base.id='film-base'
      const caption=document.createElement('strong')
      caption.textContent='SAMPLE TRIP   ·   0'+(index+1)+' / 0'+total
      top.append(document.querySelector('.brand').cloneNode(true),caption)
      const location=document.createElement('div'),km=document.createElement('b')
      const name=document.createElement('h1'),copy=document.createElement('p')
      km.textContent='KM '+shot.km.toLocaleString('en-US')+'  /  3,600'
      name.textContent=shot.title
      copy.textContent=shot.copy
      location.append(km,name)
      base.append(location,copy)
      document.body.append(top,base)
      await document.fonts.ready
      if(name.offsetHeight>65||copy.offsetHeight>118)throw Error('Caption does not fit')
    },{shot,index,total:shots.length})
    const canvas=page.locator(shot.map?'.terrain canvas':'.scene canvas')
    if(shot.ride)await page.clock.fastForward(40)
    await canvas.waitFor()
    await page.mouse.move(640,320)
    await page.mouse.down()
    for(let i=0;i<frames;i++){
      const t=(1-Math.cos(Math.PI*i/(frames-1)))/2
      const [dx,dy]=shot.from.map((v,j)=>v+(shot.to[j]-v)*t)
      await page.mouse.move(640+dx,320+dy)
      if(shot.ride)await page.clock.fastForward(proof&&i>0?800:17)
      else await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const data=await page.screenshot({path:proof?'test-results/film-'+index+'-'+i+'.png':undefined})
      if(encoder&&!encoder.stdin.write(data))await once(encoder.stdin,'drain')
    }
    await page.mouse.up()
    await page.close()
    console.log(shot.title,frames+' frames')
  }
  if(encoder){
    encoder.stdin.end()
    assert.equal((await result)[0],0)
    await copyFile(path,'docs/miniature.mp4')
  }
}finally{
  if(encoder&&encoder.exitCode===null)encoder.kill()
  await browser.close()
}
