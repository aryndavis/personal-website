// The globe's math, apart from the drawing so it can be tested on its own.
import { LAND_BITS, LAND_COLS, LAND_ROWS, LAND_STEP } from './globeLand.ts'

export const rad = Math.PI / 180

/** The globe is drawn at 80×80 pixels (SIZE) and scaled up with crisp edges, to match the site's pixel art. */
export const SIZE = 80
export const RADIUS = 37
export const CENTER = SIZE / 2

const bytes = Uint8Array.from(atob(LAND_BITS), (c) => c.charCodeAt(0))

/** Whether a latitude and longitude is land, on the 2° grid in globeLand.ts. */
export function isLand(lat: number, lon: number) {
  const row = Math.min(LAND_ROWS - 1, Math.floor((90 - lat) / LAND_STEP))
  const col = Math.min(LAND_COLS - 1, Math.floor((((lon + 180) % 360) + 360) % 360 / LAND_STEP))
  const i = row * LAND_COLS + col
  return ((bytes[i >> 3] >> (i & 7)) & 1) === 1
}

/** Where a place lands on the globe's face: x and y from -1 to 1, and z > 0 when it faces you. */
export function project(lat: number, lon: number, centerLon: number, tilt: number) {
  const [phi, lambda, phi0, lambda0] = [lat * rad, lon * rad, tilt * rad, centerLon * rad]
  const [px, py, pz] = [Math.cos(phi) * Math.sin(lambda), Math.sin(phi), Math.cos(phi) * Math.cos(lambda)]
  const x = px * Math.cos(lambda0) - pz * Math.sin(lambda0)
  const z1 = px * Math.sin(lambda0) + pz * Math.cos(lambda0)
  return { x, y: py * Math.cos(phi0) - z1 * Math.sin(phi0), z: py * Math.sin(phi0) + z1 * Math.cos(phi0) }
}

/** The longitude to turn to so the globe takes the short way round from \`from\` to \`to\`. */
export const turnToward = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180

/** How far a place has to face you (z) before its heart is drawn, so hearts don't pile up on the rim. */
export const FACING = 0.12

/** The middle of a place's heart on a globe of this radius, in canvas pixels, or undefined when it's round the back. */
export function heartMiddle(lat: number, lon: number, centerLon: number, tilt: number, center: number, radius: number) {
  const { x, y, z } = project(lat, lon, centerLon, tilt)
  if (z < FACING) return undefined
  // The heart is 7 by 6 pixels, drawn from 3 left of and 5 above the place.
  return { x: Math.round(center + x * radius) + 0.5, y: Math.round(center - y * radius) - 2 }
}

/** Which place's heart is under a point on the canvas (the nearest within \`reach\` pixels), or -1 for none. */
export function heartAt(
  places: { lat: number; lon: number }[],
  px: number,
  py: number,
  centerLon: number,
  tilt: number,
  center: number,
  radius: number,
  reach = 6,
) {
  let best = -1
  let bestDistance = reach
  places.forEach(({ lat, lon }, i) => {
    const middle = heartMiddle(lat, lon, centerLon, tilt, center, radius)
    if (!middle) return
    const distance = Math.hypot(middle.x - px, middle.y - py)
    if (distance <= bestDistance) [best, bestDistance] = [i, distance]
  })
  return best
}
