import { useEffect, useRef } from 'react'
import Header from './components/Header'
import HoloBackground from './components/HoloBackground'
import { moduleFor, usePage } from './pageModules'
import { showLinkPreview } from './linkPreview'
import { portfolioTracks, sections, site } from './site'
import { href, useRoute } from './router'
import type { Track } from './content/types'

const marquee = '✦ stay curious ✦ take the long way ✦ pour something interesting'

/** The page for an app path, once its module has loaded (undefined while it loads). */
function usePageFor(route: string) {
  const key = moduleFor(route)
  const home = usePage('home')
  const sectionsPage = usePage('sections')
  const wine = usePage('wine')
  const shelf = usePage('bookshelf')
  const missing = usePage('missing')
  const [, top, ...parts] = route.split('/')
  const [slug, ...rest] = parts
  const notFound = missing && <missing.default route={route} />

  if (key === 'home') return home && <home.default />
  if (key === 'sections') {
    if (!sectionsPage) return undefined
    if (top === 'portfolio') {
      const [track, projectSlug, ...more] = parts
      if (track === undefined) return <sectionsPage.PortfolioHome />
      if (!Object.hasOwn(portfolioTracks, track) || more.length) return notFound
      const trackPage = <sectionsPage.PortfolioTrackPage track={track as Track} slug={projectSlug} />
      // A project under the other track's address moved there; anything else gets the track's own "missing" note.
      if (projectSlug && !sectionsPage.inTrack(track as Track, projectSlug)) return missing && <missing.default route={route} fallback={trackPage} />
      return trackPage
    }
    if (rest.length) return notFound
    const Page = top === sections.education.path.slice(1) ? sectionsPage.EducationPage : sectionsPage.EngineeringNotesPage
    return <Page slug={slug} />
  }
  if (key === 'wine') return rest.length ? notFound : wine && <wine.default slug={slug} />
  if (key === 'bookshelf') return rest.length ? notFound : shelf && <shelf.default slug={slug} />
  return notFound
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

  // Each page and post has its own title and link preview (the same ones its prerendered page shows). The first
  // page already has them, so the page list (which needs every post) loads only once you move around.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    let current = true
    import('./pages/Missing').then(({ pageAt }) => current && showLinkPreview(pageAt(route)))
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
        {page}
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
