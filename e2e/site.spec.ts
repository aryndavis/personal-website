// arynlynn.com as a visitor uses it: the menu, the home page's windows, pop-ups for posts, books and projects,
// addresses that moved, pages that don't exist, and the security headers every page is sent with.
import { appReady, expect, markPage, open, SITE, stillSamePage, test, wineUrl } from './fixtures'

const menu = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Main' })

test('the menu moves between sections without reloading, and marks where you are', async ({ page, isMobile }) => {
  await open(page, '/')
  await markPage(page)
  const sections = [
    { link: 'Portfolio', path: '/portfolio', title: 'Portfolio · Aryn Davis' },
    { link: 'Education blog', path: '/education', title: 'Education blog · Aryn Davis' },
    { link: 'Engineering notes', path: '/engineering-notes', title: 'Engineering notes · Aryn Davis' },
    { link: 'Bookshelf', path: '/bookshelf', title: 'Bookshelf · Aryn Davis' },
    { link: 'About me', path: '/', title: /^Aryn Davis/ },
  ]
  for (const section of sections) {
    // The current section's link gets a ▸ marker, so match the name's end.
    const link = menu(page).getByRole('link', { name: new RegExp(`^(▸\\s*)?${section.link}$`) })
    await (isMobile ? link.tap() : link.click())
    await expect(page).toHaveURL(`${SITE}${section.path}`)
    await expect(page).toHaveTitle(section.title)
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(menu(page).locator('[aria-current="page"]')).toHaveCount(1)
  }
  expect(await stillSamePage(page)).toBe(true)
})

test('Back and Forward move between sections', async ({ page }) => {
  await open(page, '/')
  await menu(page).getByRole('link', { name: 'Bookshelf', exact: true }).click()
  await expect(page).toHaveURL(`${SITE}/bookshelf`)
  await menu(page).getByRole('link', { name: 'Education blog', exact: true }).click()
  await expect(page).toHaveURL(`${SITE}/education`)
  await page.goBack()
  await expect(page).toHaveURL(`${SITE}/bookshelf`)
  await expect(page).toHaveTitle('Bookshelf · Aryn Davis')
  await expect(page.locator('.shelf-window')).toBeVisible()
  await page.goForward()
  await expect(page).toHaveURL(`${SITE}/education`)
  await expect(page).toHaveTitle('Education blog · Aryn Davis')
  await expect(page.locator('.note-board')).toBeVisible()
})

test('from 360px to phone widths the menu sits two links to a row, below that one, and every name stays on one line', async ({
  page,
}) => {
  const layout = async () => {
    const boxes = await menu(page).getByRole('link').evaluateAll((links) =>
      links.map((a) => {
        const r = a.getBoundingClientRect()
        // How many lines the name's text takes up (the ▸ marker isn't part of the text).
        const range = document.createRange()
        range.selectNodeContents(a)
        const lines = new Set([...range.getClientRects()].map((line) => Math.round(line.top))).size
        return { name: a.textContent!.trim(), top: r.top, left: r.left, right: r.right, height: r.height, lines }
      }),
    )
    const tops = [...new Set(boxes.map((b) => Math.round(b.top)))]
    return { boxes, rows: tops.map((top) => boxes.filter((b) => Math.round(b.top) === top).map((b) => b.name)) }
  }
  const names = ['About me', 'Portfolio', 'Education blog', 'Engineering notes', 'Gen Z With A Glass', 'Bookshelf']
  // The current page's link gets a ▸, so check pages where it lands on the longest names too.
  for (const address of ['/', '/engineering-notes', wineUrl()]) {
    await open(page, address)
    const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
    // The iPhone 15, the narrowest width with two columns, and the narrowest phone still in use.
    for (const width of [393, 360, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const { boxes, rows } = await layout()
      const where = `${address} at ${width}px`
      expect(rows, where).toEqual(
        width >= 360
          ? [names.slice(0, 2), names.slice(2, 4), names.slice(4, 6)]
          : names.map((name) => [name]),
      )
      for (const b of boxes) {
        if (touch) expect(b.height, `${b.name}, ${where}`).toBeGreaterThanOrEqual(44)
        expect(b.lines, `${b.name}, ${where}`).toBe(1)
        expect(b.right, `${b.name}, ${where}`).toBeLessThanOrEqual(width)
      }
      if (width >= 360) {
        // A real gap between the columns, so neighbors can't be tapped by mistake.
        const leftColumnEnd = Math.max(...boxes.filter((_, i) => i % 2 === 0).map((b) => b.right))
        expect(boxes[1].left - leftColumnEnd, where).toBeGreaterThanOrEqual(20)
      }
    }
  }
})

test('the wordmark goes home and "Say hello" opens an email', async ({ page }) => {
  await open(page, '/bookshelf')
  await expect(page.getByRole('link', { name: 'Say hello' })).toHaveAttribute('href', 'mailto:hello@arynlynn.com')
  await page.getByRole('link', { name: 'Aryn Davis, home' }).click()
  await expect(page).toHaveURL(`${SITE}/`)
  await expect(page.locator('#hero-title')).toHaveText(/Curious\s*by design/)
})

test('home page windows close, and Reopen brings them all back', async ({ page }) => {
  await open(page, '/')
  const windows = page.locator('.desktop-windows .pixel-window')
  const count = await windows.count()
  expect(count).toBeGreaterThan(3)

  const closeButtons = page.locator('.desktop-windows .titlebar-buttons button[aria-label^="Close"]')
  await closeButtons.first().click()
  await expect(windows).toHaveCount(count - 1)
  await closeButtons.first().click()
  await expect(windows).toHaveCount(count - 2)

  await page.getByRole('button', { name: '↺ Reopen 2 windows' }).click()
  await expect(windows).toHaveCount(count)
  await expect(page.getByRole('button', { name: /Reopen/ })).toHaveCount(0)
})

test('a home page folder opens its newest post', async ({ page }) => {
  await open(page, '/')
  await markPage(page)
  const folder = page.locator('.desktop-windows .pixel-window', { hasText: 'edu_notes.txt' })
  const first = folder.locator('a[href^="/education/"]').first()
  const title = (await first.innerText()).trim()
  await first.click()
  await expect(page).toHaveURL(new RegExp(`^${SITE}/education/[a-z0-9-]+$`))
  await expect(page.locator('dialog.popup[open]').getByRole('heading', { level: 2 }).first()).toHaveText(title)
  expect(await stillSamePage(page)).toBe(true)
})

test('portfolio: a track lists its projects, and a project opens and closes as a pop-up', async ({ page }) => {
  await open(page, '/portfolio')
  await page.locator('.portfolio-doors a[href="/portfolio/software"]').first().click()
  await expect(page).toHaveURL(`${SITE}/portfolio/software`)
  const card = page.locator('a.stretched[data-slug]').first()
  const slug = await card.getAttribute('data-slug')
  const name = (await card.innerText()).trim()
  await card.click()
  await expect(page).toHaveURL(`${SITE}/portfolio/software/${slug}`)
  const dialog = page.locator('dialog.popup[open]')
  await expect(dialog.getByRole('heading', { name, exact: true })).toBeVisible()
  await expect(page).toHaveTitle(`${name} · Aryn Davis`)

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(`${SITE}/portfolio/software`)
  await expect(page).toHaveTitle(/^Software/)
})

test('a post’s ◀ older and newer ▶ links move through the section', async ({ page }) => {
  await open(page, '/engineering-notes')
  const cards = page.locator('a.stretched[data-slug]')
  const slugs = await cards.evaluateAll((links) => links.map((link) => link.getAttribute('data-slug')))
  expect(slugs.length).toBeGreaterThan(1)
  await cards.first().click()
  await expect(page).toHaveURL(`${SITE}/engineering-notes/${slugs[0]}`)
  const nav = page.locator('dialog.popup[open]').getByRole('navigation', { name: 'More posts' })
  // The newest post has only an older one (◀).
  await expect(nav.getByRole('link')).toHaveCount(1)
  await nav.getByRole('link', { name: /^◀ / }).click()
  await expect(page).toHaveURL(`${SITE}/engineering-notes/${slugs[1]}`)
  await nav.getByRole('link', { name: / ▶$/ }).click()
  await expect(page).toHaveURL(`${SITE}/engineering-notes/${slugs[0]}`)
})

test('bookshelf: a book opens with its details and closes back to the shelf', async ({ page }) => {
  await open(page, '/bookshelf')
  const spine = page.locator('a.spine-link, a.cover-link').first()
  const slug = await spine.getAttribute('data-slug')
  const title = (await spine.locator('.spine-title, .cover-title').innerText()).trim()
  await spine.click()
  await expect(page).toHaveURL(`${SITE}/bookshelf/${slug}`)
  const dialog = page.locator('dialog.popup[open]')
  await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await expect(dialog.locator('.book-author')).toHaveText(/^by .+/)
  await dialog.getByRole('link', { name: 'Close and go back to the list' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(`${SITE}/bookshelf`)
})

test('a shared link to a post opens it straight away, over its list', async ({ page }) => {
  await open(page, '/engineering-notes/text-to-post')
  await expect(page.locator('dialog.popup[open]')).toBeVisible()
  await expect(page.locator('.window-board, .note-board').first()).toBeAttached()
})

test('an address that doesn’t exist answers 404 and offers the way home', async ({ page, problems }) => {
  problems.allow(/HTTP 404: .*\/no-such-page$/)
  problems.allow(/Failed to load resource: the server responded with a status of 404/)
  const response = await open(page, '/no-such-page')
  expect(response?.status()).toBe(404)
  await expect(page.locator('#nf-title')).toBeVisible()
  await expect(page.getByText('ERROR! This page wandered off.')).toBeVisible()
  await page.locator('.not-found a.pixel-button').click()
  await expect(page).toHaveURL(`${SITE}/`)
})

test('a post that doesn’t exist says so inside its section', async ({ page, problems }) => {
  problems.allow(/HTTP 404: .*\/education\/no-such-post$/)
  problems.allow(/Failed to load resource: the server responded with a status of 404/)
  await open(page, '/education/no-such-post')
  await expect(page.getByText('ERROR! That post could not be found.')).toBeVisible()
})

test('old project addresses forward to where the project lives now', async ({ page }) => {
  const response = await page.goto('/portfolio/teach4real')
  expect(response?.request().redirectedFrom()?.url()).toBe(`${SITE}/portfolio/teach4real`)
  await expect(page).toHaveURL(`${SITE}/portfolio/curriculum/teach4real`)
  await appReady(page)
  await expect(page.locator('dialog.popup[open]').getByRole('heading', { name: /^Teach4Real/ })).toBeVisible()
})

test('old #/ links open their page, with its own title and link preview', async ({ page }) => {
  await open(page, '/#/bookshelf')
  await expect(page).toHaveURL(`${SITE}/bookshelf`)
  await expect(page.locator('.shelf-window')).toBeVisible()
  // The server sent the home page's file, so the app has to replace its title and preview tags.
  await expect(page).toHaveTitle('Bookshelf · Aryn Davis')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://arynlynn.com/bookshelf')
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Bookshelf · Aryn Davis')
})

test('pages are sent with the security headers', async ({ request }) => {
  for (const path of ['/', '/bookshelf', '/sms/']) {
    const headers = (await request.get(path)).headers()
    expect(headers['content-security-policy'], path).toContain("default-src 'self'")
    expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'")
    expect(headers['x-frame-options'], path).toBe('DENY')
    expect(headers['x-content-type-options'], path).toBe('nosniff')
    expect(headers['strict-transport-security'], path).toBe('max-age=31536000')
  }
})

test('links to other sites open in a new tab without access back to this one', async ({ page }) => {
  await open(page, '/')
  const external = page.locator('#root a[href^="http"]:not([href^="' + SITE + '"])')
  const count = await external.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    const link = external.nth(i)
    const href = await link.getAttribute('href')
    // Gen Z With A Glass is the same site on its own domain, so it opens in place.
    if (href?.startsWith('https://genzwithaglass.com') || href?.startsWith('https://arynlynn.com')) continue
    await expect(link, href ?? '').toHaveAttribute('target', '_blank')
    await expect(link, href ?? '').toHaveAttribute('rel', /noopener/)
  }
})
