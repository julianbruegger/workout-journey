import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join,resolve } from 'node:path'
import { simulate } from '../src/game/engine.ts'
import { tour,day } from '../src/game/timeline.ts'

// Caption, punchline, vehicle displacement and duration in seconds.
// Each background and vehicle comes from the actual local SVG, in a fresh demo.
const shots=[
  [1,'freight','42 tonnes lifted.','One freight train. One enormous effort.',-100,-90,3],
  [1,'freight','26 metres travelled.','The stationmaster is still waving.',-90,-89,3],
  [1,'rail-bike','Same workout. Rail bike.','70 km of rolling power. But at km 65…',-260,0,3],
  [1,'rail-bike','You skipped leg day.','Wait for 48 t of leg power or take a 45 km detour.',0,0,4],
  [7,'rail-bike','Eight days off?','A cow keeps your place. Your progress is safe.',-105,0,3],
  [16,'rail-bike','Next stop, the north.','Six landscapes. Sixteen obstacles.',-290,160,2],
  [25,'rail-bike','Cross Denmark.','Every workout takes you a little farther.',-290,160,2],
  [40,'rail-bike','Collect 20 postcards.','Your lats have a passport now.',-290,160,2],
  [64,'rail-bike','Narvik or Bust','From the Swiss Alps to the Arctic. Powered by your Hevy workouts.',-215,0,4],
]
const dir=mkdtempSync(join(tmpdir(),'journey-film-'))
const browser=await chromium.launch()
try {
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  const source=new URL(process.env.JOURNEY_URL || 'http://127.0.0.1:3000')
  if(!['localhost','127.0.0.1','[::1]'].includes(source.hostname)) throw Error('Use a local demo for the trailer')
  const origin=source.origin
  await page.route('**/*',route=>{
    const request=route.request()
    return request.method()==='GET' && new URL(request.url()).origin===origin && !request.url().includes('/api/')
      ? route.continue() : route.abort()
  })
  await page.route('**/api/account',route=>route.fulfill({json:{enabled:false,connected:false}}))
  await page.goto(origin)
  const choices=Object.fromEntries([65,240,520,680,900,1090,1230,1410,1530,1840,2130,2400,2680,2980,3240,3520].map(km=>[km,km===65?'wait':'detour']))
  const clips=[]
  for(const [i,[count,vehicle,headline,subtitle,from,to,seconds]] of shots.entries()){
    const workouts=tour.slice(0,count)
    const clock=workouts.at(-1).at+(count===7?8*day:0)
    const demo={workouts,vehicle,clock,choices:{[vehicle]:choices}}
    const trip=simulate(workouts,choices,vehicle,clock)
    if(i===shots.length-1&&!trip.arrived) throw Error('Arrival was not reached')
    await page.evaluate(data=>localStorage.setItem('narvik.demo.v1',JSON.stringify(data)),demo)
    await page.reload()
    await page.getByRole('button',{name:'2D',exact:true}).click()
    await page.waitForSelector('.scene[data-mode=off] .car-position')
    await page.evaluate(async({headline,subtitle,trip})=>{
      const scene=document.querySelector('.scene')
      scene.querySelector('.lens').remove()
      const brand=document.querySelector('.brand')
      const svg=scene.querySelector('svg')
      const train=svg.querySelector('.car-position')
      const layer=svg.cloneNode(false)
      layer.append(train)
      const progress=document.querySelector('.progress')
      const heading=document.createElement('h1')
      const text=document.createElement('p')
      heading.textContent=headline
      text.textContent=subtitle
      const header=document.createElement('header')
      const caption=document.createElement('b')
      caption.textContent='WORKOUT JOURNEY     /     DEMO'
      header.append(brand,caption)
      const style=document.createElement('style')
      style.textContent='header{display:flex;height:70px;padding:0 56px;align-items:center;justify-content:space-between}header b{font-size:15px;letter-spacing:.15em}.scene{width:1280px;height:400px;max-height:none}.routebar{height:68px}.track strong{font-size:18px}.routebar>span{font-size:20px}h1{font-size:82px;margin:20px 56px 8px}p{font-size:26px;max-width:unset;margin-left:58px}body{overflow:hidden}#vehicle{position:absolute;top:70px;left:0;width:1280px;height:400px}'
      document.head.append(style)
      layer.id='vehicle'
      document.body.replaceChildren(header,scene,progress,heading,text,layer)
      await document.fonts.ready
      if(text.getBoundingClientRect().bottom>715 || !document.querySelector('.track strong').textContent.includes(trip.km===3600?'3,600':'km')) throw Error('Review composition')
      layer.style.display='none'
    },{headline,subtitle,trip})
    const backdrop=join(dir,'art.png'),car=join(dir,'bike.png')
    await page.screenshot({path:backdrop})
    await page.evaluate(()=>{
      const layer=document.querySelector('#vehicle')
      layer.style.display='block'
      document.body.replaceChildren(layer)
      document.documentElement.style.background='transparent'
      document.body.style.background='transparent'
    })
    await page.screenshot({path:car,omitBackground:true})
    const ease=to===0?'(1-pow(1-t/'+seconds+',3))':'(t/'+seconds+')'
    execFileSync('ffmpeg',['-v','error','-y','-loop','1','-framerate','24','-i',backdrop,'-loop','1','-framerate','24','-i',car,
      '-filter_complex',"[0][1]overlay=x='"+from+'+'+(to-from)+'*'+ease+"':y=0:format=auto,format=yuv420p",'-t',String(seconds),'-c:v','libx264','-preset','veryfast','-crf','17','-threads','4',join(dir,i+'.mp4')])
    clips.push('file '+i+'.mp4')
    console.log(headline,trip.km)
  }
  writeFileSync(join(dir,'clips.txt'),clips.join('\n'))
  execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','1','-i',join(dir,'clips.txt'),'-c','copy','-movflags','+faststart',resolve('docs/narvik-or-bust.mp4')])
} finally {
  await browser.close()
  rmSync(dir,{recursive:true,force:true})
}
