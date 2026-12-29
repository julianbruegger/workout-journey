import {execFileSync,spawnSync} from 'node:child_process'
import {closeSync,mkdirSync,openSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {sourceId} from './evidence.mjs'

const folder='test-results/watch-verify'
mkdirSync(folder,{recursive:true})
const path=join(folder,'result.json')
const checks=Array.from({length:8},()=>[])
const start=sourceId()
const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const result={commit,source:start,started:new Date(),complete:false,checks}
const store=()=>writeFileSync(path,JSON.stringify(result,null,2)+'\n')
store() // Invalidate a previous successful run even if interrupted.
function run(gate,name,cmd,args,kind='command') {
  const log=join(folder,name+'.log')
  const fd=openSync(log,'w')
  let child
  try {
    const env={...process.env,NO_COLOR:'1'}
    if(name==='existing'&&env.SOC_SUITE_CHROMIUM) env.SOC_CHROMIUM=env.SOC_SUITE_CHROMIUM
    child=spawnSync(cmd,args,{stdio:['ignore',fd,fd],env})
  } finally {closeSync(fd)}
  const data=readFileSync(log,'utf8')
  const ok=child.status===0&&(kind==='node'
    ? /tests [1-9]\d*/.test(data)&&/skipped 0\b/.test(data)&&/todo 0\b/.test(data)
    : kind==='browser'?/\b[1-9]\d* passed\b/.test(data)&&!/[1-9]\d* (skipped|flaky|did not run|interrupted|failed)\b/.test(data):true)
  checks[gate-1].push({name,ok,code:child.status,log})
  store()
  return ok
}
const node=(gate,name,...files)=>run(gate,name,process.execPath,['--test',...files],'node')
const bin=cmd=>join('node_modules','.bin',cmd)
function browser(gate,name,files,workers=1) {
  return run(gate,name,bin('playwright'),[
    'test','-c','scripts/soc/playwright.config.ts','--reporter=list',
    '--output='+join(folder,name), '--workers='+workers,...files,
  ],'browser')
}
const discover=(root,pattern)=>readdirSync(root,{recursive:true}).map(file=>join(root,file)).filter(file=>pattern.test(file)).sort()
const all=['src','server','scripts','tests'].flatMap(dir=>discover(dir,/\.test\.[cm]?[tj]sx?$/))
const g2=all.filter(path=>path.startsWith('src/game/watch'))
const g4=['server/hevy/watch.test.ts','scripts/soc/read-only.test.mjs']
const other=all.filter(file=>!g2.includes(file)&&!g4.includes(file))
const play=discover('scripts/soc',/\.spec\.ts$/).filter(path=>!/(speed|narvik|import)\.spec\.ts$/.test(path))
const built=run(1,'build','npm',['run','build'])
run(1,'types','npm',['run','typecheck'])
run(1,'support-types',bin('tsc'),['--ignoreConfig','--noEmit','--strict','--skipLibCheck','--target','ES2023',
  '--module','ESNext','--moduleResolution','Bundler','--allowImportingTsExtensions','--types','node',...discover('scripts/soc',/\.ts$/)])
run(1,'lint',bin('oxlint'),['src','server','scripts','tests','vite.config.ts'])
run(1,'watch-lint',bin('oxlint'),['--deny-warnings','src/soc','scripts/soc',...g2,...g4])
run(1,'atlas',process.execPath,['scripts/soc/sheet.mjs'])
node(1,'node',...other)
node(2,'rules',...g2)
run(3,'balance',process.execPath,['scripts/soc/balance.ts'])
node(4,'safety',...g4)
run(5,'content',process.execPath,['scripts/soc/content.ts'])
if(built) {
  // Do not run a second worker beside the slow-motion or pixel comparisons.
  browser(8,'speed',['scripts/soc/speed.spec.ts'])
  browser(7,'journey',['scripts/soc/narvik.spec.ts'])
  browser(4,'import',['scripts/soc/import.spec.ts'])
  browser(6,'play',play,2)
  browser(1,'existing',['tests/'])
}
if(start!==sourceId()) checks[0].push({name:'source changed during verification',ok:false})
// G1 includes every test, even those listed separately in the gate table.
const passed=checks.map(group=>group.length>0&&group.every(item=>item.ok))
if(!built) passed[3]=false
if(!passed[1]||!passed[3]||!passed[5]||!passed[6]||!passed[7])
  checks[0].push({name:'a required test group failed',ok:false})
passed[0]=checks[0].every(item=>item.ok)
Object.assign(result,{complete:true,finished:new Date(),passed})
store()
const names=['Build','Rules','Balance','Safety','Content','Play','Narvik','Speed']
passed.forEach((ok,i)=>{
  const reasons=checks[i].filter(x=>!x.ok).map(x=>x.log||x.name)
  if(!ok&&!reasons.length) reasons.push('production build unavailable')
  console.log('G'+(i+1),names[i],ok?'PASS':'FAIL',reasons.join(', '))
})
if(!passed.every(Boolean)) process.exitCode=1
