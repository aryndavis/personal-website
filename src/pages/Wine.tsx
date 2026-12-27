import PixelIcon from '../components/PixelIcon'
import PixelWindow from '../components/PixelWindow'
import { useFocusReturn } from '../components/Popup'
import PostDialog from '../components/PostDialog'
import CellarIndex from '../components/wine/CellarIndex'
import { section } from '../components/wine/display'
import GuideBoard from '../components/wine/GuideBoard'
import TastingCard from '../components/wine/TastingCard'
import WineGlobe from '../components/wine/WineGlobe'
import WineRack from '../components/wine/WineRack'
import { newestFirst } from '../content/types'
import { winePosts } from '../content/wine'
import { useWineAddress } from '../hooks/useWineAddress'
import { href } from '../router'
import { newsletterSubscribeUrl, wineNewsletter } from '../site'

// The posts never change while the page is open, so they're sorted once (and the globe isn't rebuilt on every render).
const sorted = newestFirst(winePosts)
const bottles = sorted.filter((post) => post.kind === 'tasting' && post.wine)
const guides = sorted.filter((post) => post.kind === 'guide')

/** /wine (genzwithaglass.com): the rack of tasting notes, the guides, the full cellar list, and a globe of where the bottles are from. */
export default function WinePage({ slug }: { slug?: string }) {
  useFocusReturn(slug)
  const subscribe = newsletterSubscribeUrl(wineNewsletter.substackUrl)
  const index = slug ? sorted.findIndex((post) => post.slug === slug) : -1
  const open = index >= 0 ? sorted[index] : undefined
  const { filters, setFilters, listing, setListing } = useWineAddress(slug)

  return (
    <div className="collection collection-wine">
      <section className="page-hero" aria-labelledby="page-title">
        <p className="page-path">
          <a href={href('/')}>C:\HOME</a> \ {section.file.toUpperCase()}
        </p>
        <h1 id="page-title" className="mega">
          {section.label}
        </h1>
        <PixelWindow title="readme_wine.txt" tone="lilac" className="page-intro">
          <div className="intro-row">
            <PixelIcon name="glass" size={56} />
            <div>
              <p>
                My little wine diary. I’m still learning, and I love every sip of it. Pick a bottle off the rack to see what I thought!
              </p>
              {/* The monthly email, up top where it's seen. Hidden until the Substack address is set in src/site.ts. */}
              {subscribe && (
                <>
                  <p className="intro-newsletter">
                    Once a month, I’ll send a roundup of everything new on the rack: the bottles I tried, what I thought, and any new guides, on Substack.
                  </p>
                  <a className="pixel-button secondary" href={subscribe} target="_blank" rel="noopener noreferrer">
                    💌 Subscribe ↗
                  </a>
                </>
              )}
            </div>
          </div>
        </PixelWindow>
      </section>

      {slug !== undefined && !open && (
        <PixelWindow title="error.exe" tone="pink" className="error-window">
          <p className="error-line" role="alert">
            <span className="error-badge" aria-hidden="true">×</span> ERROR! That bottle isn’t in the cellar.
          </p>
          <a className="pixel-button" href={href(section.path)}>
            OK
          </a>
        </PixelWindow>
      )}

      <WineRack bottles={bottles} filters={filters} setFilters={setFilters} />

      {/* The globe and the guides sit side by side on wide screens, and stack on narrow ones. */}
      <div className="globe-and-guides">
        <WineGlobe bottles={bottles} />
        <GuideBoard guides={guides} />
      </div>

      <CellarIndex sorted={sorted} listing={listing} setListing={setListing} />

      {open && (
        <PostDialog
          entry={open}
          fileName={`${section.path.slice(1)}/${open.slug}.dat`}
          closePath={section.path}
          prev={sorted[index + 1]}
          next={sorted[index - 1]}
          meta={<TastingCard post={open} />}
          metaAfterBody={open.kind === 'tasting'}
        />
      )}
    </div>
  )
}
