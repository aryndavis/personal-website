import { useEffect, useRef, type ReactNode } from 'react'
import Header from './components/Header'
import HoloBackground from './components/HoloBackground'
import { moduleFor, pageFailed, usePage } from './pageModules'
import PixelWindow from './components/PixelWindow'
import { showLinkPreview } from './linkPreview'
import { portfolioTracks, sections, site } from './site'
import { href, openedFromHashLink, useRoute } from './router'
import type { Track } from './content/types'

const marquee = '✦ stay curious ✦ take the long way ✦ pour something interesting'

/** The page for an app path, once its module has loaded (undefined while it loads). Only that module loads. */
function usePageFor(route: string) {
  const key = moduleFor(route)
  const home = usePage(key === 'home' ? 'home' : null)
  const sectionsPage = usePage(key === 'sections' ? 'sections' : null)
  const wine = usePage(key === 'wine' ? 'wine' : null)
  const shelf = usePage(key === 'bookshelf' ? 'bookshelf' : null)
  const [, top, ...parts] = route.split('/')
  const [slug, ...rest] = parts

  // `lost`: no page here, so the "missing" module decides (an old address forwards; otherwise `fallback`, or 404).
  let page: ReactNode
  let lost = key === 'missing' || (key !== 'home' && key !== 'sections' && rest.length > 0)
  let fallback: ReactNode
  if (!lost) {
    if (key === 'home') page = home && <home.default />
    else if (key === 'wine') page = wine && <wine.default slug={slug} />
    else if (key === 'bookshelf') page = shelf && <shelf.default slug={slug} />
    else if (sectionsPage && top === 'portfolio') {
      const [track, projectSlug, ...more] = parts
      if (track === undefined) page = <sectionsPage.PortfolioHome />
      else if (!Object.hasOwn(portfolioTracks, track) || more.length) lost = true
      else {
        page = <sectionsPage.PortfolioTrackPage track={track as Track} slug={projectSlug} />
        // A project under the other track's address moved there; anything else gets the track's own "missing" note.
        if (projectSlug && !sectionsPage.inTrack(track as Track, projectSlug)) [lost, fallback] = [true, page]
      }
    } else if (sectionsPage) {
      if (rest.length) lost = true
      else {
        const Page = top === sections.education.path.slice(1) ? sectionsPage.EducationPage : sectionsPage.EngineeringNotesPage
        page = <Page slug={slug} />
      }
    }
  }
  const missing = usePage(lost ? 'missing' : null)
  return lost ? missing && <missing.default route={route} fallback={fallback} /> : page
}

export default function App() {
  const route = useRoute()
  const page = usePageFor(route)
  const [, top, slug] = route.split('/')
  // The portfolio's tracks count as their own sections (under /portfolio, `slug` is the track).
  const sectionKey = top === 'portfolio' ? `${top}/${slug ?? ''}` : top

  // Scroll to the top only when moving between sections, not when opening a pop-up.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [sectionKey])

  // After moving to another section, focus its title, so a screen reader announces the new page and the next Tab
  // starts there instead of back in the header. Not on the first page (nothing moved), and not for pop-ups, which
  // focus their own heading.
  const focusedSection = useRef(sectionKey)
  const ready = page !== undefined && page !== null
  useEffect(() => {
    if (!ready || focusedSection.current === sectionKey) return
    focusedSection.current = sectionKey
    const title = document.querySelector<HTMLElement>('#page-title, #nf-title, #hero-title') ?? document.getElementById('main')
    if (title && !title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1')
    title?.focus()
  }, [sectionKey, ready])

  const module = moduleFor(route)
  const failed = page === undefined && pageFailed(module)

  // Each page and post has its own title and link preview (the same ones its prerendered page shows). The first
  // page already has them, so the page list (which needs every post) loads only once you move around, unless an
  // old #/ link opened the home page's file for another page.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      if (!openedFromHashLink()) return
    }
    let current = true
    import('./pages/Missing').then(
      ({ pageAt }) => current && showLinkPreview(pageAt(route)),
      (error: unknown) => console.error('page title and preview not updated: the page list failed to load', error),
    )
    return () => {
      current = false
    }
  }, [route])

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <HoloBackground />
      <Header route={route} />
      <main id="main" tabIndex={-1}>
        {failed ? (
          <PixelWindow title="error.exe" tone="pink" className="error-window">
            <p className="error-line" role="alert">
              <span className="error-badge" aria-hidden="true">×</span> ERROR! This page couldn’t load. Check your connection and try again.
            </p>
            <button type="button" className="pixel-button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </PixelWindow>
        ) : (
          page
        )}
      </main>
      <footer className="site-footer">
        <span>
          © {site.year} {site.name}
        </span>
        <span className="footer-marquee" aria-hidden="true">
          <span>{`${marquee} ${marquee} `}</span>
        </span>
        <span className="footer-links">
          <a href={href('/sms/')}>SMS policy</a>
          <a href={href('/terms/')}>Terms</a>
          <a href={href('/privacy/')}>Privacy</a>
          <a href={href('/')}>Back home ↑</a>
        </span>
      </footer>
    </>
  )
}
