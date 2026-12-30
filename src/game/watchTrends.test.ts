import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compare,dayKey,localCalendar,observations} from '../soc/watch/trends.ts'
import publication from '../soc/watch/publications.json' with {type:'json'}

const ms=86400000
const days=Array.from({length:84},(_,i)=>({day:i+1,count:i+1,examples:[]}))

test('workout dates deduplicate after timezone conversion and never invent unobserved history',()=>{
  const prior=process.env.TZ
  try {
    process.env.TZ='America/New_York'
    const dates=[41*ms+23*3600000,42*ms+3600000,48*ms+14*3600000,49*ms+14*3600000]
    const rows=observations(days,dates,28,49)
    assert.equal(rows[0].day,41)
    assert.equal(rows.at(-1)?.day,48)
    assert.deepEqual(rows.filter(d=>d.gym).map(d=>d.day),[41,48])
    assert.deepEqual(observations(days,[],28,49),[])
    assert.ok(observations(days,null,28,49).some(d=>d.gym))
    assert.equal(compare(rows).r,null)
  } finally {
    if(prior===undefined) delete process.env.TZ
    else process.env.TZ=prior
  }
})

test('point-biserial coefficient, no variance and same-weekday baseline',()=>{
  const group=days.slice(0,14).map((d,i)=>({...d,gym:i<7,count:i<7?15:5}))
  const a=compare(group)
  assert.equal(a.gym,7)
  assert.equal(a.trained,15)
  assert.equal(a.other,5)
  assert.equal(a.adjusted,10)
  assert.ok(Math.abs(a.r!-1)<1e-10)
  assert.ok(Math.abs(compare(group.map(d=>({...d,gym:!d.gym}))).r!+1)<1e-10)
  assert.equal(compare(group.map(d=>({...d,count:1}))).r,null)
  assert.equal(compare(group.map(d=>({...d,gym:true}))).difference,null)
  assert.equal(compare([]).r,null)
  const schedule=days.map(d=>({...d,gym:d.day%7===4,count:d.day%7===4?125:10}))
  assert.equal(compare(schedule).adjusted,null)
  schedule[3].gym=false
  assert.ok(compare(schedule).difference!>90)
  assert.equal(compare(schedule).adjusted,0)
})

test('local CVE calendar includes 23-hour and 25-hour days and quarter-hour boundaries',()=>{
  const prior=process.env.TZ
  try {
    const sample={start:'2026-01-01',until:'2027-01-01',counts:Array(365*96).fill(1),examples:{}}
    process.env.TZ='UTC'
    assert.equal(localCalendar(sample).length,365)
    process.env.TZ='Europe/Zurich'
    const calendar=localCalendar(sample)
    assert.equal(calendar.find(d=>dayKey(d.day)==='2026-03-29')!.count,92)
    assert.equal(calendar.find(d=>dayKey(d.day)==='2026-10-25')!.count,100)
    process.env.TZ='Asia/Kathmandu'
    const local=localCalendar({...sample,examples:{72:'previous',73:'next'}})
    assert.equal(dayKey(local[0].day),'2026-01-02')
    assert.deepEqual(local[0].examples,['next'])
    assert.equal(local[0].count,96)
  } finally {
    if(prior===undefined) delete process.env.TZ
    else process.env.TZ=prior
  }
})

test('published snapshot carries only aggregate slots with real reference IDs and source metadata',()=>{
  assert.match(publication.release,/^cve_\d{4}-\d\d-\d\d_\d{4}Z$/)
  assert.match(publication.sha256,/^[0-9a-f]{64}$/)
  assert.equal(publication.counts.length,96*(Date.parse(publication.until)-Date.parse(publication.start))/ms)
  assert.ok(publication.counts.every(n=>Number.isInteger(n)&&n>=0))
  assert.ok(publication.counts.reduce((a,b)=>a+b)>10000)
  for(const [bucket,id] of Object.entries(publication.examples)) {
    assert.match(id,/^CVE-\d{4}-\d{4,}$/)
    assert.ok(publication.counts[Number(bucket)]>0)
  }
  assert.ok(localCalendar(publication).length>=364)
})
