import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { WinePost } from '../../content/types'
import { CLIMATE, climateFacts, type StationClimate } from '../../content/vineyardClimate'
import { googleEarthUrl, VINEYARDS } from '../../content/vineyards'
import { pinsFor, type Pin } from '../../content/winePlaces'
import PixelWindow from '../PixelWindow'
import { postLink } from './display'
import { CENTER, drawOrder, HEART, heartAt, heartMiddle, isLand, RADIUS, rad, SIZE, turnToward } from './globeMath'

const SPIN = 9 // degrees a second
const TILT = 18 // how far the north pole leans toward you, in degrees
const TAP = 6 // how far, in CSS pixels, a press can wander and still count as a tap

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
      const ground = isLand(lat, lon)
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
  for (const i of drawOrder(pins.length, picked)) {
    const middle = heartMiddle(pins[i].lat, pins[i].lon, centerLon, tilt, CENTER, RADIUS)
    if (!middle) continue
    const left = middle.x - 3.5
    const top = middle.y - 3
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


/** The growing season near a vineyard, in °F and inches, and which weather station it's from. */
function ClimateLine({ climate, lat }: { climate: StationClimate; lat: number }) {
  const facts = climateFacts(climate, lat)
  const period = climate.period === 'long-term' ? 'Long-term averages' : `${climate.period} averages`
  return (
    <p className="globe-climate">
      {climate.allYear ? 'All year' : `Growing season (${facts.season})`}: {facts.seasonF}°F on average
      {facts.rainInches !== null && `, with ${facts.rainInches} inches of rain a year`}.{' '}
      <span className="globe-station">
        {period} from the {climate.station} weather station, {facts.miles} away.
      </span>
    </p>
  )
}

const MOTION = '(prefers-reduced-motion: reduce)'

/** Whether the visitor has asked for less motion, following changes while the page is open. */
function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(MOTION).matches)
  useEffect(() => {
    const query = window.matchMedia(MOTION)
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

/** A little spinning globe with a heart at every place a bottle on the rack came from. */
export default function WineGlobe({ bottles }: { bottles: WinePost[] }) {
  const pins = useMemo(() => pinsFor(bottles), [bottles])
  const countries = new Set(pins.map((pin) => pin.country)).size
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef({ lon: 10, tilt: TILT, target: undefined as { lon: number; tilt: number } | undefined, dragging: undefined as { id: number; x: number; y: number; lon: number; heart: number } | undefined })
  const [picked, setPicked] = useState(-1)
  const reduced = useReducedMotion()
  // Until someone presses Pause or Spin, the globe spins unless they've turned motion off.
  const [choice, setChoice] = useState<boolean>()
  const spinning = choice ?? !reduced
  // The drawing loop reads the picked place from here, so picking one doesn't restart it.
  const pickedRef = useRef(picked)
  // Starts the drawing loop again after it has gone to sleep.
  const wake = useRef(() => {})

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const still = window.matchMedia(MOTION)
    let frame = 0
    let last = performance.now()
    let onScreen = true
    let drawn = ''
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      wake.current()
    })
    seen.observe(ctx.canvas)
    const visible = () => wake.current()
    document.addEventListener('visibilitychange', visible)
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
        if (!v.dragging && onScreen && !document.hidden) v.lon -= SPIN * dt
      }
      // Only draw when something moved or the pick changed.
      const scene = `${v.lon},${v.tilt},${pickedRef.current}`
      if (onScreen && scene !== drawn) {
        draw(ctx, v.lon, v.tilt, pins, pickedRef.current)
        drawn = scene
      }
      // Keep going while something can move; otherwise sleep until a pick, a drag, or the globe coming back into view.
      const moving = v.target || v.dragging || (spinning && onScreen && !document.hidden)
      frame = moving ? requestAnimationFrame(tick) : 0
    }
    wake.current = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      document.removeEventListener('visibilitychange', visible)
      wake.current = () => {}
    }
  }, [pins, spinning])

  /** Pick a place. From its button, the globe turns to face it; from its heart, it's already in view and stays put. */
  const pick = (i: number, turn = true) => {
    setPicked(i)
    pickedRef.current = i
    setChoice(false)
    // Turn the place to the middle, and tilt toward it (not all the way, so the globe still looks like a globe).
    if (turn) view.current.target = { lon: turnToward(view.current.lon, pins[i].lon), tilt: Math.max(-45, Math.min(55, pins[i].lat)) }
    wake.current()
  }

  /** The heart under the pointer, if any. */
  const heartUnder = (e: PointerEvent<HTMLCanvasElement>) => {
    // offsetX and offsetY are in the canvas's own pixels, so the window's slight tilt doesn't throw them off.
    const { clientWidth, clientHeight } = e.currentTarget
    const [px, py] = [(e.nativeEvent.offsetX / clientWidth) * SIZE, (e.nativeEvent.offsetY / clientHeight) * SIZE]
    return heartAt(pins, px, py, view.current.lon, view.current.tilt, CENTER, RADIUS, pickedRef.current)
  }

  // Dragging sideways turns the globe, and a tap on a heart picks its place.
  // Vertical drags are left to the page, so it still scrolls on phones.
  // One pointer at a time: a second finger is ignored until the first lifts.
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    // The main button only, so a right-click opens the menu without picking anything.
    if (view.current.dragging || e.button !== 0) return
    view.current.dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, lon: view.current.lon, heart: heartUnder(e) }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = view.current.dragging
    if (!drag) {
      e.currentTarget.classList.toggle('over-heart', heartUnder(e) >= 0)
      return
    }
    if (e.pointerId !== drag.id) return
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < TAP) return
    drag.heart = -1
    view.current.target = undefined
    const width = e.currentTarget.getBoundingClientRect().width
    view.current.lon = drag.lon - ((e.clientX - drag.x) / width) * 180
    wake.current()
  }
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = view.current.dragging
    if (!drag || e.pointerId !== drag.id) return
    view.current.dragging = undefined
    if (drag.heart >= 0) pick(drag.heart, false)
  }
  const cancel = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId === view.current.dragging?.id) view.current.dragging = undefined
  }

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
            onPointerCancel={cancel}
          />
          <button type="button" className="filter-chip globe-spin" onClick={() => setChoice(!spinning)}>
            <span aria-hidden="true">{spinning ? '❚❚' : '▶'}</span> {spinning ? 'Pause' : 'Spin'}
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
          <div className="globe-picked" aria-live="polite">
            {chosen ? (
              <>
                <p>From {chosen.name === chosen.country ? chosen.country : `${chosen.name}, ${chosen.country}`}:</p>
                <ul className="globe-wines">
                  {chosen.posts.map((post) => {
                    const vineyard = VINEYARDS[post.slug]
                    const climate = CLIMATE[post.slug]
                    return (
                      <li key={post.slug}>
                        <a href={postLink(post)}>{post.title}</a>
                        {climate && vineyard && <ClimateLine climate={climate} lat={vineyard.lat} />}
                        {vineyard && (
                          <p className="globe-vineyard">
                            {vineyard.crop === 'rice'
                              ? `${vineyard.exact ? 'Its rice fields' : 'Rice fields nearby'}: `
                              : `${vineyard.exact ? 'Its vineyard' : 'A vineyard nearby'}: `}
                            {vineyard.name}
                            {!vineyard.exact && (vineyard.crop === 'rice' ? ' (the exact fields aren’t published)' : ' (the exact one isn’t published)')}.{' '}
                            <a href={googleEarthUrl(vineyard)} target="_blank" rel="noopener noreferrer">
                              See it on Google Earth ↗
                            </a>
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </>
            ) : (
              <p>Pick a place or tap a heart to see what I tried there, with each vineyard on Google Earth.</p>
            )}
          </div>
        </div>
      </div>
    </PixelWindow>
  )
}
