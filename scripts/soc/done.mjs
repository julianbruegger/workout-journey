import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {sourceId} from './evidence.mjs'
import {contentGaps,projectGaps,reviewGaps} from './readiness.mjs'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const read=path=>existsSync(path)?readFileSync(path,'utf8'):''
const missing=[]
try {
  const head=git('rev-parse','HEAD')
  console.log('Commit',head)
  if(git('branch','--show-current')!=='night/breach-press') missing.push('Branch night/breach-press')
  if(git('status','--porcelain')) missing.push('Clean working tree with all work committed')
  const root='docs/soc/'
  const dir=root+'reviews/'
  const files=existsSync(dir)?readdirSync(dir).sort():[]
  const reports=files.filter(f=>/^\d+\.md$/.test(f)).map(f=>({id:f.slice(0,-3),text:read(dir+f)}))
  const content=files.filter(f=>/^content-\d+\.md$/.test(f)).map(f=>({id:f.slice(0,-3),text:read(dir+f)}))
  missing.push(...reviewGaps(reports,read(root+'REVIEWS.md'),read('docs/LESSONS_LOG.md'),content))
  const {catalog}=await import('../../src/soc/watch/briefs.ts')
  missing.push(...contentGaps(catalog,content.at(-1)?.text??''))
  missing.push(...projectGaps(read(root+'PROGRESS.md'),read(root+'MORNING_REPORT.md')))
  const verification=JSON.parse(read('test-results/watch-verify/result.json')||'{}')
  if(!verification.complete||verification.source!==sourceId()||verification.commit!==head||
     verification.passed?.length!==8||!verification.passed.every(v=>v===true)||
     verification.checks?.length!==8||!verification.checks.every(group=>group.length&&group.every(c=>c.ok&&c.code===0&&existsSync(c.log)))) {
    missing.push('G1–G8 in one complete soc:verify run at HEAD')
  }
} catch(error) {missing.push('Unreadable evidence: '+error.message)}
console.log('Local time',execFileSync('date',['+%F %T %Z'],{encoding:'utf8'}).trim())
for(const item of missing) console.log('-',item)
console.log('SOC_DONE='+(missing.length?'NO':'YES'))
if(missing.length) process.exitCode=1
