/**
 * Draws Mount St. Helens, Mount Adams and Mount Rainier for the far horizon, each once lit from the
 * left and once from the right.
 *
 * The outlines follow the real ones as seen from Portland's west hills. All pictures span 7 degrees
 * of the horizon at the same scale, so scene.css can show them side by side at their true sizes.
 * At this size a mountain is read by its outline and by its lit and shaded side. Inside there are
 * only a few soft folds, which fan out from the top as the real ribs do. A bright
 * rim on the lit side and a thin dark edge all around keep the outline crisp against the sky.
 */
import { clamp, createRandom, lerp, lineNoise } from './noise.mjs'
import { hex, MOUNTAIN } from './palette.mjs'
import { pathThrough } from './path.mjs'

const WIDTH = 1360
const HEIGHT = 264
/** Room below the foot, to reach behind the nearest crest. */
const DEPTH = 100
const BOTTOM = HEIGHT + DEPTH
const BASE = 0.138

/**
 * - outline: its height from left to right, in thousandths of the picture's height
 * - rim: the height at which the folds start
 * - divide: where the lit side turns into the shaded one, across, with the light on the left
 * - folds: ribs across the slope, how wide the shadow beside each is, and how far down it shows.
 *   Uneven on purpose. Even spacing turns any volcano into Mount Fuji.
 * - air: how much of it is lost in the air in between
 * - behind: the nearer mountain that covers part of it, and how far to the right that one stands, in
 *   widths of the picture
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
  divide: 0.56,
  folds: [
    { rib: 0.13, wide: 0.07, start: 0.2, end: 1 },
    { rib: 0.3, wide: 0.09, start: 0.05, end: 0.9 },
    { rib: 0.47, wide: 0.06, start: 0.3, end: 0.95 },
    { rib: 0.7, wide: 0.1, start: 0.08, end: 0.95 },
    { rib: 0.87, wide: 0.07, start: 0.25, end: 1 },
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
  divide: 0.5,
  folds: [
    { rib: 0.18, wide: 0.08, start: 0.25, end: 1 },
    { rib: 0.36, wide: 0.08, start: 0.05, end: 0.9 },
    { rib: 0.66, wide: 0.11, start: 0.04, end: 0.95 },
    { rib: 0.86, wide: 0.07, start: 0.2, end: 1 },
  ],
  air: 0.1,
}

/**
 * From elevation data: 166 km away and twice as far as Mount St. Helens, whose western shoulder
 * hides all but the top. That shoulder is not in the drawing, so the lower slopes fade out instead.
 */
const RAINIER = {
  seed: 14410,
  // prettier-ignore
  outline: [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 55, 102, 174, 263, 346, 419, 482,
    514, 539, 514, 508, 534, 587, 577, 552, 499, 435, 368, 325, 261, 224, 190, 145, 163, 174, 111,
    64, 26, 30, 41, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  rim: 0.49,
  divide: 0.52,
  folds: [
    { rib: 0.24, wide: 0.1, start: 0.1, end: 0.9 },
    { rib: 0.42, wide: 0.08, start: 0.02, end: 0.7 },
    { rib: 0.68, wide: 0.12, start: 0.05, end: 0.9 },
  ],
  air: 0.14,
  behind: { mountain: ST_HELENS, right: 0.407 },
}

const { snow: SNOW, shade: SHADE, edge: EDGE, forest: FOREST, haze: HAZE } = MOUNTAIN

const px = across => across * WIDTH
const py = up => (1 - up) * HEIGHT
const round = v => Math.round(v * 10) / 10
/** Lets both ends of an outline run out below the crest in front, so that no edge has to fade. */
const runOut = (up, x) => {
  const t = clamp(Math.min(x / 0.16, (1 - x) / 0.18))
  return lerp(-DEPTH / HEIGHT, up, t * (2 - t))
}
const pathOf = points => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}z`

const SAMPLES = 171

/** Turns (across, down) into a point of the picture, for one mountain. */
function shapeOf({ outline: heights, rim: RIM }) {
  const outline = Array.from({ length: SAMPLES }, (_, i) => {
    const place = (i / (SAMPLES - 1)) * (heights.length - 1)
    const before = Math.floor(place)
    const after = Math.min(before + 1, heights.length - 1)
    const x = i / (SAMPLES - 1)
    return [x, runOut(lerp(heights[before], heights[after], place - before) / 1000, x)]
  })
  const heightAt = x => {
    const place = clamp(x) * (SAMPLES - 1)
    const before = Math.min(Math.floor(place), SAMPLES - 2)
    return lerp(outline[before][1], outline[before + 1][1], place - before)
  }
  const summit = outline.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
  /** Where the outline crosses a height on the way from the summit to one end. */
  const crossing = (up, side) => {
    for (let x = summit; x >= 0 && x <= 1; x += side * 0.001) if (heightAt(x) <= up) return x
    return side < 0 ? 0 : 1
  }
  const leftOf = up => crossing(up, -1)
  const rightOf = up => crossing(up, 1)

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
  return { outline, at, heightAt }
}

/** The shadow beside a rib: it opens downhill from a point, then thins out again. */
function fold(at, random, { from, to, start, end }) {
  const noise = lineNoise(1 + Math.floor(random() * 1e6))
  const steps = 26
  const rib = []
  const edge = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const down = lerp(start, end, t)
    const wander = 0.006 * noise(t * 3 + 40)
    rib.push(at(from + wander, down))
    edge.push(at(lerp(from, to, Math.sin(Math.PI * Math.pow(t, 0.8))) + wander, down))
  }
  return pathOf([...rib, ...edge.reverse()])
}

/** Everything on the side away from the light, from the divide to the outline. */
function shadedSide(at, random, divide, sun) {
  const noise = lineNoise(1 + Math.floor(random() * 1e6))
  const edge = []
  for (let i = 0; i <= 40; i++) {
    const down = lerp(-0.1, 1, i / 40)
    edge.push(at(divide + 0.05 * noise(down * 4 + 20) + 0.02 * noise(down * 11), down))
  }
  const far = sun < 0 ? WIDTH : 0
  return pathOf([...edge, [far, BOTTOM], [far, 0]])
}

/**
 * The forested lower slopes. Trees thin out uphill, so three ragged edges lie over each other, the
 * highest the faintest, instead of one line between snow and forest.
 */
const TREELINES = [
  { down: 0.71, reach: 0.2, opacity: 0.28 },
  { down: 0.8, reach: 0.16, opacity: 0.45 },
  { down: 0.89, reach: 0.12, opacity: 1 },
]
function forest(at, random) {
  return TREELINES.map(({ down, reach, opacity }) => {
    const noise = lineNoise(1 + Math.floor(random() * 1e6))
    const points = []
    for (let i = 0; i <= 320; i++) {
      const across = lerp(-0.05, 1.05, i / 320)
      const edge =
        noise(across * 9 + 60) * 0.5 + noise(across * 31 + 90) * 0.3 + noise(across * 90) * 0.2
      points.push(at(across, down + reach * edge))
    }
    const slopes = pathOf([...points, [WIDTH, BOTTOM], [0, BOTTOM]])
    return `<path fill="${hex(FOREST)}" fill-opacity="${opacity}" d="${slopes}"/>`
  }).join('')
}

const silhouetteOf = mountain =>
  pathOf([
    [0, BOTTOM],
    ...shapeOf(mountain).outline.map(([x, up]) => [px(x), py(up)]),
    [WIDTH, BOTTOM],
  ])

/** The height at which the slopes of a mountain behind another one have faded out. */
const FADED = 0.15
/** What shows of a mountain behind another one: neither that one's shape nor the lower slopes. */
const showing = ({ mountain, right }, silhouette = silhouetteOf(mountain)) =>
  `<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${py(0.4)}" y2="${py(FADED)}"><stop stop-color="#fff"/><stop offset="1"/></linearGradient><mask id="showing" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDTH}" height="${BOTTOM}"><path fill="url(#fade)" d="M0 0H${WIDTH}V${BOTTOM}H0z"/><path transform="translate(${round(right * WIDTH)})" d="${silhouette}"/></mask>`

/** `sun` is -1 with the light on the left and 1 with the light on the right. */
function draw(mountain, sun) {
  const { at } = shapeOf(mountain)
  const { behind } = mountain
  const random = createRandom(mountain.seed)
  const silhouette = silhouetteOf(mountain)
  const divide = sun < 0 ? mountain.divide : 1 - mountain.divide
  const folds = mountain.folds
    .map(({ rib, wide, start, end }) =>
      fold(at, random, { from: rib, to: rib - sun * wide, start, end })
    )
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${BOTTOM}" width="${WIDTH}" height="${BOTTOM}">
<defs>
<clipPath id="outline"><path d="${silhouette}"/></clipPath>
<filter id="soft" x="-5%" width="110%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="crisp" x="-5%" width="110%"><feGaussianBlur stdDeviation="1.6"/></filter>
<linearGradient id="lit" gradientUnits="userSpaceOnUse" x1="${px(divide + sun * 0.15)}" x2="${px(divide)}"><stop offset="0" stop-color="${hex(SNOW)}"/><stop offset="1" stop-color="${hex(SNOW)}" stop-opacity="0"/></linearGradient>
<linearGradient id="haze" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${py(0.5)}" y2="${py(0.05)}"><stop offset="0" stop-color="${hex(HAZE)}" stop-opacity="0"/><stop offset="1" stop-color="${hex(HAZE)}" stop-opacity=".45"/></linearGradient>
</defs>
${behind ? `${showing(behind)}<g mask="url(#showing)">` : ''}<g clip-path="url(#outline)">
<rect width="100%" height="100%" fill="${hex(SNOW)}"/>
<g filter="url(#soft)" fill="${hex(SHADE)}">
<path fill-opacity=".55" d="${shadedSide(at, random, divide, sun)}"/>
<path fill-opacity=".34" d="${folds}"/>
<path fill="none" stroke="url(#lit)" stroke-width="44" d="${silhouette}"/>
</g>
${behind ? '' : `${forest(at, random)}<rect width="100%" height="100%" y="${py(0.2)}" fill="${hex(FOREST)}"/>`}
<rect width="100%" height="100%" fill="url(#haze)"/>
<rect width="100%" height="100%" fill="${hex(HAZE)}" fill-opacity="${mountain.air}"/>
<path fill="none" stroke="${hex(EDGE)}" stroke-width="10" stroke-opacity=".62" filter="url(#crisp)" d="${silhouette}"/>
</g>${behind ? '</g>' : ''}</svg>`
}

/** The bare shape, which hides sun and moon behind a mountain that is itself half lost in haze. */
function drawShape({ outline: heights, behind }) {
  const points = heights.map((up, i) => {
    const x = i / (heights.length - 1)
    return [px(x), py(runOut(up / 1000, x))]
  })
  let content = `<path d="${pathThrough([[0, BOTTOM], ...points, [WIDTH, BOTTOM]])}"/>`
  if (behind) {
    // Only as much of both outlines as shows. The ends of what is left are out of sight as well.
    const from = points.findIndex(([, y]) => y < py(FADED)) - 1
    const to = points.findLastIndex(([, y]) => y < py(FADED)) + 1
    const shown = points.slice(from, to + 1)
    const nearer = shapeOf(behind.mountain).outline.map(([x, up]) => [px(x), py(up)])
    const end = nearer.findIndex(([x]) => x + round(behind.right * WIDTH) > points[to][0])
    const hidden = [...nearer.slice(0, end + 1), [nearer[end][0], BOTTOM]]
    content = `${showing(behind, pathThrough(hidden))}<path mask="url(#showing)" d="${pathThrough(shown)}"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${BOTTOM}" width="${WIDTH}" height="${BOTTOM}">${content}</svg>
`
}

/** Leaves out every point of a line that lies closer than `error` to the line without it. */
function simplify(points, error) {
  const [[x0, y0], [x1, y1]] = [points[0], points.at(-1)]
  const off = points.map(
    ([x, y]) => Math.abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / Math.hypot(x1 - x0, y1 - y0)
  )
  const farthest = off.indexOf(Math.max(...off))
  if (off[farthest] < error) return [points[0], points.at(-1)]
  return [
    ...simplify(points.slice(0, farthest + 1), error).slice(0, -1),
    ...simplify(points.slice(farthest), error),
  ]
}

/** The skyline alone, as far down as the mountain shows, for the dotted line that scene.css shows in bad weather. */
function skylineOf(mountain) {
  const { behind } = mountain
  const nearer = behind && shapeOf(behind.mountain)
  // It ends just above the line of a nearer mountain, so that the two never cross.
  const lowest = x =>
    behind ? Math.max(0.25, x < behind.right ? 0 : nearer.heightAt(x - behind.right) + 0.04) : 0
  const points = shapeOf(mountain).outline.filter(([x, up]) => up >= lowest(x))
  const line = simplify(
    points.map(([x, up]) => [px(x), py(up)]),
    3
  )
  return pathThrough(line.map(point => point.map(Math.round))).slice(0, -1)
}

export const drawSkylines = () => ({
  viewBox: `0 0 ${WIDTH} ${BOTTOM}`,
  'st-helens': skylineOf(ST_HELENS),
  'mt-adams': skylineOf(ADAMS),
  'mt-rainier': skylineOf(RAINIER),
})

export const drawShapes = () => ({
  'st-helens-shape': drawShape(ST_HELENS),
  'mt-adams-shape': drawShape(ADAMS),
  'mt-rainier-shape': drawShape(RAINIER),
})

export const drawMountains = () => ({
  'st-helens-left': draw(ST_HELENS, -1),
  'st-helens-right': draw(ST_HELENS, 1),
  'mt-adams-left': draw(ADAMS, -1),
  'mt-adams-right': draw(ADAMS, 1),
  'mt-rainier-left': draw(RAINIER, -1),
  'mt-rainier-right': draw(RAINIER, 1),
})
