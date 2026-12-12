import type { WinePost } from '../../content/types'
import PixelWindow from '../PixelWindow'
import { LISTING_LABEL, LISTINGS, postLink, type Listing } from './display'

/** Every post in the cellar, newest first, optionally just tasting notes or just guides. */
export default function CellarIndex({ sorted, listing, setListing }: { sorted: WinePost[]; listing: Listing; setListing: (listing: Listing) => void }) {
  const guides = sorted.some((post) => post.kind === 'guide')
  const bottles = sorted.some((post) => post.kind === 'tasting' && post.wine)
  return (
  <PixelWindow title="index.txt" tone="cream" className="archive">
    <h2 className="archive-title">Everything in the cellar</h2>
    {guides && bottles && (
      <div className="filter-chips archive-toggle" role="group" aria-label="Show">
        {LISTINGS.map((choice) => (
          <button key={choice} type="button" className="filter-chip" aria-pressed={listing === choice} onClick={() => setListing(choice)}>
            {LISTING_LABEL[choice]}
          </button>
        ))}
      </div>
    )}
    <ol className="archive-list">
      {sorted.filter((post) => listing === 'all' || post.kind === listing).map((post) => (
        <li key={post.slug}>
          <time dateTime={post.date}>{post.date}</time>
          <a href={postLink(post)}>{post.title}</a>
          <span className="archive-meta">{post.kind === 'guide' ? 'guide' : post.wine?.style ?? 'tasting note'}</span>
        </li>
      ))}
    </ol>
  </PixelWindow>
  )
}
