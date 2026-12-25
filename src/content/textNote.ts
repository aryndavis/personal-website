// Reads a tasting note sent by text message (see netlify/functions/sms.ts). One "label: value" per line:
//
//   wine: Domaine Example Poulsard, Poulsard, 2022
//   rating: 4
//   buy again: yes
//   flavors: red currant, rose petal
//   notes:
//   Anything after "notes:" becomes the post's extra notes.
//
// Only the first line is required. Values are checked against the same scales the site uses;
// a bad value is never guessed, it's sent back as an error.
//
// While a preview is waiting, texting just the lines to change ("price: $$") edits it. See editTextNote.
import type { TastingNote } from './tastingNotes.ts'
import { BODY, LEVEL_OR_NONE, PRICES, RATINGS, SWEETNESS, type BuyAgain, type Rating, type WinePrice, type WineStyle } from './types.ts'

export const TEXT_TEMPLATE = `wine: Name, Grape, 2022
producer:
region:
bought at:
style: red/white/rosé/orange/sparkling/dessert
price: $ (under 20), $$ (20-30), $$$ (30-50), $$$$ (50+) or not sure
rating: 1-5 (halves ok: 4.5)
buy again: yes/maybe/no
verdict:
flavors: a, b, c
sweetness: bone dry/dry/off-dry/medium sweet/sweet
body: light to full
acidity: none, low to high
tannin: none, low to high
paired with:
notes:
(anything else, as long as you like)`

// Twilio cuts a plain text off at 1,600 characters; a picture message's attachment can be longer.
export const MAX_TEXT_LENGTH = 12_000

const STYLES: WineStyle[] = ['red', 'white', 'rosé', 'orange', 'sparkling', 'dessert']
const BUY_AGAIN: BuyAgain[] = ['yes', 'maybe', 'no']

type Field = keyof TastingNote
// Every label you can text, and the note field it fills. Case, spaces and dashes don't matter.
const LABELS: Record<string, Field> = {
  producer: 'producer',
  region: 'region',
  boughtat: 'boughtAt',
  bought: 'boughtAt',
  purchasedat: 'boughtAt',
  shop: 'boughtAt',
  store: 'boughtAt',
  style: 'style',
  price: 'price',
  rating: 'rating',
  hearts: 'rating',
  buyagain: 'buyAgain',
  again: 'buyAgain',
  verdict: 'verdict',
  review: 'verdict',
  flavors: 'flavors',
  flavours: 'flavors',
  tastingnotes: 'flavors',
  sweetness: 'sweetness',
  body: 'body',
  acidity: 'acidity',
  acid: 'acidity',
  tannin: 'tannin',
  tannins: 'tannin',
  pairedwith: 'pairedWith',
  pairing: 'pairedWith',
  atewith: 'pairedWith',
  trywith: 'suggestedPairings',
  suggestions: 'suggestedPairings',
  moment: 'moment',
  look: 'look',
  color: 'look',
  colour: 'look',
  nose: 'nose',
  smell: 'nose',
  palate: 'palate',
  taste: 'palate',
  finish: 'finish',
  title: 'title',
  summary: 'summary',
  tags: 'tags',
}

// Only for edits to a waiting preview. A new note gives these on its first line, so there they stay unknown labels.
const EDIT_LABELS: Record<string, Field> = { name: 'wine', grape: 'grape', vintage: 'vintage', year: 'vintage' }

const REQUIRED: readonly Field[] = ['wine', 'grape', 'vintage']
// Answers that mean "I don't know the price": the price is left off the post.
// Compared after dropping everything but letters and spaces, so "I'm not sure?" and "n/a" count; "??" becomes "".
const UNSURE = new Set(['', 'not sure', 'im not sure', 'unsure', 'idk', 'dont know', 'i dont know', 'dunno', 'no idea', 'no clue', 'unknown', 'na'])

const LIMITS: Partial<Record<Field, number>> = { wine: 120, grape: 120, verdict: 400, thoughts: 10_000 }
const DEFAULT_LIMIT = 300

export type ParseResult = { ok: true; note: TastingNote } | { ok: false; error: string }

const key = (label: string) => label.toLowerCase().replace(/[^a-z]/g, '')
/** The field a label fills, from the label tables' own entries only ("constructor" is not a label). */
const fieldFor = (labels: Record<string, Field>, label: string): Field | undefined => (Object.hasOwn(labels, key(label)) ? labels[key(label)] : undefined)

// Characters that don't belong in a post: control characters (but not newlines), U+FFFE and U+FFFF (which XML
// forbids, so one would break the RSS feed), half an emoji, and invisible formatting that can hide or reverse
// text (zero-width spaces, word joiners, byte order marks, soft hyphens, and the left-to-right and right-to-left
// controls). The zero-width joiner stays: emoji like 👩‍🍳 are built with it. Smart quotes and emoji are fine.
const UNWANTED = /[\u0000-\u0008\u000b-\u001f\u007f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g
/** Drops unwanted characters, keeping the line's spacing, tabs included (for the notes, where indents and blank lines stay). */
const strip = (text: string) => text.replace(UNWANTED, '')
/** One field's text: a tab between words becomes a space, so "Nose:<tab>cherry" doesn't run together. */
const clean = (text: string) => strip(text).replace(/\t/g, ' ').trim()
/** True when nothing visible is left: no letter, number, symbol or punctuation. */
const isBlank = (text: string) => !/[\p{L}\p{N}\p{S}\p{P}]/u.test(text)
/** The first `max` characters, never splitting an emoji. */
const firstChars = (text: string, max: number) => [...text].slice(0, max).join('')
const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[\s_-]+/g, ' ').trim()
const list = (text: string) =>
  text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

/** Matches a value against an allowed list, ignoring case, accents, spaces and dashes. */
function pick<T extends string>(value: string, allowed: readonly T[]): T | undefined {
  return allowed.find((option) => plain(option) === plain(value))
}

const oneOf = (label: string, allowed: readonly string[]) => `${label} must be ${allowed.slice(0, -1).join(', ')} or ${allowed.at(-1)}.`

function readVintage(vintage: string, today: string): { value: string } | { error: string } {
  if (/^nv$/i.test(vintage)) return { value: 'NV' }
  const year = new Date(`${today}T12:00:00Z`).getUTCFullYear()
  if (/^\d{4}$/.test(vintage) && Number(vintage) >= 1900 && Number(vintage) <= year) return { value: vintage }
  return { error: `The year should be a vintage like 2022, or NV for non-vintage. I got "${vintage}".` }
}

/** Turns one label's text into a note field (undefined leaves it off), or an error message. */
function readField(field: Field, label: string, value: string, today: string): { value: unknown } | { error: string } {
  switch (field) {
    case 'vintage':
      return readVintage(value, today)
    case 'style': {
      const style = pick(value, STYLES) ?? (plain(value) === 'rose' ? 'rosé' : undefined)
      return style ? { value: style } : { error: oneOf('style', STYLES) }
    }
    case 'price': {
      const price = pick(value.replace(/\s/g, ''), PRICES)
      if (price) return { value: price }
      if (!value.includes('$') && UNSURE.has(plain(value).replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim())) return { value: undefined }
      return { error: 'price must be $, $$, $$$, $$$$ or not sure.' }
    }
    case 'rating': {
      // 4, 4/5, 4 hearts, 4.5, 4½
      const match = value.replace('½', '.5').match(/^(\d(?:\.\d+)?)(\s*(\/\s*5|hearts?|stars?))?$/i)
      const rating = match ? Number(match[1]) : NaN
      return (RATINGS as readonly number[]).includes(rating)
        ? { value: rating as Rating }
        : { error: 'rating must be from 1 to 5, in halves at most (4.5).' }
    }
    case 'buyAgain': {
      const answer = pick(value, BUY_AGAIN) ?? ({ y: 'yes', n: 'no' } as Record<string, BuyAgain>)[plain(value)]
      return answer ? { value: answer } : { error: oneOf('buy again', BUY_AGAIN) }
    }
    case 'sweetness': {
      const sweetness = pick(value, SWEETNESS)
      return sweetness ? { value: sweetness } : { error: oneOf('sweetness', SWEETNESS) }
    }
    case 'body': {
      const body = pick(value, BODY)
      return body ? { value: body } : { error: oneOf('body', BODY) }
    }
    case 'acidity':
    case 'tannin': {
      const level = pick(value, LEVEL_OR_NONE)
      return level ? { value: level } : { error: oneOf(label, LEVEL_OR_NONE) }
    }
    case 'flavors':
    case 'suggestedPairings':
    case 'tags': {
      const items = list(value)
      return items.length ? { value: items } : { error: `${label} needs at least one item, separated by commas.` }
    }
    default:
      return { value }
  }
}

/**
 * Reads a texted tasting note. `today` (YYYY-MM-DD) becomes the post date.
 * The text must start with "wine" ("wine: Name, Grape, 2022" or "wine Name, Grape, 2022").
 */
export function parseTextNote(text: string, today: string): ParseResult {
  if (text.length > MAX_TEXT_LENGTH) return TOO_LONG
  const lines = splitLines(text)
  while (lines.length && !lines[0].trim()) lines.shift()

  const first = clean(lines.shift() ?? '').match(/^wine\b\s*:?\s*(.*)$/i)
  if (!first) return { ok: false, error: 'Start with "wine: Name, Grape, Year". Text "wine help" for the template.' }
  const parts = first[1].split(',').map((part) => part.trim())
  if (parts.length < 3 || parts.some(isBlank)) {
    return { ok: false, error: 'The first line needs the wine, grape and year, like "wine: Domaine Example Poulsard, Poulsard, 2022".' }
  }
  const vintage = readVintage(parts.pop()!, today)
  if ('error' in vintage) return { ok: false, error: vintage.error }
  const grape = parts.pop()!
  const wine = parts.join(', ')

  const note: Record<string, unknown> = { wine, grape, vintage: vintage.value, date: today }
  return readLines(note, lines, today, LABELS)
}

const TOO_LONG: ParseResult = {
  ok: false,
  error: `That’s too long (over ${MAX_TEXT_LENGTH.toLocaleString('en-US')} characters). Send it in parts, starting each extra part with "more:".`,
}
const splitLines = (text: string) => text.replace(/\r\n?/g, '\n').split('\n')
const isNotesLabel = (label: string) => key(label) === 'notes' || key(label) === 'thoughts'
const isMoreLabel = (label: string) => key(label) === 'more'
const EDIT_FIELDS = { ...LABELS, ...EDIT_LABELS }

// A text ending in a face like ":D", ";P" or "xD" finished its thought, even though it ends in a letter.
const ENDS_IN_FACE = /(?:^|\s)(?:[:;=][-']?[A-Za-z]|[xX][DP])$/

/** Adds a "more:" text to the notes: a new paragraph, or the same one if the last text stopped mid-sentence. */
function addToNotes(notes: unknown, more: string): string {
  if (typeof notes !== 'string' || !notes) return more
  const midSentence = /[\p{L}\p{N},;:]$/u.test(notes) && !ENDS_IN_FACE.test(notes)
  return `${notes}${midSentence ? ' ' : '\n\n'}${more}`
}

/** Splits a cleaned line into its label and value, or null if it isn't "label: value". */
function labelLine(line: string): { label: string; value: string } | null {
  const match = line.match(/^([^:]{1,30}):\s*(.*)$/)
  return match ? { label: match[1].trim(), value: match[2] } : null
}

/** Whether a text looks like an edit to a waiting preview: its first line is a known "label:" line. */
export function isEditText(text: string): boolean {
  const first = labelLine(clean(splitLines(text.trim())[0] ?? ''))
  return Boolean(first && (fieldFor(EDIT_FIELDS, first.label) || isNotesLabel(first.label) || isMoreLabel(first.label)))
}

/**
 * Applies an edit to a waiting note: each "label: value" line replaces that field, and a label
 * left blank ("price:") removes it. "more:" adds to the notes instead of replacing them. Returns the edited copy; the original is untouched.
 */
export function editTextNote(note: TastingNote, text: string, today: string): ParseResult {
  if (text.length > MAX_TEXT_LENGTH) return TOO_LONG
  return readLines({ ...note }, splitLines(text), today, EDIT_FIELDS)
}

/** Reads "label: value" lines into `note` (changing it), then checks lengths. */
function readLines(note: Record<string, unknown>, lines: string[], today: string, labels: Record<string, Field>): ParseResult {
  for (let i = 0; i < lines.length; i++) {
    const line = clean(lines[i])
    if (!line) continue
    const match = labelLine(line)
    if (!match) return { ok: false, error: `I couldn't read "${firstChars(line, 40)}". Use "label: value" on each line, and put longer writing after "notes:".` }
    const { label } = match
    if (isNotesLabel(label)) {
      // Everything from here on is the extra notes, blank lines and all.
      const rest = [match.value, ...lines.slice(i + 1).map(strip)].join('\n').trim()
      if (rest) note.thoughts = rest
      else delete note.thoughts
      break
    }
    if (isMoreLabel(label)) {
      const rest = [match.value, ...lines.slice(i + 1).map(strip)].join('\n').trim()
      if (rest) note.thoughts = addToNotes(note.thoughts, rest)
      break
    }
    const field = fieldFor(labels, label)
    if (!field) return { ok: false, error: `I don't know the label "${label}". Text "wine help" for the list.` }
    const value = match.value.trim()
    if (isBlank(value)) {
      // A template line left blank, or an edit clearing a field.
      if (REQUIRED.includes(field)) return { ok: false, error: `${label.toLowerCase()} can’t be blank.` }
      delete note[field]
      continue
    }
    const result = readField(field, label.toLowerCase(), value, today)
    if ('error' in result) return { ok: false, error: result.error }
    if (result.value === undefined) delete note[field]
    else note[field] = result.value
  }

  for (const [field, value] of Object.entries(note)) {
    const limit = LIMITS[field as Field] ?? DEFAULT_LIMIT
    const length = Array.isArray(value) ? value.join(', ').length : String(value).length
    if (length > limit) return { ok: false, error: `${field === 'thoughts' ? 'The notes' : field} ${field === 'thoughts' ? 'are' : 'is'} too long (over ${limit.toLocaleString('en-US')} characters).` }
  }
  return { ok: true, note: note as unknown as TastingNote }
}

/** YYYY-MM-DD for a day that exists (not 2026-02-30 or 2026-13-01). */
function isCalendarDate(date: string): boolean {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date
}

const STRING_FIELDS = ['wine', 'grape', 'vintage', 'date', 'producer', 'region', 'boughtAt', 'verdict', 'pairedWith', 'moment', 'look', 'nose', 'palate', 'finish', 'thoughts', 'title', 'summary'] as const

/** Checks a stored texted note before it reaches the site, so a bad file can't break the build or the page. */
export function isTextNote(value: unknown): value is TastingNote {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const note = value as Record<string, unknown>
  if (typeof note.wine !== 'string' || typeof note.grape !== 'string' || isBlank(note.wine) || isBlank(note.grape)) return false
  if (typeof note.vintage !== 'string' || !/^(\d{4}|NV)$/.test(note.vintage)) return false
  // A real calendar date: "2026-02-30" would print as "Invalid Date" in the byline and the feed.
  if (typeof note.date !== 'string' || !isCalendarDate(note.date)) return false
  for (const field of Object.keys(note)) {
    const value = note[field]
    if ((STRING_FIELDS as readonly string[]).includes(field)) {
      if (typeof value !== 'string') return false
    } else if (field === 'pairingIdeas') {
      const ok = (idea: unknown) => {
        if (!idea || typeof idea !== 'object') return false
        const { food, why, snack, ...rest } = idea as Record<string, unknown>
        return typeof food === 'string' && typeof why === 'string' && (snack === undefined || typeof snack === 'boolean') && !Object.keys(rest).length
      }
      if (!Array.isArray(value) || !value.every(ok)) return false
    } else if (field === 'flavors' || field === 'suggestedPairings' || field === 'tags') {
      if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) return false
    } else if (field === 'style') {
      if (!STYLES.includes(value as WineStyle)) return false
    } else if (field === 'price') {
      if (!PRICES.includes(value as WinePrice)) return false
    } else if (field === 'rating') {
      if (!(RATINGS as readonly unknown[]).includes(value)) return false
    } else if (field === 'buyAgain') {
      if (!BUY_AGAIN.includes(value as BuyAgain)) return false
    } else if (field === 'sweetness') {
      if (!(SWEETNESS as readonly unknown[]).includes(value)) return false
    } else if (field === 'body') {
      if (!(BODY as readonly unknown[]).includes(value)) return false
    } else if (field === 'acidity' || field === 'tannin') {
      if (!(LEVEL_OR_NONE as readonly unknown[]).includes(value)) return false
    } else {
      return false
    }
  }
  return true
}
