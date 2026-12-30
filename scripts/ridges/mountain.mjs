/**
 * Draws Mount St. Helens and Mount Adams for the far horizon, each once lit from the left and once
 * from the right.
 *
 * The outlines follow the real ones as seen from Portland's west hills. Both pictures span 7 degrees
 * of the horizon at the same scale, so scene.css can show them side by side at their true sizes.
 * Everything inside an outline is a handful of flat facets that fan out from the top, as the real
 * ribs and gullies do.
 */
import { clamp, createRandom, lerp, lineNoise } from './noise.mjs'
import { hex, mix, MOUNTAIN } from './palette.mjs'

const WIDTH = 1360
const HEIGHT = 264
const BASE = 0.138

/**
 * - outline: its height from left to right, in thousandths of the picture's height
 * - rim: the height at which the facets start
 * - ribs: those of the visible side, left to right, as [gully, rib, gully] and how far down each one
 *   shows. Uneven on purpose. Even spacing turns any volcano into Mount Fuji.
 * - rocks: bare rock around the top, and a few slivers where the wind keeps ribs clear
 * - air: how much of it is lost in the air in between
 */
const ST_HELENS = {
  seed: 1980,
  // prettier-ignore
  outline: [
    233, 248, 242, 214, 211, 206, 200, 213, 257, 269, 232, 214, 209, 193, 181, 197, 195, 185,
    200, 201, 208, 197, 203, 208, 216, 224, 233, 239, 247, 260, 276, 289, 306, 317, 325, 332,
    343, 355, 369, 383, 399, 412, 428, 447, 464, 484, 505, 530, 554, 574, 594, 598, 600, 610,
    633, 650, 666, 672, 686, 711, 738, 764, 786, 810, 836, 848, 863, 873, 876, 886, 886, 894,
    899, 914, 924, 919, 923, 929, 936, 940, 949, 952, 955, 945, 938, 927, 924, 933, 947, 938,
    938, 939, 932, 918, 910, 905, 914, 913, 908, 897, 880, 861, 842, 820, 808, 789, 765, 743,
    717, 697, 681, 671, 656, 641, 629, 609, 587, 569, 546, 523, 504, 487, 470, 451, 437, 430,
    418, 396, 386, 372, 355, 340, 332, 320, 314, 303, 286, 280, 276, 264, 251, 247, 244, 237,
    225, 215, 207, 201, 192, 176, 166, 161, 153, 148, 146, 145, 145, 143, 142, 141, 139, 131,
    110, 89, 73, 68, 61, 57, 72, 80, 85,
  ],
  rim: 0.808,
  ribs: [
    { left: 0.03, rib: 0.1, right: 0.165, start: 0.3, end: 1 },
    { left: 0.15, rib: 0.24, right: 0.35, start: 0.07, end: 0.92 },
    { left: 0.385, rib: 0.42, right: 0.455, start: 0.34, end: 0.86 },
    { left: 0.44, rib: 0.54, right: 0.665, start: 0.03, end: 0.98 },
    { left: 0.7, rib: 0.735, right: 0.775, start: 0.26, end: 0.8 },
    { left: 0.76, rib: 0.85, right: 0.94, start: 0.06, end: 1 },
  ],
  rocks: [
    { from: 0.09, to: 0.15, start: -0.03, end: 0.09 },
    { from: 0.25, to: 0.3, start: -0.03, end: 0.15 },
    { from: 0.38, to: 0.42, start: -0.03, end: 0.06 },
    { from: 0.545, to: 0.61, start: -0.03, end: 0.17 },
    { from: 0.7, to: 0.74, start: -0.03, end: 0.08 },
    { from: 0.85, to: 0.92, start: -0.03, end: 0.13 },
    { from: 0.24, to: 0.255, start: 0.3, end: 0.56 },
    { from: 0.54, to: 0.522, start: 0.38, end: 0.7 },
    { from: 0.85, to: 0.868, start: 0.34, end: 0.66 },
  ],
  air: 0,
}

/** A narrow top on broad shoulders, the false summit to its right. Almost half as far away again. */
const ADAMS = {
  seed: 12281,
  // prettier-ignore
  outline: [
    152, 161, 172, 187, 200, 208, 215, 230, 251, 277, 292, 295, 311, 334, 347, 367,
    387, 403, 420, 444, 476, 498, 537, 597, 667, 733, 783, 836, 874, 890, 907, 930,
    933, 899, 857, 846, 839, 802, 757, 717, 682, 647, 619, 600, 581, 559, 535, 493,
    450, 423, 408, 386, 353, 329, 312, 294, 278, 263, 248, 238, 227, 217, 214, 214,
  ],
  rim: 0.83,
  ribs: [
    { left: 0.02, rib: 0.13, right: 0.2, start: 0.22, end: 1 },
    { left: 0.2, rib: 0.33, right: 0.43, start: 0.02, end: 0.9 },
    { left: 0.45, rib: 0.5, right: 0.56, start: 0.3, end: 0.84 },
    { left: 0.55, rib: 0.68, right: 0.77, start: 0.04, end: 0.96 },
    { left: 0.8, rib: 0.89, right: 0.97, start: 0.12, end: 1 },
  ],
  rocks: [
    { from: 0.33, to: 0.38, start: 0, end: 0.2 },
    { from: 0.68, to: 0.74, start: -0.02, end: 0.24 },
    { from: 0.5, to: 0.515, start: 0.34, end: 0.62 },
    { from: 0.89, to: 0.91, start: 0.2, end: 0.5 },
  ],
  air: 0.2,
}

const { snow: SNOW, shade: SHADE, rock: ROCK, forest: FOREST, haze: HAZE } = MOUNTAIN

const px = across => across * WIDTH
const py = up => (1 - up) * HEIGHT
const round = v => Math.round(v * 10) / 10
const pathOf = points => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}z`

const SAMPLES = 171

/** Turns (across, down) into a point of the picture, for one mountain. */
function shapeOf({ outline: heights, rim: RIM }) {
  const outline = Array.from({ length: SAMPLES }, (_, i) => {
    const place = (i / (SAMPLES - 1)) * (heights.length - 1)
    const before = Math.floor(place)
    const after = Math.min(before + 1, heights.length - 1)
    return [i / (SAMPLES - 1), lerp(heights[before], heights[after], place - before) / 1000]
  })
  const heightAt = x => outline[clamp(Math.round(x * (SAMPLES - 1)), 0, SAMPLES - 1)][1]
  const summit = outline.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
  /** Where the outline crosses a height on the left and the right side. */
  const leftOf = up => outline.filter(([x, h]) => x < summit && h <= up).at(-1)?.[0] ?? 0
  const rightOf = up => outline.find(([x, h]) => x > summit && h <= up)?.[0] ?? 1

  /**
   * A point on the mountain. `across` runs from the left edge (0) to the right edge (1) and `down`
   * from the rim (0) to the foot (1), so a line of constant `across` is a fall line.
   */
  const at = (across, down) => {
    const up = lerp(RIM, BASE, down)
    const x = lerp(leftOf(up), rightOf(up), across)
    const rim = heightAt(lerp(leftOf(RIM), rightOf(RIM), across))
    return [px(x), py(lerp(rim + 0.02, BASE, down))]
  }
  return { outline, at }
}

/** Draws one facet: crisp along the rib (`from`), ragged where it meets the snow (`to`). */
function facet(at, random, { from, to, start = 0, end = 1, ragged = 0.012, widest = 0.62 }) {
  const noise = lineNoise(1 + Math.floor(random() * 1e6))
  const steps = 26
  const rib = []
  const edge = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const down = lerp(start, end, t)
    const wander = 0.006 * noise(t * 5 + 40)
    // Opens quickly, holds, then tapers away downhill.
    const width =
      t < widest ? Math.pow(t / widest, 0.75) : 1 - Math.pow((t - widest) / (1 - widest), 1.6)
    rib.push(at(from + wander, down))
    edge.push(at(lerp(from, to, width) + wander + ragged * width * noise(t * 13), down))
  }
  return pathOf([...rib, ...edge.reverse()])
}

/** The dark lower slopes, reaching up between the snow tongues. */
function forest(at, random) {
  const noise = lineNoise(1 + Math.floor(random() * 1e6))
  const points = []
  for (let i = 0; i <= 260; i++) {
    const across = lerp(-0.05, 1.05, i / 260)
    const tongue = Math.abs(noise(across * 12 + 60))
    points.push(
      at(
        across,
        0.81 + 0.13 * tongue + 0.03 * noise(across * 40 + 90) + 0.014 * noise(across * 130)
      )
    )
  }
  return pathOf([...points, [WIDTH, HEIGHT], [0, HEIGHT]])
}

/** `sun` is -1 with the light on the left and 1 with the light on the right. */
function draw(mountain, sun) {
  const { outline, at } = shapeOf(mountain)
  const random = createRandom(mountain.seed)
  const silhouette = pathOf([
    [0, HEIGHT],
    ...outline.map(([x, up]) => [px(x), py(up)]),
    [WIDTH, HEIGHT],
  ])
  let shade = ''
  mountain.ribs.forEach(rib => {
    const away = sun < 0 ? rib.right : rib.left
    // Slopes that turn away from the light carry deeper shadow than those that face it.
    const turned = clamp(0.5 - sun * (rib.rib - 0.5) * 1.1)
    const color = hex(mix(SNOW, SHADE, lerp(0.42, 1, turned)))
    shade += `<path fill="${color}" d="${facet(at, random, { from: rib.rib, to: away, start: rib.start, end: rib.end })}"/>`
  })
  const rocks = mountain.rocks
    .map(rock => facet(at, random, { ragged: 0.006, widest: 0.22, ...rock }))
    .join('')
  const [near, far] = sun < 0 ? [0, 1] : [1, 0]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">
<defs>
<clipPath id="outline"><path d="${silhouette}"/></clipPath>
<linearGradient id="turn" x1="${near}" x2="${far}" y1="0" y2="0"><stop offset=".45" stop-color="${hex(SHADE)}" stop-opacity="0"/><stop offset=".85" stop-color="${hex(SHADE)}" stop-opacity=".55"/></linearGradient>
<linearGradient id="haze" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${py(0.64)}" y2="${py(0.158)}"><stop offset="0" stop-color="${hex(HAZE)}" stop-opacity="0"/><stop offset="1" stop-color="${hex(HAZE)}" stop-opacity=".7"/></linearGradient>
<linearGradient id="foot" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${py(0.453)}" y2="${py(0.099)}"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".72"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>
<linearGradient id="ends" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000"/><stop offset=".13" stop-color="#000" stop-opacity="0"/><stop offset=".84" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="fade"><rect width="100%" height="100%" fill="url(#foot)"/><rect width="100%" height="100%" fill="url(#ends)"/></mask>
</defs>
<g mask="url(#fade)"><g clip-path="url(#outline)">
<rect width="100%" height="100%" fill="${hex(SNOW)}"/>
<rect width="100%" height="100%" fill="url(#turn)"/>
${shade}
<path fill="${hex(ROCK)}" fill-opacity=".62" d="${rocks}"/>
<path fill="${hex(FOREST)}" d="${forest(at, random)}"/>
<rect width="100%" height="100%" fill="url(#haze)"/>
<rect width="100%" height="100%" fill="${hex(HAZE)}" fill-opacity="${mountain.air}"/>
</g></g></svg>`
}

/** Room below the foot, to reach behind the nearest crest. */
const DEPTH = 100

/** The bare shape, which hides sun and moon behind a mountain that is itself half lost in haze. */
function drawShape({ outline: heights }) {
  const points = heights.map((up, i) => [px(i / (heights.length - 1)), py(up / 1000)])
  const bottom = HEIGHT + DEPTH
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${bottom}" width="${WIDTH}" height="${bottom}">
<linearGradient id="ends"><stop offset="0" stop-opacity="0"/><stop offset=".13"/><stop offset=".84"/><stop offset="1" stop-opacity="0"/></linearGradient>
<path fill="url(#ends)" d="${pathOf([[0, bottom], ...points, [WIDTH, bottom]])}"/>
</svg>
`
}

export const drawShapes = () => ({
  'st-helens-shape': drawShape(ST_HELENS),
  'mt-adams-shape': drawShape(ADAMS),
})

export const drawMountains = () => ({
  'st-helens-left': draw(ST_HELENS, -1),
  'st-helens-right': draw(ST_HELENS, 1),
  'mt-adams-left': draw(ADAMS, -1),
  'mt-adams-right': draw(ADAMS, 1),
})
