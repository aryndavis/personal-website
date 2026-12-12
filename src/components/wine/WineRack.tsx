import { useState } from 'react'
import type { WinePost } from '../../content/types'
import { BODY_LABEL, FAMILY_LABEL, grapeKey, matches, SHELF_LABEL, STYLES, WORLD_LABEL, type Filters } from '../../content/wineFilters'
import PixelWindow from '../PixelWindow'
import Bottle from './Bottle'
import { STYLE_LABEL, styleClass } from './display'
import RackFilters from './RackFilters'

/** The wine rack: every tasting note as a bottle, with filters that fade out the bottles that don't match. */
export default function WineRack({ bottles, filters, setFilters }: { bottles: WinePost[]; filters: Filters; setFilters: (filters: Filters) => void }) {
  const stylesShown = STYLES.filter((style) => bottles.some((post) => post.wine?.style === style))
  const filtering = Object.values(filters).some((list) => list.length)
  const [touched, setTouched] = useState(false)
  const shown = new Set(bottles.filter((post) => matches(post.wine!, filters)).map((post) => post.slug))
  const grapeName = (key: string) => bottles.find((post) => grapeKey(post.wine!.grape) === key)?.wine!.grape ?? key
  const chosen = [
    ...filters.shelves.map((shelf) => SHELF_LABEL[shelf].replace('♥ ', '')),
    ...filters.styles.map((style) => STYLE_LABEL[style]),
    ...filters.grapes.map(grapeName),
    ...filters.countries,
    ...filters.families.map((family) => FAMILY_LABEL[family]),
    ...filters.bodies.map((body) => BODY_LABEL[body]),
    ...filters.worlds.map((world) => WORLD_LABEL[world]),
    ...filters.prices,
  ].join(', ')
  // Names the filters, so the announcement changes even when the count doesn't.
  const status = !filtering
    ? touched
      ? `Showing all ${bottles.length} bottles.`
      : ''
    : shown.size
      ? `Showing ${shown.size} of ${bottles.length} bottles: ${chosen}.`
      : `No bottles match ${chosen}. Try fewer filters.`

  return (
  <PixelWindow title="wine_rack.dat" tone="cream" className="rack-window">
    <section aria-labelledby="rack-title">
      <h2 id="rack-title" className="shelf-label">
        Tasting notes ({bottles.length})
      </h2>
      {bottles.length > 1 && (
        <RackFilters
          bottles={bottles}
          filters={filters}
          active={filtering}
          setFilters={(next) => {
            setTouched(true)
            setFilters(next)
          }}
        />
      )}
      <p className="filter-status" aria-live="polite">
        {status}
      </p>
      {bottles.length ? (
        <ul className="wine-rack">
          {bottles.map((post) => (
            <Bottle key={post.slug} post={post} dimmed={filtering && !shown.has(post.slug)} />
          ))}
        </ul>
      ) : (
        <p className="rack-empty">The rack is empty… for now.</p>
      )}
      {stylesShown.length > 0 && (
        <ul className="rack-legend" aria-label="Bottle colors">
          {stylesShown.map((style) => (
            <li key={style} className={styleClass(style)}>
              <span className="legend-swatch" aria-hidden="true" /> {style}
            </li>
          ))}
        </ul>
      )}
      <p className="rack-disclaimer">
        <strong>A note:</strong> every bottle here is one I bought or one someone gave me just because, never so I’d write about it. Not every tasting means
        drinking a whole bottle, either: some are just a glass. And my ratings are only my opinion, so drink what you love!
      </p>
    </section>
  </PixelWindow>

  )
}
