import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Hono } from 'hono'
import { privacyPage } from './privacy.ts'

function page(env: NodeJS.ProcessEnv = {}, enabled = false) {
  return new Hono().get('/privacy', privacyPage(env, enabled))
}

test('the public privacy page is readable without scripts or a session', async () => {
  const app = page()
  const response = await app.request('/privacy')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type')!, /text\/html/)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer')
  assert.match(response.headers.get('content-security-policy')!, /default-src 'none'/)
  assert.equal(response.headers.get('set-cookie'), null)
  const body = await response.text()
  assert.equal(await (await app.request('/privacy', { headers: { cookie: '__Host-journey=fixture' } })).text(), body)
  assert.doesNotMatch(body, /<script|<iframe|<form|\/api\/|https?:\/\//i)
  assert.match(body, /Hevy sign-in is currently off/)
  assert.match(body, /No retention period published/)
  assert.match(body, /Restart demo/)
  assert.match(body, /score after three sample questions.*total out of three/)
  assert.match(body, /Beat Berta links open sample workouts.*record against Berta stays out of the invitation/)
  assert.match(body, /No invitation includes your answers, account details or training data/)
  for (const [, id] of body.matchAll(/href="#([\w-]+)"/g)) assert.ok(body.includes('id="' + id + '"'))
})

test('linked mode explains session expiry and erasure without disclosing other settings', async () => {
  const app = page({
    PRIVACY_OPERATOR: 'Sample <Station> & Co',
    PRIVACY_CONTACT: '  hello@example.org  ',
    PRIVACY_BACKUP_RETENTION: '14 days',
    PRIVACY_NOTICE_URL: 'https://example.org/notice?language=en&region=eu',
    HEVY_CLIENT_ID: 'unrelated-setting',
  }, true)
  const body = await (await app.request('/privacy')).text()
  assert.doesNotMatch(body, /currently off|unrelated-setting|<Station>/)
  assert.match(body, /Sample &lt;Station&gt; &amp; Co/)
  assert.match(body, /<dd>hello@example.org<\/dd>/)
  assert.match(body, /<dd>14 days<\/dd>/)
  assert.ok(body.includes('href="https://example.org/notice?language=en&amp;region=eu"'))
  assert.match(body, /10 minutes/)
  assert.match(body, /30 days/)
  assert.match(body, /Sign out.*syncing continues/)
  assert.match(body, /My Hevy.*Disconnect &amp; erase.*Confirm &amp; erase.*active database/)
  assert.match(body, /revoke access at Hevy.*Apps and AI plugins.*later sync/)
  assert.match(body, /backups may retain copies/)
})

test('both deployment modes explain the read permissions, discarded fields and optional proxy', async () => {
  for (const enabled of [false,true]) {
    const body = await (await page({},enabled).request('/privacy')).text()
    const hevy = body.match(/<section id="hevy">([\s\S]+?)<\/section>/)?.[1]
    assert.ok(hevy)
    assert.match(hevy, /operator’s server receives your Hevy account ID/)
    assert.match(hevy, /username.*profile picture.*discards both.*never downloads/)
    assert.deepEqual([...hevy.matchAll(/<code>(.*?)<\/code>/g)].map(m=>m[1]), ['read-workout','read-exercise'])
    assert.match(hevy, /recent edits and deletions.*total workout count.*exercise templates/)
    assert.match(hevy, /exercise history and pinned notes.*never requests those separately.*discards notes/)
    assert.match(body, /If the site uses Cloudflare as a proxy.*responses pass through Cloudflare.*workout summaries/)
  }
})

test('only an absolute HTTPS operator notice without embedded credentials becomes a link', async () => {
  for (const value of ['broken', '/relative', 'http://example.org', 'https://sample@example.org', 'javascript:void(0)']) {
    const body = await (await page({ PRIVACY_NOTICE_URL: value }).request('/privacy')).text()
    assert.doesNotMatch(body, /Read the operator’s privacy notice/)
  }
})
