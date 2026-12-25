// The text-to-post flow, kept separate from Netlify so it can be tested without the network.
//
// 1. Only Twilio-signed requests from the owner's phone number get through; everything else gets no reply.
// 2. "wine: …" is parsed and a preview is texted back. Nothing is published yet.
// 3. Texting just the lines to change ("price: $$") edits the waiting note and sends a new preview.
//    "more: …" adds to its notes, since Twilio cuts each plain text off at 1,600 characters.
// 4. "YES" plus the preview's 4-digit code publishes the waiting note (a commit to the site's repo); "NO" throws
//    it away. The preview, and so the code, only ever goes to the owner's real phone, so someone faking the
//    owner's number can't confirm a post blindly. Three wrong codes discard the preview, and ten in a day stop
//    codes being checked until tomorrow, so it can't be guessed. Every edit gets a new code, so a code only ever
//    confirms the version of the note it was sent with.
// 5. Each Twilio message is handled once (a captured request can't be replayed), and every counter and every
//    change to the waiting preview is a conditional write, so texts arriving at the same moment can't slip past a
//    limit or undo each other.
import { guessStyle, type TastingNote } from '../../src/content/tastingNotes.ts'
import { MAX_TEXT_LENGTH, TEXT_TEMPLATE, editTextNote, isEditText, isTextNote, parseTextNote } from '../../src/content/textNote.ts'
import { isFromTwilio, twiml } from './twilio.ts'

export interface Store {
  get(key: string): Promise<unknown>
  set(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
  /** The value and a version tag that changes on every write, or null if the key doesn't exist. */
  getVersioned(key: string): Promise<{ value: unknown; version: string } | null>
  /** Writes only if the key is still at `version` (null: only if it doesn't exist yet). False if another write got there first. */
  setIf(key: string, value: unknown, version: string | null): Promise<boolean>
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
// Across all previews in a day, so starting new previews doesn't buy more guesses.
const MAX_WRONG_CODES_PER_DAY = 10
const MAX_ATTACHMENTS = 10
// A publish that never finished (the function was stopped mid-way) stops blocking the preview after this.
const POSTING_STALE_MS = 2 * 60_000
// Twilio won't send a reply longer than this (error 21617), so a longer preview would never arrive.
const MAX_REPLY_LENGTH = 1600
// How many times a conditional write is retried when other texts keep changing the same value.
const WRITE_ATTEMPTS = 8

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
// A phone number in E.164 form, like +15551234567.
const PHONE_NUMBER = /^\+\d{8,15}$/
// Twilio message ids: SM or MM and 32 hex digits.
const MESSAGE_SID = /^[SM]M[0-9a-f]{32}$/i

export function dateIn(timeZone: string, date: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

/** The notes' length and last words, so it's clear whether a long text arrived whole. */
// How much of each end of the notes a preview shows. Both ends, so a missing opening is as easy to spot as a missing ending.
const NOTES_END_CHARS = 30

function notesLine(notes: NonNullable<TastingNote['thoughts']>): string {
  if (typeof notes !== 'string') return 'notes: yes'
  const chars = [...notes.replace(/\s+/g, ' ').trim()]
  const count = `notes: ${notes.length.toLocaleString('en-US')} characters`
  if (chars.length <= NOTES_END_CHARS * 2) return `${count}, “${chars.join('')}”`
  const start = chars.slice(0, NOTES_END_CHARS).join('').trimEnd()
  const end = chars.slice(-NOTES_END_CHARS).join('').trimStart()
  return `${count}, starting “${start}…” and ending “…${end}”`
}

/**
 * What an edit did to the notes, said plainly at the top of the preview: added to, replaced, or removed. Null when
 * the notes didn't change. `duplicate` is a "more:" part that's already in the notes, which isn't added twice.
 */
export function notesChange(before: TastingNote['thoughts'], after: TastingNote['thoughts']): { notice: string | null; duplicate: boolean } {
  const old = typeof before === 'string' ? before : ''
  const now = typeof after === 'string' ? after : ''
  if (old === now) return { notice: null, duplicate: false }
  if (now.startsWith(old)) {
    const added = now.slice(old.length).trim()
    // Long enough to be a real repeat, not a short phrase that happens to come up twice.
    if (old && added.length >= 20 && old.includes(added)) return { notice: null, duplicate: true }
    const what = old ? 'to your notes' : 'as your notes'
    return { notice: `Added ${added.length.toLocaleString('en-US')} characters ${what}.`, duplicate: false }
  }
  if (!old.trim()) return { notice: null, duplicate: false }
  return { notice: replacedOrRemoved(old, now), duplicate: false }
}

function replacedOrRemoved(before: string, after: string): string {
  const had = before.length.toLocaleString('en-US')
  if (!after) return `Your notes were removed (they were ${had} characters).`
  return `Your notes were replaced (the old ones were ${had} characters). To add to notes instead, start the text with "more:".`
}

export function preview(note: TastingNote, code: string, heading = 'Preview', notice: string | null = null): string {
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
  ].filter(Boolean)
  const codeLine = `Reply YES ${code} to post or NO to discard. To change something, text just that line, like "price: $$".`
  // A notice (notes that were just replaced) goes right under the heading and is never shortened.
  const fixed = notice ? notice.length + 1 : 0
  const [first, ...rest] = fitLines(lines, MAX_REPLY_LENGTH - codeLine.length - 1 - fixed)
  return [first, ...(notice ? [notice] : []), ...rest, codeLine].join('\n')
}

/** Shortens the longest lines (by whole characters, ending in "…") until they fit in `room`, joined by newlines. */
function fitLines(lines: string[], room: number): string[] {
  const out = lines.map((line) => [...line])
  const size = () => out.reduce((sum, line) => sum + line.join('').length, 0) + out.length - 1
  while (size() > room) {
    const longest = out.reduce((a, b) => (b.length > a.length ? b : a))
    const excess = size() - room
    longest.splice(Math.max(20, longest.length - excess - 1))
    longest.push('…')
    if (longest.length <= 21 && size() > room) break
  }
  return out.map((line) => line.join(''))
}

/**
 * A note waiting for YES. `id` stays the same through edits, and `code` changes with every edit; `posting` is the
 * time YES started publishing it; `wrong` counts wrong codes. (Older entries have no id, so their start time stands
 * in, no code until one is sent with a new preview, and `posting: true` instead of a time.)
 */
type Pending = { note: TastingNote; at: number; id: string; code?: string; wrong?: number; posting?: number | boolean; earlier?: TastingNote[] }

// How many earlier versions of a waiting note UNDO can step back through.
const UNDO_STEPS = 5
// How much of the notes one "show notes" reply carries, leaving room for the line around it.
const NOTES_PAGE_CHARS = 1_400

/** The notes in pages of about NOTES_PAGE_CHARS, broken at a space where there is one. */
export function notesPages(notes: string): string[] {
  const pages: string[] = []
  let rest = [...notes.trim()]
  while (rest.length > NOTES_PAGE_CHARS) {
    const window = rest.slice(0, NOTES_PAGE_CHARS)
    const space = window.lastIndexOf(' ')
    const cut = space > NOTES_PAGE_CHARS / 2 ? space : NOTES_PAGE_CHARS
    pages.push(rest.slice(0, cut).join('').trimEnd())
    rest = rest.slice(cut)
    while (rest[0] === ' ') rest.shift()
  }
  if (rest.length) pages.push(rest.join(''))
  return pages
}

/** The stored value as a note waiting for YES, or null if there isn't one, it expired, or it was cleared. */
function waiting(value: unknown, now: number): Pending | null {
  const pending = value as { note: unknown; at: number; id?: string } | null
  if (!pending || typeof pending !== 'object' || now - pending.at > PENDING_MINUTES * 60_000 || !isTextNote(pending.note)) return null
  const earlier = Array.isArray((pending as Pending).earlier) ? (pending as Pending).earlier!.filter(isTextNote) : undefined
  return { ...(pending as Pending), id: pending.id ?? String(pending.at), earlier }
}

async function waitingNote(deps: SmsDeps): Promise<Pending | null> {
  return waiting(await deps.store.get(PENDING), deps.now().getTime())
}

/** True while a YES is publishing this note (and hasn't been stuck long enough to give up on). */
const isPosting = (pending: Pending, now: number) => (typeof pending.posting === 'number' ? now - pending.posting < POSTING_STALE_MS : pending.posting === true)

/** The id of the last posted note, and its link. Older entries hold just the id. */
async function lastPosted(store: Store): Promise<{ id?: string; slug?: string }> {
  const value = await store.get(POSTED)
  return typeof value === 'string' ? { id: value } : ((value as { id?: string; slug?: string } | null) ?? {})
}

type YesOutcome =
  | { kind: 'none' | 'already' | 'posting' | 'ask' | 'wrong' | 'discarded' }
  | { kind: 'resend'; pending: Pending; code: string }
  | { kind: 'post'; pending: Pending }

type UndoOutcome = { kind: 'none' | 'locked' | 'nothing' } | { kind: 'undone'; note: TastingNote; code: string; left: number }

type EditOutcome = { kind: 'none' | 'locked' } | { kind: 'error'; error: string } | { kind: 'edited'; note: TastingNote; code: string; notice: string | null }

const newId = (deps: SmsDeps) => `${deps.now().getTime()}-${Math.random().toString(36).slice(2, 8)}`

const EDIT_HELP =
  'To change a preview before posting, text just the lines to change, like "price: $$". Use name:, grape: or year: to fix the first line, and leave a label blank to remove it.\n\nLong notes: one text holds about 1,500 characters. Wait for the preview, then text the rest starting with "more:", as many times as you need. "more:" adds to your notes; "notes:" replaces them.\n\nText "show notes" to read your notes in full, and UNDO to take back your last change.'

const LONG_TEXT_LOST =
  'That was long enough that your phone sent it as a picture message, and I couldn’t open it. Send it in parts of about 1,500 characters, starting each extra part with "more:".'

const NOTHING_WAITING = 'There’s nothing waiting to post (previews expire after an hour). Text a note starting with "wine:".'

/** A value kept changing under a conditional write: too many texts at the same moment. */
class Busy extends Error {}

/**
 * Changes a stored value safely when texts arrive at the same moment. `decide` sees the current value and returns
 * the value to `write` (null clears it; leave it out to change nothing) and a result. The write only lands if nothing
 * else wrote in between; if something did, it reads and decides again.
 */
async function update<R>(store: Store, key: string, decide: (value: unknown) => { write?: unknown; result: R }): Promise<R> {
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const current = await store.getVersioned(key)
    const { write, result } = decide(current?.value ?? null)
    if (write === undefined || (await store.setIf(key, write, current?.version ?? null))) return result
  }
  throw new Busy(`${key} kept changing`)
}

/**
 * Adds one to a counter, unless it's already at `limit` (false). A slot taken this way is held even by texts arriving
 * together, so it's how every daily limit is enforced. When too many texts race for it, this throws Busy rather than
 * reporting the limit as reached: the texter gets "try again", not silence.
 */
const countUnder = (store: Store, key: string, limit = Infinity) =>
  update(store, key, (value) => {
    const count = Number(value ?? 0)
    return count >= limit ? { result: false } : { write: count + 1, result: true }
  })

/** Gives back a slot taken with countUnder. A failure is logged: the slot stays used, which only errs on the strict side. */
const giveBack = (store: Store, key: string) =>
  update(store, key, (value) => {
    const count = Number(value ?? 0)
    return count > 0 ? { write: count - 1, result: undefined } : { result: undefined }
  }).catch((error) => console.error(`sms: couldn't give back a slot in ${key}: ${(error as Error)?.message ?? String(error)}`))

/** Clears the waiting preview, but only if it's still note `id` (a newer one texted meanwhile stays). */
const clearPending = (store: Store, id: string) =>
  update(store, PENDING, (value) => ({ write: (value as { id?: string } | null)?.id === id ? null : undefined, result: undefined }))

/** Reads the body, stopping as soon as it's over `max` bytes (null), so a huge or endless body isn't read to the end. */
async function readCapped(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > max) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel().catch(() => {})
      return null
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  chunks.reduce((offset, chunk) => (bytes.set(chunk, offset), offset + chunk.byteLength), 0)
  return new TextDecoder().decode(bytes)
}

export async function handleSms(request: Request, deps: SmsDeps): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } })
  const raw = await readCapped(request, MAX_REQUEST_BYTES)
  if (raw === null) return new Response('Too large', { status: 413 })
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
  // Anyone else who texts the number gets silence. The owner must be a real phone number: a placeholder setting
  // like "off" would otherwise match senders with no number at all.
  const owner = normalizeNumber(deps.allowedFrom)
  if (!PHONE_NUMBER.test(owner) || normalizeNumber(params.From ?? '') !== owner) {
    console.warn(`sms: ignored, not from SMS_ALLOWED_FROM ${JSON.stringify({ fromEndsWith: (params.From ?? '').slice(-2), allowedSet: Boolean(deps.allowedFrom) })}`)
    return twiml()
  }

  try {
    // Each message once: a replayed request (same MessageSid) changes nothing and gets no reply.
    if (!MESSAGE_SID.test(params.MessageSid ?? '') || !(await deps.store.setIf(`sids/${params.MessageSid}`, deps.now().getTime(), null))) {
      console.warn(`sms: ignored, repeated or missing MessageSid ${JSON.stringify({ messageSid: params.MessageSid ?? null })}`)
      return twiml()
    }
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
  // Too many texts racing for the counter get silence too: a reply to one it couldn't count would be one the daily
  // cap never sees, so a burst could run up any number of replies.
  const underTextLimit = await countUnder(deps.store, `texts/${today}`, MAX_TEXTS_PER_DAY).catch((error: unknown) => {
    if (error instanceof Busy) return false
    throw error
  })
  if (!underTextLimit) return twiml()
  if (!deps.publishing) return twiml('Posting by text is turned off right now.')

  const incoming = await incomingText(params, deps)
  Object.assign(seen, incoming)
  const { body } = incoming
  if (incoming.unreadable && !body) return twiml(LONG_TEXT_LOST)
  if (!body) return twiml(incoming.media ? 'I got a picture but no text. Tasting notes have to come as a typed or pasted text.' : 'That text came through empty. Try sending it again.')
  // The lookbehind keeps this linear: a long run of dots followed by a letter is checked once, not once per dot.
  const command = body.toLowerCase().replace(/(?<![.!\s])[.!\s]+$/, '')

  if (command === 'help' || command === 'wine help') return twiml(`Text a tasting note like this (only the first line is required):\n\n${TEXT_TEMPLATE}\n\n${EDIT_HELP}`)

  // UNDO steps the waiting preview back one edit, with a new code like any other change.
  if (command === 'undo') {
    const now = deps.now().getTime()
    const posted = await lastPosted(deps.store)
    const outcome = await update(deps.store, PENDING, (value): { write?: unknown; result: UndoOutcome } => {
      const pending = waiting(value, now)
      if (!pending) return { result: { kind: 'none' } }
      if (isPosting(pending, now) || posted.id === pending.id) return { result: { kind: 'locked' } }
      const [note, ...earlier] = pending.earlier ?? []
      if (!note) return { result: { kind: 'nothing' } }
      const code = newCode()
      return { write: { ...pending, note, at: now, code, earlier }, result: { kind: 'undone', note, code, left: earlier.length } }
    })
    if (outcome.kind === 'undone') {
      const notice = outcome.left ? `Undid your last change. You can undo ${outcome.left} more.` : 'Undid your last change. That’s as far back as UNDO goes.'
      return twiml(preview(outcome.note, outcome.code, 'Updated preview', notice))
    }
    if (outcome.kind === 'nothing') return twiml('There’s nothing to undo: the waiting preview hasn’t been changed since it was sent.')
    return twiml(outcome.kind === 'none' ? NOTHING_WAITING : 'That note is already being posted, so it can’t be changed now.')
  }

  // "show notes" (or "show notes 2" for the next part) texts back the waiting note's notes in full.
  const show = command.match(/^(?:show|read)\s+notes(?:\s+(?:part\s+)?(\d+))?$/)
  if (show) {
    const pending = await waitingNote(deps)
    if (!pending) return twiml(NOTHING_WAITING)
    const notes = typeof pending.note.thoughts === 'string' ? pending.note.thoughts : ''
    if (!notes.trim()) return twiml('The waiting preview has no notes yet. Add them with "notes:" or "more:".')
    const pages = notesPages(notes)
    const part = Number(show[1] ?? 1)
    if (part < 1 || part > pages.length) return twiml(`Your notes only have ${pages.length} ${pages.length === 1 ? 'part' : 'parts'}.`)
    const total = notes.length.toLocaleString('en-US')
    if (pages.length === 1) return twiml(`Your notes (${total} characters):\n\n${pages[0]}`)
    const next = part < pages.length ? `\n\nText "show notes ${part + 1}" for the next part.` : ''
    return twiml(`Your notes, part ${part} of ${pages.length} (${total} characters in all):\n\n${pages[part - 1]}${next}`)
  }

  if (command === 'no' || command === 'n') {
    const now = deps.now().getTime()
    // Conditional like every other change to the preview, so a YES claiming it at the same moment can't be undone.
    const posting = await update(deps.store, PENDING, (value) => {
      const pending = waiting(value, now)
      if (pending && isPosting(pending, now)) return { result: true }
      return { write: value === null ? undefined : null, result: false }
    })
    return twiml(posting ? 'That note is already being posted, so it can’t be discarded now.' : 'Discarded. Nothing was posted.')
  }

  // "YES 1234", "yes, 1234" or "YES1234". Only digits count as a code, so "yes please" asks for it without using up a try.
  const yes = command.match(/^(?:yes|y)(?:[,:]?\s*(\d+)|[,:]?\s+\S.*)?$/)
  if (yes) {
    const now = deps.now().getTime()
    const guessed = yes[1]
    const wrongKey = `wrong/${today}`
    // A guess takes one of the day's wrong-code slots before it's checked, so texts arriving together can't all be
    // checked against the same count. The slot is given back below unless the guess turns out wrong.
    if (guessed && !(await countUnder(deps.store, wrongKey, MAX_WRONG_CODES_PER_DAY))) {
      return twiml(`There have been ${MAX_WRONG_CODES_PER_DAY} wrong codes today, so codes aren’t checked again until tomorrow. Nothing was posted.`)
    }
    // One decision per version of the preview: of texts arriving together, only one can use it at a time.
    const decide = (posted: { id?: string }) => update(deps.store, PENDING, (value): { write?: unknown; result: YesOutcome } => {
      const pending = waiting(value, now)
      if (!pending) return { result: { kind: 'none' } }
      if (posted.id === pending.id) return { write: null, result: { kind: 'already' } }
      if (isPosting(pending, now)) return { result: { kind: 'posting' } }
      // Saved before codes existed: send the preview again, now with a code.
      if (!pending.code) {
        const code = newCode()
        return { write: { ...pending, code, wrong: 0 }, result: { kind: 'resend', pending, code } }
      }
      if (!guessed) return { result: { kind: 'ask' } }
      if (!sameCode(guessed, pending.code)) {
        const wrong = (pending.wrong ?? 0) + 1
        return { write: wrong >= MAX_WRONG_CODES ? null : { ...pending, wrong }, result: { kind: wrong >= MAX_WRONG_CODES ? 'discarded' : 'wrong' } }
      }
      // Claimed for this YES: edits and other YES texts are turned away until it's done.
      return { write: { ...pending, posting: now }, result: { kind: 'post', pending } }
    })
    // If the decision fails (the store is down, or the preview kept changing), the guess was never checked, so its
    // slot goes back before the error reaches the texter.
    const decided = (async () => {
      const posted = await lastPosted(deps.store)
      return { posted, outcome: await decide(posted) }
    })().catch(async (error: unknown) => {
      if (guessed) await giveBack(deps.store, wrongKey)
      throw error
    })
    const { posted, outcome } = await decided
    if (guessed && outcome.kind !== 'wrong' && outcome.kind !== 'discarded') await giveBack(deps.store, wrongKey)
    switch (outcome.kind) {
      case 'none':
        return twiml(NOTHING_WAITING)
      case 'already':
        return twiml(posted.slug ? `That one’s already posted: ${deps.wineUrl}/${posted.slug}` : 'That one’s already posted.')
      case 'posting':
        return twiml('That note is already being posted. You’ll get the link in a moment.')
      case 'resend':
        return twiml(preview(outcome.pending.note, outcome.code, 'Confirm with the code'))
      case 'ask':
        return twiml('Reply YES with the code from the preview, like "YES 1234".')
      case 'wrong':
      case 'discarded':
        return twiml(
          outcome.kind === 'wrong'
            ? 'That code doesn’t match the preview. Your preview is still saved; check the code and try again.'
            : `That code didn’t match ${MAX_WRONG_CODES} times, so the preview was discarded and nothing was posted. Text the note again to start over.`,
        )
    }
    const { pending } = outcome
    const { note } = pending
    const postsKey = `posts/${today}`
    // Releases this YES's claim so YES can try again. Only its own claim: not a newer preview that replaced this one,
    // and not a later YES that took over after this one ran past POSTING_STALE_MS.
    const releaseClaim = () =>
      update(deps.store, PENDING, (value) => {
        const current = value as { id?: string; posting?: unknown } | null
        return { write: current?.id === pending.id && current.posting === now ? { ...current, posting: false } : undefined, result: undefined }
      }).catch(() => {})
    // The day's post slot is taken now, while this YES holds the claim, so two previews confirmed together can't
    // both slip under the limit, and the post is counted even if the cleanup after publishing fails.
    let underLimit: boolean
    try {
      underLimit = await countUnder(deps.store, postsKey, MAX_POSTS_PER_DAY)
    } catch (error) {
      await releaseClaim()
      throw error
    }
    if (!underLimit) {
      await releaseClaim()
      return twiml(`That’s ${MAX_POSTS_PER_DAY} posts today, the daily limit. Your preview is saved; reply YES ${pending.code} tomorrow.`)
    }
    let slug: string
    try {
      const published = (await deps.readTextNotes()).filter(isTextNote)
      // Already posted (say, the preview couldn't be cleared after an earlier YES): don't post it twice.
      const alreadyPosted = published.find((existing) => JSON.stringify(existing) === JSON.stringify(note))
      if (alreadyPosted) {
        await giveBack(deps.store, postsKey)
        await clearPending(deps.store, pending.id).catch(() => {})
        return twiml(`That one’s already posted: ${deps.wineUrl}/${deps.slugFor(note, published.filter((n) => n !== alreadyPosted))}`)
      }
      slug = deps.slugFor(note, published)
      await deps.publish(note, `Add tasting note by text: ${note.wine} ${note.vintage}`)
    } catch (error) {
      console.error(`sms: publish failed: ${(error as Error)?.stack ?? String(error)}`)
      await giveBack(deps.store, postsKey)
      await releaseClaim()
      return twiml(`I couldn’t post that just now. Your preview is still saved, so reply YES ${pending.code} to try again.`)
    }
    // It's posted. Bookkeeping failures after this point must not make it look unposted (a second YES
    // would post it twice), so they're logged and the reply still says it worked.
    try {
      await deps.store.set(POSTED, { id: pending.id, slug })
      await clearPending(deps.store, pending.id)
    } catch (error) {
      console.error(`sms: posted, but clearing the preview failed: ${(error as Error)?.stack ?? String(error)}`)
    }
    return twiml(`Posted! It’ll be live in a couple of minutes: ${deps.wineUrl}/${slug}`)
  }

  if (/^books?\b/i.test(body)) return twiml('Adding books by text isn’t set up yet.')

  if (/^wine\b/i.test(body)) {
    const now = deps.now().getTime()
    const pending = await waitingNote(deps)
    const replacing = pending !== null && !isPosting(pending, now)
    const result = parseTextNote(body, today)
    // A failed new note leaves a waiting preview alone; say so, since "wine:" may have been meant as an edit.
    if (!result.ok) return twiml(replacing ? `${result.error} Your waiting preview is unchanged (use "name:" to rename it).` : result.error)
    const code = newCode()
    // Replaces whatever is waiting. A note still being posted carries on: its cleanup only clears its own preview.
    await deps.store.set(PENDING, { note: result.note, at: now, id: newId(deps), code, wrong: 0 })
    return twiml(preview(result.note, code, replacing ? 'New preview (replaces the last one)' : 'Preview'))
  }

  if (isEditText(body)) {
    const now = deps.now().getTime()
    const posted = await lastPosted(deps.store)
    const outcome = await update(deps.store, PENDING, (value): { write?: unknown; result: EditOutcome } => {
      const pending = waiting(value, now)
      if (!pending) return { result: { kind: 'none' } }
      if (isPosting(pending, now) || posted.id === pending.id) return { result: { kind: 'locked' } }
      const result = editTextNote(pending.note, body, today)
      if (!result.ok) return { result: { kind: 'error', error: result.error } }
      // A new code with every edit: the code confirms the version it was sent with, so an edit slipped in before
      // YES (by someone faking the owner's number) can't ride along on the code for the version she read.
      // Editing also restarts the hour, so a long back-and-forth doesn't expire mid-edit.
      const code = newCode()
      const { notice, duplicate } = notesChange(pending.note.thoughts, result.note.thoughts)
      if (duplicate) return { result: { kind: 'error', error: 'That part is already in your notes, so I didn’t add it again.' } }
      // The version before this edit is kept, so UNDO can bring it back.
      const earlier = [pending.note, ...(pending.earlier ?? [])].slice(0, UNDO_STEPS)
      return { write: { ...pending, note: result.note, at: now, code, earlier }, result: { kind: 'edited', note: result.note, code, notice } }
    })
    if (outcome.kind === 'edited') return twiml(preview(outcome.note, outcome.code, 'Updated preview', outcome.notice))
    if (outcome.kind === 'error') return twiml(`${outcome.error} Your preview is unchanged.`)
    return twiml(outcome.kind === 'none' ? NOTHING_WAITING : 'That note is already being posted, so it can’t be changed now. To fix it after, edit src/content/wine.texts.json.')
  }

  const pending = await waitingNote(deps)
  if (pending && !isPosting(pending, deps.now().getTime())) return twiml('I didn’t add that to your preview. If it’s more of your notes, send it again starting with "more:".')
  return twiml('Start a tasting note with "wine: Name, Grape, Year". Text "wine help" for the template.')
}
