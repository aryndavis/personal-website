// The wine rack's filters: shelves (buy again, under $20, top rated), style, tasting-note families, body, grape,
// Old World vs. New World, country, and price. Filters can live in the address (?style=white&price=$$).
// Each bottle is sorted into these from what's already on its card, so a new note needs nothing extra.
import { flavorIcon, normalize, type FlavorIcon } from '../components/flavorIcons.ts'
import { PRICES, type Body, type WineDetails, type WinePrice, type WineStyle } from './types.ts'

export const FAMILIES = ['fresh', 'floral', 'stone', 'red', 'rich', 'earthy'] as const
export type Family = (typeof FAMILIES)[number]

export const FAMILY_LABEL: Record<Family, string> = {
  fresh: 'Fresh & citrusy',
  floral: 'Floral',
  stone: 'Stone & tropical fruit',
  red: 'Red & dark fruit',
  rich: 'Rich & toasty',
  earthy: 'Earthy & savory',
}

/** Every tasting-note icon belongs to exactly one family (a test checks none is missed). */
export const FAMILY_OF: Record<FlavorIcon, Family> = {
  lemon: 'fresh', lime: 'fresh', orange: 'fresh', grapefruit: 'fresh', apple: 'fresh', pear: 'fresh',
  grass: 'fresh', mint: 'fresh', eucalyptus: 'fresh', 'bell pepper': 'fresh', asparagus: 'fresh',
  flower: 'floral', rose: 'floral', violet: 'floral', jasmine: 'floral',
  peach: 'stone', apricot: 'stone', pineapple: 'stone', guava: 'stone', melon: 'stone', banana: 'stone',
  cherry: 'red', plum: 'red', strawberry: 'red', raspberry: 'red', blackberry: 'red', blueberry: 'red',
  grapes: 'red', raisin: 'red', fig: 'red', jam: 'red', candy: 'red',
  butter: 'rich', vanilla: 'rich', honey: 'rich', caramel: 'rich', chocolate: 'rich', bread: 'rich', toast: 'rich',
  cheese: 'rich', barrel: 'rich', rice: 'rich', ube: 'rich', cinnamon: 'rich', clove: 'rich',
  earth: 'earthy', stone: 'earthy', mushroom: 'earthy', smoke: 'earthy', pine: 'earthy', hay: 'earthy', tea: 'earthy',
  pepper: 'earthy', anise: 'earthy', olive: 'earthy', 'black olive': 'earthy', artichoke: 'earthy', soy: 'earthy',
  petrol: 'earthy', pickle: 'earthy',
}

const familyCache = new WeakMap<WineDetails, Set<Family>>()

/** The families a wine's tasting notes fall into (worked out once per wine). */
export function familiesOf(wine: WineDetails): Set<Family> {
  let families = familyCache.get(wine)
  if (!families) {
    families = new Set<Family>()
    for (const flavor of wine.flavors ?? []) {
      const icon = flavorIcon(flavor)
      if (icon) families.add(FAMILY_OF[icon])
    }
    familyCache.set(wine, families)
  }
  return families
}

export const BODIES = ['light', 'medium', 'full'] as const
export type BodyGroup = (typeof BODIES)[number]
export const BODY_LABEL: Record<BodyGroup, string> = { light: 'Light', medium: 'Medium', full: 'Full' }

/** The card's five body levels, folded into three. */
export const bodyGroup = (body?: Body): BodyGroup | undefined =>
  body === 'light' || body === 'medium-light' ? 'light' : body === 'medium' ? 'medium' : body ? 'full' : undefined

export const WORLDS = ['old', 'new'] as const
export type World = (typeof WORLDS)[number]
export const WORLD_LABEL: Record<World, string> = { old: 'Old World', new: 'New World' }

// Countries, and regions that are often written without their country ("Kakheti", "Barolo").
// Old World: Europe and the Caucasus, where winemaking began. New World: everywhere else, including Asia.
const OLD = [
  'france', 'italy', 'spain', 'portugal', 'germany', 'austria', 'greece', 'hungary', 'croatia', 'slovenia', 'georgia',
  'switzerland', 'romania', 'bulgaria', 'moldova', 'armenia', 'cyprus', 'lebanon', 'israel', 'england',
  'bordeaux', 'burgundy', 'bourgogne', 'champagne', 'loire', 'rhone', 'alsace', 'jura', 'beaujolais', 'provence', 'languedoc', 'chablis',
  'piedmont', 'piemonte', 'barolo', 'barbaresco', 'tuscany', 'toscana', 'chianti', 'veneto', 'sicily', 'etna',
  'rioja', 'ribera del duero', 'priorat', 'rias baixas', 'jerez', 'douro', 'vinho verde', 'mosel', 'rheingau', 'pfalz',
  'wachau', 'tokaj', 'tokaji', 'santorini', 'kakheti', 'dalmatia', 'turkey', 'bekaa', 'luxembourg', 'macedonia',
]
const NEW = [
  'usa', 'united states', 'california', 'oregon', 'washington', 'new york', 'finger lakes', 'virginia', 'texas', 'napa', 'sonoma',
  'paso robles', 'santa barbara', 'willamette', 'canada', 'ontario', 'british columbia', 'mexico', 'chile', 'argentina', 'mendoza',
  'uruguay', 'brazil', 'australia', 'barossa', 'new zealand', 'marlborough', 'south africa', 'stellenbosch',
  'china', 'ningxia', 'hebei', 'japan', 'korea', 'vietnam', 'india', 'thailand',
  // US states and regions, so a town in Georgia, Ohio (Lebanon) or New England isn't read as Europe.
  'new england', 'columbia valley', 'long island', 'hudson valley', 'michigan', 'ohio', 'pennsylvania', 'new jersey',
  'north carolina', 'colorado', 'arizona', 'new mexico', 'idaho', 'missouri', 'vermont', 'massachusetts', 'maryland',
  'alabama', 'tennessee', 'kentucky', 'illinois', 'indiana', 'wisconsin', 'minnesota', 'iowa', 'florida', 'south carolina',
  'dahlonega', 'atlanta', 'north georgia', 'georgia usa',
]
/**
 * Old or New World, from the region. The place named last wins ("Kakheti, Georgia" is the country), and between
 * places that end together, the longer one ("New England" over "England"). Unknown places give undefined.
 */
export function worldOf(region?: string): World | undefined {
  if (!region) return undefined
  const text = ` ${normalize(region)} `
  let best: { world: World; end: number; length: number } | undefined
  // "Georgia" is both a country (Old World) and a US state, so any other place named beside it decides first.
  const places = [['old', OLD], ['new', NEW]] as const
  for (const [world, list] of places) {
    for (const place of list) {
      if (place === 'georgia') continue
      const at = text.lastIndexOf(` ${place} `)
      if (at < 0) continue
      const end = at + place.length
      if (!best || end > best.end || (end === best.end && place.length > best.length)) best = { world, end, length: place.length }
    }
  }
  if (!best && text.includes(' georgia ')) return 'old'
  return best?.world
}

export { PRICES }

export const STYLES: WineStyle[] = ['red', 'white', 'rosé', 'orange', 'sparkling', 'dessert']

// Shelves: quick picks. Unlike the other kinds, choosing two narrows (buy again AND top rated).
export const SHELVES = ['again', 'cheap', 'top'] as const
export type Shelf = (typeof SHELVES)[number]
export const SHELF_LABEL: Record<Shelf, string> = { again: '♥ Would buy again', cheap: 'Under $20', top: 'Top rated' }
const onShelf: Record<Shelf, (wine: WineDetails) => boolean> = {
  again: (wine) => wine.buyAgain === 'yes',
  cheap: (wine) => wine.price === '$',
  top: (wine) => (wine.rating ?? 0) >= 4,
}

// Country names, and places often written without their country. Checked from the last part of the region back,
// so "Mosel, Germany" is Germany and "Santa Barbara County, California" is the United States.
const COUNTRIES: Record<string, string> = {
  france: 'France', italy: 'Italy', spain: 'Spain', portugal: 'Portugal', germany: 'Germany', austria: 'Austria',
  greece: 'Greece', hungary: 'Hungary', croatia: 'Croatia', slovenia: 'Slovenia', switzerland: 'Switzerland',
  romania: 'Romania', bulgaria: 'Bulgaria', moldova: 'Moldova', armenia: 'Armenia', cyprus: 'Cyprus', lebanon: 'Lebanon',
  israel: 'Israel', england: 'England', turkey: 'Turkey', luxembourg: 'Luxembourg', macedonia: 'North Macedonia',
  usa: 'United States', 'united states': 'United States', canada: 'Canada', mexico: 'Mexico', chile: 'Chile',
  argentina: 'Argentina', uruguay: 'Uruguay', brazil: 'Brazil', australia: 'Australia', 'new zealand': 'New Zealand',
  'south africa': 'South Africa', china: 'China', japan: 'Japan', korea: 'South Korea', 'south korea': 'South Korea',
  vietnam: 'Vietnam', india: 'India', thailand: 'Thailand',
}
const PLACES: Record<string, string> = {
  ...Object.fromEntries(['bordeaux', 'burgundy', 'bourgogne', 'champagne', 'loire', 'rhone', 'alsace', 'jura', 'beaujolais', 'provence', 'languedoc', 'chablis'].map((p) => [p, 'France'])),
  ...Object.fromEntries(['piedmont', 'piemonte', 'barolo', 'barbaresco', 'tuscany', 'toscana', 'chianti', 'veneto', 'sicily', 'etna'].map((p) => [p, 'Italy'])),
  ...Object.fromEntries(['rioja', 'ribera del duero', 'priorat', 'rias baixas', 'jerez'].map((p) => [p, 'Spain'])),
  ...Object.fromEntries(['douro', 'vinho verde'].map((p) => [p, 'Portugal'])),
  ...Object.fromEntries(['mosel', 'rheingau', 'pfalz'].map((p) => [p, 'Germany'])),
  wachau: 'Austria', tokaj: 'Hungary', tokaji: 'Hungary', santorini: 'Greece', kakheti: 'Georgia', dalmatia: 'Croatia', bekaa: 'Lebanon',
  ...Object.fromEntries([
    'california', 'oregon', 'washington', 'new york', 'finger lakes', 'virginia', 'texas', 'napa', 'sonoma', 'paso robles',
    'santa barbara', 'willamette', 'new england', 'columbia valley', 'long island', 'hudson valley', 'michigan', 'ohio',
    'pennsylvania', 'new jersey', 'north carolina', 'colorado', 'arizona', 'new mexico', 'idaho', 'missouri', 'vermont',
    'massachusetts', 'maryland', 'florida', 'south carolina',
  ].map((p) => [p, 'United States'])),
  ontario: 'Canada', 'british columbia': 'Canada', mendoza: 'Argentina', barossa: 'Australia', marlborough: 'New Zealand',
  stellenbosch: 'South Africa', ningxia: 'China', hebei: 'China',
}

const KNOWN: Record<string, string> = { ...COUNTRIES, ...PLACES }
const PLACE_NAMES = Object.keys(KNOWN).sort((a, b) => b.length - a.length)

/** The country a region names, or undefined if it isn't one we know. "Georgia" follows worldOf (country or US state). */
export function countryOf(region?: string): string | undefined {
  if (!region) return undefined
  const parts = region.split(',').map((part) => ` ${normalize(part)} `).reverse()
  for (const part of parts) {
    if (part === ' georgia ') return worldOf(region) === 'new' ? 'United States' : 'Georgia'
    // Longest name first, across countries and places, so "New Mexico" isn't Mexico and "New England" isn't England.
    const hit = PLACE_NAMES.find((place) => part.includes(` ${place} `))
    if (hit) return KNOWN[hit]
  }
  return undefined
}

/** A grape as a filter value: case and spacing don't matter. */
export const grapeKey = (grape: string) => grape.trim().toLowerCase()

export type Filters = {
  shelves: Shelf[]
  styles: WineStyle[]
  families: Family[]
  bodies: BodyGroup[]
  grapes: string[]
  worlds: World[]
  countries: string[]
  prices: WinePrice[]
}
export const NO_FILTERS: Filters = { shelves: [], styles: [], families: [], bodies: [], grapes: [], worlds: [], countries: [], prices: [] }

// The address names for each kind (?style=white&price=$$), and the values each accepts.
const PARAM: Record<keyof Filters, string> = {
  shelves: 'shelf', styles: 'style', families: 'flavor', bodies: 'body', grapes: 'grape', worlds: 'world', countries: 'country', prices: 'price',
}

/** Filters from an address's query string. Unknown names and values are ignored. */
export function filtersFromSearch(search: string): Filters {
  const params = new URLSearchParams(search)
  // Fixed choices can share one parameter (?style=red,white). Grapes and countries repeat it instead
  // (?grape=Grenache, Syrah&grape=Gamay), since a name can have a comma in it.
  const read = <T extends string>(kind: keyof Filters, allowed?: readonly T[]) =>
    params
      .getAll(PARAM[kind])
      .flatMap((value) => (allowed ? value.split(',') : [value]))
      .map((value) => value.trim())
      .filter((value): value is T => Boolean(value) && (!allowed || allowed.includes(value as T)))
  return {
    shelves: read('shelves', SHELVES),
    styles: read('styles', STYLES),
    families: read('families', FAMILIES),
    bodies: read('bodies', BODIES),
    grapes: [...new Set(read('grapes').map(grapeKey))].slice(0, 20),
    worlds: read('worlds', WORLDS),
    countries: [...new Set(read('countries').map((value) => value.slice(0, 60)))].slice(0, 20),
    prices: read('prices', PRICES),
  }
}

/** The query string for some filters ('' when none are chosen), e.g. "?style=white&price=%24%24". */
export function searchFromFilters(filters: Filters): string {
  const params = new URLSearchParams()
  for (const kind of Object.keys(PARAM) as (keyof Filters)[]) {
    if (!filters[kind].length) continue
    if (kind === 'grapes' || kind === 'countries') for (const value of filters[kind]) params.append(PARAM[kind], value)
    else params.set(PARAM[kind], filters[kind].join(','))
  }
  const query = params.toString()
  return query ? `?${query}` : ''
}

/**
 * Whether a bottle shows. Each kind of filter narrows the rack (floral AND light), while choices within one
 * kind widen it (floral OR earthy). Shelves are the exception: each one narrows. A kind with nothing chosen lets
 * everything through.
 */
export function matches(wine: WineDetails, filters: Filters): boolean {
  const families = familiesOf(wine)
  return (
    filters.shelves.every((shelf) => onShelf[shelf](wine)) &&
    (!filters.styles.length || (wine.style !== undefined && filters.styles.includes(wine.style))) &&
    (!filters.grapes.length || filters.grapes.includes(grapeKey(wine.grape))) &&
    (!filters.countries.length || filters.countries.includes(countryOf(wine.region)!)) &&
    (!filters.families.length || filters.families.some((family) => families.has(family))) &&
    (!filters.bodies.length || filters.bodies.includes(bodyGroup(wine.body)!)) &&
    (!filters.worlds.length || filters.worlds.includes(worldOf(wine.region)!)) &&
    (!filters.prices.length || (wine.price !== undefined && filters.prices.includes(wine.price)))
  )
}
