import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Hono} from 'hono'
import {challengePage} from './challenge.ts'

const shell='<html><head><script src="/assets/app.js"></script></head><body><div id="root"></div></body></html>'

test('the public past race has only the fictional invitation and never a result',async()=>{
  const app=new Hono().get('/past',challengePage(shell,'https://railway.example','past'))
  const first=await app.request('/past')
  const text=await first.text()
  assert.equal(first.headers.get('set-cookie'),null)
  assert.match(text,/https:\/\/railway.example\/past-preview.jpg/)
  assert.match(text,/<noscript>.*Race Your Past Self.*117 tonnes.*No account required/s)
  assert.doesNotMatch(text,/115 km|45 km|70 km|Hauenstein/)
  const again=await app.request('/past?from=other',{headers:{cookie:'demo=fake'}})
  assert.equal(await again.text(),text)
})

test('guests and returning players get the same spoiler-free invitation before scripts run',async()=>{
  const app=new Hono().get('/freight',challengePage(shell,'https://railway.example'))
  const invitation=await app.request('/freight')
  assert.equal(invitation.status,200)
  assert.match(invitation.headers.get('content-type')!,/text\/html/)
  assert.equal(invitation.headers.get('set-cookie'),null)
  const html=await invitation.text()
  assert.match(html,/property="og:url" content="https:\/\/railway.example\/freight"/)
  assert.match(html,/property="og:image" content="https:\/\/railway.example\/freight-preview.jpg"/)
  assert.match(html,/42 tonnes.*400-tonne train/)
  assert.doesNotMatch(html,/26\.25|70 km|station Wi-Fi/)
  assert.ok(html.includes('src="/assets/app.js"'))
  assert.ok(html.includes('<div id="root"></div>'))
  const second=await app.request('http://localhost/freight?from=synthetic',{headers:{cookie:'demo=fake'}})
  assert.equal(await second.text(),html)
})

test('the lunch race has a distinct public page and thumbnail with no record or spoiler',async()=>{
  const app=new Hono().get('/berta',challengePage(shell,'https://railway.example','berta'))
  const invitation=await app.request('/berta')
  assert.equal(invitation.status,200)
  assert.equal(invitation.headers.get('set-cookie'),null)
  assert.equal(invitation.headers.get('cache-control'),'no-cache')
  const html=await invitation.text()
  for(const tag of ['property="og:','name="twitter:']){
    assert.ok(html.includes(tag+'title" content="Beat Berta · Narvik or Bust"'))
    assert.ok(html.includes(tag+'image" content="https://railway.example/berta-preview.jpg"'))
    assert.ok(html.includes(tag+'image:alt" content="Berta, a cow'))
    assert.ok(html.includes(tag+'description" content="You lifted 42 tonnes. Can your 400-tonne train beat a hungry cow'))
  }
  assert.ok(html.includes('property="og:url" content="https://railway.example/berta"'))
  assert.match(html,/<noscript>.*berta-preview\.jpg.*Beat Berta.*hungry cow.*No account required/s)
  assert.doesNotMatch(html,/freight-preview|rail bike|8 t |4\.048|26\.25|95\.24|[Ll]osses|[Ww]ins/)
  const again=await app.request('https://another.example/berta?load=1234&score=3',{headers:{cookie:'demo=fake'}})
  assert.equal(await again.text(),html)
})

test('loopback demo uses relative links unless configured with a public HTTPS origin',async()=>{
  for(const value of [undefined,'','broken','http://example.org','https://example.org/private']){
    const app=new Hono().get('/freight',challengePage(shell,value))
    const html=await (await app.request('/freight')).text()
    assert.ok(html.includes('property="og:image" content="/freight-preview.jpg"'))
    assert.ok(html.includes('property="og:url" content="/freight"'))
    const lunch=new Hono().get('/berta',challengePage(shell,value,'berta'))
    const sample=await (await lunch.request('/berta')).text()
    assert.ok(sample.includes('property="og:image" content="/berta-preview.jpg"'))
    assert.ok(sample.includes('property="og:url" content="/berta"'))
  }
})
