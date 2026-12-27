import { test } from 'node:test'
import assert from 'node:assert/strict'
import { csv, mergeReadings, parseCsv, reading } from './measurements.ts'

const date='2026-12-01'
test('manual readings require a real date and at least one valid number',()=>{
  for (const bad of ['2026-02-29','2026-12-02','1/1/22','']) assert.throws(()=>reading(bad,{arm:30},date))
  for (const bad of ['','-1','0','1.002','120','NaN','1e2']) assert.throws(()=>reading(date,{fat:bad},date))
  assert.deepEqual(reading(date,{weight:'75',thigh:'53.75',chest:''},date),{date,weight:75,thigh:53.75})
})

test('CSV round trip preserves units, sides and missing values, merging only supplied fields',()=>{
  const list=[{date:'2026-10-02',leftArm:30,rightArm:31},{date,weight:75,fat:20,waist:82.1}]
  assert.deepEqual(parseCsv(csv(list),date),list)
  const imported=parseCsv('Date;Weight (kg);Body fat (%);Left arm (cm)\n"2026-12-01";74;;30\n2026-10-01;75.1;19.5;',date)
  assert.deepEqual(mergeReadings(list,imported),[imported[1],list[0],{date,weight:74,fat:20,waist:82.1,leftArm:30}])
})

test('CSV rejects mismatched units, duplicates, incomplete rows and invalid values',()=>{
  for(const content of ['date,weight (lb)\n2026-01-01,150','date,weight,weight (kg)\n2026-01-01,72,63',
    'Date,Weight\n2026-01-01,80\n2026-01-01,70','Date,Weight\n2026-01-01,80\n2026-02-01,-4',
    'Date,Waist\n2026-01-01','Date,Weight','Date,Waist\n2026-01-01,=2+2'])
    assert.throws(()=>parseCsv(content,date))
})
