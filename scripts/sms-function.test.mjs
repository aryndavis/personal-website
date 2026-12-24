// The Netlify function behind the texting webhook: how its store maps onto Netlify Blobs.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blobsStore, githubConfig } from '../netlify/functions/sms.ts'

// A stand-in for a Netlify Blobs store that records each call and answers like the real API.
function fakeBlobs({ found = null, modified = true } = {}) {
  const calls = []
  return {
    calls,
    get: async (...args) => (calls.push(['get', ...args]), found?.data ?? null),
    setJSON: async (...args) => (calls.push(['setJSON', ...args]), { modified, etag: 'e2' }),
    delete: async (...args) => void calls.push(['delete', ...args]),
    getWithMetadata: async (...args) => (calls.push(['getWithMetadata', ...args]), found),
  }
}

test('plain reads, writes and deletes go straight to the blob store as JSON', async () => {
  const blobs = fakeBlobs({ found: { data: { a: 1 }, etag: 'e1' } })
  const store = blobsStore(blobs)
  assert.deepEqual(await store.get('pending'), { a: 1 })
  assert.equal(await store.set('posted', { id: 'x' }), undefined)
  await store.delete('pending')
  assert.deepEqual(blobs.calls, [
    ['get', 'pending', { type: 'json' }],
    ['setJSON', 'posted', { id: 'x' }],
    ['delete', 'pending'],
  ])
})

test('a versioned read returns the value with its etag, or null when there is no blob', async () => {
  const blobs = fakeBlobs({ found: { data: { n: 3 }, etag: '"abc"' } })
  assert.deepEqual(await blobsStore(blobs).getVersioned('texts/2026-10-20'), { value: { n: 3 }, version: '"abc"' })
  assert.deepEqual(blobs.calls, [['getWithMetadata', 'texts/2026-10-20', { type: 'json' }]])
  assert.equal(await blobsStore(fakeBlobs()).getVersioned('missing'), null)
})

test('a conditional write sends onlyIfMatch for a version, onlyIfNew for none, and reports whether it landed', async () => {
  const landed = fakeBlobs({ modified: true })
  assert.equal(await blobsStore(landed).setIf('pending', { v: 1 }, '"abc"'), true)
  assert.deepEqual(landed.calls, [['setJSON', 'pending', { v: 1 }, { onlyIfMatch: '"abc"' }]])

  const lost = fakeBlobs({ modified: false })
  assert.equal(await blobsStore(lost).setIf('sids/SM1', 5, null), false)
  assert.deepEqual(lost.calls, [['setJSON', 'sids/SM1', 5, { onlyIfNew: true }]])
})

test('a versioned read with no etag fails instead of letting the next write land unconditionally', async () => {
  const blobs = fakeBlobs({ found: { data: { n: 3 } } })
  await assert.rejects(blobsStore(blobs).getVersioned('pending'), /pending without an etag/)
  const empty = fakeBlobs({ found: { data: { n: 3 }, etag: '' } })
  await assert.rejects(blobsStore(empty).getVersioned('pending'), /without an etag/)
})

test('a conditional write with an empty version is refused before reaching the store', async () => {
  const blobs = fakeBlobs()
  await assert.rejects(blobsStore(blobs).setIf('pending', { v: 1 }, ''), /A conditional write to pending needs a version/)
  assert.deepEqual(blobs.calls, [])
})

test('texted notes are committed to this site’s repo on main, unless GITHUB_REPO names another, with GITHUB_TOKEN', () => {
  const settings = (values) => (name) => values[name] ?? ''
  const fallback = githubConfig(settings({ GITHUB_TOKEN: 'tok' }))
  assert.deepEqual({ ...fallback, signal: undefined }, { token: 'tok', repo: 'aryndavis/personal-website', branch: 'main', signal: undefined })
  assert.equal(githubConfig(settings({ GITHUB_TOKEN: 'tok', GITHUB_REPO: 'someone/fork' })).repo, 'someone/fork')
})

test('each text gets its own live GitHub deadline', () => {
  const first = githubConfig(() => '').signal
  const second = githubConfig(() => '').signal
  assert.ok(first instanceof AbortSignal)
  assert.equal(first.aborted, false)
  assert.notEqual(first, second)
})
