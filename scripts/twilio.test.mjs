// Run with `npm test`. The Twilio helpers on their own: which signatures are accepted, and what a reply looks like.
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { isFromTwilio, twilioSignature, twiml } from '../netlify/lib/twilio.ts'

const URL_ = 'https://arynlynn.com/api/sms'
const params = { Body: 'yes', From: '+15551234567', MessageSid: 'SM1' }
const signed = (token) => createHmac('sha1', token).update(URL_ + 'Bodyyes' + 'From+15551234567' + 'MessageSidSM1').digest('base64')

test('accepts the signature Twilio would send', async () => {
  assert.equal(await isFromTwilio('secret-token', URL_, params, signed('secret-token')), true)
})

test('refuses a forged signature of the same length, differing in one character', async () => {
  const real = signed('secret-token')
  // Every SHA-1 signature is 28 characters, so a forgery can always match the length.
  const forged = (real[0] === 'A' ? 'B' : 'A') + real.slice(1)
  assert.equal(forged.length, real.length)
  assert.equal(await isFromTwilio('secret-token', URL_, params, forged), false)
  const lastWrong = real.slice(0, -2) + (real.at(-2) === 'A' ? 'B' : 'A') + real.at(-1)
  assert.equal(await isFromTwilio('secret-token', URL_, params, lastWrong), false)
})

test('refuses a signature that is the real one plus extra characters', async () => {
  assert.equal(await isFromTwilio('secret-token', URL_, params, signed('secret-token') + 'A'), false)
})

test('with no auth token set, every text is refused cleanly, even one signed with an empty key', async () => {
  // Without the check, Web Crypto throws on an empty key and the function fails instead of answering 403.
  assert.equal(await isFromTwilio('', URL_, params, signed('')), false)
  assert.equal(await isFromTwilio('', URL_, params, 'anything'), false)
})

test('a request with no signature is refused', async () => {
  assert.equal(await isFromTwilio('secret-token', URL_, params, null), false)
  assert.equal(await isFromTwilio('secret-token', URL_, params, ''), false)
})

test('a reply is TwiML, never cached, with every XML special character escaped', async () => {
  const response = twiml(`Tom & Jerry's "best" <wine>`)
  assert.equal(response.headers.get('content-type'), 'text/xml; charset=utf-8')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(
    await response.text(),
    '<?xml version="1.0" encoding="UTF-8"?><Response><Message>Tom &amp; Jerry&apos;s &quot;best&quot; &lt;wine&gt;</Message></Response>',
  )
})

test('no message means an empty reply, so Twilio sends nothing', async () => {
  const response = twiml()
  assert.equal(response.headers.get('content-type'), 'text/xml; charset=utf-8')
  assert.equal(await response.text(), '<?xml version="1.0" encoding="UTF-8"?><Response/>')
})
