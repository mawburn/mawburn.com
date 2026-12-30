/** The sky and its lights as CSS custom properties, for app/scene-light.css. */
import { clamp, createRandom, lerp } from './noise.mjs'
import { DOTS, DUSTING, GLOOM, hex, LAMPS, LIGHTS, rgb, SKIES, SMOKE } from './palette.mjs'

const translucent = (color, alpha) =>
  `rgb(${rgb(color).join(' ')} / ${Number((alpha * 100).toFixed(1))}%)`
const height = v => `calc(var(--scene) * ${Number(v.toFixed(3))})`

/** A smooth monotone curve through the values, so a sky has no visible knee anywhere. */
function curve(xs, ys) {
  const last = xs.length - 1
  const slopes = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]))
  const tangents = xs.map((_, i) => {
    if (i === 0) return slopes[0]
    if (i === last || slopes[i - 1] * slopes[i] <= 0) return 0
    return (2 * slopes[i - 1] * slopes[i]) / (slopes[i - 1] + slopes[i])
  })
  return x => {
    let i = 0
    while (i < last - 1 && x > xs[i + 1]) i++
    const span = xs[i + 1] - xs[i]
    const t = clamp((x - xs[i]) / span)
    const t2 = t * t
    const t3 = t2 * t
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * span * tangents[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * span * tangents[i + 1]
    )
  }
}

function sky(stops, steps = 22) {
  const heights = stops.map(([at]) => at)
  const channels = [0, 1, 2].map(k =>
    curve(
      heights,
      stops.map(([, color]) => color[k])
    )
  )
  const [low, high] = [heights[0], heights.at(-1)]
  const colors = Array.from({ length: steps + 1 }, (_, i) => {
    // Closer together at the bottom, where the colors change quickly.
    const at = low + (high - low) * (i / steps) ** 1.35
    return `${hex(channels.map(channel => channel(at)))} ${height(at)}`
  })
  return `linear-gradient(to top in oklab, var(--color-ground) 3px, ${hex(stops[0][1])} 3px, ${colors.join(', ')})`
}

/** Falls off softly instead of ending in a visible disc. */
function light([color, strength], size = 'closest-side') {
  const steps = 8
  const stops = Array.from({ length: steps + 1 }, (_, i) => {
    const alpha = strength * Math.cos(((i / steps) * Math.PI) / 2) ** 2
    return `${translucent(color, alpha)} ${(i / steps) * 100}%`
  })
  return `radial-gradient(${size}, ${stops.join(', ')})`
}

const veil = `linear-gradient(to top, ${[
  [0, 0],
  [0.55, 0.9],
  [0.8, 1],
  [1, 0.8],
  [1.35, 0],
]
  .map(([at, alpha]) => `${translucent(SMOKE, alpha)} ${height(at)}`)
  .join(', ')})`

const gloom = `linear-gradient(to top, ${[
  [0, 1],
  [0.55, 0.9],
  // Up to the highest crest only, so that the sky stays bright.
  [0.68, 0.75],
  [0.8, 0],
]
  .map(([at, alpha]) => `${translucent(GLOOM, alpha)} ${height(at)}`)
  .join(', ')})`

const star = ([x, y, radius, strength]) => {
  const color = [0.965, 0.03, 88]
  return `radial-gradient(circle at ${x}% ${y}%, ${translucent(color, Math.min(1, strength + 0.2))} ${(radius + 0.3).toFixed(1)}px, ${translucent(color, strength * 0.18)} ${(radius * 2.6).toFixed(1)}px, transparent ${(radius * 4).toFixed(1)}px)`
}

/** A handful of stars for every clear night, as [across %, down %, radius, strength]. */
const stars = [
  [4, 30, 1.2, 0.8],
  [9, 72, 0.9, 0.55],
  [16, 18, 0.8, 0.6],
  [27, 55, 1, 0.5],
  [38, 12, 0.8, 0.45],
  [57, 34, 1.1, 0.6],
  [68, 66, 0.8, 0.4],
  [77, 16, 1, 0.7],
  [88, 48, 1.3, 0.85],
  [95, 14, 0.9, 0.6],
  [97, 80, 0.8, 0.4],
]
  .map(star)
  .join(', ')

/** Fainter ones for nights without much moon, loosely scattered: one in each of 34 strips. */
const random = createRandom(77)
const faintStars = Array.from({ length: 34 }, (_, i) => [
  Math.round(((i + 0.1 + 0.8 * random()) / 34) * 1000) / 10,
  Math.round(4 + 88 * random()),
  lerp(0.4, 0.8, random() ** 2),
  lerp(0.25, 0.6, random()),
])
  .map(star)
  .join(', ')

export function drawLight() {
  const values = {
    'dots-slate': translucent(...DOTS),
    'sky-gold': sky(SKIES.gold),
    'sky-day': sky(SKIES.day),
    'sky-dawn': sky(SKIES.dawn),
    'sky-gray': sky(SKIES.gray),
    'sky-copper': sky(SKIES.copper),
    'sky-night': sky(SKIES.night),
    'sky-moonless': sky(SKIES.moonless),
    'sky-veil': veil,
    'land-gloom': gloom,
    stars,
    'stars-faint': faintStars,
    'light-sun': `${light(LIGHTS.core, '22% 30% at 50% 50%')}, ${light(LIGHTS.sun)}`,
    'light-halo': light(LIGHTS.halo),
    'light-moon': light(LIGHTS.moon),
    'light-veiled': light(LIGHTS.veiled),
    'light-spill': light(LIGHTS.spill),
    'light-dusk': light(LIGHTS.dusk),
    'light-dawn': light(LIGHTS.dawn),
    'light-city': light(LIGHTS.city),
    ...Object.fromEntries(
      Object.entries(DUSTING).map(([hour, color]) => [`snow-${hour}`, hex(color)])
    ),
    // Of the homes in home-lamps.ts.
    ...Object.fromEntries(
      ['white', 'warm', 'sodium'].map(lamp => [`lamp-${lamp}`, hex(LAMPS[lamp])])
    ),
  }
  const lines = Object.entries(values).map(([name, value]) => `--${name}: ${value};`)
  return `/* Written by scripts/ridges/index.mjs from palette.mjs. Do not edit. */\n.scene {\n${lines.join('\n')}\n}\n`
}
