import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
import {sprites,palette} from '../../src/soc/watch/sprites.ts'
import assert from 'node:assert/strict'
const path='test-results/watch-art'
mkdirSync(path,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.SOC_CHROMIUM||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
try {
  assert.ok(Object.keys(palette).length<=32)
  for(const [name,rows] of Object.entries(sprites)) {
    assert.ok(rows.every(row=>row.length===rows[0].length),name+' is ragged')
  }
  const height=Math.ceil(Object.keys(sprites).length/4)*144
  const page=await browser.newPage({viewport:{width:720,height}})
  await page.setContent('<style>body{margin:0}canvas{width:720px;image-rendering:pixelated}</style><canvas width=120 height='+height/6+'></canvas>')
  await page.evaluate(({sprites,palette})=>{
    const ctx=document.querySelector('canvas').getContext('2d')
    Object.values(sprites).forEach((rows,index)=>{
      const x=index%4*30,y=Math.floor(index/4)*24
      ctx.fillStyle=palette[index%2?'d':'u']
      ctx.fillRect(x,y,30,24)
      for(const [j,row] of rows.entries()) for(const [i,c] of [...row].entries()) {
        if(c==='.') continue
        if(!palette[c])throw Error(c)
        ctx.fillStyle=palette[c]
        ctx.fillRect(x+5+i,y+21-rows.length+j,1,1)
      }
    })
  },{sprites,palette})
  await page.screenshot({path:path+'/sheet.png'})
} finally {await browser.close()}
