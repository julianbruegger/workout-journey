import {createHash} from 'node:crypto'

export const lines=['Return','Decisions','Learning','World','Pixel art','Progress','Fairness','Humour','Mobile']
const rows=md=>md.split('\n').filter(line=>line.startsWith('|')).map(line=>line.slice(1).split('|').map(s=>s.trim()))
function section(md,label) {
  return md.split('## '+label+'\n')[1]?.split('\n## ')[0].trim()
}

function findingIds(findings) {
  const lines=(findings??'').split('\n').filter(line=>/^\s*[-*]\s+P[12]\b/.test(line))
  const issues=lines.map(line=>line.match(/^- P[12] ([RC]\d+-F\d+)\b/)?.[1]).filter(Boolean)
  return {issues,complete:!!findings&&issues.length===lines.length&&new Set(issues).size===issues.length}
}

export function reviewStatus({id,text}) {
  const scores=rows(section(text,'Scores')??'')
  const values=lines.map(line=>{
    const matches=scores.filter(row=>row[0]===line)
    if(matches.length!==1||!matches[0][2]||!/^([1-5])$/.test(matches[0][1])) return 0
    return Number(matches[0][1])
  })
  const findings=section(text,'Findings')
  const repeated=section(text,'Repeat check')
  const reviewer=text.match(/^Reviewer: (\S+)/m)?.[1]
  const mean=values.reduce((n,v)=>n+v,0)/lines.length
  const {issues,complete}=findingIds(findings)
  return {id,reviewer,mean,values,issues,clear:!!reviewer&&!!repeated&&!!findings&&!/\bP[12]\b/.test(findings),
    scored:Math.min(...values)>=4&&mean>=4.5,
    complete}
}

export function reviewGaps(reports,index,lessons,contentReports=[]) {
  const missing=[]
  const reviews=reports.map(reviewStatus)
  const last=reviews.slice(-2)
  if(last.length!==2||last[0].reviewer===last[1].reviewer||!last.every(r=>r.clear))
    missing.push('Two consecutive independent reviews without P1 or P2 findings')
  if(last.length!==2||!last.every(r=>r.scored)) missing.push('Two reviews with all scores ≥4 and means ≥4.5')
  const log=lessons.replace(/```[\s\S]*?```/g,'')
  const independent=contentReports.map(({id,text})=>({id,...findingIds(section(text,'Findings'))}))
  for(const item of [...reviews,...independent]) {
    if(!index.includes('(reviews/'+item.id+'.md)')||!item.complete) missing.push('Review record '+item.id)
    for(const code of item.issues) {
      if(!log.split('\n').some(line=>line.startsWith('- Trigger:')&&line.split(/[^\w-]+/).includes(code)))
        missing.push('Lesson trigger '+code)
    }
  }
  if(!log.startsWith('# Lessons log')) missing.push('Lessons log')
  for(const entry of log.split(/^## /m).slice(1)) {
    const seen=Number(entry.match(/^- Seen: (\d+)$/m)?.[1])
    const check=entry.match(/^- Check: (.+)$/m)?.[1]?.trim()
    if(!(seen>=1)||seen>=2&&(!check||(/^(none|n\/a)\b/i.test(check)&&!/^none, because .+/i.test(check))))
      missing.push('Prevention check for '+entry.split(' ')[0])
  }
  return missing
}

export const catalogId=catalog=>createHash('sha256').update(JSON.stringify(catalog)).digest('hex')
export function contentGaps(catalog,report) {
  if(!report.includes('Catalog: '+catalogId(catalog))||!report.includes('\nOfficial sources: checked\n'))
    return ['Independent blind review with official sources for the current catalog']
  const answers=rows(report).filter(row=>row[0].includes('/'))
  const missing=[]
  let expected=0
  for(const brief of catalog) for(const [i,v] of brief.variants.entries()) {
    const id=brief.id+'/'+(i+1)
    expected++
    const matches=answers.filter(row=>row[0]===id)
    const key='ABCD'[v.responses.findIndex(r=>r.grade==='best')]
    const [row]=matches
    if(matches.length!==1||row[1]!==key||row[2]!=='PASS'||!row[3]) missing.push(id)
  }
  if(missing.length||answers.length!==expected) return ['Unresolved content review '+missing.join(', ')]
  return []
}

export function projectGaps(progress,report) {
  const gaps=[]
  for(const name of ['Next','Blocked']) {
    const body=section(progress,name)
    if(!body||body.split('\n').filter(Boolean).some(line=>!/^[-*] (?:None\.?$|Blocked by missing access\b)/.test(line)))
      gaps.push('Unresolved progress section '+name)
  }
  if(!report.trim()) gaps.push('Morning report')
  return gaps
}
