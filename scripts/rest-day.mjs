import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'vite'
import {chromium} from '@playwright/test'

// Create a fixed souvenir without starting the app, opening an account or
// sending a photo request. Only this build step needs a WebGL context.
const bundle=await build({configFile:false,logLevel:'error',build:{
  lib:{entry:'scripts/rest-day-art.js',name:'RestDay',formats:['iife']},
  write:false,copyPublicDir:false,
}})
const code=[bundle].flat().flatMap(r=>r.output).find(o=>o.type==='chunk'&&o.isEntry).code
const faces=[
  ['Barlow','@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal','800'],
  ['Rail','@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic','800'],
  ['DM','@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal','100 900'],
]
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.route('**/*',r=>r.abort())
  for(const [family,path,weight] of faces){
    const font=await readFile('node_modules/'+path+'.woff2')
    await page.addStyleTag({content:`@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${font.toString('base64')})}`})
  }
  await page.addScriptTag({content:code})
  const data=await page.evaluate(async()=>{
    for(const family of ['DM','Rail','Barlow']){
      if(!(await document.fonts.load('800 50px '+family)).length)throw Error('Missing '+family)
    }
    return RestDay.printPass()
  })
  const png=Buffer.from(data.split(',')[1],'base64')
  const output=process.argv.includes('--proof')?'test-results/rest-day-pass.png':'public/rest-day-pass.png'
  await writeFile(output,png)
  console.log(output,png.readUInt32BE(16),png.readUInt32BE(20),png.length)
}finally{
  await browser.close()
}
