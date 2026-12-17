// The text-to-post flow, kept separate from Netlify so it can be tested without the network.
//
// 1. Only Twilio-signed requests from the owner's phone number get through; everything else gets no reply.
// 2. "wine: …" is parsed and a preview is texted back. Nothing is published yet.
// 3. Texting just the lines to change ("price: $$") edits the waiting note and sends a new preview.
//    "more: …" adds to its notes, since Twilio cuts each plain text off at 1,600 characters.
// 4. "YES" plus the preview's 4-digit code publishes the waiting note (a commit to the site's repo); "NO" throws
//    it away. The preview, and so the code, only ever goes to the owner's real phone, so someone faking the
//    owner's number can't confirm a post blindly. Three wrong codes discard the preview, so it can't be guessed.
import { guessStyle, type TastingNote } from '../../src/content/tastingNotes.ts'
import { MAX_TEXT_LENGTH, TEXT_TEMPLATE, editTextNote, isEditText, isTextNote, parseTextNote } from '../../src/content/textNote.ts'
import { isFromTwilio, twiml } from './twilio.ts'

export interface Store {
  get(key: string): Promise<unknown>
  set(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
}

export interface SmsDeps {
  /** Twilio auth token, used to check signatures. */
  authToken: string
  /** The owner's phone number in +15551234567 form. */
  allowedFrom: string
  /** The exact URL configured in Twilio, e.g. https://arynlynn.com/api/sms. */
  webhookUrl: string
  /** Kill switch: when false, texts are answered but nothing is published. */
  publishing: boolean
  /** For post dates, e.g. America/New_York. */
  timeZone: string
  /** Where the wine blog lives, e.g. https://genzwithaglass.com: replies link to the post there. */
  wineUrl: string
  store: Store
  readTextNotes(): Promise<unknown[]>
  publish(note: TastingNote, message: string): Promise<void>
  /** The link a new note will get, given the texted notes already published. */
  slugFor(note: TastingNote, published: TastingNote[]): string
  /** Downloads a text attachment from Twilio (a long text the phone sent as a picture message). */
  readAttachment(url: string, accountSid: string): Promise<string>
  now(): Date
}

const PENDING = 'pending'
// The id of the last note YES posted, so a late edit can't bring it back as a new preview.
const POSTED = 'posted'
const PENDING_MINUTES = 60
// A ceiling on runaway use (a stuck phone, a script that got the auth token), well above normal posting.
const MAX_TEXTS_PER_DAY = 60
const MAX_POSTS_PER_DAY = 10
// Room for a full text of emoji or curly quotes, which take up to 9 bytes a character here.
const MAX_REQUEST_BYTES = 64_000
const MAX_WRONG_CODES = 3
const MAX_ATTACHMENTS = 10

/** A random 4-digit code for a preview, e.g. "0427". */
export function newCode(): string {
  // Rejection sampling, so every code is equally likely.
  const buf = new Uint16Array(1)
  do crypto.getRandomValues(buf)
  while (buf[0] >= 60_000)
  return String(buf[0] % 10_000).padStart(4, '0')
}

/** Compares two codes without returning early, so timing doesn't hint at how many digits matched. */
function sameCode(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  return diff === 0
}

const normalizeNumber = (number: string) => number.replace(/[^\d+]/g, '')

export function dateIn(timeZone: string, date: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

/** The notes' length and last words, so it's clear whether a long text arrived whole. */
function notesLine(notes: NonNullable<TastingNote['thoughts']>): string {
  if (typeof notes !== 'string') return 'notes: yes'
  const words = [...notes.replace(/\s+/g, ' ')]
  const ending = words.length > 40 ? `…${words.slice(-40).join('').trimStart()}` : words.join('')
  return `notes: ${notes.length.toLocaleString('en-US')} characters, ending “${ending}”`
}

export function preview(note: TastingNote, code: string, heading = 'Preview'): string {
  const style = note.style ?? guessStyle(note.wine, note.grape)
  const facts = [
    style && `${style}${note.style ? '' : ' (guessed)'}`,
    note.rating && `${'♥'.repeat(Math.floor(note.rating))}${note.rating % 1 ? '½' : ''}${'♡'.repeat(5 - Math.ceil(note.rating))}`,
    note.buyAgain && `buy again: ${note.buyAgain}`,
    note.price,
  ].filter(Boolean)
  const flavors = Array.isArray(note.flavors) ? note.flavors.join(', ') : note.flavors
  const lines = [
    `${heading}: ${note.title ? `${note.title}, ${note.wine} ${note.vintage}` : `${note.wine} ${note.vintage}`} (${note.grape})`,
    facts.length ? facts.join(' · ') : '',
    note.verdict ? `“${note.verdict}”` : '',
    flavors ? `flavors: ${flavors}` : '',
    note.pairedWith ? `paired with: ${note.pairedWith}` : '',
    note.thoughts ? notesLine(note.thoughts) : '',
    `Reply YES ${code} to post or NO to discard. To change something, text just that line, like "price: $$".`,
  ]
  return lines.filter(Boolean).join('\n')
}

/**
 * A note waiting for YES. `id` and `code` stay the same through edits; `posting` is set while YES publishes it;
 * `wrong` counts wrong codes. (Older entries have no id, so their start time stands in, and no code until one is
 * sent with a new preview.)
 */
type Pending = { note: TastingNote; at: number; id: string; code?: string; wrong?: number; posting?: boolean }

/** The note waiting for YES, or null if there isn't one (or it expired). */
async function waitingNote(deps: SmsDeps): Promise<Pending | null> {
  const pending = (await deps.store.get(PENDING)) as { note: unknown; at: number; id?: string; code?: string; wrong?: number; posting?: boolean } | null
  if (!pending || deps.now().getTime() - pending.at > PENDING_MINUTES * 60_000 || !isTextNote(pending.note)) {
    if (pending) await deps.store.delete(PENDING)
    return null
  }
  return { ...pending, note: pending.note, id: pending.id ?? String(pending.at) }
}

const newId = (deps: SmsDeps) => `${deps.now().getTime()}-${Math.random().toString(36).slice(2, 8)}`

const EDIT_HELP =
  'To change a preview before posting, text just the lines to change, like "price: $$". Use name:, grape: or year: to fix the first line, and leave a label blank to remove it.\n\nLong notes: one text holds about 1,500 characters. Wait for the preview, then text the rest starting with "more:", as many times as you need.'

const LONG_TEXT_LOST =
  'That was long enough that your phone sent it as a picture message, and I couldn’t open it. Send it in parts of about 1,500 characters, starting each extra part with "more:".'

const NOTHING_WAITING = 'There’s nothing waiting to post (previews expire after an hour). Text a note starting with "wine:".'

async function bump(store: Store, key: string): Promise<number> {
  const count = Number((await store.get(key)) ?? 0) + 1
  await store.set(key, count)
  return count
}

export async function handleSms(request: Request, deps: SmsDeps): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } })
  const raw = await request.text()
  if (raw.length > MAX_REQUEST_BYTES) return new Response('Too large', { status: 413 })
  const params = Object.fromEntries(new URLSearchParams(raw))

  const signature = request.headers.get('x-twilio-signature')
  if (!(await isFromTwilio(deps.authToken, deps.webhookUrl, params, signature))) {
    // Logged without the message or numbers: enough to tell a stray request from a misconfigured webhook URL.
    const signedForThisUrl = await isFromTwilio(deps.authToken, request.url, params, signature)
    console.warn(
      `sms: refused, not signed by Twilio for SMS_WEBHOOK_URL ${JSON.stringify({ hasSignature: Boolean(signature), hasAuthToken: Boolean(deps.authToken), requestUrl: request.url, signedForRequestUrl: signedForThisUrl })}`,
    )
    return new Response('Forbidden', { status: 403 })
  }
  // Anyone else who texts the number gets silence.
  if (!deps.allowedFrom || normalizeNumber(params.From ?? '') !== normalizeNumber(deps.allowedFrom)) {
    console.warn(`sms: ignored, not from SMS_ALLOWED_FROM ${JSON.stringify({ fromEndsWith: (params.From ?? '').slice(-2), allowedSet: Boolean(deps.allowedFrom) })}`)
    return twiml()
  }

  try {
    const incoming: Partial<Incoming> = {}
    const response = await respond(params, deps, incoming)
    // The reply's opening words (never the code), so a missing reply can be traced to Twilio's side.
    const reply = (await response.clone().text()).match(/<Message>([\s\S]*)<\/Message>/)?.[1] ?? ''
    const details = { chars: reply.length, opening: reply.slice(0, 40).replace(/\d{4}/g, '####'), media: incoming.media ?? 0, attached: incoming.attached ?? false, messageSid: params.MessageSid }
    console.log(`sms: replied ${JSON.stringify(details)}`)
    return response
  } catch (error) {
    // Storage or another service failed: say so instead of leaving the texter with no reply.
    console.error(`sms: text handling failed: ${(error as Error)?.stack ?? String(error)}`)
    return twiml('Something went wrong on my end. Try again in a minute.')
  }
}

/** What the owner sent: the text itself, plus any text attachments, and how many attachments came with it. */
interface Incoming {
  body: string
  media: number
  /** True when text came from an attachment. */
  attached: boolean
  /** True when there was a text attachment that couldn't be downloaded. */
  unreadable: boolean
}

/** Only Twilio's own media addresses are fetched, with the account's credentials. */
const isTwilioMedia = (url: string) => {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname === 'api.twilio.com'
  } catch {
    return false
  }
}

/**
 * Phones send a long text as a picture message with the writing attached as a .txt file, and the message body
 * comes through empty. This reads those attachments back into the text.
 */
async function incomingText(params: Record<string, string>, deps: SmsDeps): Promise<Incoming> {
  const media = Math.min(Number(params.NumMedia) || 0, MAX_ATTACHMENTS)
  const urls = Array.from({ length: media }, (_, i) => i)
    .filter((i) => /^text\/plain\b/i.test(params[`MediaContentType${i}`] ?? '') && isTwilioMedia(params[`MediaUrl${i}`] ?? ''))
    .map((i) => params[`MediaUrl${i}`])
  // Downloaded side by side, so a few attachments can't add up past the function's time limit.
  const texts = await Promise.all(
    urls.map((url) =>
      deps.readAttachment(url, params.AccountSid ?? '').then(
        (text) => text.trim().slice(0, MAX_TEXT_LENGTH + 1),
        (error) => {
          console.error(`sms: couldn't read an attachment: ${(error as Error)?.message ?? String(error)}`)
          return null
        },
      ),
    ),
  )
  const read = texts.filter((text): text is string => text !== null)
  return {
    body: [(params.Body ?? '').trim(), ...read].filter(Boolean).join('\n'),
    media,
    attached: read.length > 0,
    unreadable: read.length < texts.length,
  }
}

/**
 * Handles a text from the owner (already checked: signed by Twilio, from the allowed number). `seen` is filled in
 * with what came in, for the log.
 */
async function respond(params: Record<string, string>, deps: SmsDeps, seen: Partial<Incoming>): Promise<Response> {
  const today = dateIn(deps.timeZone, deps.now())
  // Counted before downloading anything, so the daily limit also caps attachment downloads.
  if ((await bump(deps.store, `texts/${today}`)) > MAX_TEXTS_PER_DAY) return twiml()
  if (!deps.publishing) return twiml('Posting by text is turned off right now.')

  const incoming = await incomingText(params, deps)
  Object.assign(seen, incoming)
  const { body } = incoming
  if (incoming.unreadable && !body) return twiml(LONG_TEXT_LOST)
  if (!body) return twiml(incoming.media ? 'I got a picture but no text. Tasting notes have to come as a typed or pasted text.' : 'That text came through empty. Try sending it again.')
  const command = body.toLowerCase().replace(/[.!\s]+$/g, '')

  if (command === 'help' || command === 'wine help') return twiml(`Text a tasting note like this (only the first line is required):\n\n${TEXT_TEMPLATE}\n\n${EDIT_HELP}`)

  if (command === 'no' || command === 'n') {
    await deps.store.delete(PENDING)
    return twiml('Discarded. Nothing was posted.')
  }

  // "YES 1234", "yes, 1234" or "YES1234". Only digits count as a code, so "yes please" asks for it without using up a try.
  const yes = command.match(/^(?:yes|y)(?:[,:]?\s*(\d+)|[,:]?\s+\S.*)?$/)
  if (yes) {
    const pending = await waitingNote(deps)
    if (!pending) return twiml(NOTHING_WAITING)
    // Saved before codes existed: send the preview again, now with a code.
    if (!pending.code) {
      const code = newCode()
      await deps.store.set(PENDING, { ...pending, code, wrong: 0 })
      return twiml(preview(pending.note, code, 'Confirm with the code'))
    }
    if (!yes[1]) return twiml('Reply YES with the code from the preview, like "YES 1234".')
    if (!sameCode(yes[1], pending.code)) {
      const wrong = (pending.wrong ?? 0) + 1
      if (wrong >= MAX_WRONG_CODES) {
        await deps.store.delete(PENDING)
        return twiml(`That code didn’t match ${MAX_WRONG_CODES} times, so the preview was discarded and nothing was posted. Text the note again to start over.`)
      }
      await deps.store.set(PENDING, { ...pending, wrong })
      return twiml('That code doesn’t match the preview. Your preview is still saved; check the code and try again.')
    }
    const { note } = pending
    if (Number((await deps.store.get(`posts/${today}`)) ?? 0) >= MAX_POSTS_PER_DAY) {
      return twiml(`That’s ${MAX_POSTS_PER_DAY} posts today, the daily limit. Your preview is saved; reply YES ${pending.code} tomorrow.`)
    }
    let slug: string
    try {
      const published = (await deps.readTextNotes()).filter(isTextNote)
      // Already posted (say, the preview couldn't be cleared after an earlier YES): don't post it twice.
      const alreadyPosted = published.find((existing) => JSON.stringify(existing) === JSON.stringify(note))
      if (alreadyPosted) {
        await deps.store.delete(PENDING).catch(() => {})
        return twiml(`That one’s already posted: ${deps.wineUrl}/${deps.slugFor(note, published.filter((n) => n !== alreadyPosted))}`)
      }
      slug = deps.slugFor(note, published)
      // Edits that arrive while this publishes are turned away (see below).
      await deps.store.set(PENDING, { ...pending, posting: true })
      await deps.publish(note, `Add tasting note by text: ${note.wine} ${note.vintage}`)
    } catch (error) {
      console.error(`sms: publish failed: ${(error as Error)?.stack ?? String(error)}`)
      await deps.store.set(PENDING, { ...pending, posting: false }).catch(() => {})
      return twiml(`I couldn’t post that just now. Your preview is still saved, so reply YES ${pending.code} to try again.`)
    }
    // It's posted. Bookkeeping failures after this point must not make it look unposted (a second YES
    // would post it twice), so they're logged and the reply still says it worked.
    try {
      await deps.store.set(POSTED, pending.id)
      await deps.store.delete(PENDING)
      await bump(deps.store, `posts/${today}`)
    } catch (error) {
      console.error(`sms: posted, but clearing the preview failed: ${(error as Error)?.stack ?? String(error)}`)
    }
    return twiml(`Posted! It’ll be live in a couple of minutes: ${deps.wineUrl}/${slug}`)
  }

  if (/^books?\b/i.test(body)) return twiml('Adding books by text isn’t set up yet.')

  if (/^wine\b/i.test(body)) {
    const waiting = await waitingNote(deps)
    const result = parseTextNote(body, today)
    // A failed new note leaves a waiting preview alone; say so, since "wine:" may have been meant as an edit.
    if (!result.ok) return twiml(waiting && !waiting.posting ? `${result.error} Your waiting preview is unchanged (use "name:" to rename it).` : result.error)
    const code = newCode()
    await deps.store.set(PENDING, { note: result.note, at: deps.now().getTime(), id: newId(deps), code, wrong: 0 })
    return twiml(preview(result.note, code, waiting && !waiting.posting ? 'New preview (replaces the last one)' : 'Preview'))
  }

  if (isEditText(body)) {
    const pending = await waitingNote(deps)
    if (!pending || pending.posting || (await deps.store.get(POSTED)) === pending.id) {
      return twiml(pending ? 'That note is already being posted, so it can’t be changed now. To fix it after, edit src/content/wine.texts.json.' : NOTHING_WAITING)
    }
    const result = editTextNote(pending.note, body, today)
    if (!result.ok) return twiml(`${result.error} Your preview is unchanged.`)
    // Editing restarts the hour, so a long back-and-forth doesn't expire mid-edit.
    const code = pending.code ?? newCode()
    await deps.store.set(PENDING, { ...pending, note: result.note, at: deps.now().getTime(), code })
    return twiml(preview(result.note, code, 'Updated preview'))
  }

  const waiting = await waitingNote(deps)
  if (waiting && !waiting.posting) return twiml('I didn’t add that to your preview. If it’s more of your notes, send it again starting with "more:".')
  return twiml('Start a tasting note with "wine: Name, Grape, Year". Text "wine help" for the template.')
}
