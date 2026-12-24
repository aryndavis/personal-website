// Each section's page loads on its own, with the content it needs, so the first visit only downloads the shell
// and the page being opened. main.tsx loads the opening page before the app replaces the prerendered text, the
// prerendered page asks the browser for that file up front (scripts/page-html.mjs), and the other sections load
// in the background once the browser is idle, so moving around stays instant.
import { useEffect, useState } from 'react'
import { bookshelf, sections } from './site.ts'

const loaders = {
  home: () => import('./pages/Home'),
  sections: () => import('./pages/Sections'),
  wine: () => import('./pages/Wine'),
  bookshelf: () => import('./pages/Bookshelf'),
  // Pages that aren't found, including old project addresses that forward to their new page.
  missing: () => import('./pages/Missing'),
}

export type PageModule = keyof typeof loaders
type Loaded = { [K in PageModule]: Awaited<ReturnType<(typeof loaders)[K]>> }

/** The source file of each page module, for scripts/page-html.mjs to find its built file in Vite's manifest. */
export const PAGE_SOURCES: Record<PageModule, string> = {
  home: 'src/pages/Home.tsx',
  sections: 'src/pages/Sections.ts',
  wine: 'src/pages/Wine.tsx',
  bookshelf: 'src/pages/Bookshelf.tsx',
  missing: 'src/pages/Missing.tsx',
}

const SECTION_MODULES: Record<string, PageModule> = {
  portfolio: 'sections',
  [sections.education.path.slice(1)]: 'sections',
  [sections.engineering.path.slice(1)]: 'sections',
  [sections.wine.path.slice(1)]: 'wine',
  [bookshelf.path.slice(1)]: 'bookshelf',
}

/** Which page module draws an app path (a best guess for unknown paths: App falls back to "missing"). */
export function moduleFor(route: string): PageModule {
  if (route === '/') return 'home'
  return SECTION_MODULES[route.split('/')[1]] ?? 'missing'
}

const RELOADED = 'reloaded-for-update'
// Some browsers refuse storage (strict privacy settings); then the page just doesn't reload itself.
const reloadedOnce = {
  get: () => {
    try {
      return sessionStorage.getItem(RELOADED) !== null
    } catch {
      return true
    }
  },
  set: (value: boolean) => {
    try {
      if (value) sessionStorage.setItem(RELOADED, '1')
      else sessionStorage.removeItem(RELOADED)
    } catch {
      // Nothing to remember it in.
    }
  },
}
const loaded: Partial<Loaded> = {}
const loading: Partial<Record<PageModule, Promise<unknown>>> = {}

/**
 * Loads a page module once. If a page someone opens can't load (usually because the site was updated while this
 * tab was open, so the old file is gone), the page reloads once to pick up the new version. Background preloads
 * (`quiet`) never reload, so a file that can't load can't start a reload loop.
 */
export function loadPage<K extends PageModule>(key: K, { quiet = false } = {}): Promise<Loaded[K]> {
  const pending = (loading[key] ??= loaders[key]().then((module) => {
    loaded[key] = module as Loaded[K]
    return module
  }))
  return pending.then(
    (module) => {
      if (!quiet) reloadedOnce.set(false)
      return module as Loaded[K]
    },
    (error: unknown) => {
      delete loading[key]
      if (!quiet) {
        console.error('page failed to load', error)
        // Offline, a reload would swap the page for the browser's own error page.
        if (!reloadedOnce.get() && navigator.onLine !== false) {
          reloadedOnce.set(true)
          window.location.reload()
        }
      }
      throw error
    },
  )
}

// Page modules that failed to load. The browser remembers a failed import and won't fetch it again, so the way to
// retry is reloading the page.
const failed = new Set<PageModule>()

/** Whether the page module failed to load (so the app can say so instead of showing an empty page). */
export const pageFailed = (key: PageModule) => failed.has(key)

/** A page module, or undefined while it loads or if it failed (the component re-renders when that changes). Null asks for nothing. */
export function usePage<K extends PageModule>(key: K | null): Loaded[K] | undefined {
  const [, setVersion] = useState(0)
  const module = key ? loaded[key] : undefined
  useEffect(() => {
    if (!key || loaded[key] || failed.has(key)) return
    let current = true
    loadPage(key).then(
      () => current && setVersion((n) => n + 1),
      () => {
        failed.add(key)
        if (current) setVersion((n) => n + 1)
      },
    )
    return () => {
      current = false
    }
  }, [key])
  return module
}

/** Loads every other section in the background, once the browser has nothing else to do. */
export function preloadOtherPages() {
  const all = () => (Object.keys(loaders) as PageModule[]).forEach((key) => loadPage(key, { quiet: true }).catch(() => {}))
  if ('requestIdleCallback' in window) window.requestIdleCallback(all, { timeout: 4000 })
  else setTimeout(all, 2000)
}
