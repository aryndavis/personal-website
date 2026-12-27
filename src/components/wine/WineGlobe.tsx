import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { WinePost } from '../../content/types'
import { pinsFor, type Pin } from '../../content/winePlaces'
import PixelWindow from '../PixelWindow'
import { postLink } from './display'
import { LAND_BITS, LAND_COLS, LAND_ROWS, LAND_STEP } from './globeLand'

// The globe is drawn at 80×80 pixels and scaled up with crisp edges, to match the site's pixel art.
const SIZE = 80
const RADIUS = 37
const CENTER = SIZE / 2
const SPIN = 9 // degrees a second
const TILT = 18 // how far the north pole leans toward you, in degrees

const COLORS = {
  ocean: [143, 183, 255], // --blue
  oceanShade: [104, 142, 226],
  land: [139, 224, 196], // --mint
  landShade: [86, 182, 150],
  ink: [59, 35, 70], // --ink
  pin: [217, 70, 143], // --pink-deep
  picked: [255, 209, 102], // --yellow
  shine: [255, 250, 243], // --white
} as const

const land = (() => {
  const bytes = Uint8Array.from(atob(LAND_BITS), (c) => c.charCodeAt(0))
  return (lat: number, lon: number) => {
    const row = Math.min(LAND_ROWS - 1, Math.floor((90 - lat) / LAND_STEP))
    const col = Math.min(LAND_COLS - 1, Math.floor((lon + 180) / LAND_STEP))
    const i = row * LAND_COLS + col
    return ((bytes[i >> 3] >> (i & 7)) & 1) === 1
  }
})()

const rad = Math.PI / 180

/** Where a place lands on the globe's face: x and y from -1 to 1, and z > 0 when it faces you. */
export function project(lat: number, lon: number, centerLon: number, tilt: number) {
  const [phi, lambda, phi0, lambda0] = [lat * rad, lon * rad, tilt * rad, centerLon * rad]
  const [px, py, pz] = [Math.cos(phi) * Math.sin(lambda), Math.sin(phi), Math.cos(phi) * Math.cos(lambda)]
  const x = px * Math.cos(lambda0) - pz * Math.sin(lambda0)
  const z1 = px * Math.sin(lambda0) + pz * Math.cos(lambda0)
  return { x, y: py * Math.cos(phi0) - z1 * Math.sin(phi0), z: py * Math.sin(phi0) + z1 * Math.cos(phi0) }
}

// A heart, for each place a bottle came from. 1 is the fill, 2 a shine.
const HEART = ['.11.11.', '1211111', '1111111', '.11111.', '..111..', '...1...']

function draw(ctx: CanvasRenderingContext2D, centerLon: number, tilt: number, pins: Pin[], picked: number) {
  const image = ctx.createImageData(SIZE, SIZE)
  const put = (x: number, y: number, [r, g, b]: readonly number[]) => {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return
    const i = (y * SIZE + x) * 4
    image.data.set([r, g, b, 255], i)
  }
  const [s0, c0, sl, cl] = [Math.sin(tilt * rad), Math.cos(tilt * rad), Math.sin(centerLon * rad), Math.cos(centerLon * rad)]
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const x = (px + 0.5 - CENTER) / RADIUS
      const y = (CENTER - py - 0.5) / RADIUS
      const rho = x * x + y * y
      if (rho > 1) continue
      // The pixel on the sphere, turned back to latitude and longitude.
      const z = Math.sqrt(1 - rho)
      const y1 = y * c0 + z * s0
      const z1 = -y * s0 + z * c0
      const lat = Math.asin(y1) / rad
      const lon = Math.atan2(x * cl + z1 * sl, -x * sl + z1 * cl) / rad
      // Light from the upper left, with a checkerboard where light turns to shade.
      const light = -0.45 * x + 0.5 * y + 0.74 * z
      const shade = light < 0.28 || (light < 0.4 && (px + py) % 2 === 0)
      const ground = land(lat, lon)
      put(px, py, ground ? (shade ? COLORS.landShade : COLORS.land) : shade ? COLORS.oceanShade : COLORS.ocean)
    }
  }
  // The outline: every pixel just outside the globe.
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const d = Math.hypot(px + 0.5 - CENTER, py + 0.5 - CENTER)
      if (d > RADIUS && d <= RADIUS + 1.2) put(px, py, COLORS.ink)
    }
  }
  // Pins on the side facing you, the picked one last so it sits on top.
  const order = pins.map((_, i) => i).sort((a, b) => (a === picked ? 1 : b === picked ? -1 : 0))
  for (const i of order) {
    const { x, y, z } = project(pins[i].lat, pins[i].lon, centerLon, tilt)
    if (z < 0.12) continue
    const left = Math.round(CENTER + x * RADIUS) - 3
    const top = Math.round(CENTER - y * RADIUS) - 5
    const fill = i === picked ? COLORS.picked : COLORS.pin
    HEART.forEach((line, dy) =>
      [...line].forEach((cell, dx) => {
        if (cell === '.') return
        put(left + dx, top + dy, cell === '2' ? COLORS.shine : fill)
      }),
    )
    // The picked heart gets an outline, so it stands out from the others.
    if (i === picked)
      HEART.forEach((line, dy) =>
        [...line].forEach((cell, dx) => {
          if (cell !== '.') return
          const touches = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([ox, oy]) => HEART[dy + oy]?.[dx + ox] && HEART[dy + oy][dx + ox] !== '.')
          if (touches) put(left + dx, top + dy, COLORS.ink)
        }),
      )
  }
  ctx.putImageData(image, 0, 0)
}

const turnToward = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180

/** A little spinning globe with a heart at every place a bottle on the rack came from. */
export default function WineGlobe({ bottles }: { bottles: WinePost[] }) {
  const pins = useMemo(() => pinsFor(bottles), [bottles])
  const countries = new Set(pins.map((pin) => pin.country)).size
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef({ lon: 10, tilt: TILT, target: undefined as { lon: number; tilt: number } | undefined, dragging: undefined as { x: number; lon: number } | undefined })
  const [picked, setPicked] = useState(-1)
  const [spinning, setSpinning] = useState(true)
  // The drawing loop reads the picked place from here, so picking one doesn't restart it.
  const pickedRef = useRef(picked)

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = performance.now()
    let onScreen = true
    const seen = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting))
    seen.observe(ctx.canvas)
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const v = view.current
      // Ease toward a picked place (or back to the usual tilt while spinning), or jump there when motion is reduced.
      const ease = (from: number, to: number) => (still.matches || Math.abs(to - from) < 0.5 ? to : from + (to - from) * Math.min(1, dt * 5))
      if (v.target) {
        v.lon = ease(v.lon, v.target.lon)
        v.tilt = ease(v.tilt, v.target.tilt)
        if (v.lon === v.target.lon && v.tilt === v.target.tilt) v.target = undefined
      } else if (spinning) {
        v.tilt = ease(v.tilt, TILT)
        if (!still.matches && !v.dragging && onScreen && !document.hidden) v.lon -= SPIN * dt
      }
      if (onScreen) draw(ctx, v.lon, v.tilt, pins, pickedRef.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
    }
  }, [pins, spinning])

  const pick = (i: number) => {
    setPicked(i)
    pickedRef.current = i
    setSpinning(false)
    // Turn the place to the middle, and tilt toward it (not all the way, so the globe still looks like a globe).
    view.current.target = { lon: turnToward(view.current.lon, pins[i].lon), tilt: Math.max(-45, Math.min(55, pins[i].lat)) }
  }

  // Dragging sideways turns the globe. Vertical drags are left to the page, so it still scrolls on phones.
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    view.current.dragging = { x: e.clientX, lon: view.current.lon }
    view.current.target = undefined
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = view.current.dragging
    if (!drag) return
    const width = e.currentTarget.getBoundingClientRect().width
    view.current.lon = drag.lon - ((e.clientX - drag.x) / width) * 180
  }
  const up = () => (view.current.dragging = undefined)

  if (!pins.length) return null
  const chosen = pins[picked]
  const bottleCount = pins.reduce((sum, pin) => sum + pin.posts.length, 0)

  return (
    <PixelWindow title="world_tour.map" tone="blue" className="wine-globe">
      <h2 className="archive-title">Where my wines are from</h2>
      <p className="globe-count">
        {bottleCount} {bottleCount === 1 ? 'bottle' : 'bottles'} from {pins.length} {pins.length === 1 ? 'place' : 'places'} in {countries}{' '}
        {countries === 1 ? 'country' : 'countries'}
      </p>
      <div className="globe-layout">
        <div className="globe-stage">
          <canvas
            ref={canvas}
            width={SIZE}
            height={SIZE}
            className="globe-canvas"
            role="img"
            aria-label={`A globe with a heart on each place: ${pins.map((pin) => pin.name).join(', ')}.`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
          <button type="button" className="filter-chip globe-spin" aria-pressed={spinning} onClick={() => setSpinning(!spinning)}>
            {spinning ? '❚❚ Pause' : '▶ Spin'}
          </button>
        </div>
        <div className="globe-side">
          <ul className="globe-places" aria-label="Places">
            {pins.map((pin, i) => (
              <li key={`${pin.lat},${pin.lon}`}>
                <button type="button" className="filter-chip" aria-pressed={i === picked} onClick={() => pick(i)}>
                  {pin.name === pin.country ? pin.country : `${pin.name}, ${pin.country}`}
                </button>
              </li>
            ))}
          </ul>
          <p className="globe-picked" aria-live="polite">
            {chosen ? (
              <>
                From {chosen.name === chosen.country ? chosen.country : `${chosen.name}, ${chosen.country}`}:{' '}
                {chosen.posts.map((post, i) => (
                  <span key={post.slug}>
                    {i > 0 && ', '}
                    <a href={postLink(post)}>{post.title}</a>
                  </span>
                ))}
              </>
            ) : (
              'Pick a place to spin the globe there and see what I tried.'
            )}
          </p>
        </div>
      </div>
    </PixelWindow>
  )
}
