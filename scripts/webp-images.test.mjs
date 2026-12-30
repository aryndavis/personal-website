// Run with `npm test`. The WebP copies of the site's images (scripts/webp-images.mjs) and the srcsets pages use.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { webpSrcSet } from '../src/content/webpSrcSet.ts'

const at = (path) => new URL(`../${path}`, import.meta.url)
const manifest = JSON.parse(readFileSync(at('src/content/webpImages.json'), 'utf8'))
const files = (dir) => readdirSync(at(dir)).flatMap((name) => (statSync(at(`${dir}/${name}`)).isDirectory() ? files(`${dir}/${name}`) : [`${dir}/${name}`]))

test('srcsets list the 640px copy and the full-width copy, at the site’s base path', () => {
  assert.equal(webpSrcSet('images/portfolio/a.jpg', { 'images/portfolio/a.jpg': [640, 1280] }, '/'), '/images/portfolio/a-640.webp 640w, /images/portfolio/a.webp 1280w')
  assert.equal(webpSrcSet('images/b.jpg', { 'images/b.jpg': [500] }, '/'), '/images/b.webp 500w')
})

test('an image with no WebP copies has no srcset, so it shows as before', () => {
  assert.equal(webpSrcSet('images/portfolio/teach4real-dashboard.jpg', manifest, '/'), null)
})

test('every image in the list has its WebP files, with the widths the list says', () => {
  for (const [src, widths] of Object.entries(manifest)) {
    assert.ok(existsSync(at(`public/${src}`)), `${src}: the original is missing`)
    for (const entry of webpSrcSet(src, manifest, '').split(', ')) {
      const [file, width] = entry.split(' ')
      assert.ok(existsSync(at(`public/${file}`)), `${src}: ${file} is missing`)
      assert.ok(widths.includes(Number(width.replace('w', ''))), `${src}: ${file} has an unlisted width`)
    }
    assert.ok(widths.length === 1 || (widths[0] === 640 && widths[1] > 640), `${src}: want [640, full width] or [full width], got ${widths}`)
  }
})

test('Teach4Real’s images have no WebP copies: that project stays exactly as it is', () => {
  assert.deepEqual(Object.keys(manifest).filter((src) => /teach4real/i.test(src)), [])
  assert.deepEqual(files('public/images').filter((file) => /teach4real/i.test(file) && file.endsWith('.webp')), [])
})

test('every other screenshot and photo has WebP copies (run `npm run webp-images` after adding one)', () => {
  const images = ['public/images/portfolio', 'public/images/engineering-notes', 'public/images/education']
    .flatMap(files)
    .filter((file) => /\.(jpe?g|png)$/i.test(file) && !/teach4real/i.test(file))
    .map((file) => file.replace(/^public\//, ''))
  assert.ok(images.length > 40, `found only ${images.length} images`)
  assert.deepEqual(images.filter((src) => !manifest[src]), [])
})

test('the full-width WebP copies are smaller than the originals they replace', () => {
  let original = 0
  let webp = 0
  for (const src of Object.keys(manifest)) {
    original += statSync(at(`public/${src}`)).size
    webp += statSync(at(`public/${src.replace(/\.[a-z]+$/i, '.webp')}`)).size
  }
  assert.ok(webp < original * 0.7, `WebP ${webp} bytes vs originals ${original}`)
})
