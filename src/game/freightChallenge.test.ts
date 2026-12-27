import assert from 'node:assert/strict'
import {test} from 'node:test'
import {challengeInvite,challengeResult,platform,routeQuestions,scoreTarget,type Score} from './freightChallenge.ts'
import {raceSources,freightRound} from './race.ts'

test('the mountain challenge runs each choice from the same 42 t sample',()=>{
  const [sample]=raceSources([],false)
  assert.equal(sample.kg,42000)
  assert.equal(sample.startsTour,true)
  const freight=freightRound(sample.kg)
  assert.equal(freight.answers[freight.correct],'26.25 m')
  assert.deepEqual([platform.km,platform.bankedKm,platform.blocked?.name],[65,5,'Hauenstein'])
  const [bypass,climb]=routeQuestions
  assert.deepEqual([bypass.trip.km,bypass.trip.detourKm,bypass.trip.detourTravelKm],[65,40,5])
  assert.deepEqual([climb.trip.km,climb.trip.detourKm,climb.trip.bankedKm],[70,0,0])
  assert.equal(climb.trip.workoutEffects.at(-1)?.ascent,160)
  assert.equal(bypass.options[bypass.correct],'40 km')
  assert.equal(climb.options[climb.correct],'km 70')
  for(const q of routeQuestions)assert.equal(new Set(q.options).size,3)
})

test('all 27 tickets award one point per answer and compare each possible target including zero',()=>{
  const counts=[0,0,0,0]
  for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
    const guesses:[number,number,number]=[a,b,c]
    const hits=[a===1,b===1,c===2]
    const score=hits.filter(Boolean).length
    const result=challengeResult(guesses)
    assert.deepEqual(result.hits,hits)
    assert.equal(result.score,score)
    assert.equal(result.verdict,['Station cat','Bell ringer','Conductor','Stationmaster'][score])
    counts[score]++
    for(const target of [0,1,2,3] as Score[]){
      const vs=challengeResult(guesses,target)
      assert.equal(vs.score,score)
      assert.equal(vs.verdict,score===target?'It’s a tie!':score>target?'You win!':'Your friend wins!')
    }
  }
  assert.deepEqual(counts,[8,12,6,1])
})

test('only an explicit sample score travels in the fragment and only exact scores open a match',()=>{
  const site='https://example.invalid'
  const page=site+'/freight?other=value#old'
  assert.equal(challengeInvite(page).url,site+'/freight')
  for(const score of [0,1,2,3] as const){
    const {url,text}=challengeInvite(page,score)
    assert.equal(url,site+'/freight#score='+score)
    assert.equal(scoreTarget(new URL(url).hash),score)
    assert.ok(text.includes(score+'/3') && text.includes(score===3?'match':'beat'))
  }
  for(const malformed of ['#freight','','#score=4','#score=-1','#score=1.0','#score=02','#score=2&more','#score=%32','#score=1#score=3']){
    assert.equal(scoreTarget(malformed),undefined)
  }
})
