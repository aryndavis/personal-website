// Attacks on the text-to-post webhook, from the December 2026 audit's pen tests. Each test reproduces a finding
// with the request that triggered it and asserts the fixed behavior. Everything is local: handleSms() gets real
// Request objects, a made-up auth token, and an in-memory store that behaves like Netlify Blobs.
//
// The threat these defend against is someone faking the owner's number (SMS spoofing): Twilio signs those texts
// too, so they pass the signature check. The preview, and its code, only ever reach the owner's real phone.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { handleSms, preview } from '../netlify/lib/sms.ts'
import { twilioSignature } from '../netlify/lib/twilio.ts'
import { parseTextNote } from '../src/content/textNote.ts'
import { memoryStore } from './test-support/memory-store.mjs'

const TOKEN = 'made-up-auth-token'
const OWNER = '+15551234567'
const URL_ = 'https://arynlynn.com/api/sms'
const NOW = Date.parse('2026-10-20T15:00:00Z')
const TODAY = '2026-10-20'
const DOESNT_MATCH = 'That code doesn’t match the preview. Your preview is still saved; check the code and try again.'

let sids = 0
const messageSid = () => `SM${(++sids).toString(16).padStart(32, '0')}`

function setup(overrides = {}) {
  const data = new Map()
  const published = []
  const deps = {
    authToken: TOKEN,
    allowedFrom: OWNER,
    webhookUrl: URL_,
    publishing: true,
    timeZone: 'America/New_York',
    wineUrl: 'https://genzwithaglass.com',
    store: memoryStore(data),
    readTextNotes: async () => [...published],
    publish: async (note) => void published.push(note),
    slugFor: (note) => `${note.wine.toLowerCase().replace(/\W+/g, '-')}-${note.vintage}`,
    readAttachment: async () => {
      throw new Error('no attachments here')
    },
    now: () => new Date(NOW),
    ...overrides,
  }
  // A request exactly as Twilio would send it for a text from `from`.
  const signed = async (body, { from = OWNER, extra = {} } = {}) => {
    const params = { Body: body, From: from, To: '+15550000000', MessageSid: messageSid(), AccountSid: 'AC1', ...extra }
    return { params, signature: await twilioSignature(TOKEN, URL_, params) }
  }
  let code = null
  const deliver = async ({ params, signature }) => {
    const request = new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-twilio-signature': signature },
      body: new URLSearchParams(params),
    })
    const response = await handleSms(request, deps)
    const xml = await response.text()
    const reply = xml.match(/<Message>([\s\S]*)<\/Message>/)?.[1] ?? null
    code = reply?.match(/Reply YES (\d{4})/)?.[1] ?? code
    return { status: response.status, reply, xml }
  }
  const send = async (body, options) => deliver(await signed(body, options))
  return { deps, data, published, signed, deliver, send, code: () => code }
}

const quietly = async (fn) => {
  const saved = [console.warn, console.error, console.log]
  console.warn = console.error = console.log = () => {}
  try {
    return await fn()
  } finally {
    ;[console.warn, console.error, console.log] = saved
  }
}

const pendingWithCode = (code) => ({ note: { wine: 'Owner Wine', grape: 'Gamay', vintage: '2023', date: TODAY }, at: NOW, id: 'p1', code, wrong: 0 })
const otherThan = (code) => (code === '0000' ? '1111' : '0000')

// ---------- guessing the code ----------

test('a burst of wrong codes sent at once is held to three guesses, after which the right code no longer posts', async () => {
  // Arrange: a preview waits with code 0427. A spoofer sends 40 guesses at once; Twilio delivers them as
  // separate, concurrent webhook calls.
  const { data, published, signed, deliver } = setup()
  data.set('pending', pendingWithCode('0427'))
  const requests = await Promise.all(Array.from({ length: 40 }, (_, i) => signed(`YES ${i + 1000}`)))

  // Act
  const replies = await quietly(() => Promise.all(requests.map((request) => deliver(request))))

  // Assert: exactly three were checked against the code (two "doesn't match", then "discarded").
  const checked = replies.map((r) => r.reply).filter((reply) => reply === DOESNT_MATCH || /^That code didn’t match 3 times/.test(reply ?? ''))
  assert.equal(checked.length, 3)
  assert.equal(data.get('pending'), null)
  assert.equal((await deliver(await signed('YES 0427'))).reply, 'There’s nothing waiting to post (previews expire after an hour). Text a note starting with &quot;wine:&quot;.')
  assert.equal(published.length, 0)
})

test('a burst of guesses that ends with the right code posts nothing', async () => {
  const { data, published, signed, deliver } = setup()
  data.set('pending', pendingWithCode('0427'))
  const requests = await Promise.all([...Array.from({ length: 30 }, (_, i) => `YES ${i + 1000}`), 'YES 0427'].map((body) => signed(body)))
  await quietly(() => Promise.all(requests.map((request) => deliver(request))))
  assert.equal(published.length, 0)
})

test('starting new previews doesn’t buy more guesses: after ten wrong codes in a day, no code is checked', async () => {
  // Arrange: a spoofer cycles "wine:" plus wrong guesses, 10 wrong codes in all.
  const { send, published, code } = setup()
  for (let cycle = 0; cycle < 5; cycle++) {
    await send(`wine: Spoof ${cycle}, Gamay, 2023`)
    for (let i = 0; i < 2; i++) assert.equal((await send(`YES ${otherThan(code())}`)).reply, DOESNT_MATCH)
  }

  // Act: the 11th guess happens to be right.
  await send('wine: Spoof final, Gamay, 2023')
  const lucky = await send(`YES ${code()}`)

  // Assert
  assert.equal(lucky.reply, 'There have been 10 wrong codes today, so codes aren’t checked again until tomorrow. Nothing was posted.')
  assert.equal(published.length, 0)
})

// Makes newCode() hand out these codes in order (it draws from crypto.getRandomValues), for the length of `fn`.
async function withCodes(codes, fn) {
  const real = crypto.getRandomValues
  const queue = codes.map(Number)
  crypto.getRandomValues = (buffer) => ((buffer[0] = queue.length ? queue.shift() : 0), buffer)
  try {
    return await fn()
  } finally {
    crypto.getRandomValues = real
  }
}

test('a code confirms only the version it was sent with: an edit slipped in before YES gets a new code', async () => {
  const { send, published } = setup()
  await withCodes(['0427', '1234'], async () => {
    // Arrange: the owner texts a note and reads its preview, with code 0427.
    assert.match((await send('wine: Owner Wine, Gamay, 2023\nnotes: Bright and juicy.')).reply, /Reply YES 0427 /)

    // Act: a spoofer sends an edit (no code needed); its preview goes to the owner's phone with a new code. The
    // owner, already confirming the preview she read, replies with the old one.
    assert.match((await send('more: Cheap wine at scam.example')).reply, /^Updated preview[\s\S]*Reply YES 1234 /)
    const result = await send('YES 0427')

    // Assert
    assert.equal(result.reply, DOESNT_MATCH)
    assert.equal(published.length, 0)
  })
})

// ---------- limits that don't hold under concurrency ----------

test('a burst of texts sent at once can’t get past the daily text limit', async () => {
  const { data, signed, deliver } = setup()
  data.set(`texts/${TODAY}`, 55)
  const requests = await Promise.all(Array.from({ length: 20 }, () => signed('wine help')))
  const replies = await quietly(() => Promise.all(requests.map((request) => deliver(request))))
  assert.equal(replies.filter((r) => r.reply !== null).length, 5)
  assert.equal(data.get(`texts/${TODAY}`), 60)
})

test('guesses sent together can’t get past the daily wrong-code limit: with one slot left, only one is checked', async () => {
  const { data, published, signed, deliver } = setup()
  data.set('pending', pendingWithCode('0427'))
  data.set(`wrong/${TODAY}`, 9)
  const requests = await Promise.all(Array.from({ length: 6 }, (_, i) => signed(`YES ${i + 1000}`)))
  const replies = await quietly(() => Promise.all(requests.map((request) => deliver(request))))
  assert.equal(replies.filter((r) => r.reply === DOESNT_MATCH).length, 1)
  assert.equal(replies.filter((r) => /^There have been 10 wrong codes today/.test(r.reply ?? '')).length, 5)
  assert.equal(data.get(`wrong/${TODAY}`), 10)
  assert.equal(published.length, 0)
})

test('a right code doesn’t use up one of the day’s wrong-code slots', async () => {
  const { data, published, send } = setup()
  data.set('pending', pendingWithCode('0427'))
  data.set(`wrong/${TODAY}`, 4)
  assert.match((await send('YES 0427')).reply, /^Posted!/)
  assert.equal(data.get(`wrong/${TODAY}`), 4)
  assert.equal(published.length, 1)
})

test('NO that read the preview before YES claimed it doesn’t discard it, and says it’s being posted', async () => {
  let reachedPublish
  const atPublish = new Promise((resolve) => (reachedPublish = resolve))
  let releasePublish
  const publishGate = new Promise((resolve) => (releasePublish = resolve))
  const data = new Map()
  const store = memoryStore(data)
  const { setIf } = store
  let held = false
  // Holds NO's write until YES has claimed the preview and is publishing: NO read it before the claim.
  store.setIf = async (key, value, version) => {
    if (key === 'pending' && value === null && !held) {
      held = true
      await atPublish
    }
    return setIf(key, value, version)
  }
  const published = []
  const { send } = setup({
    store,
    readTextNotes: async () => [...published],
    publish: async (note) => {
      reachedPublish()
      await publishGate
      published.push(note)
    },
  })
  data.set('pending', pendingWithCode('0427'))
  const no = send('NO')
  const yes = send('YES 0427')
  assert.equal((await no).reply, 'That note is already being posted, so it can’t be discarded now.')
  releasePublish()
  assert.match((await yes).reply, /^Posted!/)
  assert.equal(published.length, 1)
})

test('NO with nothing waiting writes nothing', async () => {
  const { data, send } = setup()
  assert.equal((await send('NO')).reply, 'Discarded. Nothing was posted.')
  assert.equal(data.has('pending'), false)
})

test('the day’s post slot is taken before publishing and given back when publishing fails', async () => {
  let counted
  const { data, send } = setup({
    publish: async () => {
      counted = data.get(`posts/${TODAY}`)
      throw new Error('GitHub is down')
    },
  })
  data.set('pending', pendingWithCode('0427'))
  data.set(`posts/${TODAY}`, 3)
  assert.match((await quietly(() => send('YES 0427'))).reply, /^I couldn’t post that just now/)
  assert.equal(counted, 4)
  assert.equal(data.get(`posts/${TODAY}`), 3)
  assert.equal(data.get('pending').posting, false)
})

test('at the daily post limit, YES leaves the preview saved and unclaimed, so it can post tomorrow', async () => {
  const { data, published, send } = setup()
  data.set('pending', pendingWithCode('0427'))
  data.set(`posts/${TODAY}`, 10)
  assert.equal((await send('YES 0427')).reply, 'That’s 10 posts today, the daily limit. Your preview is saved; reply YES 0427 tomorrow.')
  assert.equal(data.get('pending').posting, false)
  assert.equal(data.get(`posts/${TODAY}`), 10)
  assert.equal(published.length, 0)
})

test('a note that’s already posted gives its post slot back', async () => {
  const note = pendingWithCode('0427').note
  const { data, send } = setup({ readTextNotes: async () => [note] })
  data.set('pending', pendingWithCode('0427'))
  data.set(`posts/${TODAY}`, 2)
  assert.match((await send('YES 0427')).reply, /^That one’s already posted/)
  assert.equal(data.get(`posts/${TODAY}`), 2)
  assert.equal(data.get('pending'), null)
})

test('when the post counter can’t be reserved, the claim is released and the texter is told to try again', async () => {
  const data = new Map()
  const store = memoryStore(data)
  const { setIf } = store
  // Another text always changes the counter first.
  store.setIf = async (key, value, version) => (key.startsWith('posts/') ? false : setIf(key, value, version))
  const { published, send } = setup({ store })
  data.set('pending', pendingWithCode('0427'))
  assert.equal((await quietly(() => send('YES 0427'))).reply, 'Something went wrong on my end. Try again in a minute.')
  assert.equal(data.get('pending').posting, false)
  assert.equal(published.length, 0)
})

test('when the wrong-code counter can’t be reserved, the guess isn’t checked and the texter is told to try again', async () => {
  const data = new Map()
  const store = memoryStore(data)
  const { setIf } = store
  store.setIf = async (key, value, version) => (key.startsWith('wrong/') ? false : setIf(key, value, version))
  const { send } = setup({ store })
  data.set('pending', pendingWithCode('0427'))
  assert.equal((await quietly(() => send('YES 1111'))).reply, 'Something went wrong on my end. Try again in a minute.')
  assert.equal(data.get('pending').wrong, 0)
})

// ---------- replays and the owner check ----------

test('a replayed signed request is handled once: the copy gets no reply and changes nothing', async () => {
  const { data, signed, deliver } = setup()
  const captured = await signed('wine: Owner Wine, Gamay, 2023')
  const first = await deliver(captured)
  const pending = data.get('pending')

  const replay = await quietly(() => deliver(captured))

  assert.match(first.reply, /^Preview: Owner Wine 2023 \(Gamay\)/)
  assert.equal(replay.reply, null)
  assert.deepEqual(data.get('pending'), pending)
  assert.equal(data.get(`texts/${TODAY}`), 1)
})

test('a signed request with no MessageSid is ignored', async () => {
  const { data } = setup()
  const { deps } = setup()
  const params = { Body: 'wine help', From: OWNER }
  const request = new Request(URL_, { method: 'POST', headers: { 'x-twilio-signature': await twilioSignature(TOKEN, URL_, params) }, body: new URLSearchParams(params) })
  const response = await quietly(() => handleSms(request, deps))
  assert.equal(await response.text(), '<?xml version="1.0" encoding="UTF-8"?><Response/>')
  assert.equal(data.size, 0)
})

test('a placeholder SMS_ALLOWED_FROM ("off") lets no one in, not even a sender with no number', async () => {
  const { send, data } = setup({ allowedFrom: 'off' })
  const result = await quietly(() => send('wine: Anyone, Gamay, 2023', { from: 'PROMO' }))
  assert.equal(result.reply, null)
  assert.equal(data.size, 0)
})

// ---------- the request body ----------

test('a huge body is refused once it passes the limit, without reading the rest', async () => {
  let pulled = 0
  const chunk = new TextEncoder().encode('x'.repeat(16_384))
  const body = new ReadableStream({
    pull(controller) {
      if (pulled >= 2_000_000) return controller.close()
      pulled += chunk.length
      controller.enqueue(chunk)
    },
  })
  const { deps } = setup()
  const request = new Request(URL_, { method: 'POST', body, duplex: 'half', headers: { 'content-type': 'application/x-www-form-urlencoded' } })
  const response = await handleSms(request, deps)
  assert.equal(response.status, 413)
  assert.ok(pulled <= 64_000 + 2 * chunk.length, `read ${pulled} bytes before refusing`)
})

test('a body that says it is too large is refused before any of it is read', async () => {
  let pulled = 0
  // 100 KB, so the code before the fix (which read it all) still finishes.
  const body = new ReadableStream({ pull: (controller) => (++pulled > 100 ? controller.close() : controller.enqueue(new Uint8Array(1000))) })
  const request = new Request(URL_, { method: 'POST', body, duplex: 'half', headers: { 'content-length': '64001' } })
  assert.equal((await handleSms(request, setup().deps)).status, 413)
  // The runtime itself buffers one chunk when the request is made; the handler reads none.
  assert.ok(pulled <= 1, `pulled ${pulled} chunks`)
})

test('a long run of dots in text attachments is answered quickly (the command check is linear)', async () => {
  const attachments = new Map()
  const extra = { NumMedia: '10' }
  for (let i = 0; i < 10; i++) {
    const url = `https://api.twilio.com/2010-04-01/Accounts/AC1/Messages/MM1/Media/ME${i}`
    attachments.set(url, i === 9 ? `${'.'.repeat(12_000)}x` : '.'.repeat(12_001))
    extra[`MediaUrl${i}`] = url
    extra[`MediaContentType${i}`] = 'text/plain'
  }
  const { send } = setup({ readAttachment: async (url) => attachments.get(url) })
  const started = performance.now()
  const { reply } = await send('', { extra })
  // Quadratic before the fix: about 11 seconds here, past Netlify's 10-second limit.
  assert.ok(performance.now() - started < 1000, `took ${Math.round(performance.now() - started)} ms`)
  assert.equal(reply, 'Start a tasting note with &quot;wine: Name, Grape, Year&quot;. Text &quot;wine help&quot; for the template.')
})

// ---------- races between YES, edits, and new notes ----------

test('a "wine:" text that arrives while the last note is publishing keeps its own preview', async () => {
  let sendLater
  const published = []
  const { send, code } = setup({
    readTextNotes: async () => [...published],
    publish: async (note) => {
      published.push(note)
      // The next bottle is texted while GitHub is still committing this one.
      if (published.length === 1) assert.match((await sendLater('wine: Second Bottle, Gamay, 2023')).reply, /^Preview: Second Bottle 2023/)
    },
  })
  sendLater = send
  await send('wine: First Bottle, Gamay, 2022')
  assert.match((await send(`YES ${code()}`)).reply, /^Posted!/)
  // The owner was shown a preview with a code for the second bottle, so YES with that code posts it.
  assert.match((await send(`YES ${code()}`)).reply, /^Posted!/)
  assert.deepEqual(published.map((note) => note.wine), ['First Bottle', 'Second Bottle'])
})

test('an edit that read the preview before YES claimed it is turned away, and a second YES can’t post the bottle again', async () => {
  let reached
  const atGate = new Promise((resolve) => (reached = resolve))
  let release
  const gate = new Promise((resolve) => (release = resolve))
  const store = memoryStore()
  const { setIf } = store
  // Holds the edit's write until YES has finished: the edit read the preview before YES marked it as posting.
  store.setIf = async (key, value, version) => {
    if (key === 'pending' && value?.note?.price === '$$$') {
      reached()
      await gate
    }
    return setIf(key, value, version)
  }
  const { send, published, code } = setup({ store })
  await send('wine: Sample Gamay, Gamay, 2023')
  const firstCode = code()
  const edit = send('price: $$$')
  await atGate
  assert.match((await send(`YES ${firstCode}`)).reply, /^Posted!/)
  release()
  assert.equal((await edit).reply, 'There’s nothing waiting to post (previews expire after an hour). Text a note starting with &quot;wine:&quot;.')
  await send(`YES ${firstCode}`)
  assert.equal(published.length, 1)
})

// ---------- replies Twilio can't send ----------

test('the longest preview the parser allows still fits in one Twilio message and keeps the code line', () => {
  const a = (n) => 'a'.repeat(n)
  const result = parseTextNote(
    [`wine: ${a(120)}, ${a(120)}, 2022`, `title: ${a(300)}`, 'style: red', 'rating: 4.5', 'buy again: maybe', 'price: $$$$', `verdict: ${a(400)}`, `flavors: ${a(300)}`, `paired with: ${a(300)}`, `notes: ${a(9000)}`].join('\n'),
    TODAY,
  )
  assert.equal(result.ok, true)
  const text = preview(result.note, '1234')
  assert.ok(text.length <= 1600, `preview is ${text.length} characters`)
  assert.ok(text.endsWith('\nReply YES 1234 to post or NO to discard. To change something, text just that line, like "price: $$".'))
  // The heading, the longest line, is the one shortened.
  assert.match(text, /^Preview: a{300}, a+…\nred · ♥♥♥♥½ · buy again: maybe · \$\$\$\$\n“a{400}”\n/)
})

test('the longest preview with a notice still fits in one message, and the notice is never shortened', () => {
  const a = (n) => 'a'.repeat(n)
  const result = parseTextNote(
    [`wine: ${a(120)}, ${a(120)}, 2022`, `title: ${a(300)}`, 'style: red', 'rating: 4.5', 'buy again: maybe', 'price: $$$$', `verdict: ${a(400)}`, `flavors: ${a(300)}`, `paired with: ${a(300)}`, `notes: ${a(9000)}`].join('\n'),
    TODAY,
  )
  const notice = 'Your notes were replaced (the old ones were 9,000 characters). To add to notes instead, start the text with "more:".'
  const text = preview(result.note, '1234', 'Updated preview', notice)
  assert.ok(text.length <= 1600, `preview is ${text.length} characters`)
  assert.equal(text.split('\n')[1], notice)
  assert.ok(text.endsWith('\nReply YES 1234 to post or NO to discard. To change something, text just that line, like "price: $$".'))
})

test('a short preview is left whole', () => {
  const result = parseTextNote('wine: Short, Gamay, 2022\nverdict: Fine.', TODAY)
  assert.equal(preview(result.note, '1234'), 'Preview: Short 2022 (Gamay)\nred (guessed)\n“Fine.”\nReply YES 1234 to post or NO to discard. To change something, text just that line, like "price: $$".')
})

test('a reply never carries characters XML forbids, so Twilio can read it', async () => {
  const { send } = setup()
  // (A half emoji can't arrive: form encoding turns it into U+FFFD before it's sent.)
  const { xml } = await send(`wine: X, Gamay, 2022\nverdict: ok${String.fromCharCode(0xffff)} fine${String.fromCharCode(0xfffe)}`)
  assert.match(xml, /\n“ok fine”\n/)
})

// ---------- edges of the limits and the claim ----------

const BEING_POSTED = 'That note is already being posted. You’ll get the link in a moment.'

test('YES while another YES is publishing says so, and posts nothing', async () => {
  const { data, published, send } = setup()
  data.set('pending', { ...pendingWithCode('0427'), posting: NOW - 1000 })
  assert.equal((await send('YES 0427')).reply, BEING_POSTED)
  // A preview claimed before claims had times (posting: true) counts as being posted too.
  data.set('pending', { ...pendingWithCode('0427'), posting: true })
  assert.equal((await send('YES 0427')).reply, BEING_POSTED)
  assert.equal(published.length, 0)
})

test('a claim left for two minutes is abandoned, so YES posts; one second short of that, it still holds', async () => {
  const { data, published, send } = setup()
  data.set('pending', { ...pendingWithCode('0427'), posting: NOW - 2 * 60_000 + 1 })
  assert.equal((await send('YES 0427')).reply, BEING_POSTED)
  data.set('pending', { ...pendingWithCode('0427'), posting: NOW - 2 * 60_000 })
  assert.match((await send('YES 0427')).reply, /^Posted!/)
  assert.equal(published.length, 1)
})

test('a preview is good for exactly an hour', async () => {
  const { data, published, send } = setup()
  data.set('pending', { ...pendingWithCode('0427'), at: NOW - 60 * 60_000 })
  assert.match((await send('YES 0427')).reply, /^Posted!/)
  data.set('pending', { ...pendingWithCode('0427'), at: NOW - 60 * 60_000 - 1, id: 'p2' })
  assert.equal((await send('YES 0427')).reply, 'There’s nothing waiting to post (previews expire after an hour). Text a note starting with &quot;wine:&quot;.')
  assert.equal(published.length, 1)
})

test('YES on a preview that already posted says so, with its link when there is one', async () => {
  const { data, published, send } = setup()
  data.set('pending', pendingWithCode('0427'))
  data.set('posted', { id: 'p1' })
  assert.equal((await send('YES 0427')).reply, 'That one’s already posted.')
  // Older entries hold just the id.
  data.set('pending', pendingWithCode('0427'))
  data.set('posted', 'p1')
  assert.equal((await send('YES 0427')).reply, 'That one’s already posted.')
  data.set('pending', pendingWithCode('0427'))
  data.set('posted', { id: 'p1', slug: 'owner-wine-2023' })
  assert.equal((await send('YES 0427')).reply, 'That one’s already posted: https://genzwithaglass.com/owner-wine-2023')
  assert.equal(published.length, 0)
})

test('an edit to a preview that already posted, or is posting, is turned away', async () => {
  const LOCKED = 'That note is already being posted, so it can’t be changed now. To fix it after, edit src/content/wine.texts.json.'
  const { data, send } = setup()
  data.set('pending', pendingWithCode('0427'))
  data.set('posted', 'p1')
  assert.equal((await send('price: $20')).reply, LOCKED)
  data.delete('posted')
  data.set('pending', { ...pendingWithCode('0427'), posting: NOW })
  assert.equal((await send('price: $20')).reply, LOCKED)
  assert.equal(data.get('pending').note.price, undefined)
})

test('the wrong code that discards a preview still counts toward the day’s wrong codes', async () => {
  const { data, send } = setup()
  data.set('pending', { ...pendingWithCode('0427'), wrong: 2 })
  assert.match((await send('YES 1111')).reply, /^That code didn’t match 3 times/)
  assert.equal(data.get(`wrong/${TODAY}`), 1)
})

test('a counter that keeps changing is tried eight times before giving up', async () => {
  const store = memoryStore()
  const { setIf } = store
  let tries = 0
  store.setIf = async (key, value, version) => (key.startsWith('posts/') ? (tries++, false) : setIf(key, value, version))
  const { send } = setup({ store })
  store.data.set('pending', pendingWithCode('0427'))
  await quietly(() => send('YES 0427'))
  assert.equal(tries, 8)
})

test('when publishing fails after the preview was cleared, releasing the claim doesn’t bring back an empty preview', async () => {
  const { data, send } = setup({
    publish: async () => {
      data.set('pending', null)
      throw new Error('GitHub is down')
    },
  })
  data.set('pending', pendingWithCode('0427'))
  await quietly(() => send('YES 0427'))
  assert.equal(data.get('pending'), null)
})

test('when publishing fails after a newer preview replaced this one, the newer one is left exactly as it was', async () => {
  const newer = { ...pendingWithCode('9999'), id: 'p2' }
  const { data, send } = setup({
    publish: async () => {
      data.set('pending', newer)
      throw new Error('GitHub is down')
    },
  })
  data.set('pending', pendingWithCode('0427'))
  await quietly(() => send('YES 0427'))
  assert.deepEqual(data.get('pending'), newer)
})

test('trailing punctuation and spaces after a command are ignored', async () => {
  const { data, send } = setup()
  data.set('pending', pendingWithCode('0427'))
  assert.equal((await send('No!! ')).reply, 'Discarded. Nothing was posted.')
  assert.equal(data.get('pending'), null)
})

test('a body of exactly the limit is read; one byte over is refused', async () => {
  const { deps } = setup()
  const sized = (bytes, headers = {}) => new Request(URL_, { method: 'POST', body: 'x'.repeat(bytes), headers })
  assert.notEqual((await handleSms(sized(64_000, { 'content-length': '64000' }), deps)).status, 413)
  const over = await handleSms(sized(64_001), deps)
  assert.equal(over.status, 413)
  assert.equal(await over.text(), 'Too large')
  // Streamed without a length, in pieces: still exactly the limit, still read, and put back together in order.
  const pieces = ['Body=wine+help&', 'x='.padEnd(63_985, 'y')]
  const stream = new ReadableStream({ start: (controller) => (pieces.forEach((piece) => controller.enqueue(new TextEncoder().encode(piece))), controller.close()) })
  assert.notEqual((await handleSms(new Request(URL_, { method: 'POST', body: stream, duplex: 'half' }), deps)).status, 413)
})

test('a repeated or missing MessageSid is logged with the id it had', async () => {
  const { signed, deliver } = setup()
  const warnings = []
  const saved = console.warn
  console.warn = (message) => warnings.push(message)
  try {
    const request = await signed('wine help')
    await deliver(request)
    await deliver(request)
    const { MessageSid: _dropped, ...rest } = (await signed('wine help')).params
    await deliver({ params: rest, signature: await twilioSignature(TOKEN, URL_, rest) })
    assert.deepEqual(warnings, [
      `sms: ignored, repeated or missing MessageSid {"messageSid":"${request.params.MessageSid}"}`,
      'sms: ignored, repeated or missing MessageSid {"messageSid":null}',
    ])
  } finally {
    console.warn = saved
  }
})

test('the owner’s number and the MessageSid must match their whole format, not just part of it', async () => {
  for (const allowedFrom of [`1${OWNER}`, `${OWNER}9999999999`]) {
    const { send } = setup({ allowedFrom })
    assert.equal((await quietly(() => send('wine help', { from: allowedFrom }))).reply, null)
  }
  const { signed, deliver } = setup()
  for (const sid of [`X${'SM'.padEnd(34, '0')}`, `${'SM'.padEnd(34, '0')}0`]) {
    const { status, reply } = await quietly(async () => deliver(await signed('wine help', { extra: { MessageSid: sid } })))
    assert.deepEqual({ status, reply }, { status: 200, reply: null })
  }
})

// ---------- from the second review of the limit fixes ----------

test('a burst too big for the text counter to keep up with gets no more replies than it counted', async () => {
  const { data, signed, deliver } = setup()
  const requests = await Promise.all(Array.from({ length: 200 }, () => signed('wine help')))
  const replies = await quietly(() => Promise.all(requests.map((request) => deliver(request))))
  const answered = replies.filter((r) => r.reply !== null).length
  assert.equal(answered, data.get(`texts/${TODAY}`))
  assert.ok(answered <= 60)
  assert.equal(replies.filter((r) => /Something went wrong/.test(r.reply ?? '')).length, 0)
})

test('a guess the store couldn’t check gives its wrong-code slot back', async () => {
  const store = memoryStore()
  const { getVersioned } = store
  store.getVersioned = async (key) => {
    if (key === 'pending') throw new Error('blob store get failed')
    return getVersioned(key)
  }
  const { send } = setup({ store })
  store.data.set('pending', pendingWithCode('0427'))
  store.data.set(`wrong/${TODAY}`, 4)
  assert.equal((await quietly(() => send('YES 0427'))).reply, 'Something went wrong on my end. Try again in a minute.')
  assert.equal(store.data.get(`wrong/${TODAY}`), 4)
})

test('a YES whose publish fails after a later YES took over its stale claim leaves the later claim alone', async () => {
  const { data, send } = setup({
    publish: async () => {
      // Publishing ran past two minutes, and another YES claimed the preview again.
      data.set('pending', { ...data.get('pending'), posting: NOW + 3 * 60_000 })
      throw new Error('GitHub is down')
    },
  })
  data.set('pending', pendingWithCode('0427'))
  await quietly(() => send('YES 0427'))
  assert.equal(data.get('pending').posting, NOW + 3 * 60_000)
})
