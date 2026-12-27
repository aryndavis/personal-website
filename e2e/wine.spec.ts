// Gen Z With A Glass as a reader uses it: the rack of bottles, the filters, a bottle's tasting card, the guides,
// the cellar list, the globe of where the bottles are from, the RSS feed, and the newsletter link. Expected counts come from the wine content itself.
import { winePosts } from '../src/content/wine'
import { CLIMATE, climateFacts } from '../src/content/vineyardClimate'
import { googleEarthUrl, VINEYARDS } from '../src/content/vineyards'
import { pinsFor } from '../src/content/winePlaces'
import { CENTER, HEART, heartMiddle, RADIUS, SIZE } from '../src/components/wine/globeMath'
import { expect, markPage, open, stillSamePage, test, wineUrl, WINE } from './fixtures'

const tastings = winePosts.filter((post) => post.kind === 'tasting' && post.wine)
const guides = winePosts.filter((post) => post.kind === 'guide')
const newest = <T extends { date: string }>(posts: T[]) => [...posts].sort((a, b) => b.date.localeCompare(a.date))
// The style with the most bottles, so filtering by it shows some and hides some.
const styleCounts = new Map<string, number>()
for (const post of tastings) styleCounts.set(post.wine!.style!, (styleCounts.get(post.wine!.style!) ?? 0) + 1)
const [style, styleCount] = [...styleCounts].sort((a, b) => b[1] - a[1])[0]
const label = (s: string) => s[0].toUpperCase() + s.slice(1)
const styleLabel = label(style)

const bottles = (page: import('@playwright/test').Page) => page.locator('.wine-rack > li.bottle')
const dimmed = (page: import('@playwright/test').Page) => page.locator('.wine-rack > li.bottle-dimmed')
const chip = (page: import('@playwright/test').Page, group: string, name: string) =>
  page.getByRole('group', { name: group }).getByRole('button', { name, exact: true })

test('the content has bottles of more than one style to filter', () => {
  expect(tastings.length).toBeGreaterThan(2)
  expect(styleCount).toBeLessThan(tastings.length)
})

test('the rack shows every tasting note as a bottle, newest first', async ({ page }) => {
  await open(page, wineUrl())
  await expect(page.locator('#page-title')).toHaveText('Gen Z With A Glass')
  await expect(page.locator('#rack-title')).toHaveText(`Tasting notes (${tastings.length})`)
  await expect(bottles(page)).toHaveCount(tastings.length)
  const slugs = await page.locator('.wine-rack a.bottle-link').evaluateAll((links) => links.map((link) => link.getAttribute('data-slug')))
  expect(slugs).toEqual(newest(tastings).map((post) => post.slug))
})

test(`filtering by ${style} fades the other bottles, says how many match, and survives a reload`, async ({ page }) => {
  await open(page, wineUrl())
  await chip(page, 'Style', styleLabel).click()
  await expect(chip(page, 'Style', styleLabel)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.filter-status')).toHaveText(`Showing ${styleCount} of ${tastings.length} bottles: ${styleLabel}.`)
  await expect(dimmed(page)).toHaveCount(tastings.length - styleCount)
  // Faded bottles can't be clicked or tabbed to.
  for (const li of await dimmed(page).all()) await expect(li).toHaveAttribute('inert', '')
  await expect(page).toHaveURL(new RegExp(`\\?style=${encodeURIComponent(style)}$`))

  await page.reload()
  await expect(chip(page, 'Style', styleLabel)).toHaveAttribute('aria-pressed', 'true')
  await expect(dimmed(page)).toHaveCount(tastings.length - styleCount)
})

test('the rack starts with shelves, style, flavors and price; More filters opens the rest and counts the ones on', async ({ page }) => {
  await open(page, wineUrl())
  const more = page.getByRole('button', { name: /More filters/ })
  for (const group of ['Shelves', 'Style', 'Flavors', 'Price']) await expect(page.getByRole('group', { name: group })).toBeVisible()
  for (const group of ['Body', 'Grape', 'Region', 'Country']) await expect(page.getByRole('group', { name: group })).toHaveCount(0)
  await expect(more).toHaveAttribute('aria-expanded', 'false')

  await more.click()
  const fewer = page.getByRole('button', { name: /Fewer filters/ })
  await expect(fewer).toHaveAttribute('aria-expanded', 'true')
  for (const group of ['Body', 'Grape', 'Region', 'Country']) await expect(page.getByRole('group', { name: group })).toBeVisible()
  const grape = tastings[0].wine!.grape
  await chip(page, 'Grape', grape).click()
  await expect(fewer).toHaveText(/1 on/)
  // The arrow, the words and the count keep a space between them, on phones too (where the button is a flex box).
  const gaps = await fewer.evaluate((button) => {
    // Where the visible characters of a piece of the label sit, leaving out its spaces. A piece can be several
    // text nodes (React splits " · {count} on"), so this spans from the first visible character to the last.
    const inked = (node: Node) => {
      const texts: Text[] = []
      if (node.nodeType === Node.TEXT_NODE) texts.push(node as Text)
      else for (const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); walker.nextNode(); ) texts.push(walker.currentNode as Text)
      const visible = texts.filter((text) => text.data.trim())
      const [first, last] = [visible[0], visible[visible.length - 1]]
      const range = document.createRange()
      range.setStart(first, first.data.search(/\S/))
      range.setEnd(last, last.data.trimEnd().length)
      return range.getBoundingClientRect()
    }
    const words = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!
    const [arrow, text, count] = [button.firstElementChild!, words, button.lastElementChild!].map(inked)
    // How wide a space is in the button's own font, which differs by computer (Linux draws it narrower than a Mac).
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.font = getComputedStyle(button).font
    const space = ctx.measureText('x x').width - ctx.measureText('xx').width
    return { space, gaps: [text.left - arrow.right, count.left - text.right] }
  })
  // A dropped space leaves no gap at all; a kept one is about a space wide.
  expect(gaps.space).toBeGreaterThan(0)
  for (const gap of gaps.gaps) expect(gap).toBeGreaterThan(gaps.space / 2)
  // And on a touch screen it's tall enough to tap.
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) expect((await fewer.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  // Closed again, the button still says a filter behind it is on, and the rack stays filtered.
  await fewer.click()
  await expect(page.getByRole('button', { name: /More filters · 1 on/ })).toBeVisible()
  await expect(page.locator('.filter-status')).toContainText(grape)

  // A link with one of those filters on opens with them showing.
  await page.reload()
  await expect(page.getByRole('button', { name: /Fewer filters · 1 on/ })).toHaveAttribute('aria-expanded', 'true')
  await expect(chip(page, 'Grape', grape)).toHaveAttribute('aria-pressed', 'true')
})

test('Clear filters shows every bottle again and moves focus to the first filter', async ({ page }) => {
  await open(page, `${wineUrl()}?style=${encodeURIComponent(style)}`)
  await expect(dimmed(page)).toHaveCount(tastings.length - styleCount)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(dimmed(page)).toHaveCount(0)
  await expect(page.locator('.filter-status')).toHaveText(`Showing all ${tastings.length} bottles.`)
  await expect(page.getByRole('button', { name: 'Clear filters' })).toHaveCount(0)
  await expect(page.locator('.rack-filters .filter-chip').first()).toBeFocused()
  await expect(page).toHaveURL(wineUrl())
})

test('two styles show bottles of either style', async ({ page }) => {
  const [first, second] = [...styleCounts.keys()]
  const either = tastings.filter((post) => post.wine!.style === first || post.wine!.style === second).length
  await open(page, wineUrl())
  await chip(page, 'Style', label(first)).click()
  await chip(page, 'Style', label(second)).click()
  await expect(page.locator('.filter-status')).toHaveText(`Showing ${either} of ${tastings.length} bottles: ${label(first)}, ${label(second)}.`)
  await expect(dimmed(page)).toHaveCount(tastings.length - either)
})

test('filters from different rows that no bottle has together say so', async ({ page }) => {
  // A grape that no bottle of the chosen style is made from.
  const other = tastings.find((post) => !tastings.some((p) => p.wine!.style === style && p.wine!.grape.toLowerCase() === post.wine!.grape.toLowerCase()))!
  expect(other).toBeDefined()
  await open(page, wineUrl())
  await chip(page, 'Style', styleLabel).click()
  // Grape is one of the extra filters, behind More filters.
  await page.getByRole('button', { name: 'More filters' }).click()
  await chip(page, 'Grape', other.wine!.grape).click()
  await expect(page.locator('.filter-status')).toHaveText(`No bottles match ${styleLabel}, ${other.wine!.grape}. Try fewer filters.`)
  await expect(dimmed(page)).toHaveCount(tastings.length)
})

test('a bottle opens its tasting note, and closing it keeps the filters', async ({ page }) => {
  const post = newest(tastings).find((p) => p.wine!.style === style)!
  await open(page, `${wineUrl()}?style=${encodeURIComponent(style)}`)
  await markPage(page)
  await page.locator(`.wine-rack a.bottle-link[data-slug="${post.slug}"]`).click()
  await expect(page).toHaveURL(wineUrl(post.slug))
  const dialog = page.locator('dialog.popup[open]')
  await expect(dialog.getByRole('heading', { name: post.title, exact: true })).toBeVisible()
  await expect(page).toHaveTitle(new RegExp(`^${post.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} · `))

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(`${wineUrl()}?style=${encodeURIComponent(style)}`)
  await expect(chip(page, 'Style', styleLabel)).toHaveAttribute('aria-pressed', 'true')
  expect(await stillSamePage(page)).toBe(true)
})

test('the guides open from the guide board', async ({ page }) => {
  expect(guides.length).toBeGreaterThan(0)
  const guide = newest(guides)[0]
  await open(page, wineUrl())
  await page.locator(`a[href$="/${guide.slug}"]`).first().click()
  await expect(page).toHaveURL(wineUrl(guide.slug))
  await expect(page.locator('dialog.popup[open]').getByRole('heading', { name: guide.title, exact: true })).toBeVisible()
})

test('the cellar list shows everything, or just tasting notes, or just guides', async ({ page }) => {
  await open(page, wineUrl())
  const list = page.locator('.archive-list > li')
  const show = page.getByRole('group', { name: 'Show' })
  await expect(list).toHaveCount(winePosts.length)
  await show.getByRole('button', { name: 'Guides', exact: true }).click()
  await expect(list).toHaveCount(guides.length)
  await expect(page).toHaveURL(`${wineUrl()}?show=guide`)
  await show.getByRole('button', { name: 'Tasting notes', exact: true }).click()
  await expect(list).toHaveCount(tastings.length)
  await show.getByRole('button', { name: 'Everything', exact: true }).click()
  await expect(list).toHaveCount(winePosts.length)
  await expect(page).toHaveURL(wineUrl())
})

test('a bottle that isn’t in the cellar says so, and OK goes back to the rack', async ({ page, problems }) => {
  problems.allow(/HTTP 404: .*\/no-such-bottle$/)
  problems.allow(/Failed to load resource: the server responded with a status of 404/)
  await open(page, wineUrl('no-such-bottle'))
  await expect(page.getByText('ERROR! That bottle isn’t in the cellar.')).toBeVisible()
  await page.locator('.error-window a.pixel-button', { hasText: 'OK' }).click()
  await expect(page).toHaveURL(wineUrl())
})

test('the newsletter button goes to the Substack sign-up in a new tab', async ({ page }) => {
  await open(page, wineUrl())
  const subscribe = page.getByRole('link', { name: /Subscribe/ })
  await expect(subscribe).toHaveAttribute('href', 'https://genzwithaglass.substack.com/subscribe')
  await expect(subscribe).toHaveAttribute('target', '_blank')
})

test('the RSS feed lists the newest posts with their genzwithaglass.com addresses', async ({ request }) => {
  const live = WINE.startsWith('https://genzwithaglass.com')
  const response = await request.get(live ? `${WINE}/feed.xml` : '/feed-wine.xml')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toMatch(/xml/)
  const xml = await response.text()
  expect(xml.startsWith('<?xml')).toBe(true)
  const links = [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((match) => match[1])
  expect(links.length).toBeGreaterThan(0)
  expect(links[0]).toBe(`https://genzwithaglass.com/${newest(winePosts)[0].slug}`)
  for (const link of links) expect(link).toMatch(/^https:\/\/genzwithaglass\.com\/[a-z0-9-]+$/)
})

test('wine pages load nothing from arynlynn.com, which genzwithaglass.com’s security policy would block', async ({ request }) => {
  for (const address of [wineUrl(), ...winePosts.map((post) => wineUrl(post.slug))]) {
    const html = await (await request.get(address)).text()
    const loads = [...html.matchAll(/<(?:img|script|link|source)\b[^>]*\b(?:src|href|srcset)="(https:\/\/arynlynn\.com[^"]*)"/g)]
      .map((match) => match[1])
      // Links to the rest of the site and the canonical address are fine: they aren't loaded.
      .filter((url) => !/^<link\b[^>]*rel="(canonical|alternate)"/.test(url))
    expect(loads, address).toEqual([])
  }
})

// The globe under the cellar. Its pins come from the same content, so the expected places are worked out here.
const pins = pinsFor(tastings)
const placeLabel = (pin: (typeof pins)[number]) => (pin.name === pin.country ? pin.country : `${pin.name}, ${pin.country}`)
/** The globe's pixels, as one string, to compare two moments. */
const globePixels = (page: import('@playwright/test').Page) =>
  page.locator('.globe-canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
/** How many pixels of the picked heart's yellow (--yellow) the globe shows. */
const yellowPixels = (page: import('@playwright/test').Page) =>
  page.locator('.globe-canvas').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    let count = 0
    for (let i = 0; i < data.length; i += 4) if (data[i] === 255 && data[i + 1] === 209 && data[i + 2] === 102) count++
    return count
  })

/** The globe's pixels once it has stopped changing (two looks 300 ms apart agree). */
const settledPixels = async (page: import('@playwright/test').Page) => {
  let last = ''
  await expect
    .poll(async () => {
      const before = await globePixels(page)
      await page.waitForTimeout(300)
      last = await globePixels(page)
      return before === last
    })
    .toBe(true)
  return last
}
/** Where the globe shows the picked heart's yellow, in canvas pixels. */
const yellowPixelsAt = (page: import('@playwright/test').Page) =>
  page.locator('.globe-canvas').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    const found: [number, number][] = []
    for (let i = 0; i < data.length; i += 4) if (data[i] === 255 && data[i + 1] === 209 && data[i + 2] === 102) found.push([(i / 4) % canvas.width, Math.floor(i / 4 / canvas.width)])
    return found
  })
/** Where the globe shows an unpicked heart's pink (--pink-deep), in canvas pixels. */
const pinkPixels = (page: import('@playwright/test').Page) =>
  page.locator('.globe-canvas').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    const found: [number, number][] = []
    for (let i = 0; i < data.length; i += 4) if (data[i] === 217 && data[i + 1] === 70 && data[i + 2] === 143) found.push([(i / 4) % canvas.width, Math.floor(i / 4 / canvas.width)])
    return found
  })

test('under the tasting notes, a globe lists every place a bottle came from, and picking one turns to it and links its wines', async ({ page }) => {
  await open(page, wineUrl())
  const globe = page.locator('.wine-globe')
  // It only spins while it's on screen, so scroll to it.
  await globe.scrollIntoViewIfNeeded()
  await expect(globe.getByRole('heading', { name: 'Where my wines are from' })).toBeVisible()
  // It comes right after the tasting notes, with the guides: beside it on a wide screen, under it on a phone.
  expect(await page.locator('.rack-window + .globe-and-guides > .wine-globe + .guides').count()).toBe(1)
  const globeBox = (await globe.boundingBox())!
  const guidesBox = (await page.locator('.guides').boundingBox())!
  if (page.viewportSize()!.width >= 1024) {
    expect(guidesBox.x).toBeGreaterThan(globeBox.x + globeBox.width)
    expect(Math.abs(guidesBox.y - globeBox.y)).toBeLessThan(40)
  } else {
    expect(guidesBox.y).toBeGreaterThan(globeBox.y + globeBox.height)
  }
  const countries = new Set(pins.map((pin) => pin.country)).size
  await expect(globe.locator('.globe-count')).toHaveText(`${tastings.length} bottles from ${pins.length} places in ${countries} countries`)
  const places = globe.getByRole('list', { name: 'Places' }).getByRole('button')
  await expect(places).toHaveText(pins.map(placeLabel))
  await expect(globe.getByRole('img', { name: /^A globe with a heart on each place: / })).toBeVisible()

  // It spins until a place is picked. No heart is yellow yet.
  const spin = globe.getByRole('button', { name: /Pause/ })
  await expect(spin).toHaveAccessibleName('Pause')
  await expect(spin).not.toHaveAttribute('aria-pressed')
  const before = await globePixels(page)
  await expect.poll(() => globePixels(page)).not.toBe(before)
  expect(await yellowPixels(page)).toBe(0)

  // Pick the place with the most bottles (the first, if they tie).
  const most = pins.reduce((best, pin, i) => (pin.posts.length > pins[best].posts.length ? i : best), 0)
  await places.nth(most).click()
  await expect(places.nth(most)).toHaveAttribute('aria-pressed', 'true')
  await expect(globe.getByRole('button', { name: 'Spin', exact: true })).toBeVisible()
  const picked = globe.locator('.globe-picked')
  await expect(picked.locator('p').first()).toHaveText(`From ${placeLabel(pins[most])}:`)
  await expect(picked.locator('.globe-wines > li > a')).toHaveText(pins[most].posts.map((post) => post.title))
  // Each wine with a known vineyard says whether it's the wine's own or one nearby, and links to Google Earth there.
  for (const [i, post] of pins[most].posts.entries()) {
    const vineyard = VINEYARDS[post.slug]
    const item = picked.locator('.globe-wines > li').nth(i)
    if (!vineyard) {
      await expect(item.locator('.globe-vineyard')).toHaveCount(0)
      continue
    }
    const label = vineyard.crop === 'rice' ? (vineyard.exact ? 'Its rice fields' : 'Rice fields nearby') : vineyard.exact ? 'Its vineyard' : 'A vineyard nearby'
    await expect(item.locator('.globe-vineyard')).toContainText(`${label}: ${vineyard.name}`)
    const climate = CLIMATE[post.slug]
    if (climate) {
      const facts = climateFacts(climate, vineyard.lat)
      const season = climate.allYear ? 'All year' : `Growing season (${facts.season})`
      await expect(item.locator('.globe-climate')).toContainText(`${season}: ${facts.seasonF}°F on average`)
      await expect(item.locator('.globe-climate')).toContainText(`from the ${climate.station} weather station, ${facts.miles} away.`)
    }
    const earth = item.getByRole('link', { name: 'See it on Google Earth ↗' })
    await expect(earth).toHaveAttribute('href', googleEarthUrl(vineyard))
    await expect(earth).toHaveAttribute('target', '_blank')
    await expect(earth).toHaveAttribute('rel', 'noopener noreferrer')
  }
  // The globe turns the place to face you, drawn as a yellow heart, then holds still.
  await expect.poll(() => yellowPixels(page)).toBeGreaterThan(10)
  await settledPixels(page)

  // Its wine opens from the link.
  const post = pins[most].posts[0]
  await picked.getByRole('link', { name: post.title }).click()
  await expect(page).toHaveURL(wineUrl(post.slug))
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('the globe stays still for people who turn off motion, and Pause stops it for everyone else', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, wineUrl())
  const globe = page.locator('.wine-globe')
  await globe.scrollIntoViewIfNeeded()
  // Still, and the button offers to spin instead of offering to pause.
  await expect(globe.getByRole('button', { name: 'Spin', exact: true })).toBeVisible()
  const first = await globePixels(page)
  await page.waitForTimeout(700)
  expect(await globePixels(page)).toBe(first)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => globePixels(page)).not.toBe(first)
  await expect(globe.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await page.locator('.wine-globe').getByRole('button', { name: /Pause/ }).click()
  await expect(page.locator('.wine-globe').getByRole('button', { name: 'Spin', exact: true })).toBeVisible()
  const paused = await globePixels(page)
  await page.waitForTimeout(700)
  expect(await globePixels(page)).toBe(paused)
})

test('tapping a heart on the globe picks the place drawn there, and dragging from one only turns the globe', async ({ page }) => {
  // Motion off, so the globe jumps to a picked place and holds still.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, wineUrl())
  const globe = page.locator('.wine-globe')
  await globe.scrollIntoViewIfNeeded()
  const places = globe.getByRole('list', { name: 'Places' }).getByRole('button')
  const canvas = globe.locator('.globe-canvas')
  // Playwright aims clicks from the window's bounding box, which its slight tilt skews by a pixel or so, so
  // straighten it to tap exact pixels. (The page itself reads taps in the canvas's own, untilted pixels.)
  await globe.evaluate((el: HTMLElement) => (el.style.rotate = '0deg'))
  const size = await canvas.evaluate((el: HTMLCanvasElement) => ({ width: el.clientWidth, height: el.clientHeight }))
  const position = ([x, y]: [number, number]) => ({ x: ((x + 0.5) / SIZE) * size.width, y: ((y + 0.5) / SIZE) * size.height })
  const pressed = async () => (await places.evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-pressed')))).indexOf('true')
  // Turn to a place with its button, then wait for the globe to draw it. On a phone the buttons sit below the globe,
  // so tapping one can scroll the globe off screen, where it doesn't draw; and it draws on the next frame, which a
  // test (unlike a person) can beat. So bring it back into view and wait until it holds still.
  const face = async (i: number) => {
    await places.nth(i).click()
    await canvas.scrollIntoViewIfNeeded()
    await settledPixels(page)
  }

  // Face Europe, where the hearts crowd together, by picking the place with the most neighbors.
  const near = (a: number) => pins.filter((pin) => Math.hypot(pin.lat - pins[a].lat, pin.lon - pins[a].lon) < 6).length
  const from = pins.reduce((best, _, i) => (near(i) > near(best) ? i : best), 0)
  await face(from)
  await expect(places.nth(from)).toHaveAttribute('aria-pressed', 'true')
  const viewOf = (i: number) => ({ lon: pins[i].lon, tilt: Math.max(-45, Math.min(55, pins[i].lat)) })
  const view = viewOf(from)

  // Every pink pixel on the globe belongs to the heart drawn on top there: tapping it picks that heart's place.
  const pink = await pinkPixels(page)
  expect(pink.length).toBeGreaterThan(20)
  /** The places whose hearts cover a pixel in this view (from where each heart is drawn, not from the tap code). */
  const covering = ([x, y]: [number, number], { lon, tilt } = view) =>
    pins.flatMap((pin, i) => {
      const middle = heartMiddle(pin.lat, pin.lon, lon, tilt, CENTER, RADIUS)
      const cell = middle && HEART[y - (middle.y - 3)]?.[x - (middle.x - 3.5)]
      return cell && cell !== '.' ? [i] : []
    })
  // Try a pixel from each heart that shows any pink, so the crowded ones get tapped too.
  const tried = new Set<number>()
  for (const pixel of pink) {
    const under = covering(pixel).filter((i) => i !== from)
    if (!under.length) continue
    const top = under[under.length - 1] // the last listed is drawn last, on top
    if (tried.has(top)) continue
    tried.add(top)
    await face(from) // back to the same view
    await canvas.click({ position: position(pixel) })
    expect(await pressed(), `tapping (${pixel}) should pick ${placeLabel(pins[top])}`).toBe(top)
  }
  expect(tried.size).toBeGreaterThan(2)
  await expect(globe.locator('.globe-picked p').first()).toHaveText(`From ${placeLabel(pins[[...tried].at(-1)!])}:`)

  // Where hearts pile up, tapping the same spot again and again picks each place there in turn, and the globe holds
  // still meanwhile. Find the most crowded spot facing one of the places.
  const spot = pins
    .flatMap((_, i) => {
      const middle = heartMiddle(pins[i].lat, pins[i].lon, viewOf(i).lon, viewOf(i).tilt, CENTER, RADIUS)!
      return HEART.flatMap((line, dy) => [...line].flatMap((cell, dx) => (cell === '.' ? [] : [{ i, pixel: [middle.x - 3.5 + dx, middle.y - 3 + dy] as [number, number] }])))
    })
    .map((s) => ({ ...s, stack: covering(s.pixel, viewOf(s.i)) }))
    .reduce((best, s) => (s.stack.length > best.stack.length ? s : best))
  expect(spot.stack.length, 'some hearts pile up').toBeGreaterThan(2)
  await face(spot.i)
  const before = await settledPixels(page)
  const reached = new Set<number>()
  for (let n = 0; n < spot.stack.length; n++) {
    await canvas.click({ position: position(spot.pixel) })
    reached.add(await pressed())
    // The newly picked heart is the one showing there now, in yellow.
    await expect.poll(() => yellowPixelsAt(page)).toContainEqual(spot.pixel)
  }
  expect([...reached].sort((a, b) => a - b)).toEqual(spot.stack)
  // Only the yellow heart moved: the globe didn't turn.
  await face(spot.i)
  expect(await settledPixels(page)).toBe(before)

  // With a mouse, dragging from a heart turns the globe and picks nothing new.
  // (Playwright can't drag on the phone, which only taps.)
  if (!(await page.evaluate(() => matchMedia('(pointer: coarse)').matches))) {
    await face(from)
    const [pixel] = await pinkPixels(page)
    const box = (await canvas.boundingBox())!
    const at = position(pixel)
    const still = await globePixels(page)
    await page.mouse.move(box.x + at.x, box.y + at.y)
    await page.mouse.down()
    await page.mouse.move(box.x + at.x + 40, box.y + at.y, { steps: 5 })
    await page.mouse.up()
    await expect(places.nth(from)).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => globePixels(page)).not.toBe(still)
  }
})

test('a still globe stops asking for frames, and a right-click picks nothing', async ({ page }) => {
  // Count the animation frames the page asks for.
  await page.addInitScript(() => {
    const ask = window.requestAnimationFrame.bind(window)
    ;(window as unknown as { frames: number }).frames = 0
    window.requestAnimationFrame = (callback) => {
      ;(window as unknown as { frames: number }).frames++
      return ask(callback)
    }
  })
  const frames = () => page.evaluate(() => (window as unknown as { frames: number }).frames)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, wineUrl())
  const globe = page.locator('.wine-globe')
  await globe.scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  const settled = await frames()
  await page.waitForTimeout(700)
  expect(await frames()).toBeLessThanOrEqual(settled + 1)

  // Spinning asks for frames again, and Pause lets it rest.
  await globe.getByRole('button', { name: 'Spin', exact: true }).click()
  const spinning = await frames()
  await page.waitForTimeout(500)
  expect(await frames()).toBeGreaterThan(spinning + 10)
  await globe.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.waitForTimeout(300)
  const paused = await frames()
  await page.waitForTimeout(700)
  expect(await frames()).toBeLessThanOrEqual(paused + 1)

  // A right-click on a heart leaves the pick alone.
  const [pixel] = await pinkPixels(page)
  const size = await globe.locator('.globe-canvas').evaluate((el: HTMLCanvasElement) => el.clientWidth)
  await globe.evaluate((el: HTMLElement) => (el.style.rotate = '0deg'))
  await globe.locator('.globe-canvas').click({ button: 'right', position: { x: ((pixel[0] + 0.5) / SIZE) * size, y: ((pixel[1] + 0.5) / SIZE) * size } })
  await expect(globe.getByRole('list', { name: 'Places' }).locator('[aria-pressed="true"]')).toHaveCount(0)
  // The same spot with the main button does pick.
  await globe.locator('.globe-canvas').click({ position: { x: ((pixel[0] + 0.5) / SIZE) * size, y: ((pixel[1] + 0.5) / SIZE) * size } })
  await expect(globe.getByRole('list', { name: 'Places' }).locator('[aria-pressed="true"]')).toHaveCount(1)
})

test('someone who turns off motion can still press Spin to turn the globe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, wineUrl())
  const globe = page.locator('.wine-globe')
  await globe.scrollIntoViewIfNeeded()
  const first = await globePixels(page)
  await globe.getByRole('button', { name: /Spin/ }).click()
  await expect(globe.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await expect.poll(() => globePixels(page)).not.toBe(first)
})
