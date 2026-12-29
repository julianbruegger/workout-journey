import assert from 'node:assert/strict'
import test from 'node:test'
import {findings, sites, severities} from './socFindings.ts'
import {network, readActions, resolve, responses, sampleCredits, startingCredits, stationProgress, workoutCredits, type Action} from './soc.ts'

test('six stations have eight distinct cases each with one valid response', () => {
  assert.equal(new Set(findings.map(f => f.id)).size, 48)
  assert.equal(new Set(findings.map(f => f.title)).size, 48)
  for (const site of sites) assert.equal(findings.filter(f => f.site===site).length, 8)
  assert.deepEqual(severities.map(s=>findings.filter(f=>f.severity===s).length), [6,12,18,12])
  for (const f of findings) {
    const options = responses(f)
    assert.equal(options.length, 3)
    assert.equal(new Set(options).size, 3)
    assert.ok(options.includes(f.fix))
    assert.deepEqual(options, responses(f))
  }
})

test('credits use counted sets or volume, combine leg and other kg and cap each workout', () => {
  const empty = {at:0, legs:0, other:0}
  assert.equal(workoutCredits(empty), 0)
  assert.equal(workoutCredits({...empty, sets:{arms:0}}), 0)
  assert.equal(workoutCredits({...empty, sets:{arms:1}}), 1)
  assert.equal(workoutCredits({...empty, legs:999.99}), 1)
  assert.equal(workoutCredits({...empty, legs:999.99, other:0.01}), 2)
  assert.equal(workoutCredits({...empty, legs:6000, other:5000}), sampleCredits)
  assert.equal(workoutCredits({...empty, other:42000}), 12)
  assert.equal(workoutCredits({...empty, legs:48000}), 12)
})

test('patches and remaining prices follow saved fixes independently of current credit balance', () => {
  const start = stationProgress(findings)
  assert.equal(new Set(start.map(s=>s.patch)).size, sites.length)
  assert.equal(new Set(start.map(s=>s.name)).size, sites.length)
  assert.deepEqual(start.map(s=>s.cost), [30,43,8,20,43,30])
  const dock = start.find(s=>s.site==='Hamburg')!
  assert.equal(dock.cost, startingCredits)
  const ids = dock.remaining.map(f=>f.id)
  for (let i=0; i<=ids.length; i++) {
    const actions = readActions(JSON.stringify([...ids.slice(0,i),'sample']))
    const crews = stationProgress(network(actions,0).open)
    const equipment = crews.find(s=>s.site==='Hamburg')!
    assert.deepEqual(crews,stationProgress(network(actions,100).open))
    assert.equal(equipment.repaired,i)
    assert.equal(equipment.cost,8-i)
    assert.deepEqual(crews.filter(s=>!s.remaining.length).map(s=>s.patch),i===8?['Dock Watch']:[])
  }
})

test('only a correct affordable repair spends credits, and edits cannot undo a completed fix', () => {
  const [first, second] = findings
  const actions: Action[] = []
  assert.equal(network(actions,0).balance, 8)
  assert.equal(resolve(actions,0,first,second.fix),actions)
  const one = resolve(actions,0,first,first.fix)
  assert.deepEqual(one,[1048])
  assert.equal(network(one,0).balance,0)
  assert.equal(resolve(one,12,first,first.fix),one)
  assert.equal(resolve(one,7,second,second.fix),one)
  const two = resolve(one,8,second,second.fix)
  assert.equal(network(two,0).balance,-8)
  assert.equal(network(two,0).open.length,46)
  assert.equal(network([...two,'sample'],0).balance,4)
})

test('sample workouts alone can secure the whole network and progress survives loading', () => {
  let actions: Action[] = []
  for (const f of findings) {
    if (network(actions,0).balance < f.cost) {
      assert.ok(network(actions,0).canPractice)
      actions.push('sample')
    }
    actions = resolve(actions,0,f,f.fix)
    assert.deepEqual(readActions(JSON.stringify(actions)),actions)
  }
  const final = network(actions,0)
  assert.deepEqual(final,{open:[],spent:174,practice:168,balance:2,canPractice:false})
})

test('malformed storage, unknown repairs, duplicates and excess samples are ignored', () => {
  for (const raw of [null, 'bad', '{}', '[null]', '[999]', '[1048,1048]', JSON.stringify(Array(15).fill('sample'))]) {
    assert.deepEqual(readActions(raw),[])
  }
})
