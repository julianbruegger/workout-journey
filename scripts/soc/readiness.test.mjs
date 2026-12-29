import test from 'node:test'
import assert from 'node:assert/strict'
import {lines,reviewGaps,projectGaps,catalogId,contentGaps} from './readiness.mjs'

const make=(id,reviewer,score=5,findings='None.')=>({id,text:[
  'Reviewer: '+reviewer,'## Scores',...lines.map(line=>'| '+line+' | '+score+' | observed |'),
  '## Findings',findings,'## Repeat check','Compared with the lessons log.',
].join('\n')})
const links='[One](reviews/01.md) [Two](reviews/02.md) [Three](reviews/03.md)'
const log='# Lessons log\n## L-001 Example\n- Trigger: R01-F1\n- Check: scripts/soc/readiness.test.mjs\n- Seen: 2\n'
test('readiness rejects a shared reviewer, low score, low mean, missing evidence and repeated lessons without checks',()=>{
  const one=make('01','first'),two=make('02','second')
  const gaps=(a,b)=>reviewGaps([a,b],links,log)
  assert.deepEqual(gaps(one,two),[])
  assert.ok(gaps(one,make('02','first')).length)
  assert.ok(gaps(one,make('02','second',4)).length)
  assert.ok(gaps(one,{...two,text:two.text.replace('5','3')}).length)
  assert.ok(gaps(one,{...two,text:two.text.replace('observed','')}).length)
  const failed=make('01','earlier',5,'- P1 R01-F1 Issue')
  const three=make('03','third')
  assert.ok(gaps(failed,two).length)
  assert.deepEqual(reviewGaps([failed,two,three],links,log),[])
  assert.ok(reviewGaps([failed,two,three],links,log.replace('R01-F1','R01-F11')).length)
  assert.ok(reviewGaps([failed,two,three],links,log.replace('scripts/soc/readiness.test.mjs','none')).length)
})
test('readiness checks content against each current variant and the official source record',()=>{
  const catalog=[{id:'mock',variants:[{responses:[{grade:'wrong'},{grade:'best'}]}]}]
  const answer='Catalog: '+catalogId(catalog)+'\nOfficial sources: checked\n| mock/1 | B | PASS | cited |'
  assert.deepEqual(contentGaps(catalog,answer),[])
  for(const broken of [answer.replace('B','D'),answer.replace('checked','pending'),answer.replace('PASS','OPEN'),answer+'\n'+answer,''])
    assert.ok(contentGaps(catalog,broken).length)
  assert.ok(contentGaps([{...catalog[0],title:'changed'}],answer).length)
})
test('only documented access gaps may remain and a report is mandatory',()=>{
  const progress='## Next\n- None.\n## Blocked\n- Blocked by missing access to a test account.\n## Last gates\n- Complete.'
  assert.deepEqual(projectGaps(progress,'Hand-off'),[])
  assert.ok(projectGaps(progress.replace('None.','More work'),'Hand-off').length)
  assert.ok(projectGaps(progress,'').length)
})
