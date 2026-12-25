// The site in a real browser: focus after moving around, closing pop-ups and windows, old #/ links, and pages whose
// code can't load. Runs the Vite dev server on 127.0.0.1 and headless Chromium (Playwright). Nothing leaves this computer.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { isWebLink } from '../src/links.ts'

let server
let browser
let base

before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } })
  await server.listen()
  base = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = await chromium.launch()
})

after(async () => {
  await browser?.close()
  await server?.close()
})

/** A fresh page at `path`, once the app has drawn it. `setup` runs first (routes, scripts). */
async function open(path, setup = async () => {}) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await setup(page, context)
  await page.goto(`${base}${path}`)
  // index.html's stand-in header has the same class and full arynlynn.com links, so wait until React has replaced
  // it. Otherwise a slow start lets a test press a stand-in link and leave for the live site.
  await page.waitForFunction(() => document.querySelector('.site-header') && !document.querySelector('main.prerender'))
  return page
}

const focused = (page) => page.evaluate(() => ({ id: document.activeElement?.id, text: document.activeElement?.textContent?.trim() }))

test('moving to another section by keyboard focuses its title, so the next Tab starts there', async () => {
  const page = await open('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Bookshelf' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForURL(`${base}/bookshelf`)
  await page.waitForFunction(() => document.activeElement?.id === 'page-title')
  assert.deepEqual(await focused(page), { id: 'page-title', text: 'Bookshelf.db' })
  await page.context().close()
})

test('the first page opened keeps focus where the browser put it', async () => {
  const page = await open('/bookshelf')
  await page.locator('#page-title').waitFor()
  assert.notEqual((await focused(page)).id, 'page-title')
  await page.context().close()
})

test('closing a pop-up opened from its list steps back, so Back doesn’t reopen it', async () => {
  const page = await open('/wine')
  const length = await page.evaluate(() => history.length)
  await page.locator('a.bottle-link').first().click()
  const dialog = page.locator('dialog.popup[open]')
  await dialog.waitFor()
  assert.equal(await page.evaluate(() => history.length), length + 1)

  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.equal(page.url(), `${base}/wine`)
  // Stepped back rather than adding a step: the open post is now ahead (Forward), not behind (Back).
  assert.equal(await page.evaluate(() => history.length), length + 1)
  await page.goForward()
  await dialog.waitFor()
  await page.context().close()
})

test('the × on a pop-up opened from a shared link goes to the list', async () => {
  const page = await open('/wine')
  const slug = await page.locator('a.bottle-link').first().getAttribute('data-slug')
  await page.goto(`${base}/wine/${slug}`)
  const dialog = page.locator('dialog.popup[open]')
  await dialog.waitFor()
  await dialog.getByRole('link', { name: 'Close and go back to the list' }).click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(page.url(), `${base}/wine`)
  await page.context().close()
})

test('closing a desktop window moves focus to Reopen instead of dropping it', async () => {
  const page = await open('/')
  await page.getByRole('button', { name: 'Close mail.exe' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.classList.contains('reopen'))
  assert.equal((await focused(page)).text, '↺ Reopen 1 window')
  await page.context().close()
})

test('an old link that points at another site ("#//evil.com") stays on this site, and the app still starts', async () => {
  for (const hash of ['#//evil.com', '#/%2F%2Fevil.com', '#/wine//evil.com']) {
    const page = await open(`/${hash}`)
    assert.equal(new URL(page.url()).origin, base, hash)
    await page.getByRole('navigation', { name: 'Main' }).waitFor()
    await page.context().close()
  }
})

const blockWine = (page) => page.route('**/src/pages/Wine.tsx*', (route) => route.abort())

test('a page whose code can’t load says so, with a Try again button that works once it can', async () => {
  // Offline (so the page doesn't reload itself to recover), with the wine page's code blocked.
  const page = await open('/', async (page) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }))
    await blockWine(page)
  })
  await page.locator('nav[aria-label="Main"] a[href="/wine"]').click()
  const alert = page.getByRole('alert')
  await alert.waitFor()
  assert.equal(await alert.textContent(), '× ERROR! This page couldn’t load. Check your connection and try again.')

  await page.unroute('**/src/pages/Wine.tsx*')
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.locator('#page-title').waitFor()
  assert.equal(await page.getByRole('alert').count(), 0)
  await page.context().close()
})

test('when the opening page’s code can’t load even after a reload, a note says so instead of a blank page', async () => {
  const page = await browser.newPage()
  await blockWine(page)
  await page.goto(`${base}/wine`)
  const alert = page.getByRole('alert')
  await alert.waitFor()
  assert.equal(await alert.textContent(), 'This page couldn’t finish loading, so links and filters won’t work yet. Try again')
  await page.close()
})

test('on a touch screen, header links are 44px tall and the title-bar buttons’ tap areas are 44px without overlapping', async () => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  await page.goto(`${base}/`)
  // Wait for the page to render: measuring before then would find no links and pass without checking anything.
  await page.locator('nav[aria-label="Main"] a').first().waitFor()
  await page.locator('button[aria-label="Close mail.exe"]').waitFor()
  const heights = await page.locator('nav[aria-label="Main"] a').evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height))
  assert.ok(heights.length >= 3, `found ${heights.length} nav links`)
  for (const box of heights) {
    assert.ok(box >= 44, `nav link is ${box}px tall`)
  }
  // Measured and tapped in one step in the page, since the site scrolls smoothly.
  const hits = await page.evaluate(() => {
    const minimize = document.querySelector('button[aria-label="Minimize mail.exe"]')
    const close = document.querySelector('button[aria-label="Close mail.exe"]')
    close.scrollIntoView({ block: 'center', behavior: 'instant' })
    const [m, c] = [minimize.getBoundingClientRect(), close.getBoundingClientRect()]
    const hit = (x, y) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label') ?? null
    const middle = c.top + c.height / 2
    return [hit(c.left + c.width / 2, c.bottom + 10), hit(c.left - 9, middle), hit(m.right + 9, middle), hit(m.left - 9, middle)]
  })
  // 10px outside each button (within its own window) still taps it; the gap between them belongs to one or the
  // other, never both.
  assert.deepEqual(hits, ['Close mail.exe', 'Close mail.exe', 'Minimize mail.exe', 'Minimize mail.exe'])
  await context.close()
})

test('a search description made of emoji is cut between emoji, not inside one', async () => {
  const { trimDescription } = await server.ssrLoadModule('/src/routes.ts')
  // 100 emoji fit (the limit counts characters, not the two halves each emoji is stored as); 200 don't.
  assert.equal(trimDescription('🍷'.repeat(100)), '🍷'.repeat(100))
  assert.equal(trimDescription('🍷'.repeat(200)), `${'🍷'.repeat(159)}…`)
  // Ordinary text is still cut at a word.
  assert.equal(trimDescription('word '.repeat(60)), `${'word '.repeat(31).trim()}…`)
})

test('an old #/ link always maps to an address on arynlynn.com or genzwithaglass.com', async () => {
  const { fromHashLink, linkOn } = await server.ssrLoadModule('/src/router.ts')
  const origins = new Set(['https://arynlynn.com', 'https://genzwithaglass.com'])
  for (const host of ['arynlynn.com', 'genzwithaglass.com']) {
    for (const hash of ['#//evil.com', '#/%2F%2Fevil.com', '#/\\evil.com', '#/wine//evil.com', '#/wine/%2F%2Fevil.com', '#/wine/\\\\evil.com', '#/wine/../../evil.com']) {
      const path = fromHashLink(hash)
      const resolved = new URL(linkOn(host, path), `https://${host}/`).origin
      assert.ok(origins.has(resolved), `${hash} on ${host} → ${path} → ${resolved}`)
    }
  }
  // Real old links still map, and other fragments aren't links.
  assert.equal(linkOn('arynlynn.com', fromHashLink('#/wine/x')), 'https://genzwithaglass.com/x')
  assert.equal(linkOn('genzwithaglass.com', fromHashLink('#/portfolio')), 'https://arynlynn.com/portfolio')
  assert.equal(fromHashLink('#main'), null)
})

test('only http and https links from content become links', () => {
  for (const url of ['https://example.substack.com/p/x', 'http://example.com', 'HTTPS://EXAMPLE.COM']) assert.equal(isWebLink(url), true, url)
  for (const url of ['javascript:alert(1)', 'data:text/html,x', '//evil.com', 'mailto:a@b.c', ' https://x.com', 'httpsx://x']) assert.equal(isWebLink(url), false, url)
})
