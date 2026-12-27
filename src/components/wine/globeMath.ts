// The globe's math, apart from the drawing so it can be tested on its own.
import { LAND_BITS, LAND_COLS, LAND_ROWS, LAND_STEP } from './globeLand.ts'

export const rad = Math.PI / 180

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
