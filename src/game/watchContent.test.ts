import assert from 'node:assert/strict'
import test from 'node:test'
import {assign,briefs,majors,report,reveal} from '../soc/watch/briefs.ts'
import {advance,balance,openIncident,respond} from '../soc/watch/engine.ts'
import {assignOpen,fresh,parseSave} from '../soc/watch/save.ts'
import {rooms} from '../soc/watch/rules.ts'

test('every location uses its own reports and alternates only on first reading',()=>{
  for(const room of rooms) {
    const session=fresh(Date.now(),null,0)
    const s=session.watch
    const brief=briefs.find(b=>b.room===room)!
    for(let round=0;round<6;round++) {
      s.open=[]
      const i=openIncident(s,'Low','routine',room)!
      assignOpen(session)
      assert.equal(report(session,i).brief.room,room)
      assign(session,i,brief)
      if(round===0) continue
      reveal(session,i.id)
      reveal(session,i.id)
      assert.equal(report(session,i).details,brief.variants[(round-1)%2])
      assert.equal(session.counts[brief.id],round)
    }
  }
})

test('three distinct major stories progress through connected rooms with persistent evidence',()=>{
  assert.equal(majors.length,3)
  for(const [n,stages] of majors.entries()) {
    const session=fresh(Date.now(),null,0)
    const s=session.watch
    s.open=[]
    s.majors=n
    advance(s,s.day,[{day:s.day,key:'demo',volume:0}])
    const i=openIncident(s,'Major','major','Network Core')!
    const start=balance(s)
    for(const [stage,b] of stages.entries()) {
      assignOpen(session)
      reveal(session,i.id)
      assert.equal(i.stage,stage+1)
      assert.equal(i.room,b.room)
      assert.equal(report(session,i).brief,b)
      assert.ok(parseSave(JSON.stringify(session)))
      assert.ok(respond(s,i.id,'best'))
    }
    assert.equal(s.majors,n+1)
    assert.equal(start-balance(s),240)
    assert.equal(s.open.length,0)
  }
})

test('the shared display alert leaves the size of the outage to the evidence',()=>{
  const opening=majors.flat().find(b=>b.id==='signal-1')!
  assert.match(opening.summary,/gap in the station display reports/)
  assert.match(opening.variants[0].evidence.join(' '),/All other screens still report/)
  assert.match(opening.variants[1].evidence.join(' '),/All twelve reporting agents/)
})

test('shared case summaries leave delivery and device counts to the individual reports',()=>{
  const invitation=majors.flat().find(b=>b.id==='lantern-1')!
  assert.match(invitation.summary,/targets train crews/)
  assert.match(invitation.variants[1].evidence.join(' '),/No copies were delivered/)
  const warning=briefs.find(b=>b.id==='certificate')!
  assert.doesNotMatch(warning.summary,/tablets/i)
  assert.match(warning.variants[1].evidence.join(' '),/Only one tablet/)
  const request=briefs.find(b=>b.id==='consent')!.variants[1]
  assert.match(request.evidence.join(' '),/read all mailbox messages.*free\/busy/)
})

test('the freight alert and its debrief agree about a transfer in progress',()=>{
  const copy=briefs.find(b=>b.id==='freight')!.variants[0]
  assert.match(copy.evidence.join(' '),/still running.*bytes sent so far/)
  assert.doesNotMatch(copy.responses.map(r=>r.why).join(' '),/complete[d]? transfer|finished copy/i)
  assert.match(copy.responses.find(r=>r.grade==='best')!.why,/copy continues/)
})
