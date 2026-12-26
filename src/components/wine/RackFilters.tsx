import { useId, useRef, useState } from 'react'
import type { WinePost } from '../../content/types'
import {
  BODIES, BODY_LABEL, bodyGroup, countryOf, FAMILIES, FAMILY_LABEL, familiesOf, grapeKey, matches, NO_FILTERS, PRICES, SHELF_LABEL, SHELVES, STYLES,
  WORLD_LABEL, WORLDS, worldOf, type Filters,
} from '../../content/wineFilters'
import { STYLE_LABEL } from './display'
import FilterGroup from './FilterGroup'

/** The filters behind "More filters": the ones a first look at the rack doesn't need. */
const MORE: readonly (keyof Filters)[] = ['families', 'bodies', 'grapes', 'worlds', 'countries']

/**
 * Filters for the rack. Shelves, style and price are always out; tasting-note families, body, grape, Old vs. New
 * World and country sit behind "More filters", which says how many of them are on. Bottles that don't match fade
 * out in place, so the rack keeps its shape.
 */
export default function RackFilters({ bottles, filters, active, setFilters }: { bottles: WinePost[]; filters: Filters; active: boolean; setFilters: (filters: Filters) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const moreId = useId()
  const moreOn = MORE.reduce((count, kind) => count + filters[kind].length, 0)
  // A link with one of the extra filters already on opens with them showing, so the choice is visible.
  const [showMore, setShowMore] = useState(moreOn > 0)
  const wines = bottles.map((post) => post.wine!)
  // Each grape once, named the way its first bottle spells it.
  const grapeNames: Record<string, string> = {}
  for (const wine of wines) grapeNames[grapeKey(wine.grape)] ??= wine.grape
  const present = {
    shelves: SHELVES.filter((shelf) => wines.some((wine) => matches(wine, { ...NO_FILTERS, shelves: [shelf] }))),
    styles: STYLES.filter((style) => wines.some((wine) => wine.style === style)),
    grapes: Object.keys(grapeNames).sort((a, b) => grapeNames[a].localeCompare(grapeNames[b])),
    countries: [...new Set(wines.map((wine) => countryOf(wine.region)).filter((country): country is string => Boolean(country)))].sort(),
    families: FAMILIES.filter((family) => wines.some((wine) => familiesOf(wine).has(family))),
    bodies: BODIES.filter((body) => wines.some((wine) => bodyGroup(wine.body) === body)),
    worlds: WORLDS.filter((world) => wines.some((wine) => worldOf(wine.region) === world)),
    prices: PRICES.filter((price) => wines.some((wine) => wine.price === price)),
  }
  const hasMore = MORE.some((kind) => present[kind].length > 0)
  const toggle =
    <K extends keyof Filters>(kind: K) =>
    (option: Filters[K][number]) => {
      const list = filters[kind] as string[]
      setFilters({ ...filters, [kind]: list.includes(option) ? list.filter((item) => item !== option) : [...list, option] })
    }
  // Clearing removes the Clear button itself, so focus moves to the first filter instead of dropping to the page.
  const clear = () => {
    setFilters(NO_FILTERS)
    box.current?.querySelector<HTMLButtonElement>('.filter-chip')?.focus()
  }
  return (
    <div className="rack-filters" ref={box}>
      <FilterGroup label="Shelves" options={present.shelves} labels={SHELF_LABEL} chosen={filters.shelves} onToggle={toggle('shelves')} />
      <FilterGroup label="Style" options={present.styles} labels={STYLE_LABEL} chosen={filters.styles} onToggle={toggle('styles')} />
      <FilterGroup label="Price" options={present.prices} chosen={filters.prices} onToggle={toggle('prices')} />
      {hasMore && (
        <>
          <button type="button" className="filter-more" aria-expanded={showMore} aria-controls={moreId} onClick={() => setShowMore(!showMore)}>
            <span aria-hidden="true">{showMore ? '▾' : '▸'}</span> {showMore ? 'Fewer filters' : 'More filters'}
            {moreOn > 0 && <span className="filter-more-count"> · {moreOn} on</span>}
          </button>
          <div className="filter-more-rows" id={moreId} hidden={!showMore}>
            <FilterGroup label="Flavors" options={present.families} labels={FAMILY_LABEL} chosen={filters.families} onToggle={toggle('families')} />
            <FilterGroup label="Body" options={present.bodies} labels={BODY_LABEL} chosen={filters.bodies} onToggle={toggle('bodies')} />
            <FilterGroup label="Grape" options={present.grapes} labels={grapeNames} chosen={filters.grapes} onToggle={toggle('grapes')} />
            <FilterGroup label="Region" options={present.worlds} labels={WORLD_LABEL} chosen={filters.worlds} onToggle={toggle('worlds')} />
            <FilterGroup label="Country" options={present.countries} chosen={filters.countries} onToggle={toggle('countries')} />
          </div>
        </>
      )}
      {active && (
        <button type="button" className="filter-clear" onClick={clear}>
          Clear filters
        </button>
      )}
    </div>
  )
}
