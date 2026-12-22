// Shared setup for every end-to-end test: a page that fails the test on any browser error, security-policy
// violation, or failed request, so a test can't pass while something is quietly broken.
import { test as base, expect, type Page } from '@playwright/test'
import { SITE, WINE } from '../playwright.config'

export { expect, SITE, WINE }

/** A wine page's address: /wine/<slug> locally, genzwithaglass.com/<slug> live. `''` is the rack. */
export const wineUrl = (slug = '') => (slug ? `${WINE}/${slug}` : WINE.startsWith('https:') ? `${WINE}/` : WINE)

type Problems = { list: string[]; allow: (pattern: RegExp) => void }

export const test = base.extend<{ problems: Problems }>({
  problems: [
    async ({ page }, use) => {
      const list: string[] = []
      const allowed: RegExp[] = []
      const note = (text: string) => {
        if (!allowed.some((pattern) => pattern.test(text))) list.push(text)
      }
      page.on('pageerror', (error) => note(`page error: ${error.message}`))
      page.on('console', (message) => {
        if (message.type() === 'error') note(`console error: ${message.text()}`)
      })
      page.on('requestfailed', (request) => {
        // Leaving a page cancels what it was still loading; that isn't a failure.
        if (request.failure()?.errorText.match(/ABORTED|cancelled/i)) return
        note(`request failed: ${request.url()} (${request.failure()?.errorText})`)
      })
      page.on('response', (response) => {
        const status = response.status()
        // Pages that don't exist answer 404 on purpose; tests that visit one allow it.
        if (status >= 400) note(`HTTP ${status}: ${response.url()}`)
      })
      // Prerendered arynlynn.com pages show images by full address (https://arynlynn.com/images/…), which is this
      // site live but another site on the local server, so the security policy blocks them there. Wine pages must
      // never do this: on genzwithaglass.com it would block them for real (wine.spec.ts checks).
      if (!SITE.startsWith('https:')) {
        // Chromium's and WebKit's wordings.
        allowed.push(/^(console error: (Loading the image '|Refused to load )https:\/\/arynlynn\.com\/images\/|request failed: https:\/\/arynlynn\.com\/images\/.* \(csp\)$)/)
      }
      await use({ list, allow: (pattern) => allowed.push(pattern) })
      expect(list, 'browser errors, policy violations or failed requests').toEqual([])
    },
    { auto: true },
  ],
})

/**
 * Waits for the app to replace the prerendered page. The prerendered copy has the same header with full
 * arynlynn.com links, so clicking before this could leave the server under test.
 */
export async function appReady(page: Page) {
  await page.waitForFunction(() => !document.querySelector('main.prerender') && document.querySelector('#root .site-header'))
}

/** Opens a path (or full address) and waits for the app. */
export async function open(page: Page, address: string) {
  const response = await page.goto(address)
  await appReady(page)
  return response
}

/** A marker that survives in-app navigation but not a full page load, to prove a click didn't reload. */
export async function markPage(page: Page) {
  await page.evaluate(() => ((window as unknown as { e2eMark: boolean }).e2eMark = true))
}
export const stillSamePage = (page: Page) => page.evaluate(() => (window as unknown as { e2eMark?: boolean }).e2eMark === true)
