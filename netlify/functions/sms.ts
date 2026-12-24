// Twilio webhook for posting wine tasting notes by text. See netlify/lib/sms.ts for the flow and
// the README ("Post tasting notes by text") for setup. Settings come from Netlify environment variables:
//
//   TWILIO_AUTH_TOKEN   secret: checks that requests come from Twilio
//   SMS_ALLOWED_FROM    the only phone number allowed to post, e.g. +15551234567
//   SMS_WEBHOOK_URL     the URL set in Twilio, e.g. https://arynlynn.com/api/sms
//   GITHUB_TOKEN        secret: fine-grained token for this repo with Contents read/write only
//   SMS_PUBLISHING      "on" to allow posting (anything else turns it off)
//   SMS_TIMEZONE        optional, for post dates (default America/New_York)
import { getStore } from '@netlify/blobs'
import type { Config } from '@netlify/functions'
import { tastingNotes, type TastingNote } from '../../src/content/tastingNotes.ts'
import { guides, handNotes } from '../../src/content/wine.ts'
import { appendNote, readNotes, type GitHubConfig } from '../lib/github.ts'
import { handleSms, type Store } from '../lib/sms.ts'
import { wineDomain } from '../../src/site.ts'

const env = (name: string) => Netlify.env.get(name) ?? ''
const GITHUB_DEADLINE_MS = 8_000

/** The parts of a Netlify Blobs store the texting flow uses. */
type Blobs = Pick<ReturnType<typeof getStore>, 'get' | 'setJSON' | 'delete' | 'getWithMetadata'>

/**
 * The texting flow's store, on Netlify Blobs. Conditional writes use the blob's etag: onlyIfMatch for "still this
 * version", onlyIfNew for "doesn't exist yet".
 */
export function blobsStore(blobs: Blobs): Store {
  return {
    get: (key) => blobs.get(key, { type: 'json' }),
    set: async (key, value) => {
      await blobs.setJSON(key, value)
    },
    delete: (key) => blobs.delete(key),
    getVersioned: async (key) => {
      const found = await blobs.getWithMetadata(key, { type: 'json' })
      if (!found) return null
      // Without an etag there is nothing to make the next write conditional on, and an empty onlyIfMatch is
      // ignored by the library (the write would land unconditionally). Fail instead of losing the guarantee.
      if (!found.etag) throw new Error(`Netlify Blobs returned ${key} without an etag`)
      return { value: found.data, version: found.etag }
    },
    setIf: async (key, value, version) => {
      if (version === '') throw new Error(`A conditional write to ${key} needs a version`)
      return (await blobs.setJSON(key, value, version === null ? { onlyIfNew: true } : { onlyIfMatch: version })).modified
    },
  }
}

/**
 * Where texted notes are committed: GITHUB_REPO (this site's repo unless set), on main, with GITHUB_TOKEN. One deadline
 * covers every GitHub call a text makes: Netlify stops the function at 10 seconds, so a slow GitHub gets a "couldn't
 * post, try again" reply instead of no reply at all.
 */
export const githubConfig = (read: (name: string) => string): GitHubConfig => ({
  token: read('GITHUB_TOKEN'),
  repo: read('GITHUB_REPO') || 'aryndavis/personal-website',
  branch: 'main',
  signal: AbortSignal.timeout(GITHUB_DEADLINE_MS),
})

export default async (request: Request) => {
  const github = githubConfig(env)

  return handleSms(request, {
    authToken: env('TWILIO_AUTH_TOKEN'),
    allowedFrom: env('SMS_ALLOWED_FROM'),
    webhookUrl: env('SMS_WEBHOOK_URL'),
    publishing: env('SMS_PUBLISHING') === 'on' && Boolean(github.token),
    timeZone: env('SMS_TIMEZONE') || 'America/New_York',
    wineUrl: wineDomain.url,
    store: blobsStore(getStore({ name: 'sms', consistency: 'strong' })),
    readTextNotes: async () => (await readNotes(github)).notes,
    publish: (note, message) => appendNote(github, note, message),
    slugFor: (note: TastingNote, published: TastingNote[]) => {
      // Same link logic as the site: all notes plus the new one, with guide links already taken.
      const posts = tastingNotes([...handNotes, ...published, note], guides.map((guide) => guide.slug))
      return posts.at(-1)!.slug
    },
    // Twilio's media addresses need the account's credentials; the download is capped in time and size.
    readAttachment: async (url, accountSid) => {
      const auth = btoa(`${accountSid}:${env('TWILIO_AUTH_TOKEN')}`)
      const response = await fetch(url, { headers: { authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(5000) })
      if (!response.ok) throw new Error(`Twilio media answered ${response.status}`)
      return (await response.text()).slice(0, 20_000)
    },
    now: () => new Date(),
  })
}

export const config: Config = { path: '/api/sms', method: 'POST' }
