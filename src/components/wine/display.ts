// Labels, class names and links shared by the wine page's pieces.
import type { BuyAgain, WinePost, WinePrice, WineStyle } from '../../content/types'
import { STYLES } from '../../content/wineFilters'
import { href } from '../../router'
import { sections } from '../../site'

export const section = sections.wine

export const STYLE_LABEL = Object.fromEntries(STYLES.map((style) => [style, style[0].toUpperCase() + style.slice(1)])) as Record<WineStyle, string>

export const postLink = (post: WinePost) => href(`${section.path}/${post.slug}`)

// CSS class names can't rely on accents.
export const styleClass = (style?: WineStyle) => `bottle-${style === 'rosé' ? 'rose' : (style ?? 'unknown')}`

export const priceLabel: Record<WinePrice, string> = { $: 'under $20', $$: '$20–30', $$$: '$30–50', $$$$: '$50+' }
export const buyAgainLabel: Record<BuyAgain, string> = { yes: 'Yes, I’d buy it again', maybe: 'Maybe', no: 'No, once was enough' }

// The cellar list: everything, or just tasting notes or guides (?show=tasting, ?show=guide).
export const LISTINGS = ['all', 'tasting', 'guide'] as const
export type Listing = (typeof LISTINGS)[number]
export const LISTING_LABEL: Record<Listing, string> = { all: 'Everything', tasting: 'Tasting notes', guide: 'Guides' }
export const listingFromSearch = (search: string): Listing => {
  const show = new URLSearchParams(search).get('show')
  return LISTINGS.find((choice) => choice === show) ?? 'all'
}
