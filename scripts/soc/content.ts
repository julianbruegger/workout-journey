import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {isIPv4} from 'node:net'
import {briefs,catalog,majors,technique,techniqueNames,type Brief} from '../../src/soc/watch/briefs.ts'
import {connections,rooms,rules} from '../../src/soc/watch/rules.ts'

function fictional(text:string) {
  for(const [ip] of text.matchAll(/\b\d+(?:\.\d+){3}\b/g)) {
    assert.ok(isIPv4(ip)&&/^(?:192\.0\.2|198\.51\.100|203\.0\.113|10\.\d+|172\.(?:1[6-9]|2\d|3[01])|192\.168)\./.test(ip),ip)
  }
  for(const [host] of text.toLowerCase().matchAll(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/g)) {
    assert.ok(host==='example.com'||host.endsWith('.example.com')||host.endsWith('.example'),host)
  }
  assert.doesNotMatch(text,/\b[\da-f]{1,4}:(?:[\da-f]{0,4}:){2,}/i)
}

function prose(line:string) {
  assert.ok(typeof line==='string'&&line.trim().length>0)
  fictional(line)
}
function schema(b:Brief) {
  assert.match(b.id,/^[a-z]+(-[123])?$/)
  assert.ok(rooms.includes(b.room)&&Object.hasOwn(rules.price,b.severity))
  assert.ok((connections[b.room] as readonly string[]).includes(b.target),b.id)
  assert.equal(b.severity==='Major',!!b.major)
  prose(b.title)
  prose(b.summary)
  if(b.technique!==null) assert.match(b.technique,/^T\d{4}(?:\.\d{3})?$/)
  assert.equal(b.variants.length,2,b.id)
  assert.notDeepEqual(b.variants[0].evidence,b.variants[1].evidence)
  for(const v of b.variants) {
    assert.ok(v.evidence.length>=3&&v.evidence.length<=5,b.id)
    assert.equal(new Set(v.evidence).size,v.evidence.length)
    v.evidence.forEach(prose)
    const mapping=technique(b,v)
    if(mapping!==null) assert.match(mapping,/^T\d{4}(?:\.\d{3})?$/)
    if(mapping!==null) assert.ok(Object.hasOwn(techniqueNames,mapping),b.id+' needs a verified technique name')
    if(v.falsePositive) assert.equal(mapping,null,b.id+' has a benign variant')
    if(v.evidence.some(line=>/\blink(?:s)?\b/i.test(line))&&!v.falsePositive&&b.room==='Mail Gateway') {
      assert.equal(mapping,'T1566.002',b.id+' needs a mail link mapping')
    }
    prose(v.lesson)
    assert.ok(v.lesson.trim().split(/\s+/).length<=25,b.id)
    assert.deepEqual(v.responses.map(r=>r.grade).sort(),['acceptable','best','wrong','wrong'])
    assert.equal(new Set(v.responses.map(r=>r.text)).size,4)
    for(const r of v.responses) {
      prose(r.text)
      prose(r.why)
      assert.notEqual(r.text,r.why)
    }
    if(v.falsePositive) assert.match(v.responses.find(r=>r.grade==='best')!.text,/^Close /)
  }
}

assert.ok(briefs.length>=12&&majors.length>=1)
for(const room of rooms) assert.ok(briefs.filter(b=>b.room===room).length>=2,room)
assert.equal(new Set(catalog.map(b=>b.id)).size,catalog.length)
assert.equal(new Set(majors.map(stages=>stages[0].major)).size,majors.length)
for(const stages of majors) {
  assert.equal(stages.length,rules.majorStages)
  assert.ok(new Set(stages.map(s=>s.room)).size>1)
  stages.forEach((s,index)=>{
    assert.ok(s.major&&s.major===stages[0].major)
    if(index>0) assert.equal(stages[index-1].target,s.room)
  })
}
catalog.forEach(schema)
const changed=briefs.filter(b=>new Set(b.variants.map(v=>v.responses.find(r=>r.grade==='best')!.text)).size===2)
assert.ok(changed.length>=briefs.length/2)
assert.ok(briefs.filter(b=>b.variants.some(v=>v.falsePositive)).length>=4)
const variants=catalog.flatMap(b=>b.variants)
const positions=[0,1,2,3].map(i=>variants.filter(v=>v.responses[i].grade==='best').length)
assert.ok(positions.every(count=>count>=variants.length/8&&count<=variants.length*0.4))
const longest=variants.filter(v=>v.responses.find(r=>r.grade==='best')!.text.length===Math.max(...v.responses.map(r=>r.text.length)))
assert.ok(longest.length<variants.length/2)

// The blind reviewer receives only the player-facing clues and unmarked
// options. Keep the graded key, lessons and follow-up text out of this file.
const blind=catalog.flatMap(b=>b.variants.map((v,index)=>({
  id:b.id+'/'+(index+1),room:b.room,title:b.title,summary:b.summary,
  evidence:v.evidence,options:v.responses.map(r=>r.text),
})))
assert.doesNotMatch(JSON.stringify(blind),/"(grade|why|falsePositive|lesson|target|technique)":/)
mkdirSync('test-results/watch-content',{recursive:true})
writeFileSync('test-results/watch-content/blind.json',JSON.stringify(blind,null,2)+'\n')
// Only after the checker has recorded all decisions, supply the technical
// claims and mappings separately, without option letters or grades.
const claims=catalog.flatMap(b=>b.variants.map((v,index)=>({
  id:b.id+'/'+(index+1),technique:technique(b,v),statements:[v.lesson,...v.responses.map(r=>r.why)].sort(),
})))
assert.doesNotMatch(JSON.stringify(claims),/"(grade|options|falsePositive|responses|target)":/)
writeFileSync('test-results/watch-content/claims.json',JSON.stringify(claims,null,2)+'\n')
console.log(briefs.length,'routine,',majors.length,'major,',variants.length,'evidence sets,',changed.length,'routine answers change')
console.log('Best positions',positions,'longest',longest.length,'unmarked entries',blind.length)
