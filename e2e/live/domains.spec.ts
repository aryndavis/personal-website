// The real domains, read-only: Gen Z With A Glass on genzwithaglass.com, its old arynlynn.com/wine addresses,
// www and http forwarding, and links between the two sites. Only Netlify's servers apply these rules, so these
// checks run only against the live sites (npm run e2e:live), never in a local run.
import { request } from '@playwright/test'
import { winePosts } from '../../src/content/wine'
import { appReady, expect, test } from '../fixtures'

const post = [...winePosts].sort((a, b) => b.date.localeCompare(a.date))[0]

/** One request without following redirects: the status and where it points. */
async function first(url: string) {
  const api = await request.newContext({ maxRedirects: 0 })
  const response = await api.get(url, { maxRedirects: 0 })
  const result = { status: response.status(), location: response.headers()['location'] }
  await api.dispose()
  return result
}

const moved = [
  ['https://arynlynn.com/wine', 'https://genzwithaglass.com/'],
  [`https://arynlynn.com/wine/${post.slug}`, `https://genzwithaglass.com/${post.slug}`],
  ['https://www.genzwithaglass.com/', 'https://genzwithaglass.com/'],
  [`https://genzwithaglass.com/wine/${post.slug}`, `https://genzwithaglass.com/${post.slug}`],
  ['https://genzwithaglass.com/portfolio', 'https://arynlynn.com/portfolio'],
  ['https://genzwithaglass.com/bookshelf', 'https://arynlynn.com/bookshelf'],
  ['https://arynlynn.com/feed-wine.xml', 'https://genzwithaglass.com/feed.xml'],
]
for (const [from, to] of moved) {
  test(`${from} forwards permanently to ${to}`, async () => {
    expect(await first(from)).toEqual({ status: 301, location: to })
  })
}

for (const host of ['arynlynn.com', 'genzwithaglass.com']) {
  test(`http://${host} forwards to https`, async () => {
    const { status, location } = await first(`http://${host}/`)
    expect([301, 308]).toContain(status)
    expect(location).toBe(`https://${host}/`)
  })
}

test('genzwithaglass.com serves its own robots.txt, sitemap and feed', async () => {
  const api = await request.newContext()
  const robots = await api.get('https://genzwithaglass.com/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toContain('Sitemap: https://genzwithaglass.com/sitemap.xml')
  const sitemap = await api.get('https://genzwithaglass.com/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  expect(await sitemap.text()).toContain(`<loc>https://genzwithaglass.com/${post.slug}</loc>`)
  const feed = await api.get('https://genzwithaglass.com/feed.xml')
  expect(feed.status()).toBe(200)
  expect(await feed.text()).toContain(`<link>https://genzwithaglass.com/${post.slug}</link>`)
  await api.dispose()
})

test('on genzwithaglass.com, posts open in place and the rest of the site links to arynlynn.com', async ({ page }) => {
  await page.goto('https://genzwithaglass.com/')
  await appReady(page)
  await expect(page).toHaveTitle(/^Gen Z With A Glass/)
  const bottle = page.locator('.wine-rack a.bottle-link').first()
  await expect(bottle).toHaveAttribute('href', /^\/[a-z0-9-]+$/)
  const menu = page.getByRole('navigation', { name: 'Main' })
  await expect(menu.getByRole('link', { name: /Portfolio$/ })).toHaveAttribute('href', 'https://arynlynn.com/portfolio')

  const slug = await bottle.getAttribute('data-slug')
  await bottle.click()
  await expect(page).toHaveURL(`https://genzwithaglass.com/${slug}`)
  await expect(page.locator('dialog.popup[open]')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('https://genzwithaglass.com/')
})

test('the wine domain is sent with the security headers', async () => {
  const api = await request.newContext()
  const headers = (await api.get(`https://genzwithaglass.com/${post.slug}`)).headers()
  expect(headers['content-security-policy']).toContain("default-src 'self'")
  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['strict-transport-security']).toBe('max-age=31536000')
  await api.dispose()
})
