// Run with `npm test`. The wine rack's filters: every tasting-note icon has a family, regions land in the right
// world, and filters combine the way the rack expects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FLAVOR_ART } from '../src/components/flavorIcons.ts'
import { FAMILIES, FAMILY_OF, NO_FILTERS, bodyGroup, countryOf, familiesOf, filtersFromSearch, matches, searchFromFilters, worldOf } from '../src/content/wineFilters.ts'

test('every tasting-note icon belongs to a family', () => {
  for (const icon of Object.keys(FLAVOR_ART)) assert.ok(FAMILIES.includes(FAMILY_OF[icon]), icon)
})

test('tasting notes sort into families', () => {
  const families = (flavors) => [...familiesOf({ flavors })].sort()
  assert.deepEqual(families(['lemon', 'butter', 'oak', 'vanilla']), ['fresh', 'rich'])
  assert.deepEqual(families(['vinegar', 'plum', 'toasted rice', 'guava']), ['earthy', 'red', 'rich', 'stone'])
  assert.deepEqual(families(['floral', 'melon', 'blood orange']), ['floral', 'fresh', 'stone'])
  assert.deepEqual(families(['something new']), [])
})

test('regions land in the Old or New World, even without a country', () => {
  for (const [region, world] of [
    ['Barolo, Piedmont, Italy', 'old'], ['Dalmatia, Croatia', 'old'], ['Kakheti', 'old'], ['Mosel, Germany', 'old'],
    ['Kakheti, Georgia', 'old'], ['Finger Lakes, New York', 'new'], ['Santa Barbara County, California', 'new'],
    ['Điện Biên, Vietnam', 'new'], ['Fengjiashan, Qinhuangdao, Hebei, China', 'new'], ['Somewhere', undefined], [undefined, undefined],
  ]) assert.equal(worldOf(region), world, region)
})

test('body folds into light, medium and full', () => {
  assert.deepEqual(['light', 'medium-light', 'medium', 'medium-full', 'full', undefined].map(bodyGroup), ['light', 'light', 'medium', 'full', 'full', undefined])
})

test('filters narrow across kinds and widen within one', () => {
  const chardonnay = { flavors: ['lemon', 'butter'], body: 'medium', region: 'California', price: '$$' }
  const barolo = { flavors: ['blackberry', 'peppercorn'], body: 'medium', region: 'Piedmont, Italy' }
  const f = (extra) => ({ ...NO_FILTERS, ...extra })
  assert.ok(matches(chardonnay, NO_FILTERS) && matches(barolo, NO_FILTERS))
  assert.ok(matches(chardonnay, f({ families: ['rich', 'floral'] })))
  assert.ok(!matches(chardonnay, f({ families: ['rich'], worlds: ['old'] })))
  assert.ok(matches(barolo, f({ bodies: ['medium'], worlds: ['old'] })))
  assert.ok(!matches(barolo, f({ prices: ['$$'] })), 'a bottle with no price never matches a price filter')
})

test('the last word of a tasting note decides its icon, so "dried fig" is a fig', async () => {
  const { flavorIcon } = await import('../src/components/flavorIcons.ts')
  for (const [flavor, icon] of [
    ['dried fig', 'fig'], ['dried plum', 'plum'], ['green plum', 'plum'], ['dried lime', 'lime'], ['dried herb', 'hay'],
    ['orange blossom', 'flower'], ['bell pepper', 'bell pepper'], ['green apple', 'apple'], ['strawberry jam', 'jam'], ['dried fruit', 'raisin'],
  ]) assert.equal(flavorIcon(flavor), icon, flavor)
})

test('US places that share a name with Europe stay New World; more Old World places are known', () => {
  for (const [region, world] of [
    ['Dahlonega, Georgia', 'new'], ['New England', 'new'], ['Lebanon, Ohio', 'new'], ['Columbia Valley, Washington', 'new'],
    ['Tokaji, Hungary', 'old'], ['Tokaji', 'old'], ['Bekaa Valley', 'old'], ['Cappadocia, Turkey', 'old'], ['England', 'old'],
  ]) assert.equal(worldOf(region), world, region)
})

test('countries come from the region, even when it only names a place', () => {
  for (const [region, country] of [
    ['Mosel, Germany', 'Germany'], ['Kakheti', 'Georgia'], ['Kakheti, Georgia', 'Georgia'], ['Dahlonega, Georgia', 'United States'],
    ['Santa Barbara County, California', 'United States'], ['Fengjiashan, Qinhuangdao, Hebei, China', 'China'],
    ['Điện Biên, Vietnam', 'Vietnam'], ['Marlborough', 'New Zealand'], ['Barolo, Piedmont', 'Italy'], ['Somewhere', undefined], [undefined, undefined],
    ['Santa Fe, New Mexico', 'United States'], ['New England', 'United States'], ['Lebanon, Ohio', 'United States'], ['Bekaa Valley, Lebanon', 'Lebanon'],
  ]) assert.equal(countryOf(region), country, region)
})

test('shelves, style, grape and country filters', () => {
  const riesling = { grape: 'Riesling', style: 'white', region: 'Mosel, Germany', price: '$', rating: 4, buyAgain: 'yes' }
  const chardonnay = { grape: 'Chardonnay', style: 'white', region: 'Santa Barbara County, California', price: '$$', rating: 3.5, buyAgain: 'maybe' }
  const f = (extra) => ({ ...NO_FILTERS, ...extra })
  assert.ok(matches(riesling, f({ shelves: ['again', 'cheap', 'top'] })), 'shelves narrow: all three')
  assert.ok(!matches(chardonnay, f({ shelves: ['again'] })))
  assert.ok(!matches(chardonnay, f({ shelves: ['cheap'] })), '$$ is $20 to $30, so not under $20')
  assert.ok(!matches(chardonnay, f({ shelves: ['top'] })), '3.5 hearts is not top rated')
  assert.ok(matches(chardonnay, f({ styles: ['red', 'white'] })))
  assert.ok(!matches({ grape: 'X' }, f({ styles: ['white'] })), 'a bottle with no style never matches a style filter')
  assert.ok(matches(riesling, f({ grapes: ['riesling'] })) && !matches(chardonnay, f({ grapes: ['riesling'] })))
  assert.ok(matches(chardonnay, f({ countries: ['United States'] })) && !matches(riesling, f({ countries: ['United States'] })))
})

test('filters round-trip through the address; unknown names and values are ignored', () => {
  const filters = { ...NO_FILTERS, shelves: ['again'], styles: ['rosé', 'white'], grapes: ['riesling'], countries: ['United States'], prices: ['$$'] }
  const search = searchFromFilters(filters)
  assert.deepEqual(filtersFromSearch(search), filters)
  assert.equal(searchFromFilters(NO_FILTERS), '')
  assert.deepEqual(filtersFromSearch('?style=purple,white&price=$$$$$&shelf=nope&flavor=floral&utm_source=x'), { ...NO_FILTERS, styles: ['white'], families: ['floral'] })
  assert.deepEqual(filtersFromSearch('?style=white&price=$$'), { ...NO_FILTERS, styles: ['white'], prices: ['$$'] }, 'the address form from the issue works')
})

test('grape and country names with commas survive the address', () => {
  const filters = { ...NO_FILTERS, grapes: ['grenache, syrah', 'gamay'], countries: ['United States'], styles: ['red', 'white'] }
  const search = searchFromFilters(filters)
  assert.deepEqual(filtersFromSearch(search), filters)
  assert.match(search, /style=red%2Cwhite/)
})
