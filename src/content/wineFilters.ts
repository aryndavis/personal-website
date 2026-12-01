// The wine rack's filters: tasting-note families, body, Old World vs. New World, and price.
// Each bottle is sorted into these from what's already on its card, so a new note needs nothing extra.
import { flavorIcon, normalize, type FlavorIcon } from '../components/flavorIcons.ts'
import { PRICES, type Body, type WineDetails, type WinePrice } from './types.ts'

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

export type Filters = { families: Family[]; bodies: BodyGroup[]; worlds: World[]; prices: WinePrice[] }
export const NO_FILTERS: Filters = { families: [], bodies: [], worlds: [], prices: [] }

/**
 * Whether a bottle shows. Each kind of filter narrows the rack (floral AND light), while choices within one
 * kind widen it (floral OR earthy). A kind with nothing chosen lets everything through.
 */
export function matches(wine: WineDetails, filters: Filters): boolean {
  const families = familiesOf(wine)
  return (
    (!filters.families.length || filters.families.some((family) => families.has(family))) &&
    (!filters.bodies.length || filters.bodies.includes(bodyGroup(wine.body)!)) &&
    (!filters.worlds.length || filters.worlds.includes(worldOf(wine.region)!)) &&
    (!filters.prices.length || (wine.price !== undefined && filters.prices.includes(wine.price)))
  )
}
