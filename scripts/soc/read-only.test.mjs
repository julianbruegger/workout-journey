import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {parseSync} from 'vite'

test('game requests use only the read-only local summary path',()=>{
  let count=0
  for (const file of readdirSync('src/soc',{recursive:true}).filter(f=>/\.tsx?$/.test(f))) {
    const body=readFileSync('src/soc/'+file,'utf8')
    assert.doesNotMatch(body,/\bhevy\.com\b|XMLHttpRequest|sendBeacon|WebSocket|\baxios\b/i,file)
    const {program,errors}=parseSync(file,body)
    assert.deepEqual(errors,[])
    function check(node) {
      if(!node||typeof node!=='object') return
      if(node.type==='CallExpression'&&(node.callee.name==='fetch'||node.callee.property?.name==='fetch')) {
        count++
        assert.equal(node.arguments[0].value,'/api/soc/workouts',file)
        const options=node.arguments[1]
        if(options) {
          assert.equal(options.type,'ObjectExpression')
          for(const prop of options.properties) {
            assert.equal(prop.type,'Property')
            assert.equal(prop.computed,false)
            assert.ok(['cache','headers','signal'].includes(prop.key.name),file)
          }
        }
      }
      Object.values(node).forEach(check)
    }
    check(program)
  }
  assert.ok(count>0)
  const server=readFileSync('server/hevy/routes.ts','utf8')
  const endpoint=server.split("api.get('/soc/workouts',")[1].split("api.get('/account',")[0]
  assert.match(endpoint,/await store\.workouts\(user\)/)
  assert.doesNotMatch(endpoint,/\b(?:send|fetch|hevy)\b|store\.(?!workouts\b)/)
})
