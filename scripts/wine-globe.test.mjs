// Run with `npm test`. The globe under the wine cellar: each region lands on the right spot, pins group and sort,
// the globe turns the short way round, and the land grid has land where land is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CENTER, drawOrder, HEART, heartAt, heartMiddle, isLand, project, RADIUS, turnToward } from '../src/components/wine/globeMath.ts'
import { LAND_BITS, LAND_COLS, LAND_ROWS } from '../src/components/wine/globeLand.ts'
import { winePosts } from '../src/content/wine.ts'
import { pinsFor, placeOf } from '../src/content/winePlaces.ts'

const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: ${actual} vs ${expected}`)

test('a region lands on its most specific known place', () => {
  assert.deepEqual(placeOf('Mosel, Germany'), { name: 'Mosel', country: 'Germany', lat: 49.92, lon: 7.05 })
  assert.deepEqual(placeOf('Barolo, Piedmont, Italy'), { name: 'Barolo', country: 'Italy', lat: 44.61, lon: 7.94 })
  // The town isn't known, so the next part (the city) is used.
  assert.deepEqual(placeOf('Fengjiashan, Qinhuangdao, Hebei, China'), { name: 'Qinhuangdao', country: 'China', lat: 39.94, lon: 119.6 })
  // Accents and case don't matter, and the name is kept as written.
  assert.deepEqual(placeOf('ĐIỆN BIÊN, Vietnam'), { name: 'ĐIỆN BIÊN', country: 'Vietnam', lat: 21.39, lon: 103.02 })
  // A region named without its country still finds both.
  assert.deepEqual(placeOf('Kakheti'), { name: 'Kakheti', country: 'Georgia', lat: 41.92, lon: 45.83 })
})

test('a place must agree with the region’s country', () => {
  assert.deepEqual(placeOf('Victoria, Australia'), { name: 'Victoria', country: 'Australia', lat: -37, lon: 144.5 })
  // Victoria in Canada isn't the Australian state: it falls back to the next part, British Columbia.
  assert.deepEqual(placeOf('Victoria, British Columbia, Canada'), { name: 'British Columbia', country: 'Canada', lat: 49.9, lon: -119.5 })
})

test('an unknown region falls back to its country, and an unknown country to nothing', () => {
  assert.deepEqual(placeOf('Somewhere Small, Portugal'), { name: 'Portugal', country: 'Portugal', lat: 39.6, lon: -8.0 })
  assert.equal(placeOf('Atlantis'), undefined)
  assert.equal(placeOf(''), undefined)
  assert.equal(placeOf(undefined), undefined)
})

test('every bottle on the rack is on the globe', () => {
  const bottles = winePosts.filter((post) => post.kind === 'tasting' && post.wine)
  const missing = bottles.filter((post) => !placeOf(post.wine.region)).map((post) => `${post.title} (${post.wine.region ?? 'no region'})`)
  assert.deepEqual(missing, [])
  assert.equal(pinsFor(bottles).reduce((sum, pin) => sum + pin.posts.length, 0), bottles.length)
})

test('bottles from the same place share a pin, and pins sort by country and then place', () => {
  const post = (slug, region) => ({ slug, kind: 'tasting', wine: { region } })
  const pins = pinsFor([
    post('a', 'Mosel, Germany'),
    post('b', 'Paso Robles, CA'),
    post('c', 'Mosel, Germany'),
    post('d', 'Barolo, Piedmont, Italy'),
    post('e', 'Atlantis'),
    { slug: 'guide', kind: 'guide' },
  ])
  assert.deepEqual(
    pins.map((pin) => [pin.country, pin.name, pin.posts.map((p) => p.slug)]),
    [
      ['Germany', 'Mosel', ['a', 'c']],
      ['Italy', 'Barolo', ['d']],
      ['United States', 'Paso Robles', ['b']],
    ],
  )
})

test('the place at the globe’s center faces you, and the far side doesn’t', () => {
  const center = project(49.92, 7.05, 7.05, 49.92)
  near(center.x, 0, 'x')
  near(center.y, 0, 'y')
  near(center.z, 1, 'z')
  assert.ok(project(-49.92, 7.05 + 180, 7.05, 49.92).z < -0.99)
  // East is to the right, and north is up.
  assert.ok(project(0, 30, 0, 0).x > 0)
  assert.ok(project(30, 0, 0, 0).y > 0)
})

test('turning to a place takes the short way round', () => {
  assert.equal(turnToward(170, -170), 190)
  assert.equal(turnToward(-170, 170), -190)
  assert.equal(turnToward(10, 40), 40)
  assert.equal(turnToward(720, 0), 720)
})

test('the land grid has land where land is, and sea where sea is', () => {
  const land = [
    ['Paris', 48.86, 2.35], ['Mosel', 49.92, 7.05], ['Kakheti', 41.92, 45.83], ['Hebei', 38.04, 114.51],
    ['central Australia', -25.3, 133.8], ['New Zealand', -41.3, 174.0], ['Kansas', 39.8, -98.6], ['Brazil', -14.2, -51.9],
    // Antarctica reaches the pole, though Natural Earth's outline of it doesn't.
    ['South Pole', -89.5, 0], ['by the South Pole', -87, 120],
  ]
  const sea = [
    ['mid-Pacific', 0, -150], ['mid-Atlantic', 30, -40], ['Indian Ocean', -30, 80], ['Tasman Sea', -38, 160],
    // The rows where Russia's far east and Fiji cross the 180° line were once read as land all the way across.
    ['North Atlantic at 70°N', 70, -10], ['Pacific at 16°S', -16, -140], ['North Pole', 89.5, 0],
  ]
  for (const [name, lat, lon] of land) assert.ok(isLand(lat, lon), `${name} should be land`)
  for (const [name, lat, lon] of sea) assert.ok(!isLand(lat, lon), `${name} should be sea`)
  // Longitude wraps: 190°E is 170°W.
  assert.equal(isLand(-16, 190), isLand(-16, -170))
})

test('no row of the land grid is far more land than the rows beside it', () => {
  const bits = Buffer.from(LAND_BITS, 'base64')
  const row = (r) => Array.from({ length: LAND_COLS }, (_, c) => (bits[(r * LAND_COLS + c) >> 3] >> ((r * LAND_COLS + c) & 7)) & 1).reduce((a, b) => a + b, 0)
  for (let r = 1; r < LAND_ROWS - 1; r++) {
    const spike = row(r) - Math.max(row(r - 1), row(r + 1))
    assert.ok(spike < 20, `row ${r} (${90 - r * 2}°) has ${spike} more land cells than its neighbors`)
  }
})

test('every vineyard belongs to a bottle on the rack, sits near that bottle’s place, and links to Google Earth there', async () => {
  const { VINEYARDS, googleEarthUrl } = await import('../src/content/vineyards.ts')
  const bottles = new Map(winePosts.filter((post) => post.kind === 'tasting' && post.wine).map((post) => [post.slug, post]))
  for (const [slug, vineyard] of Object.entries(VINEYARDS)) {
    const post = bottles.get(slug)
    assert.ok(post, `${slug} isn't a tasting note`)
    // A vineyard is close to the place the note names (within 120 km), so its link and the heart agree. Frisk's note
    // names a whole state, Victoria, so its heart is in the state's middle and the Alpine Valleys are 200 km off.
    const place = placeOf(post.wine.region)
    const km = Math.hypot(vineyard.lat - place.lat, (vineyard.lon - place.lon) * Math.cos((place.lat * Math.PI) / 180)) * 111
    const limit = slug === 'frisk-prickly-riesling-2026' ? 250 : 120
    assert.ok(km < limit, `${slug} is ${Math.round(km)} km from ${place.name}`)
    assert.equal(typeof vineyard.exact, 'boolean')
  }
  assert.equal(
    googleEarthUrl({ name: 'x', lat: 46.22917, lon: 7.34121, exact: false }),
    'https://earth.google.com/web/@46.22917,7.34121,0a,1800d,35y,0h,60t,0r',
  )
})

test('every climate belongs to a vineyard, with twelve months, and its line is in °F, inches, and miles', async () => {
  const { CLIMATE, climateFacts } = await import('../src/content/vineyardClimate.ts')
  const { VINEYARDS } = await import('../src/content/vineyards.ts')
  for (const [slug, climate] of Object.entries(CLIMATE)) {
    assert.ok(VINEYARDS[slug], `${slug} has a climate but no vineyard`)
    assert.equal(climate.monthlyC.length, 12, slug)
    assert.ok(climate.source.startsWith('https://'), slug)
  }
  // Sion's published 1991–2020 averages: April to October is 11.3 to 10.7 °C (16.07 °C, 60.9 °F), and 583 mm of rain.
  assert.deepEqual(climateFacts(CLIMATE['dole-2021'], 46.2), { season: 'April to October', seasonF: 61, rainInches: 23, miles: 'about a mile' })
  // South of the equator the season is October to April: Wangaratta's is 14.0 to 14.6 °C (18.9 °C, 66 °F).
  assert.deepEqual(climateFacts(CLIMATE['frisk-prickly-riesling-2026'], -36.5), { season: 'October to April', seasonF: 66, rainInches: 23, miles: '22 miles' })
  // A station with no yearly rain total shows no rain.
  assert.equal(climateFacts(CLIMATE['melascone-2023'], 45.6).rainInches, null)
  // Điện Biên's rice grows all year, so every month counts: 22.2 °C (72 °F), and 1,784 mm (70 inches) of rain.
  assert.deepEqual(climateFacts(CLIMATE['song-cai-tung-toe-sparkling-rice-wine-rose-nv'], 21.4), { season: 'all year', seasonF: 72, rainInches: 70, miles: 'about a mile' })
})

test('a tap finds the heart under it, a near miss finds the closest heart, and nothing round the back counts', () => {
  const sion = { lat: 46.23, lon: 7.36 }
  const alba = { lat: 44.7, lon: 8.03 }
  const napa = { lat: 38.3, lon: -122.3 }
  const places = [sion, alba, napa]
  // Facing Sion, its heart sits in the middle of the globe, two pixels above the place so the heart's point marks it.
  const middle = heartMiddle(sion.lat, sion.lon, sion.lon, sion.lat, CENTER, RADIUS)
  assert.deepEqual(middle, { x: CENTER + 0.5, y: CENTER - 2 })
  // Alone, a tap on its middle picks Sion.
  assert.equal(heartAt([sion, napa], middle.x, middle.y, sion.lon, sion.lat, CENTER, RADIUS), 0)
  // Alba's heart is drawn after Sion's, overlapping it, so where Alba covers Sion's middle a tap picks Alba, as seen.
  const albaMiddle = heartMiddle(alba.lat, alba.lon, sion.lon, sion.lat, CENTER, RADIUS)
  assert.ok(Math.hypot(albaMiddle.x - middle.x, albaMiddle.y - middle.y) < 6)
  assert.equal(heartAt(places, middle.x, middle.y, sion.lon, sion.lat, CENTER, RADIUS), 1)
  assert.equal(heartAt(places, albaMiddle.x, albaMiddle.y, sion.lon, sion.lat, CENTER, RADIUS), 1)
  // A tap that misses every heart by a pixel or two picks the closest: just left of Sion's heart picks Sion.
  assert.equal(heartAt(places, middle.x - 5, middle.y, sion.lon, sion.lat, CENTER, RADIUS), 0)
  // Napa faces away, so it has no heart and a tap where it would be picks nothing.
  assert.equal(heartMiddle(napa.lat, napa.lon, sion.lon, sion.lat, CENTER, RADIUS), undefined)
  // Out in the ocean, more than six pixels from any heart, nothing is picked.
  assert.equal(heartAt(places, middle.x + 20, middle.y + 20, sion.lon, sion.lat, CENTER, RADIUS), -1)
  assert.equal(heartAt(places, middle.x + 6.5, middle.y, sion.lon, sion.lat, CENTER, RADIUS), -1)
})

test('a tap picks the heart drawn on top where it lands, and tapping the picked heart again reaches the one under it', () => {
  const pins = pinsFor(winePosts.filter((post) => post.kind === 'tasting' && post.wine))
  // Paint the hearts the way the globe does, as the owner of each pixel, at the default view and facing Europe.
  for (const [lon, tilt, picked] of [[10, 18, -1], [8, 45, -1], [8, 45, 3]]) {
    const owner = new Map()
    for (const i of drawOrder(pins.length, picked)) {
      const middle = heartMiddle(pins[i].lat, pins[i].lon, lon, tilt, CENTER, RADIUS)
      if (!middle) continue
      HEART.forEach((line, dy) => [...line].forEach((cell, dx) => cell !== '.' && owner.set(`${middle.x - 3.5 + dx},${middle.y - 3 + dy}`, i)))
    }
    assert.ok(owner.size > 100)
    for (const [key, i] of owner) {
      const [x, y] = key.split(',').map(Number)
      // Anywhere in the pixel, the place shown there is picked (the picked heart itself may hand over to one beneath).
      for (const [ox, oy] of [[0.1, 0.1], [0.5, 0.5], [0.9, 0.9]]) {
        const got = heartAt(pins, x + ox, y + oy, lon, tilt, CENTER, RADIUS, picked)
        if (i === picked) assert.ok(got >= 0, `nothing at ${key}`)
        else assert.equal(got, i, `at ${key} (${lon}, ${tilt}) shows ${pins[i].name} but picks ${pins[got]?.name}`)
      }
    }
  }
})

test('places that share a heart can all be reached by tapping it again and again', () => {
  const valais = { lat: 46.23, lon: 7.36 }
  const barolo = { lat: 44.61, lon: 7.94 }
  const masserano = { lat: 45.6, lon: 8.22 }
  const places = [valais, barolo, masserano]
  const a = heartMiddle(barolo.lat, barolo.lon, 10, 18, CENTER, RADIUS)
  assert.deepEqual(a, heartMiddle(masserano.lat, masserano.lon, 10, 18, CENTER, RADIUS), 'Barolo and Masserano share a heart here')
  const tap = (picked) => heartAt(places, a.x, a.y, 10, 18, CENTER, RADIUS, picked)
  // All three cover this spot.
  assert.equal(new Set([0, 1, 2].map(tap)).size, 3)
  // Nothing picked: the top heart, Masserano (drawn last). Then each tap moves on in list order and comes round again.
  assert.equal(tap(-1), 2)
  assert.equal(tap(2), 0)
  assert.equal(tap(0), 1)
  assert.equal(tap(1), 2)
  // A picked place that isn't under the tap doesn't count: the top heart there wins.
  const far = { lat: -41.5, lon: 173.9 }
  assert.equal(heartAt([...places, far], a.x, a.y, 10, 18, CENTER, RADIUS, 3), 2)
})
