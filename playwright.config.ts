// End-to-end tests: the production build in real browsers, the way visitors see it.
//
// `npm run e2e` builds the site and serves dist/ with Netlify's own local server (netlify dev), so redirects,
// security headers and 404s behave as they do on Netlify. Nothing leaves this computer.
//
// `npm run e2e:live` runs the same checks, read-only, against the real arynlynn.com and genzwithaglass.com,
// plus the genzwithaglass.com domain rules, which only Netlify's servers apply.
import { defineConfig, devices } from '@playwright/test'

const live = process.env.E2E_LIVE === '1'
const PORT = 8891

export const SITE = live ? 'https://arynlynn.com' : `http://localhost:${PORT}`
/** Where Gen Z With A Glass is served. Locally it's the /wine section; live it's its own domain. */
export const WINE = live ? 'https://genzwithaglass.com' : `${SITE}/wine`

const browsers = [
  { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  // Phones: WebKit is Safari's engine, at an iPhone's size, with touch.
  { name: 'phone', use: { ...devices['iPhone 15'] } },
]

export default defineConfig({
  testDir: 'e2e',
  // live/ checks the real domains, so it only runs with E2E_LIVE=1.
  testIgnore: live ? [] : ['live/**'],
  forbidOnly: true,
  retries: 0,
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'reports/e2e' }]] : 'list',
  outputDir: '.e2e-results',
  use: {
    baseURL: SITE,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: browsers,
  webServer: live
    ? undefined
    : {
        command: `npm run build && npx --yes netlify-cli@27.25.0 dev --offline --dir dist --port ${PORT}`,
        url: `${SITE}/`,
        env: { BROWSER: 'none' },
        reuseExistingServer: false,
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
})
