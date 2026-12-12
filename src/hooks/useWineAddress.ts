import { useEffect, useState } from 'react'
import { filtersFromSearch, searchFromFilters, type Filters } from '../content/wineFilters'
import { listingFromSearch, type Listing } from '../components/wine/display'

/**
 * The rack's filters and the cellar list's tasting notes / guides choice, kept in the address so a filtered rack can
 * be shared, and closing a bottle or going Back keeps them. Changing them replaces the address instead of adding a
 * Back step for every click. While a bottle is open (`slug`), the address belongs to it and isn't touched.
 */
export function useWineAddress(slug: string | undefined) {
  const search = typeof window === 'undefined' ? '' : window.location.search
  const [filters, setFilters] = useState<Filters>(() => filtersFromSearch(search))
  const [listing, setListing] = useState<Listing>(() => listingFromSearch(search))
  useEffect(() => {
    if (slug !== undefined) return
    const query = searchFromFilters(filters).replace(/^\?/, '')
    const next = `?${[query, listing === 'all' ? '' : `show=${listing}`].filter(Boolean).join('&')}`.replace(/^\?$/, '')
    if (next !== window.location.search) window.history.replaceState(window.history.state, '', `${window.location.pathname}${next}${window.location.hash}`)
  }, [filters, listing, slug])
  return { filters, setFilters, listing, setListing }
}
