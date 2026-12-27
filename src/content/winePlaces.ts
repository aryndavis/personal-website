// Where each bottle is from, as a point on the globe under the cellar. A region is read from its most specific part
// back ("Mosel, Germany" is the Mosel, not the middle of Germany), and a place must agree with the region's country,
// so "Victoria, Australia" isn't Victoria in Canada. A region we don't know falls back to its country's middle.
import { normalize } from '../components/flavorIcons.ts'
import type { WinePost } from './types.ts'
import { countryOf } from './wineFilters.ts'

type Spot = { lat: number; lon: number; country: string }
const at = (lat: number, lon: number, country: string): Spot => ({ lat, lon, country })

// Wine regions and towns. Names are matched without accents or case.
const PLACES: Record<string, Spot> = {
  // France
  bordeaux: at(44.84, -0.58, 'France'), burgundy: at(47.05, 4.84, 'France'), bourgogne: at(47.05, 4.84, 'France'),
  champagne: at(49.05, 4.03, 'France'), loire: at(47.38, 0.69, 'France'), rhone: at(44.93, 4.89, 'France'),
  alsace: at(48.08, 7.36, 'France'), jura: at(46.67, 5.55, 'France'), beaujolais: at(46.1, 4.63, 'France'),
  provence: at(43.53, 6.0, 'France'), languedoc: at(43.6, 3.5, 'France'), chablis: at(47.81, 3.8, 'France'),
  // Italy
  piedmont: at(45.0, 8.0, 'Italy'), piemonte: at(45.0, 8.0, 'Italy'), barolo: at(44.61, 7.94, 'Italy'),
  barbaresco: at(44.73, 8.08, 'Italy'), masserano: at(45.6, 8.22, 'Italy'), tuscany: at(43.46, 11.14, 'Italy'),
  toscana: at(43.46, 11.14, 'Italy'), chianti: at(43.47, 11.25, 'Italy'), veneto: at(45.44, 11.0, 'Italy'),
  sicily: at(37.5, 14.0, 'Italy'), etna: at(37.75, 15.0, 'Italy'),
  // Spain and Portugal
  rioja: at(42.47, -2.45, 'Spain'), 'ribera del duero': at(41.63, -3.69, 'Spain'), priorat: at(41.2, 0.8, 'Spain'),
  'rias baixas': at(42.43, -8.65, 'Spain'), jerez: at(36.69, -6.13, 'Spain'),
  douro: at(41.16, -7.79, 'Portugal'), 'vinho verde': at(41.7, -8.4, 'Portugal'),
  // Central Europe and beyond
  mosel: at(49.92, 7.05, 'Germany'), rheingau: at(50.0, 8.0, 'Germany'), pfalz: at(49.35, 8.15, 'Germany'),
  wachau: at(48.36, 15.43, 'Austria'), valais: at(46.23, 7.36, 'Switzerland'), tokaj: at(48.12, 21.41, 'Hungary'),
  tokaji: at(48.12, 21.41, 'Hungary'), santorini: at(36.39, 25.46, 'Greece'), dalmatia: at(43.51, 16.44, 'Croatia'),
  kakheti: at(41.92, 45.83, 'Georgia'), bekaa: at(33.85, 35.9, 'Lebanon'),
  // The United States and Canada
  california: at(36.78, -119.42, 'United States'), napa: at(38.5, -122.27, 'United States'),
  sonoma: at(38.29, -122.46, 'United States'), 'paso robles': at(35.63, -120.69, 'United States'),
  'santa barbara': at(34.68, -120.04, 'United States'), oregon: at(44.0, -120.5, 'United States'),
  willamette: at(45.1, -123.1, 'United States'), washington: at(47.4, -120.5, 'United States'),
  'columbia valley': at(46.3, -119.3, 'United States'), 'new york': at(42.9, -75.5, 'United States'),
  'finger lakes': at(42.6, -76.9, 'United States'), 'long island': at(40.95, -72.6, 'United States'),
  'hudson valley': at(41.7, -73.9, 'United States'), virginia: at(37.5, -78.7, 'United States'),
  texas: at(31.0, -99.0, 'United States'), michigan: at(44.3, -85.6, 'United States'),
  ontario: at(43.2, -79.2, 'Canada'), 'british columbia': at(49.9, -119.5, 'Canada'),
  // The Southern Hemisphere
  mendoza: at(-32.89, -68.83, 'Argentina'), barossa: at(-34.53, 138.95, 'Australia'),
  victoria: at(-37.0, 144.5, 'Australia'), marlborough: at(-41.52, 173.87, 'New Zealand'),
  stellenbosch: at(-33.93, 18.86, 'South Africa'),
  // Asia
  ningxia: at(38.47, 106.27, 'China'), hebei: at(38.04, 114.51, 'China'), qinhuangdao: at(39.94, 119.6, 'China'),
  'dien bien': at(21.39, 103.02, 'Vietnam'),
}

// The middle of each country, for regions we don't know.
const COUNTRY_MIDDLES: Record<string, [number, number]> = {
  France: [46.6, 2.4], Italy: [42.8, 12.6], Spain: [40.2, -3.6], Portugal: [39.6, -8.0], Germany: [51.1, 10.4],
  Austria: [47.6, 14.1], Greece: [39.1, 22.0], Hungary: [47.2, 19.4], Croatia: [45.1, 15.2], Slovenia: [46.1, 14.8],
  Switzerland: [46.8, 8.2], Romania: [45.9, 24.9], Bulgaria: [42.7, 25.5], Moldova: [47.2, 28.5], Armenia: [40.1, 45.0],
  Georgia: [42.3, 43.4], Cyprus: [35.0, 33.2], Lebanon: [33.9, 35.9], Israel: [31.4, 35.0], England: [52.4, -1.5],
  Turkey: [39.0, 35.2], Luxembourg: [49.8, 6.1], 'North Macedonia': [41.6, 21.7], 'United States': [39.8, -98.6],
  Canada: [56.1, -106.3], Mexico: [23.6, -102.6], Chile: [-35.7, -71.5], Argentina: [-38.4, -63.6],
  Uruguay: [-32.5, -55.8], Brazil: [-14.2, -51.9], Australia: [-25.3, 133.8], 'New Zealand': [-41.3, 174.0],
  'South Africa': [-30.6, 22.9], China: [35.9, 104.2], Japan: [36.2, 138.3], 'South Korea': [35.9, 127.8],
  Vietnam: [14.1, 108.3], India: [20.6, 79.0], Thailand: [15.9, 100.99],
}

const PLACE_NAMES = Object.keys(PLACES).sort((a, b) => b.length - a.length)

export type Place = {
  /** The part of the region that was found, as written ("Mosel"), or the country when only that was. */
  name: string
  country: string
  lat: number
  lon: number
}

/** Where a region is, or undefined if neither it nor its country is one we know. */
export function placeOf(region?: string): Place | undefined {
  const country = countryOf(region)
  if (!region || !country) return undefined
  for (const part of region.split(',')) {
    const text = ` ${normalize(part)} `
    const hit = PLACE_NAMES.find((name) => text.includes(` ${name} `) && PLACES[name].country === country)
    if (hit) return { name: part.trim(), country, lat: PLACES[hit].lat, lon: PLACES[hit].lon }
  }
  const middle = COUNTRY_MIDDLES[country]
  return middle && { name: country, country, lat: middle[0], lon: middle[1] }
}

export type Pin = Place & { posts: WinePost[] }

/** One pin per place, with the tasting notes from there (in the order given), sorted by country and then place. */
export function pinsFor(posts: WinePost[]): Pin[] {
  const pins = new Map<string, Pin>()
  for (const post of posts) {
    const place = post.wine && placeOf(post.wine.region)
    if (!place) continue
    const key = `${place.lat},${place.lon}`
    const pin = pins.get(key)
    if (pin) pin.posts.push(post)
    else pins.set(key, { ...place, posts: [post] })
  }
  return [...pins.values()].sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name))
}
