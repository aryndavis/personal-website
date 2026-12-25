// Run with `npm test`. Checks the text-to-post flow: parsing, Twilio signatures, sender checks, preview and publish.
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { isTextNote, parseTextNote } from '../src/content/textNote.ts'
import { handleSms } from '../netlify/lib/sms.ts'
import { twilioSignature } from '../netlify/lib/twilio.ts'
import { memoryStore } from './test-support/memory-store.mjs'

const TODAY = '2026-10-20'

// ---------- parsing ----------

test('reads a full note, including multi-line notes', () => {
  const result = parseTextNote(
    [
      'Wine: Domaine Example Poulsard, Poulsard, 2022',
      'Producer: Domaine Example',
      'region: Jura, France',
      'Bought at: Bed-Vyne Wine & Spirits, Bed-Stuy',
      'style: Rosé',
      'price: $ $',
      'rating: 4/5',
      'Buy-again: Y',
      'verdict: Bright and wild.',
      'flavors: red currant, rose petal,',
      'sweetness: off dry',
      'body: Medium-Light',
      'acidity: high',
      'tannin: low',
      'paired with: roast chicken',
      'notes: First line.',
      '',
      'Second paragraph: with a colon.',
    ].join('\n'),
    TODAY,
  )
  assert.equal(result.ok, true)
  assert.deepEqual(result.note, {
    wine: 'Domaine Example Poulsard',
    grape: 'Poulsard',
    vintage: '2022',
    date: TODAY,
    producer: 'Domaine Example',
    region: 'Jura, France',
    boughtAt: 'Bed-Vyne Wine & Spirits, Bed-Stuy',
    style: 'rosé',
    price: '$$',
    rating: 4,
    buyAgain: 'yes',
    verdict: 'Bright and wild.',
    flavors: ['red currant', 'rose petal'],
    sweetness: 'off-dry',
    body: 'medium-light',
    acidity: 'high',
    tannin: 'low',
    pairedWith: 'roast chicken',
    thoughts: 'First line.\n\nSecond paragraph: with a colon.',
  })
  assert.ok(isTextNote(result.note))
})

test('only the first line is required; names may contain commas; NV works; blank template lines are skipped', () => {
  const result = parseTextNote('wine Château X, Cuvée Y, Pinot Noir, NV\nrating:\nproducer:', TODAY)
  assert.deepEqual(result, { ok: true, note: { wine: 'Château X, Cuvée Y', grape: 'Pinot Noir', vintage: 'NV', date: TODAY } })
})

test('bad values are explained, never guessed', () => {
  const error = (text) => {
    const result = parseTextNote(text, TODAY)
    assert.equal(result.ok, false, text)
    return result.error
  }
  assert.match(error('hello'), /Start with "wine/)
  assert.match(error('wine: Just a name'), /wine, grape and year/)
  assert.match(error('wine: X, Gamay, 2031'), /vintage/)
  assert.match(error('wine: X, Gamay, 22'), /vintage/)
  assert.match(error('wine: X, Gamay, 2020\nrating: 6'), /from 1 to 5/)
  assert.match(error('wine: X, Gamay, 2020\nacidity: zingy'), /acidity must be none, low, medium-low, medium, medium-high or high/)
  assert.match(error('wine: X, Gamay, 2020\nstyle: purple'), /style must be/)
  assert.match(error('wine: X, Gamay, 2020\nfavorite: yes'), /don't know the label "favorite"/)
  assert.match(error('wine: X, Gamay, 2020\njust some words'), /label: value/)
  assert.match(error(`wine: ${'x'.repeat(130)}, Gamay, 2020`), /too long/)
  assert.match(error('wine: X, Gamay, 2020\nnotes: ' + 'x'.repeat(10_001)), /notes are too long/)
})

test('acidity and tannin can be none', () => {
  const result = parseTextNote('wine: X, Sauvignon Blanc, 2024\ntannin: none\nacidity: None', TODAY)
  assert.equal(result.ok, true)
  assert.equal(result.note.tannin, 'none')
  assert.equal(result.note.acidity, 'none')
  assert.ok(isTextNote({ wine: 'X', grape: 'Y', vintage: '2020', date: TODAY, tannin: 'none' }))
})

test('ratings: whole or half hearts from 1 to 5, written a few ways', () => {
  const rating = (value) => {
    const result = parseTextNote(`wine: X, Riesling, 2023\nrating: ${value}`, TODAY)
    return result.ok ? result.note.rating : result.error
  }
  for (const [text, expected] of [['4', 4], ['4/5', 4], ['4.5', 4.5], ['4½', 4.5], ['4.5 hearts', 4.5], ['1', 1], ['5', 5], ['1.5', 1.5]]) {
    assert.equal(rating(text), expected, text)
  }
  for (const text of ['0', '0.5', '5.5', '6', '4.3', '4.25', '-1', 'great', '4.']) {
    assert.match(String(rating(text)), /from 1 to 5, in halves/, text)
  }
})

test('stored notes are checked before reaching the site', () => {
  assert.ok(isTextNote({ wine: 'X', grape: 'Y', vintage: '2020', date: TODAY, rating: 4.5 }))
  assert.equal(isTextNote({ wine: 'X', grape: 'Y', vintage: '2020', date: TODAY, rating: 4.3 }), false)
  assert.ok(isTextNote({ wine: 'X', grape: 'Y', vintage: '2020', date: TODAY, rating: 3, flavors: ['a'] }))
  assert.equal(isTextNote({ wine: 'X', grape: 'Y', vintage: '2020', date: TODAY, rating: 7 }), false)
  assert.equal(isTextNote({ wine: 'X', grape: 'Y', vintage: '2020', date: TODAY, html: '<b>' }), false)
  assert.equal(isTextNote({ wine: 'X', grape: 'Y', vintage: 2020, date: TODAY }), false)
  assert.equal(isTextNote(['not', 'a', 'note']), false)
})

// ---------- Twilio signatures ----------

test('signatures match an independent HMAC-SHA1 implementation', async () => {
  const params = { Body: 'wine: X, Gamay, 2020', From: '+15551234567', To: '+15550000000', MessageSid: 'SM1' }
  const url = 'https://arynlynn.com/api/sms'
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join('')
  assert.equal(await twilioSignature('secret-token', url, params), createHmac('sha1', 'secret-token').update(data).digest('base64'))
})

// ---------- the whole flow ----------

const OWNER = '+15551234567'
const URL_ = 'https://arynlynn.com/api/sms'

// A fresh Twilio message id (SM and 32 hex digits) for each text, as Twilio sends.
let sids = 0
const messageSid = () => `SM${(++sids).toString(16).padStart(32, '0')}`

function setup(overrides = {}) {
  const data = new Map()
  const published = []
  const attachments = new Map()
  let clock = Date.parse('2026-10-20T15:00:00Z')
  const deps = {
    authToken: 'secret-token',
    allowedFrom: OWNER,
    webhookUrl: URL_,
    publishing: true,
    timeZone: 'America/New_York',
    wineUrl: 'https://genzwithaglass.com',
    store: memoryStore(data),
    readTextNotes: async () => published,
    publish: async (note) => void published.push(note),
    slugFor: (note) => `${note.wine.toLowerCase().replace(/\W+/g, '-')}-${note.vintage}`,
    readAttachment: async (url) => {
      if (!attachments.has(url)) throw new Error('404')
      return attachments.get(url)
    },
    now: () => new Date(clock),
    ...overrides,
  }
  const send = async (body, { from = OWNER, sign = true, signature, extra = {} } = {}) => {
    const params = { Body: body, From: from, To: '+15550000000', MessageSid: messageSid(), AccountSid: 'AC1', ...extra }
    const headers = { 'content-type': 'application/x-www-form-urlencoded' }
    if (sign) headers['x-twilio-signature'] = signature ?? (await twilioSignature('secret-token', URL_, params))
    const response = await handleSms(new Request(URL_, { method: 'POST', headers, body: new URLSearchParams(params) }), deps)
    const xml = await response.text()
    const reply = xml.match(/<Message>([\s\S]*)<\/Message>/)?.[1] ?? null
    code = reply?.match(/Reply YES (\d{4})/)?.[1] ?? code
    return { status: response.status, reply }
  }
  // The code from the last preview, as the real phone would see it.
  let code = null
  const yes = (word = 'YES') => send(`${word} ${code}`)
  return { send, yes, published, data, attachments, advance: (ms) => (clock += ms), code: () => code }
}

test('the preview shows a half rating as a half heart', async () => {
  const { send } = setup()
  assert.match((await send('wine: Late Harvest, Riesling, 2023\nrating: 4.5')).reply, /· ♥♥♥♥½$/m)
  assert.match((await send('wine: Late Harvest, Riesling, 2023\nrating: 1.5')).reply, /♥½♡♡♡/)
})

test('preview, then YES publishes and replies with the link', async () => {
  const { send, yes, published } = setup()
  const first = await send('wine: Sample Gamay, Gamay, 2023\nrating: 4\nbuy again: yes')
  assert.equal(first.status, 200)
  assert.match(first.reply, /Preview: Sample Gamay 2023 \(Gamay\)/)
  assert.match(first.reply, /red \(guessed\) · ♥♥♥♥♡ · buy again: yes/)
  assert.match(first.reply, /Reply YES \d{4} to post/)
  assert.equal(published.length, 0, 'nothing is published before YES')

  const posted = await yes()
  assert.match(posted.reply, /Posted! .*https:\/\/genzwithaglass\.com\/sample-gamay-2023/)
  assert.equal(published.length, 1)
  assert.equal(published[0].date, '2026-10-20')

  const again = await yes()
  assert.match(again.reply, /nothing waiting/, 'a note is only published once')
  assert.equal(published.length, 1)
})

test('NO discards; previews expire after an hour', async () => {
  const { send, yes, published, advance } = setup()
  await send('wine: A, Gamay, 2023')
  assert.match((await send('no')).reply, /Discarded/)
  assert.match((await yes()).reply, /nothing waiting/)

  await send('wine: B, Gamay, 2023')
  advance(61 * 60_000)
  assert.match((await yes()).reply, /nothing waiting/)
  assert.equal(published.length, 0)
})

test('unsigned, forged or other-number texts never post', async () => {
  const { send, published } = setup()
  assert.equal((await send('wine: A, Gamay, 2023', { sign: false })).status, 403)
  assert.equal((await send('wine: A, Gamay, 2023', { signature: 'forged==' })).status, 403)

  const stranger = await send('wine: A, Gamay, 2023', { from: '+15559999999' })
  assert.equal(stranger.status, 200)
  assert.equal(stranger.reply, null, 'strangers get no reply')
  assert.equal((await send('yes', { from: '+15559999999' })).reply, null)
  assert.equal(published.length, 0)
})

test('a spoofed sender cannot confirm: YES needs a preview, which only goes to the real phone', async () => {
  const { yes, published } = setup()
  // Even if someone fakes the owner's number, they never see the preview, and YES with nothing waiting does nothing.
  assert.match((await yes()).reply, /nothing waiting/)
  assert.equal(published.length, 0)
})

test('help, books, unknown texts and the kill switch', async () => {
  assert.match((await setup().send('wine help')).reply, /only the first line is required/)
  assert.match((await setup().send('book Matilda')).reply, /isn’t set up yet/)
  assert.match((await setup().send('hi')).reply, /Start a tasting note/)
  const off = setup({ publishing: false })
  assert.match((await off.send('wine: A, Gamay, 2023')).reply, /turned off/)
})

test('XML in a text is escaped in the reply', async () => {
  const { send } = setup()
  const { reply } = await send('wine: <b>Bold</b> & co, Gamay, 2023')
  assert.match(reply, /&lt;b&gt;Bold&lt;\/b&gt; &amp; co/)
})

test('a failed publish keeps the preview so YES can be retried', async () => {
  let fail = true
  const published = []
  const { send, yes } = setup({
    publish: async (note) => {
      if (fail) throw new Error('GitHub down')
      published.push(note)
    },
  })
  await send('wine: A, Gamay, 2023')
  const original = console.error
  console.error = () => {}
  try {
    assert.match((await yes()).reply, /couldn’t post/)
  } finally {
    console.error = original
  }
  fail = false
  assert.match((await yes()).reply, /Posted!/)
  assert.equal(published.length, 1)
})

test('daily limits', async () => {
  const { send, yes, published } = setup()
  for (let i = 0; i < 10; i++) {
    await send(`wine: W${i}, Gamay, 2023`)
    await yes()
  }
  assert.equal(published.length, 10)
  await send('wine: Eleven, Gamay, 2023')
  assert.match((await yes()).reply, /daily limit/)
  assert.equal(published.length, 10)
})

// ---------- when the services behind it fail (sad paths) ----------

const failingStore = (failOn) => memoryStore(new Map(), { failOn })

// Makes clearing the waiting preview fail (the conditional write that empties it), as if storage broke right after a post.
const breakClearing = (store) => {
  const { setIf } = store
  store.setIf = async (key, value, version) => {
    if (key === 'pending' && value === null) throw new Error('blob store set failed')
    return setIf(key, value, version)
  }
  return () => (store.setIf = setIf)
}

const quietly = async (fn) => {
  const original = console.error
  console.error = () => {}
  try {
    return await fn()
  } finally {
    console.error = original
  }
}

test('if storage is down, it replies that something went wrong instead of going silent', async () => {
  // Arrange: the daily counter can't even be read
  const { send } = setup({ store: failingStore(['get']) })

  // Act
  const { status, reply } = await quietly(() => send('wine: A, Gamay, 2023'))

  // Assert
  assert.equal(status, 200)
  assert.match(reply, /Something went wrong on my end/)
})

test('if the preview cannot be saved, nothing is waiting for YES', async () => {
  const store = failingStore(['set'])
  const { send, published } = setup({ store })
  assert.match((await quietly(() => send('wine: A, Gamay, 2023'))).reply, /Something went wrong/)
  assert.equal(published.length, 0)
})

test('a note that posted is never posted twice, even if clearing its preview failed', async () => {
  // Arrange: storage works until the preview is cleared after posting
  const store = failingStore([])
  const { send, yes, published } = setup({ store })
  await send('wine: Once Only, Gamay, 2023')
  const restore = breakClearing(store)

  // Act: YES posts it (cleanup fails quietly), then a second YES
  const first = await quietly(() => yes())
  restore()
  const second = await yes()

  // Assert
  assert.match(first.reply, /Posted!/)
  assert.match(second.reply, /already posted/)
  assert.equal(published.length, 1)
})

test('if the published notes cannot be read, nothing posts and the preview is kept', async () => {
  let readsFail = true
  const { send, yes, published } = setup({
    readTextNotes: async () => {
      if (readsFail) throw new Error('GitHub read failed (502)')
      return published
    },
  })
  await send('wine: A, Gamay, 2023')
  assert.match((await quietly(() => yes())).reply, /couldn’t post/)
  readsFail = false
  assert.match((await yes()).reply, /Posted!/)
  assert.equal(published.length, 1)
})

// ---------- edge cases at the front door ----------

test('only POST requests of a sensible size are accepted', async () => {
  const deps = { authToken: 'secret-token', allowedFrom: OWNER, webhookUrl: URL_, publishing: true, timeZone: 'UTC', wineUrl: '', store: failingStore([]), readTextNotes: async () => [], publish: async () => {}, slugFor: () => '', now: () => new Date() }
  assert.equal((await handleSms(new Request(URL_, { method: 'GET' }), deps)).status, 405)
  const huge = new URLSearchParams({ Body: 'x'.repeat(70_000), From: OWNER })
  assert.equal((await handleSms(new Request(URL_, { method: 'POST', body: huge }), deps)).status, 413)
})

// ---------- price: not sure ----------

test('"not sure" is a fine answer for price: the price is left off', () => {
  for (const answer of ['not sure', 'Not sure.', 'unsure', 'idk', 'I don’t know', '?']) {
    const result = parseTextNote(`wine: X, Gamay, 2020\nprice: ${answer}`, TODAY)
    assert.deepEqual(result, { ok: true, note: { wine: 'X', grape: 'Gamay', vintage: '2020', date: TODAY } }, answer)
  }
  const bad = parseTextNote('wine: X, Gamay, 2020\nprice: cheap', TODAY)
  assert.match(bad.error, /\$\$\$\$ or not sure/)
})

// ---------- editing a waiting preview ----------

test('texting a line edits the waiting preview, and YES posts the edited note', async () => {
  const { send, yes, published } = setup()
  await send('wine: Sample Gamay, Gamay, 2023\nprice: $$\nrating: 4\nflavors: cherry')
  const edited = await send('rating: 4.5\nflavors: cherry, violet')
  assert.match(edited.reply, /^Updated preview: Sample Gamay 2023 \(Gamay\)/)
  assert.match(edited.reply, /♥♥♥♥½/)
  assert.match(edited.reply, /flavors: cherry, violet/)
  assert.equal(published.length, 0, 'editing never posts')

  await send('price: not sure')
  await send('notes:\nBetter the second day.')
  await send('Name: Sample Gamay Vieilles Vignes\nyear: 2022')
  await yes()
  assert.deepEqual(published, [
    {
      wine: 'Sample Gamay Vieilles Vignes',
      grape: 'Gamay',
      vintage: '2022',
      date: TODAY,
      rating: 4.5,
      flavors: ['cherry', 'violet'],
      thoughts: 'Better the second day.',
    },
  ])
})

test('a blank label clears that field; wine, grape and year cannot be cleared', async () => {
  const { send, yes, published } = setup()
  await send('wine: A, Gamay, 2023\nverdict: Fine.\nrating: 3')
  assert.doesNotMatch((await send('verdict:')).reply, /Fine/)
  assert.match((await send('grape:')).reply, /grape can’t be blank\. Your preview is unchanged\./)
  await yes()
  assert.deepEqual(published, [{ wine: 'A', grape: 'Gamay', vintage: '2023', date: TODAY, rating: 3 }])
})

test('a bad edit is explained and leaves the preview as it was', async () => {
  const { send, yes, published } = setup()
  await send('wine: A, Gamay, 2023\nrating: 4')
  assert.match((await send('rating: 9')).reply, /from 1 to 5.*Your preview is unchanged/)
  assert.match((await send('year: 2099')).reply, /vintage/)
  await yes()
  assert.equal(published[0].rating, 4)
  assert.equal(published[0].vintage, '2023')
})

test('edits need a waiting preview; editing restarts the hour', async () => {
  const { send, yes, published, advance } = setup()
  assert.match((await send('price: $$')).reply, /nothing waiting/)
  assert.match((await send('hello: there')).reply, /Start a tasting note/, 'an unknown label with nothing waiting is just an unknown text')

  await send('wine: A, Gamay, 2023')
  advance(50 * 60_000)
  await send('rating: 4')
  advance(50 * 60_000)
  assert.match((await yes()).reply, /Posted!/)
  assert.equal(published[0].rating, 4)

  await send('wine: B, Gamay, 2023')
  advance(61 * 60_000)
  assert.match((await send('rating: 4')).reply, /nothing waiting/)
})

test('a new "wine:" text replaces the waiting preview instead of editing it', async () => {
  const { send, yes, published } = setup()
  await send('wine: A, Gamay, 2023\nrating: 4')
  await send('wine: B, Pinot Noir, 2021')
  await yes()
  assert.deepEqual(published, [{ wine: 'B', grape: 'Pinot Noir', vintage: '2021', date: TODAY }])
})

test('more ways to say "not sure" about price; a real price still wins', () => {
  for (const answer of ['dunno', 'no clue', 'I’m not sure', 'not sure?', 'n/a', '??']) {
    const result = parseTextNote(`wine: X, Gamay, 2020\nprice: ${answer}`, TODAY)
    assert.ok(result.ok && !('price' in result.note), answer)
  }
  assert.equal(parseTextNote('wine: X, Gamay, 2020\nprice: $$', TODAY).note.price, '$$')
  assert.equal(parseTextNote('wine: X, Gamay, 2020\nprice: $$$$$', TODAY).ok, false)
})

test('name, grape and year labels only work as edits; a new note takes them from its first line', () => {
  assert.match(parseTextNote('wine: A, Gamay, 2023\nname: B', TODAY).error, /don't know the label "name"/)
  assert.match(parseTextNote('wine: A, Gamay, 2023\nyear: 2019', TODAY).error, /don't know the label "year"/)
})

test('with a title, the preview still shows the wine, so a rename is visible', async () => {
  const { send } = setup()
  await send('wine: Sample Gamay, Gamay, 2023\ntitle: Summer Gamay')
  assert.match((await send('name: Sample Gamay VV')).reply, /^Updated preview: Summer Gamay, Sample Gamay VV 2023 \(Gamay\)/)
})

test('a failed "wine:" text says the waiting preview is unchanged; a good one says it replaced it', async () => {
  const { send } = setup()
  await send('wine: A, Gamay, 2023')
  assert.match((await send('wine: New Name')).reply, /Your waiting preview is unchanged \(use &quot;name:&quot; to rename it\)/)
  assert.match((await send('wine: B, Gamay, 2023')).reply, /^New preview \(replaces the last one\): B 2023/)
})

test('an edit sent while YES is posting, or after, cannot bring the note back', async () => {
  let release
  const published = []
  const publish = async (note) => {
    await new Promise((resolve) => (release = resolve))
    published.push(note)
  }
  const { send, yes } = setup({ publish, readTextNotes: async () => published })
  await send('wine: A, Gamay, 2023')
  const posting = yes()
  while (!release) await new Promise((resolve) => setTimeout(resolve, 1))
  assert.match((await send('rating: 5')).reply, /already being posted/)
  release()
  assert.match((await posting).reply, /Posted!/)
  assert.match((await send('rating: 5')).reply, /nothing waiting/)
  assert.match((await yes()).reply, /nothing waiting/)
  assert.equal(published.length, 1)
})

test('if clearing the preview fails after posting, an edit is turned away and YES does not repost', async () => {
  const store = failingStore([])
  const { send, yes, published } = setup({ store })
  await send('wine: Once Only, Gamay, 2023')
  const restore = breakClearing(store)
  await quietly(() => yes())
  restore()
  assert.match((await send('rating: 5')).reply, /already being posted/)
  assert.match((await yes()).reply, /already posted/)
  assert.equal(published.length, 1)
})

test('wine help explains how to edit a preview', async () => {
  assert.match((await setup().send('wine help')).reply, /To change a preview before posting, text just the lines to change/)
})

test('stored notes can carry pairing ideas, checked for shape', () => {
  const base = { wine: 'A', grape: 'Gamay', vintage: '2023', date: TODAY }
  assert.ok(isTextNote({ ...base, pairingIdeas: [{ food: 'popcorn', why: 'Butter.', snack: true }, { food: 'brie', why: 'Cream.' }] }))
  assert.ok(!isTextNote({ ...base, pairingIdeas: [{ food: 'popcorn' }] }))
  assert.ok(!isTextNote({ ...base, pairingIdeas: [{ food: 'popcorn', why: 'x', extra: 1 }] }))
  assert.ok(!isTextNote({ ...base, pairingIdeas: 'popcorn' }))
})

// ---------- confirmation code (#49) ----------

test('YES needs the preview’s code: no code or a wrong code keeps the preview, the right one posts', async () => {
  const { send, yes, published, code } = setup()
  await send('wine: Coded, Gamay, 2023')
  assert.match(code(), /^\d{4}$/)
  assert.match((await send('yes')).reply, /with the code from the preview/)
  const wrong = code() === '0000' ? '1111' : '0000'
  assert.match((await send(`YES ${wrong}`)).reply, /doesn’t match/)
  assert.equal(published.length, 0)
  assert.match((await yes()).reply, /Posted!/)
  assert.equal(published.length, 1)
})

test('a spoofed sender guessing blindly: three wrong codes discard the preview', async () => {
  const { send, yes, published, code } = setup()
  await send('wine: Guessed, Gamay, 2023')
  const wrong = code() === '0000' ? '1111' : '0000'
  await send(`yes ${wrong}`)
  await send(`yes ${wrong}`)
  assert.match((await send(`yes ${wrong}`)).reply, /discarded/)
  assert.match((await yes()).reply, /nothing waiting/, 'even the right code is too late')
  assert.equal(published.length, 0)
})

test('the code works with "y", a comma or a trailing period; an edit sends a new code, and the old one no longer posts', async () => {
  const { send, published, code } = setup()
  await send('wine: Kept, Gamay, 2023')
  const first = code()
  const updated = (await send('price: $$')).reply
  const second = updated.match(/Updated preview[\s\S]*Reply YES (\d{4})/)[1]
  assert.equal(code(), second)
  if (second !== first) assert.equal((await send(`YES ${first}`)).reply, 'That code doesn’t match the preview. Your preview is still saved; check the code and try again.')
  assert.equal(published.length, 0)
  assert.match((await send(`Yes, ${second}.`)).reply, /Posted!/)
  assert.equal(published.length, 1)
  await send('wine: Another, Gamay, 2023')
  assert.match((await send(`y ${code()}`)).reply, /Posted!/)
  await send('wine: Third, Gamay, 2023')
  assert.match((await send(`YES${code()}`)).reply, /Posted!/)
  assert.equal(published.length, 3)
})

test('"yes please" asks for the code without using up a try', async () => {
  const { send, published, code } = setup()
  await send('wine: Polite, Gamay, 2023')
  for (let i = 0; i < 4; i++) assert.doesNotMatch((await send('yes please')).reply, /discarded/)
  assert.match((await send(`YES ${code()}`)).reply, /Posted!/)
  assert.equal(published.length, 1)
})

test('the code expires with the preview', async () => {
  const { send, yes, published, advance } = setup()
  await send('wine: Late, Gamay, 2023')
  advance(61 * 60_000)
  assert.match((await yes()).reply, /nothing waiting/)
  assert.equal(published.length, 0)
})

test('a preview saved before codes existed gets a code before it can post', async () => {
  const { send, yes, published, data } = setup()
  data.set('pending', { note: { wine: 'Old', grape: 'Gamay', vintage: '2023', date: TODAY }, at: Date.parse('2026-10-20T15:00:00Z'), id: 'old' })
  const resent = await send('yes')
  assert.match(resent.reply, /Confirm with the code: Old 2023[\s\S]*Reply YES \d{4}/)
  assert.equal(published.length, 0)
  assert.match((await yes()).reply, /Posted!/)
})

test('codes are 4 digits and vary', async () => {
  const { newCode } = await import('../netlify/lib/sms.ts')
  const codes = Array.from({ length: 200 }, newCode)
  assert.ok(codes.every((c) => /^\d{4}$/.test(c)))
  assert.ok(new Set(codes).size > 150)
})

// ---------- long texts the phone sent as picture messages ----------

const MEDIA = 'https://api.twilio.com/2010-04-01/Accounts/AC1/Messages/MM1/Media/ME1'
const longNotes = 'So good. '.repeat(250).trim()

test('a long note sent as a picture message is read from its text attachment', async () => {
  const { send, attachments } = setup()
  attachments.set(MEDIA, `wine: Silver Reserve, Chardonnay, 2023\nrating: 4\nnotes: ${longNotes}`)
  const { reply } = await send('', { extra: { NumMedia: '1', MediaUrl0: MEDIA, MediaContentType0: 'text/plain' } })
  assert.match(reply, /^Preview: Silver Reserve 2023 \(Chardonnay\)/)
  assert.match(reply, /notes: 2,249 characters/)
})

test('long notes can also come as their own picture message, as an edit', async () => {
  const { send, attachments } = setup()
  await send('wine: Silver Reserve, Chardonnay, 2023')
  attachments.set(MEDIA, `notes: ${longNotes}`)
  const { reply } = await send('', { extra: { NumMedia: '1', MediaUrl0: MEDIA, MediaContentType0: 'text/plain; charset=utf-8' } })
  assert.match(reply, /^Updated preview/)
})

test('attachments are only fetched from Twilio', async () => {
  const { send, attachments } = setup()
  const elsewhere = 'https://evil.example/note.txt'
  attachments.set(elsewhere, 'wine: X, Gamay, 2020')
  const { reply } = await send('', { extra: { NumMedia: '1', MediaUrl0: elsewhere, MediaContentType0: 'text/plain' } })
  assert.match(reply, /picture but no text/)
})

test('a picture message that cannot be opened, a photo, and an empty text each get a plain answer', async () => {
  const { send } = setup()
  assert.match((await send('', { extra: { NumMedia: '1', MediaUrl0: MEDIA, MediaContentType0: 'text/plain' } })).reply, /couldn’t open it.*&quot;more:&quot;/)
  assert.match((await send('', { extra: { NumMedia: '1', MediaUrl0: MEDIA, MediaContentType0: 'image/jpeg' } })).reply, /picture but no text/)
  assert.match((await send('   ')).reply, /came through empty/)
})

test('an over-long text says to send it in parts', async () => {
  const { send } = setup()
  const { reply } = await send(`wine: X, Gamay, 2020\nnotes: ${'a'.repeat(12_000)}`)
  assert.match(reply, /over 12,000 characters\)\. Send it in parts, starting each extra part with &quot;more:&quot;/)
})

test('a full-length text of curly quotes or emoji is not turned away as too large', async () => {
  const { send } = setup()
  const { status, reply } = await send(`wine: X, Gamay, 2020\nnotes: ${'’'.repeat(1570)}`)
  assert.equal(status, 200)
  assert.match(reply, /notes: 1,570 characters/)
})

test('"more:" adds to the notes, as many times as needed, and YES posts all of it', async () => {
  const { send, yes, published } = setup()
  await send('wine: X, Gamay, 2020\nrating: 4\nnotes: First part.')
  const second = await send('More: It was so good because')
  assert.match(second.reply, /^Updated preview/)
  assert.match(second.reply, /^Updated preview: X 2020 \(Gamay\)\nAdded 22 characters to your notes\.\n/)
  assert.match(second.reply, /notes: 35 characters, “First part\. It was so good because”/)
  await send('more: of the fruit.\n\nrating: this line is part of the notes')
  await yes()
  assert.equal(published[0].thoughts, 'First part.\n\nIt was so good because of the fruit.\n\nrating: this line is part of the notes')
  assert.equal(published[0].rating, 4)
})

test('a long note shows how it starts and how it ends, so a lost opening shows up in the preview', async () => {
  const { send } = setup()
  const { reply } = await send(`wine: X, Gamay, 2020\nnotes: I finally got a taste of a New Zealand sauv blanc. ${'Middle. '.repeat(20)}And a taste for the real good stuff :D`)
  assert.match(reply, /notes: \d+ characters, starting “I finally got a taste of a New…” and ending “…ste for the real good stuff :D”/)
})

test('"notes:" over notes that are already there says they were replaced, and how to add instead', async () => {
  const { send, data } = setup()
  await send('wine: X, Gamay, 2020\nnotes: The first half of what I wrote.')
  const { reply } = await send('notes: The second half.')
  assert.match(reply, /^Updated preview: X 2020 \(Gamay\)\nYour notes were replaced \(the old ones were 31 characters\)\. To add to notes instead, start the text with &quot;more:&quot;\.\n/)
  assert.equal(data.get('pending').note.thoughts, 'The second half.')
  assert.match((await send('notes:')).reply, /\nYour notes were removed \(they were 16 characters\)\.\n/)
  // A first "notes:" (nothing to lose) and a resend of the same notes with more on the end don't warn.
  assert.doesNotMatch((await send('notes: Fresh start.')).reply, /replaced|removed/)
  assert.doesNotMatch((await send('notes: Fresh start. And more.')).reply, /replaced|removed/)
})

test('a "more:" part that is already in the notes is not added twice', async () => {
  const { send, data } = setup()
  await send('wine: X, Gamay, 2020\nnotes: The first half.')
  await send('more: The second half, which is long enough to count.')
  const { reply } = await send('more: The second half, which is long enough to count.')
  assert.equal(reply, 'That part is already in your notes, so I didn’t add it again. Your preview is unchanged.')
  assert.equal(data.get('pending').note.thoughts, 'The first half.\n\nThe second half, which is long enough to count.')
  // A short phrase that comes up again is just more notes.
  await send('more: So good.')
  await send('more: So good.')
  assert.match(data.get('pending').note.thoughts, /So good\.\n\nSo good\.$/)
})

test('what happened to the Starborough note: each step now says what it did, and the repeat is refused', async () => {
  const { send, yes, published } = setup()
  const first = 'I finally got a taste of a New Zealand sauv blanc!!!! It is zingy but also very fresh.'
  const second = 'Anyways I just feel like sauv blancs are usually too tart for my taste :D'
  await send(`wine: Starborough, Sauvignon Blanc, 2025\nnotes: ${first}`)
  // Sending the second half with "notes:" used to replace the first half without a word.
  assert.match((await send(`notes: ${second}`)).reply, new RegExp(`Your notes were replaced \\(the old ones were ${first.length} characters\\)`))
  await send(`notes: ${first}`)
  assert.match((await send(`more: ${second}`)).reply, new RegExp(`\\nAdded ${second.length} characters to your notes\\.\\n`))
  assert.match((await send(`more: ${second}`)).reply, /already in your notes/)
  await yes()
  assert.equal(published[0].thoughts, `${first}\n\n${second}`)
})

test('a part ending in a face like :D finishes its paragraph; one ending mid-sentence carries on', async () => {
  const { send, data } = setup()
  await send('wine: X, Gamay, 2020\nnotes: So good :D')
  await send('more: Next thought.')
  await send('more: Then xD')
  await send('more: After that and')
  await send('more: the rest.')
  assert.equal(data.get('pending').note.thoughts, 'So good :D\n\nNext thought.\n\nThen xD\n\nAfter that and the rest.')
})

test('UNDO brings back notes that "notes:" replaced, with a new code', async () => {
  const { send, yes, published, code } = setup()
  await send('wine: X, Gamay, 2020\nnotes: The first half of what I wrote.')
  await send('notes: The second half.')
  const before = code()
  const { reply } = await send('undo')
  assert.match(reply, /^Updated preview: X 2020 \(Gamay\)\nUndid your last change\. That’s as far back as UNDO goes\.\n/)
  assert.match(reply, /notes: 31 characters, “The first half of what I wrote\.”/)
  assert.notEqual(code(), before)
  assert.match((await send(`YES ${before}`)).reply, /That code doesn’t match the preview/)
  await yes()
  assert.equal(published[0].thoughts, 'The first half of what I wrote.')
  assert.equal('earlier' in published[0], false)
})

test('UNDO steps back one change at a time, five at most, then says there is nothing left', async () => {
  const { send, data } = setup()
  await send('wine: X, Gamay, 2020\nrating: 1')
  for (const rating of [2, 3, 4, 5]) await send(`rating: ${rating}`)
  await send('price: $$')
  await send('price: $$$')
  assert.equal(data.get('pending').earlier.length, 5)
  assert.match((await send('UNDO')).reply, /You can undo 4 more\./)
  assert.equal(data.get('pending').note.price, '$$')
  await send('undo')
  assert.equal(data.get('pending').note.price, undefined)
  assert.equal(data.get('pending').note.rating, 5)
  await send('Undo.')
  await send('undo')
  assert.match((await send('undo')).reply, /That’s as far back as UNDO goes/)
  // Six edits were made, and the five newest earlier versions were kept, so the first one (rating 1) is gone.
  assert.equal(data.get('pending').note.rating, 2)
  assert.match((await send('undo')).reply, /nothing to undo/)
  assert.equal(data.get('pending').note.rating, 2)
})

test('UNDO needs a waiting preview that has been changed and is not being posted', async () => {
  const { send, data } = setup()
  assert.match((await send('undo')).reply, /nothing waiting/)
  await send('wine: X, Gamay, 2020')
  assert.match((await send('undo')).reply, /nothing to undo/)
  await send('rating: 4')
  data.set('pending', { ...data.get('pending'), posting: Date.now() })
  assert.match((await send('undo')).reply, /already being posted/)
  assert.equal(data.get('pending').note.rating, 4)
})

test('"show notes" texts the notes back in full, without changing the preview', async () => {
  const { send, data, code } = setup()
  assert.match((await send('show notes')).reply, /nothing waiting/)
  await send('wine: X, Gamay, 2020')
  assert.match((await send('show notes')).reply, /no notes yet/)
  await send('notes: So good :D\n\nSecond paragraph.')
  const before = { note: data.get('pending').note, code: code() }
  assert.equal((await send('Show notes')).reply, 'Your notes (29 characters):\n\nSo good :D\n\nSecond paragraph.')
  assert.deepEqual(data.get('pending').note, before.note)
  assert.equal(code(), before.code)
})

test('long notes come back in parts that fit in a text, broken between words', async () => {
  const { send } = setup()
  const words = Array.from({ length: 500 }, (_, i) => `word${i}`).join(' ')
  await send(`wine: X, Gamay, 2020\nnotes: ${words}`)
  const first = (await send('show notes')).reply
  assert.match(first, /^Your notes, part 1 of 3 \(\d{1,3}(,\d{3})* characters in all\):\n\nword0 word1 /)
  assert.match(first, /\n\nText &quot;show notes 2&quot; for the next part\.$/)
  const parts = [first]
  for (const n of [2, 3]) parts.push((await send(`show notes ${n}`)).reply)
  for (const part of parts) assert.ok(part.length <= 1600, `part is ${part.length} characters`)
  assert.doesNotMatch(parts[2], /next part/)
  const text = parts.map((part) => part.split('\n\n')[1]).join(' ')
  assert.equal(text, words)
  assert.match((await send('show notes 4')).reply, /only have 3 parts/)
})

test('the help text explains "more:", "notes:", "show notes", and UNDO, and still fits in one text', async () => {
  const { send } = setup()
  const { reply } = await send('wine help')
  assert.match(reply, /&quot;more:&quot; adds to your notes; &quot;notes:&quot; replaces them\./)
  assert.match(reply, /&quot;show notes&quot; to read your notes in full, and UNDO to take back your last change\./)
  assert.ok(reply.length <= 1600, `help is ${reply.length} characters`)
})

test('"more:" starts the notes if there are none, and a blank one changes nothing', async () => {
  const { send, yes, published } = setup()
  await send('wine: X, Gamay, 2020')
  await send('more: Lovely.')
  await send('more:')
  await yes()
  assert.equal(published[0].thoughts, 'Lovely.')
})

test('"more:" stops at the notes limit and keeps what was there', async () => {
  const { send, data } = setup()
  await send(`wine: X, Gamay, 2020\nnotes: ${'a'.repeat(9_000)}.`)
  assert.match((await send(`more: ${'b'.repeat(1_500)}`)).reply, /notes are too long \(over 10,000 characters\)\. Your preview is unchanged/)
  assert.equal(data.get('pending').note.thoughts.length, 9_001)
})

test('"more:" needs a waiting preview, and unlabeled text with one waiting says how to add it', async () => {
  const { send, data } = setup()
  assert.match((await send('more: hello')).reply, /nothing waiting/)
  assert.match((await send('and the rest of it')).reply, /Start a tasting note/)
  await send('wine: X, Gamay, 2020\nnotes: One.')
  assert.match((await send('and the rest of it')).reply, /starting with &quot;more:&quot;/)
  assert.equal(data.get('pending').note.thoughts, 'One.')
})

test('the daily text limit is checked before any attachment is downloaded', async () => {
  let downloads = 0
  const { send, data } = setup({ readAttachment: async () => void downloads++ ?? '' })
  data.set('texts/2026-10-20', 60)
  const { reply } = await send('', { extra: { NumMedia: '1', MediaUrl0: MEDIA, MediaContentType0: 'text/plain' } })
  assert.equal(reply, null)
  assert.equal(downloads, 0)
})

test('notes over the 10,000-character cap are called notes in the reply', async () => {
  const { send, attachments } = setup()
  attachments.set(MEDIA, `wine: X, Gamay, 2020\nnotes: ${'a'.repeat(10_500)}`)
  const { reply } = await send('', { extra: { NumMedia: '1', MediaUrl0: MEDIA, MediaContentType0: 'text/plain' } })
  assert.equal(reply, 'The notes are too long (over 10,000 characters).')
})
