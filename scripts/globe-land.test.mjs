// The land grid's generator (scripts/globe-land.mjs): its geometry, and that the committed globeLand.ts is what it
// makes. A full run takes about ten seconds, so this checks a spread of cells rather than all 16,200.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { closeAroundPole, COLS, generate, inPolygon, inRing, isLand, isLandCell, landFile, landGrid, landPolygons, OUTPUT, polygonsOf, ROWS, STEP, unwrap } from './globe-land.mjs'
import { LAND_BITS, LAND_COLS, LAND_ROWS, LAND_STEP } from '../src/components/wine/globeLand.ts'

const square = [[0, 0], [10, 0], [10, 10], [0, 10]]

test('a point is inside a ring by the even-odd rule, and a hole takes its part away', () => {
  assert.equal(inRing(5, 5, square), true)
  assert.equal(inRing(15, 5, square), false)
  assert.equal(inRing(5, -1, square), false)
  assert.equal(inRing(5, 11, square), false)
  assert.equal(inRing(-1, 5, square), false)
  // On the left edge counts as inside, on the right as outside, so cells that share an edge don't both claim it.
  assert.equal(inRing(0, 5, square), true)
  assert.equal(inRing(10, 5, square), false)
  // Likewise the bottom edge is inside and the top edge outside, corners included.
  assert.equal(inRing(5, 0, square), true)
  assert.equal(inRing(0, 0, square), true)
  assert.equal(inRing(5, 10, square), false)
  assert.equal(inRing(0, 10, square), false)
  assert.equal(inRing(10, 0, square), false)
  const hole = [[4, 4], [6, 4], [6, 6], [4, 6]]
  assert.equal(inPolygon(5, 5, [square, hole]), false)
  assert.equal(inPolygon(2, 2, [square, hole]), true)
  assert.equal(inPolygon(12, 2, [square, hole]), false)
})

test('a ring crossing the 180° line continues past it instead of jumping across the map', () => {
  assert.deepEqual(unwrap([[170, 0], [-170, 0], [-170, 10], [170, 10]]), [[170, 0], [190, 0], [190, 10], [170, 10]])
  assert.deepEqual(unwrap([[-170, 0], [170, 0], [170, 10]]), [[-170, 0], [-190, 0], [-190, 10]])
  // A ring that never crosses stays as it is, even a step of exactly 180°, which isn't a crossing.
  assert.deepEqual(unwrap(square), square)
  assert.deepEqual(unwrap([[0, 0], [180, 0], [0, 5]]), [[0, 0], [180, 0], [0, 5]])
  // So a point just across the line from a shape there is land, tested at lon + 360.
  const fiji = [[unwrap([[178, -16], [-178, -16], [-178, -18], [178, -18]])]]
  assert.equal(isLand(fiji, -179, -17), true)
  assert.equal(isLand(fiji, 179, -17), true)
  assert.equal(isLand(fiji, 175, -17), false)
})

test('a ring that circles the whole globe is closed through the pole it goes round', () => {
  const south = [[-180, -70], [0, -65], [180, -70]]
  assert.deepEqual(closeAroundPole(south), [...south, [180, -90], [-180, -90]])
  const north = [[-180, 70], [0, 75], [180, 70]]
  assert.deepEqual(closeAroundPole(north), [...north, [180, 90], [-180, 90]])
  // Rings that don't go all the way round are left alone, even one a degree short of it.
  assert.deepEqual(closeAroundPole(square), square)
  assert.deepEqual(closeAroundPole([[-179, -70], [0, -65], [180, -70]]), [[-179, -70], [0, -65], [180, -70]])
  // A ring straddling the equator evenly has no south to it, so it's closed through the North Pole.
  assert.deepEqual(closeAroundPole([[-180, -5], [180, 5]]).slice(2), [[180, 90], [-180, 90]])
  assert.equal(inRing(0, -89, closeAroundPole(south)), true)
  assert.equal(inRing(0, -60, closeAroundPole(south)), false)
})

test('the committed grid is the one the generator makes, poles and the 180° line included', () => {
  assert.deepEqual([LAND_STEP, LAND_COLS, LAND_ROWS], [STEP, COLS, ROWS])
  const bytes = Buffer.from(LAND_BITS, 'base64')
  const committed = (row, col) => ((bytes[(row * COLS + col) >> 3] >> ((row * COLS + col) & 7)) & 1) === 1
  const polygons = landPolygons()
  // Every row at a spread of columns (including both sides of 180°), and every column in the rows where shapes
  // crossing 180° once streaked (70°N, 66°N, and 16°S) and the row by the South Pole.
  const cells = [
    ...Array.from({ length: ROWS }, (_, row) => [0, 37, 90, 133, COLS - 1].map((col) => [row, col])).flat(),
    ...[10, 12, 53, 88].flatMap((row) => Array.from({ length: COLS }, (_, col) => [row, col])),
  ]
  let land = 0
  for (const [row, col] of cells) {
    const made = isLandCell(polygons, row, col)
    assert.equal(made, committed(row, col), `row ${row} (${90 - row * STEP}°), column ${col} (${-180 + col * STEP}°)`)
    if (made) land++
  }
  // The sample has both land and sea in it, so a grid of either alone fails.
  assert.ok(land > 100 && land < cells.length - 100, `${land} of ${cells.length}`)
  // The South Pole is land (Antarctica), and the North Pole is sea.
  assert.equal(isLandCell(polygons, ROWS - 1, 0), true)
  assert.equal(isLandCell(polygons, 0, 0), false)
  // The file's text is what the generator writes.
  // (Mutation testing's sandbox adds a "// @ts-nocheck" line to the top of every .ts file, so that line is set aside.)
  const file = readFileSync(new URL('../src/components/wine/globeLand.ts', import.meta.url), 'utf8').replace(/^\/\/ @ts-nocheck\n/, '')
  assert.equal(landFile(bytes), file)
})

test('features become polygons: a Polygon is one, a MultiPolygon several, each ring unwrapped and closed', () => {
  const across = [[170, 0], [-170, 0], [-170, 10], [170, 10]]
  const round = [[-180, -70], [0, -65], [180, -70]]
  const polygons = polygonsOf([
    { geometry: { type: 'Polygon', coordinates: [square, across] } },
    { geometry: { type: 'MultiPolygon', coordinates: [[round], [square]] } },
  ])
  assert.deepEqual(polygons, [[square, unwrap(across)], [closeAroundPole(round)], [square]])
})

test('the grid marks exactly the cells inside the land, and generate writes it to globeLand.ts', () => {
  // A 10° square from the equator north and the prime meridian east covers five by five 2° cells.
  const { bits, count } = landGrid([[square]])
  assert.equal(bits.length, (COLS * ROWS) / 8)
  const set = []
  for (let i = 0; i < COLS * ROWS; i++) if ((bits[i >> 3] >> (i & 7)) & 1) set.push([Math.floor(i / COLS), i % COLS])
  const expected = [40, 41, 42, 43, 44].flatMap((row) => [90, 91, 92, 93, 94].map((col) => [row, col]))
  // Counts first: a wrong grid can mark thousands of cells, and a failed deepEqual on a list that long makes Node
  // build a diff gigabytes big before it reports (enough to sink a CI machine during mutation testing).
  assert.equal(count, 25)
  assert.equal(set.length, 25)
  assert.deepEqual(set, expected)
  // Land against 180°W fills the first columns and nothing past the last, so it can't spill into the next row.
  const west = landGrid([[[[-180, 0], [-176, 0], [-176, 4], [-180, 4]]]])
  const westSet = []
  for (let i = 0; i < COLS * ROWS; i++) if ((west.bits[i >> 3] >> (i & 7)) & 1) westSet.push([Math.floor(i / COLS), i % COLS])
  assert.equal(west.count, 4)
  assert.equal(westSet.length, 4)
  assert.deepEqual(westSet, [[43, 0], [43, 1], [44, 0], [44, 1]])

  const written = []
  const logged = []
  generate({ polygons: [[square]], write: (url, text) => written.push([url, text]), log: (line) => logged.push(line) })
  assert.deepEqual(written, [[OUTPUT, landFile(bits)]])
  assert.ok(OUTPUT.pathname.endsWith('/src/components/wine/globeLand.ts'))
  assert.deepEqual(logged, ['25 of 16200 cells are land'])
})
