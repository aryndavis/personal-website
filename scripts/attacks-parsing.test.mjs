// Attacks on what a texted note or a Substack post can do to the site's data and output, from the December 2026
// audit's pen tests. Each test reproduces a finding and asserts the fixed behavior. Everything is local.
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { appendNote, readNotes } from '../netlify/lib/github.ts'
import { handleSms } from '../netlify/lib/sms.ts'
import { twilioSignature } from '../netlify/lib/twilio.ts'
import { tastingNotes } from '../src/content/tastingNotes.ts'
import { editTextNote, isEditText, isTextNote, parseTextNote } from '../src/content/textNote.ts'
import { digestHtml, monthlyDigest } from './digest-markdown.mjs'
import { wineFeed } from './page-html.mjs'
import { convert } from './substack-html.mjs'
import { memoryStore } from './test-support/memory-store.mjs'

const TODAY = '2026-12-20'
const OWNER = '+15551234567'
const WEBHOOK = 'https://arynlynn.com/api/sms'
// Characters XML 1.0 allows. Anything else makes a feed reader reject the whole feed.
const NOT_XML = /[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/u
// Control characters other than tab and newline.
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/
const char = (...codes) => String.fromCharCode(...codes)

const parsed = (text) => {
  const result = parseTextNote(text, TODAY)
  assert.equal(result.ok, true, result.error)
  return result.note
}

let sids = 0
function texting() {
  const published = []
  const deps = {
    authToken: 'secret-token',
    allowedFrom: OWNER,
    webhookUrl: WEBHOOK,
    publishing: true,
    timeZone: 'America/New_York',
    wineUrl: 'https://genzwithaglass.com',
    store: memoryStore(),
    readTextNotes: async () => [...published],
    publish: async (note) => void published.push(note),
    slugFor: (note) => `${note.wine.toLowerCase().replace(/\W+/g, '-')}-${note.vintage}`,
    readAttachment: async () => {
      throw new Error('no attachments here')
    },
    now: () => new Date('2026-12-20T15:00:00Z'),
  }
  let code = null
  const send = async (body) => {
    const params = { Body: body, From: OWNER, To: '+15550000000', MessageSid: `SM${(++sids).toString(16).padStart(32, '0')}`, AccountSid: 'AC1' }
    const headers = { 'content-type': 'application/x-www-form-urlencoded', 'x-twilio-signature': await twilioSignature('secret-token', WEBHOOK, params) }
    const response = await handleSms(new Request(WEBHOOK, { method: 'POST', headers, body: new URLSearchParams(params) }), deps)
    const reply = (await response.text()).match(/<Message>([\s\S]*)<\/Message>/)?.[1] ?? null
    code = reply?.match(/Reply YES (\d{4})/)?.[1] ?? code
    return reply
  }
  return { send, yes: () => send(`YES ${code}`), published }
}

// ---------- labels ----------

test('"constructor:" is an unknown label, not Object.prototype.constructor', () => {
  assert.deepEqual(parseTextNote('wine: X, Gamay, 2022\nconstructor: hi', TODAY), {
    ok: false,
    error: 'I don\'t know the label "constructor". Text "wine help" for the list.',
  })
  assert.equal(isEditText('constructor: hi'), false)
  assert.equal(isEditText('toString: hi'), false)
  assert.equal(isEditText('price: $$'), true)
})

test('texting "constructor: …" while a preview waits leaves the preview whole, and YES still posts it', async () => {
  const { send, yes, published } = texting()
  await send('wine: Sample Gamay, Gamay, 2023')
  assert.equal(await send('constructor: y'), 'I didn’t add that to your preview. If it’s more of your notes, send it again starting with &quot;more:&quot;.')
  assert.match(await yes(), /^Posted!/)
  assert.deepEqual(published, [{ wine: 'Sample Gamay', grape: 'Gamay', vintage: '2023', date: TODAY }])
})

// ---------- characters that don't belong ----------

test('U+FFFE and U+FFFF in a name or verdict never reach the RSS feed, which stays well-formed', () => {
  const note = parsed(`wine: Feed Breaker ${char(0xfffe, 0xffff)}, Riesling, 2021\nverdict: bad xml ${char(0xffff)} here`)
  assert.equal(note.wine, 'Feed Breaker')
  assert.equal(note.verdict, 'bad xml  here')
  const feed = wineFeed(tastingNotes([note]))
  assert.equal(feed.match(NOT_XML), null)
})

test('the feed drops XML-forbidden characters even from a note stored before the fix', () => {
  const [post] = tastingNotes([{ wine: `Old ${char(0xffff)}Note`, grape: 'Gamay', vintage: '2021', date: TODAY }])
  const feed = wineFeed([post])
  assert.equal(feed.match(NOT_XML), null)
  assert.match(feed, /<title>Old Note 2021<\/title>/)
})

test('emoji, accents and curly quotes reach the feed intact', () => {
  const feed = wineFeed(tastingNotes([parsed('wine: Château Ünïcode 💖, Riesling, 2021\nverdict: “so good” — 10/10')]))
  assert.equal(feed.match(NOT_XML), null)
  assert.match(feed, /<title>Château Ünïcode 💖 2021<\/title>/)
  assert.match(feed, /<description>“so good” — 10\/10<\/description>/)
})

test('control characters on the lines after "notes:" are dropped like on every other line', () => {
  const note = parsed(`wine: X, Gamay, 2022\nnotes: first line\nsecond ${char(0, 8, 0x1b)}[31m line`)
  assert.equal(note.thoughts, 'first line\nsecond [31m line')
})

test('tabs stay on the lines of notes below the label, and a tab within a field or on the label line becomes a space', () => {
  const note = parsed('wine: X, Gamay, 2022\nverdict: bright\tand juicy\nnotes: Nose:\tcherry\n\n\tindented')
  assert.equal(note.verdict, 'bright and juicy')
  assert.equal(note.thoughts, 'Nose: cherry\n\n\tindented')
})

test('control characters in a "more:" text are dropped too, and blank lines still make paragraphs', () => {
  const more = parseTextNote(`wine: X, Gamay, 2022\nmore: one\n\ntwo ${char(7)} three`, TODAY)
  assert.equal(more.ok && more.note.thoughts, 'one\n\ntwo  three')
  assert.equal(CONTROL.test(more.note.thoughts), false)
})

test('a name or grape made only of invisible characters counts as blank; an emoji joined with ZWJ is kept', () => {
  for (const invisible of ['​', '⁠', '​‌', '‮', '﻿', '­']) {
    assert.deepEqual(parseTextNote(`wine: X, ${invisible}, 2022`, TODAY), { ok: false, error: 'The first line needs the wine, grape and year, like "wine: Domaine Example Poulsard, Poulsard, 2022".' }, JSON.stringify(invisible))
  }
  assert.equal(parsed('wine: X 👩‍🍳, Gamay, 2022').wine, 'X 👩‍🍳')
  // A right-to-left override can't flip how a title reads.
  assert.equal(parsed('wine: Good‮ daB, Gamay, 2022').wine, 'Good daB')
})

test('the "couldn’t read" error cuts between characters, never inside an emoji', () => {
  const result = parseTextNote(`wine: X, Gamay, 2022\n${'x'.repeat(39)}🍷 and more`, TODAY)
  assert.deepEqual(result, { ok: false, error: `I couldn't read "${'x'.repeat(39)}🍷". Use "label: value" on each line, and put longer writing after "notes:".` })
})

// ---------- stored notes ----------

test('a stored note with an impossible date, a blank name, or a malformed vintage is rejected before the build', () => {
  const base = { wine: 'X', grape: 'Gamay', vintage: '2022', date: '2026-10-20' }
  assert.equal(isTextNote(base), true)
  assert.equal(isTextNote({ ...base, vintage: 'NV', date: '2024-02-29' }), true)
  for (const date of ['2026-99-99', '2026-02-30', '2026-00-10', '2025-02-29', '2026-1-01']) assert.equal(isTextNote({ ...base, date }), false, date)
  for (const field of ['wine', 'grape']) assert.equal(isTextNote({ ...base, [field]: '' }), false, field)
  for (const vintage of ['', '22', 'nv', '2022 ']) assert.equal(isTextNote({ ...base, vintage }), false, vintage)
})

// ---------- the monthly digest ----------

test('notes carrying the digest’s placeholder shape don’t crash it or borrow another character', () => {
  const note = parsed(`wine: X, Gamay, 2022\nnotes: Lovely.\na lovely ${char(0)}7${char(0)} bottle.`)
  assert.doesNotThrow(() => digestHtml(monthlyDigest(tastingNotes([note]), '2026-12')))
  const guide = (title) => ({ kind: 'guide', slug: 'g', title, summary: 's', date: '2026-10-02', body: [] })
  assert.doesNotThrow(() => digestHtml(monthlyDigest([guide(`Hi ${char(0)}7${char(0)} there`)], '2026-10')))
  const html = digestHtml(monthlyDigest([guide(`a*b ${char(0)}0${char(0)}`)], '2026-10'))
  assert.match(html, /<a href="https:\/\/genzwithaglass\.com\/g">a\*b 0<\/a>/)
})

// ---------- the Substack sync ----------

test('deeply nested Substack markup is cut off with a warning instead of crashing the sync', () => {
  const warnings = []
  const deep = convert(`${'<div>'.repeat(10_000)}<p>hi</p>${'</div>'.repeat(10_000)}`, { slug: 's' }, (w) => warnings.push(w))
  assert.deepEqual(deep, { blocks: [], images: [] })
  assert.deepEqual(warnings, ['"s": markup nested over 200 levels deep was cut off'])
  assert.doesNotThrow(() => convert(`<p>${'<span>'.repeat(10_000)}hi${'</span>'.repeat(10_000)}</p>`, { slug: 's' }, () => {}))
  // Ordinary nesting keeps its text, with no warning.
  const quiet = []
  assert.deepEqual(convert(`${'<div>'.repeat(20)}<p>hi</p>${'</div>'.repeat(20)}`, { slug: 's' }, (w) => quiet.push(w)), { blocks: [{ type: 'p', text: 'hi' }], images: [] })
  assert.deepEqual(quiet, [])
})

// ---------- GitHub ----------

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

test('the cutoff is exact: a paragraph 199 elements deep keeps its text, one at 200 loses it', () => {
  // N divs put the paragraph N + 1 levels down.
  const nested = (divs) => convert(`${'<div>'.repeat(divs)}<p>hi</p>${'</div>'.repeat(divs)}`, { slug: 's' }, () => {}).blocks
  assert.deepEqual(nested(198), [{ type: 'p', text: 'hi' }])
  assert.deepEqual(nested(199), [])
})

test('posting still works once wine.texts.json is over 1 MB (GitHub then leaves the content out)', async () => {
  const existing = Array.from({ length: 600 }, (_, i) => ({ wine: `Bottle ${i}`, grape: 'Gamay', vintage: '2020', date: '2026-01-01', thoughts: 'x'.repeat(1800) }))
  const raw = `${JSON.stringify(existing, null, 2)}\n`
  let written
  let sha
  globalThis.fetch = async (url, init = {}) => {
    if ((init.method ?? 'GET') === 'GET') {
      if (init.headers?.accept === 'application/vnd.github.raw+json') return new Response(raw)
      return Response.json({ content: '', encoding: 'none', size: raw.length, sha: 'sha-big' })
    }
    const body = JSON.parse(init.body)
    sha = body.sha
    written = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'))
    return new Response('{}', { status: 200 })
  }
  assert.ok(raw.length > 1_000_000)
  await appendNote({ token: 't', repo: 'o/r', branch: 'main' }, { wine: 'New', grape: 'Gamay', vintage: '2022', date: TODAY }, 'msg')
  assert.equal(written.length, 601)
  assert.equal(written.at(-1).wine, 'New')
  assert.equal(sha, 'sha-big')
})

test('every GitHub call uses the deadline it is given, so a slow GitHub can’t outlast the function', async () => {
  const signals = []
  globalThis.fetch = async (url, init) => (signals.push(init.signal), Response.json({ content: Buffer.from('[]').toString('base64'), sha: 's' }))
  const deadline = AbortSignal.timeout(60_000)
  await readNotes({ token: 't', repo: 'o/r', branch: 'main', signal: deadline })
  assert.equal(signals.length, 1)
  assert.equal(signals[0], deadline)
})

test('the raw read for a large notes file asks for that file on the configured branch, and a failed one stops the post', async () => {
  const urls = []
  globalThis.fetch = async (url, init = {}) => {
    urls.push(String(url))
    if (init.headers?.accept === 'application/vnd.github.raw+json') return new Response('nope', { status: 502 })
    return Response.json({ content: '', encoding: 'none', sha: 'sha-big' })
  }
  await assert.rejects(readNotes({ token: 't', repo: 'o/r', branch: 'test branch' }), { message: 'GitHub read failed (502)' })
  assert.equal(urls.length, 2)
  assert.equal(urls[1], urls[0])
  assert.match(urls[1], /\/repos\/o\/r\/contents\/src\/content\/wine\.texts\.json\?ref=test%20branch$/)
})

test('a stored note needs its name, grape, vintage and date as text, and the vintage whole', () => {
  const good = { wine: 'X', grape: 'Gamay', vintage: '2022', date: '2026-01-01' }
  assert.equal(isTextNote(good), true)
  for (const field of ['wine', 'grape']) assert.equal(isTextNote({ ...good, [field]: 2022 }), false, field)
  assert.equal(isTextNote({ ...good, vintage: 2022 }), false)
  assert.equal(isTextNote({ ...good, vintage: 'x2022' }), false)
  assert.equal(isTextNote({ ...good, date: new Date('2026-01-01T00:00:00Z') }), false)
})

test('a line of only spaces between fields is skipped, not read as a label', () => {
  const note = parsed('wine: X, Gamay, 2022\n   \nverdict: bright')
  assert.equal(note.verdict, 'bright')
})

test('a "more:" text with nothing on its first line adds just the text, without blank lines around it', () => {
  const result = editTextNote({ wine: 'X', grape: 'Gamay', vintage: '2022', date: TODAY, thoughts: 'First.' }, 'more:\n\nSecond.\n\n', TODAY)
  assert.equal(result.ok && result.note.thoughts, 'First.\n\nSecond.')
})
