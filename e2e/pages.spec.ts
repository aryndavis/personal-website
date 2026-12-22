// Every page in both sitemaps opens in a browser: the server answers 200, the app draws the page the address
// names (a section, or a post in its pop-up), and the tab title matches the one search engines and link previews read.
import { request } from '@playwright/test'
import { appReady, expect, SITE, test, WINE } from './fixtures'

/** The addresses a sitemap lists, moved onto the server under test. */
async function sitemap(url: string, publicOrigin: string, localPrefix: string) {
  const api = await request.newContext()
  const response = await api.get(url)
  expect(response.status()).toBe(200)
  const xml = await response.text()
  await api.dispose()
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
  expect(urls.length).toBeGreaterThan(5)
  return urls.map((url) => {
    expect(url.startsWith(publicOrigin)).toBe(true)
    const path = url.slice(publicOrigin.length)
    return `${localPrefix}${path === '/' && localPrefix ? '' : path}`
  })
}

const live = SITE.startsWith('https:')
// The wine sitemap lists genzwithaglass.com addresses; locally the same pages are under /wine.
const sitePages = await sitemap(`${SITE}/sitemap.xml`, 'https://arynlynn.com', SITE)
const winePages = await sitemap(live ? `${WINE}/sitemap.xml` : `${SITE}/sitemap-wine.xml`, 'https://genzwithaglass.com', WINE)

/** The prerendered page's title: what search engines and link previews read, and what the app must show too. */
const prerenderedTitle = (html: string) =>
  (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim()

/** Posts, projects and books (a pop-up) rather than sections and lists. */
function isPost(address: string) {
  if (address.startsWith('https://genzwithaglass.com')) return address !== WINE && address !== `${WINE}/`
  const parts = address.replace(/^https?:\/\/[^/]+/, '').split('/').filter(Boolean)
  return parts[0] === 'portfolio' ? parts.length === 3 : parts.length === 2
}

test('both sitemaps list pages', () => {
  expect(sitePages.length).toBeGreaterThan(20)
  expect(winePages.length).toBeGreaterThan(5)
})

for (const address of [...sitePages, ...winePages]) {
  const path = address.replace(/^https?:\/\/[^/]+/, '') || '/'
  // /sms, /terms and /privacy are plain pages, not part of the app.
  const plain = /^\/(sms|terms|privacy)\/?$/.test(path)

  test(`${address.replace(SITE, '') || '/'} opens as its page, with its title`, async ({ page }) => {
    const response = await page.goto(address)
    expect(response?.status()).toBe(200)
    const title = prerenderedTitle(await response!.text())
    expect(title).not.toBe('')

    if (plain) {
      await expect(page.locator('h1').first()).toBeVisible()
      await expect(page).toHaveTitle(title)
      return
    }
    await appReady(page)
    await expect(page.locator('.error-window')).toHaveCount(0)
    const dialog = page.locator('dialog.popup[open]')
    if (isPost(address)) {
      // A post opens as a pop-up over its list, and the tab is named after it.
      const name = (await dialog.locator('.post-title').innerText()).trim()
      expect(name).not.toBe('')
      expect(title.startsWith(name), `"${title}" starts with "${name}"`).toBe(true)
    } else {
      await expect(page.locator('#page-title, #hero-title').first()).toBeVisible()
      await expect(dialog).toHaveCount(0)
    }
    await expect(page).toHaveTitle(title)
  })
}
