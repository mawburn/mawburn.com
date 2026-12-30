/** Draws the forested ridges as SVG strings: every tree is a jagged path of its own. */
import { clamp, createRandom, lerp, lineNoise } from './noise.mjs'
import { COLORS, hex, mix, RIDGES } from './palette.mjs'
import { across, HEIGHT, height as heightOf, SKYLINES, WIDTH } from './view.mjs'
import { loosen, pack, sheet } from './wind.mjs'

let random = createRandom(1)
const between = (a, b) => a + (b - a) * random()
const randomNoise = (offset = 1) => lineNoise(offset + Math.floor(random() * 1e6))

/** A smooth curve through control points, as a function of x. */
const spline = points => x => {
  let i = 0
  while (i < points.length - 2 && x > points[i + 1][0]) i++
  const point = k => points[clamp(k, 0, points.length - 1)]
  const [x1, y1] = point(i)
  const [x2, y2] = point(i + 1)
  const span = x2 - x1
  const t = clamp((x - x1) / span)
  const slope1 = ((y2 - point(i - 1)[1]) / (x2 - point(i - 1)[0])) * span
  const slope2 = ((point(i + 2)[1] - y1) / (point(i + 2)[0] - x1)) * span
  const t2 = t * t
  const t3 = t2 * t
  return (
    (2 * t3 - 3 * t2 + 1) * y1 +
    (t3 - 2 * t2 + t) * slope1 +
    (-2 * t3 + 3 * t2) * y2 +
    (t3 - t2) * slope2
  )
}

const half = v => Math.round(v * 2) / 2

/**
 * A closed path on half pixels. All shapes wind the same way, so overlapping boughs add up
 * instead of cutting holes in each other.
 */
function path(points) {
  let area = 0
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]
    area += a[0] * b[1] - b[0] * a[1]
  })
  const [first, ...rest] = area < 0 ? [...points].reverse() : points
  let x = half(first[0])
  let y = half(first[1])
  let d = `M${x} ${y}l`
  for (const point of rest) {
    const nextX = half(point[0])
    const nextY = half(point[1])
    if (nextX === x && nextY === y) continue
    d += `${nextX - x} ${nextY - y} `
    x = nextX
    y = nextY
  }
  return `${d}z`
}

/** Luck that depends only on the place, so that snow changes nothing about the trees. */
const luckAt = (x, y) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return v - Math.floor(v)
}

/**
 * One Douglas fir with its foot at (x, y). Boughs are uneven in length and pitch, rise near the
 * leader, droop lower down and carry ragged hanging twigs.
 *
 * Returns its parts from the top down, each with the snow that lies on it.
 */
function fir(
  x,
  y,
  height,
  { slim = between(0.3, 0.46), bare = 0.04, snag = false, load = 1 } = {}
) {
  const parts = []
  const big = clamp((height - 90) / 160)
  const reach = (height * slim) / 2
  const lean = between(-0.018, 0.018) * height
  const gap = Math.min(Math.max(2.1, height / between(34, 44)), between(4.2, 5.2))
  const leftNoise = randomNoise()
  const rightNoise = randomNoise()
  const droopNoise = randomNoise()
  const taper = between(0.66, 0.95)
  const fullness = between(1, 1.35)
  const top = y - height
  const trunkAt = t => x + lean * (1 - t) + Math.sin(t * 5 + slim * 40) * height * 0.003
  const trunk = Math.max(0.7, height * 0.009)
  const leader = between(0.028, 0.05)

  parts.push({
    shape: path([
      [trunkAt(0), top],
      [trunkAt(leader) + 0.5 + big * 0.5, top + leader * height],
      [trunkAt(0.5) + trunk * 0.6, y - height / 2],
      [trunkAt(1) + trunk, y + 4],
      [trunkAt(1) - trunk, y + 4],
      [trunkAt(0.5) - trunk * 0.6, y - height / 2],
      [trunkAt(leader) - 0.5 - big * 0.5, top + leader * height],
    ]),
    snow: '',
  })

  let t = leader * 0.55
  while (t < 1 - bare) {
    for (const side of [-1, 1]) {
      const noise = side < 0 ? leftNoise : rightNoise
      const profile = Math.pow(t, taper) * (t > 0.82 ? 1 - (t - 0.82) * 1.1 : 1)
      const uneven = 1 + 0.34 * noise(t * 6) + 0.24 * noise(t * 26 + 9)
      let length = reach * profile * uneven * between(0.6, 1.16) + height * 0.004 + 0.4
      const luck = random()
      if (luck < (snag ? 0.5 : 0.1)) length *= between(0.3, 0.6)
      else if (luck > 0.95) length *= between(1.1, 1.3)

      const droop =
        lerp(-0.62, 0.5, Math.pow(t, 0.5)) + between(-0.13, 0.13) + 0.1 * droopNoise(t * 9)
      const thick =
        gap * fullness * lerp(0.45, 1.1, Math.sqrt(t)) * lerp(1, between(0.7, 1.15), big)
      const y0 = top + t * height + between(-0.4, 0.4) * gap
      const x0 = trunkAt(t)
      const lift = length * between(0.05, 0.2) * clamp(t * 1.8)
      const px = u => x0 + side * length * u
      const py = u => y0 + length * droop * u - lift * u * u * 1.3

      // Heaped along the upper side, thinning out before the tip. Many boughs have shed theirs.
      const depth = thick * load * lerp(0.55, 1.15, luckAt(x0, y0))
      const inner = height < 60 ? x0 : px(0.07) + side * trunk
      const snow =
        luckAt(y0, x0) < 0.3
          ? ''
          : path([
              // The trunk stays dark.
              [inner, y0 - thick * 0.6],
              [px(0.45), py(0.45) - thick * 0.2 - depth * 0.3],
              [px(0.96), py(0.96) - 0.2],
              [px(0.74), py(0.74) + depth * 0.34],
              [px(0.4), py(0.4) + depth * 0.42],
              [inner, y0 - thick * 0.6 + depth * 0.6],
            ])

      if (length < 3.2) {
        parts.push({
          shape: path([
            [x0, y0 - thick * 0.5],
            [px(1), py(1)],
            [x0, y0 + thick * 0.8],
          ]),
          snow,
        })
        continue
      }

      const points = [[x0, y0 - thick * 0.6]]
      if (length > 14) {
        points.push(
          [px(0.3), py(0.3) - thick * 0.42],
          [px(0.62), py(0.62) - thick * 0.2 - between(0, 0.8)],
          [px(0.66), py(0.68)],
          [px(0.86), py(0.86) - between(0.3, 1.1)]
        )
      } else {
        points.push([px(0.5), py(0.5) - thick * 0.26])
      }
      points.push([px(1), py(1)])

      const twigs = clamp(Math.round(length / 4), 1, 11)
      for (let k = 0; k < twigs; k++) {
        const u = 1 - (k + 0.55) / (twigs + 0.6) + between(-0.03, 0.03)
        const hang = thick * between(0.35, 1.45) * lerp(0.4, 1.3, Math.pow(1 - u, 0.7))
        points.push(
          [px(u + 0.02), py(u + 0.02) + hang * 0.3 + 0.4],
          [px(u - 0.35 / twigs), py(u) + hang]
        )
      }
      points.push([px(0.1), y0 + thick * 1.5], [x0, y0 + thick * 1.6])
      parts.push({ shape: path(points), snow })
    }
    t += (gap / height) * between(0.7, 1.3)
  }
  return parts
}

/** A row of trees along `line`, in clumps, with the odd taller tree standing out. */
function row(
  line,
  { height: [low, high], gap, clump = 0.6, tall = 0.05, slim, sink = 0.55, load, scaleAt = () => 1 }
) {
  const wide = randomNoise(7)
  const fine = randomNoise(7)
  const trees = []
  let x = -60 + between(0, gap)
  while (x < WIDTH + 60) {
    const crowd = 0.5 + 0.5 * (wide(x / (gap * 9)) * 0.6 + fine(x / (gap * 3)) * 0.4)
    let height = lerp(low, high, clamp(lerp(random(), crowd, clump)))
    let sunk = sink * between(0.8, 1.15)
    if (random() < tall) {
      height *= between(1.18, 1.4)
      sunk *= 0.8
    } else if (random() < 0.22) {
      height *= between(0.62, 0.8)
    }
    height *= scaleAt(x)
    const options = { bare: sunk * 0.72, load }
    if (slim) options.slim = between(...slim)
    if (random() < 0.03) options.snag = true
    trees.push(Object.assign(fir(x, line(x) + height * sunk, height, options), { x }))
    x += gap * between(0.45, 1.55) * lerp(0.75, 1.1, scaleAt(x))
  }
  return trees
}

const outlineOf = trees => trees.flatMap(parts => parts.map(({ shape }) => shape)).join('')

/** Trees in black, each covering those behind it, with their snow in white. */
function snowOn(trees) {
  const paint = (color, d) => (d ? `<path fill="${color}" d="${d}"/>` : '')
  return trees
    .map(([, ...boughs]) =>
      boughs.length < 44
        ? paint('#000', outlineOf([boughs])) +
          paint('#fff', boughs.map(({ snow }) => snow).join(''))
        : // From the bottom up, so that every bough hangs over the snow on the one below.
          boughs
            .toReversed()
            .map(({ shape, snow }) => paint('#000', shape) + paint('#fff', snow))
            .join('')
    )
    .join('')
}

/** Lost in the mist from one height down to the other. */
const thawGradient = ([from, to]) =>
  `<linearGradient id="thaw" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${from}" y2="${to}"><stop offset="0" stop-opacity="0"/><stop offset="1" /></linearGradient>`
const thaw = range => `${thawGradient(range)}<rect width="100%" height="100%" fill="url(#thaw)"/>`

/** A real skyline as control points. `trees` is how far the treetops stand above the line. */
const terrain = (skyline, trees = 0) =>
  skyline.map(([bearing, up]) => [across(bearing), heightOf(up) + trees])

/** Everything below `line`, filled. */
function ground(line, step = 16) {
  const points = [[-10, HEIGHT + 2]]
  for (let x = -10; x <= WIDTH + 10; x += step) points.push([x, line(x)])
  points.push([WIDTH + 10, HEIGHT + 2])
  return path(points)
}

function wobble(seed, amount, length) {
  const slow = lineNoise(seed)
  const quick = lineNoise(seed + 99)
  return x => slow(x / length + 50) * amount + quick(x / (length * 0.37) + 50) * amount * 0.4
}

/**
 * The snow of a row some of whose trees move: theirs is left here only where it lies below the
 * ground line, which they barely move and are hidden behind.
 */
function snowUnder(trees, loose, line, id) {
  const under = `<clipPath id="${id}"><path d="${ground(line)}"/></clipPath>`
  const paint = tree =>
    loose.has(tree) ? `<g clip-path="url(#${id})">${snowOn([tree])}</g>` : snowOn([tree])
  return under + trees.map(paint).join('')
}

/** The sheet of a layer's moving trees and of the snow on them, painted as in the layer. */
function moving(sprites, { defs = '', fill, snow }) {
  const size = pack(sprites)
  const lost = ({ x, y, w, h }) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#thaw)"/>`
  return {
    ...size,
    sprites,
    picture: sheet(size, sprites, defs, ({ trees }) => {
      return `<path fill="${fill}" d="${outlineOf(trees)}"/>`
    }),
    snow:
      snow &&
      sheet(size, sprites, thawGradient(snow.thaw), sprite => snowOn(sprite.trees) + lost(sprite)),
  }
}

const svg = body =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">${body}</svg>`

/** A forested slope: its crest, then rows of trees below it, each a shade deeper, down into mist. */
function slope({
  seed,
  points,
  wave,
  rows,
  drop,
  height,
  gap,
  colors,
  fade: [fadeTop, fadeEnd],
  snow,
  wind,
}) {
  random = createRandom(seed)
  const crest = spline(points)
  const sway = wobble(seed, ...wave)
  let body = ''
  let white = ''
  let swaying
  for (let i = 0; i < rows; i++) {
    const rough = wobble(seed * 7 + i * 13, i ? height[1] * 0.28 : 0, gap * 14)
    const scale = 1 + 0.08 * i
    const line = x => crest(x) + sway(x) + drop * i * (1 + i * 0.12) + rough(x)
    const color = mix(colors.top, colors.deep, rows > 1 ? i / (rows - 1) : 0)
    const stops = Array.from({ length: 7 }, (_, k) => {
      const shade = hex(mix(color, colors.mist, k / 6))
      return `<stop offset="${k / 6}" stop-color="${shade}"/>`
    })
    const trees = row(line, {
      height: height.map(h => h * scale),
      gap: gap * scale,
      slim: [0.4, 0.58],
      sink: 0.5,
      load: snow?.load,
    })
    // Only the skyline moves, the row behind all the others.
    const loosened = i === 0 && wind && loosen(trees, line, wind)
    body += `<linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${fadeTop + drop * i * 0.75}" y2="${fadeEnd + drop * i * 0.25}">${stops.join('')}</linearGradient>`
    body += `<path fill="url(#g${i})" d="${ground(line, 14)}"/><path fill="url(#g${i})" d="${outlineOf(loosened ? loosened.still : trees)}"/>`
    if (snow) {
      const boughs = loosened ? snowUnder(trees, loosened.loose, line, 'under') : snowOn(trees)
      white += `<path d="${ground(line, 14)}"/>${boughs}`
    }
    if (loosened) {
      const defs = body.match(/<linearGradient id="g0".*?<\/linearGradient>/)[0]
      swaying = moving(loosened.sprites, { defs, fill: 'url(#g0)', snow })
    }
  }
  return { picture: svg(body), snow: snow && svg(white + thaw(snow.thaw)), wind: swaying }
}

/** A plain silhouette in one color: a floor of small trees with taller ones standing on it. */
function silhouette({ seed, points, wave, color, trees, snow, wind }) {
  random = createRandom(seed)
  const crest = spline(points)
  const sway = wobble(...wave)
  const line = x => crest(x) + sway(x)
  const rows = trees.map(options => row(line, { ...options, load: snow?.load }))
  const loosened = wind && loosen(rows[wind.row], line, wind)
  const still = loosened ? rows.with(wind.row, loosened.still) : rows
  const boughs = rows.map((row, i) =>
    loosened && i === wind.row ? snowUnder(row, loosened.loose, line, 'under') : snowOn(row)
  )
  return {
    picture: svg(
      `<path fill="${hex(color)}" d="${ground(line)}${still.map(outlineOf).join('')}"/>`
    ),
    snow: snow && svg(boughs.join('') + thaw(snow.thaw)),
    wind: loosened && moving(loosened.sprites, { fill: hex(color), snow }),
  }
}

/**
 * The hills of the real view, back to front, and invented trees close by. Each has a picture, and
 * the nearer ones a dusting of snow on their boughs, white on black: how thick it lies, and the
 * heights between which it is lost towards the foot.
 */
export const drawLayers = () => ({
  'hill-1': slope({
    seed: 11,
    points: terrain(SKYLINES.foothills, 3),
    wave: [2, 190],
    rows: 1,
    drop: 0,
    height: [3, 7],
    gap: 2.2,
    colors: RIDGES.farthest,
    fade: [140, 300],
  }),
  'hill-2': slope({
    seed: 22,
    points: terrain(SKYLINES.acrossTheValley, 14),
    wave: [4, 170],
    rows: 3,
    drop: 22,
    height: [18, 34],
    gap: 3.6,
    colors: RIDGES.far,
    fade: [190, 480],
  }),
  'hill-3': slope({
    seed: 33,
    points: terrain(SKYLINES.ravine),
    wave: [8, 200],
    rows: 4,
    drop: 32,
    height: [36, 68],
    gap: 6.6,
    colors: RIDGES.middle,
    fade: [340, 640],
    snow: { load: 0.6, thaw: [470, 600] },
  }),
  'hill-4': slope({
    seed: 44,
    points: terrain(SKYLINES.slope),
    wave: [10, 230],
    rows: 4,
    drop: 42,
    height: [70, 130],
    gap: 12,
    colors: RIDGES.near,
    fade: [330, 700],
    snow: { load: 0.5, thaw: [470, 610] },
    wind: { clump: 120 },
  }),
  // The ridge you stand on is exactly the page's background color, so the picture has no edge.
  'hill-5': silhouette({
    seed: 66,
    points: [
      [0, 536],
      [500, 578],
      [1100, 616],
      [1600, 610],
      [2100, 574],
      [2560, 530],
    ],
    wave: [61, 7, 200],
    color: COLORS.ground,
    snow: { load: 0.45, thaw: [430, 580] },
    // The tall trees of the last row.
    wind: { row: 2, minHeight: 80 },
    trees: [
      { height: [26, 92], gap: 11, sink: 0.45, slim: [0.36, 0.54], clump: 0.9, tall: 0.02 },
      { height: [70, 150], gap: 62, sink: 0.3, slim: [0.32, 0.44], clump: 0.3 },
      {
        height: [140, 340],
        gap: 46,
        clump: 0.35,
        tall: 0.1,
        slim: [0.27, 0.4],
        sink: 0.2,
        // Tall trees frame the sides and leave the middle of the valley open.
        scaleAt: x =>
          lerp(0.26, 1, Math.pow(Math.max(clamp((1010 - x) / 460), clamp((x - 1620) / 420)), 1.1)),
      },
    ],
  }),
  // The next ridge closer, at the foot of every page.
  treeline: silhouette({
    seed: 77,
    points: [
      [0, 560],
      [700, 590],
      [1400, 560],
      [2000, 596],
      [2560, 566],
    ],
    wave: [71, 8, 240],
    color: COLORS['ground-deep'],
    trees: [
      { height: [40, 130], gap: 15, sink: 0.45, slim: [0.36, 0.52], clump: 0.9 },
      {
        height: [120, 300],
        gap: 58,
        clump: 0.3,
        sink: 0.2,
        slim: [0.28, 0.4],
        scaleAt: (
          noise => x =>
            clamp(0.62 + 0.62 * noise(x / 210 + 40), 0.24, 1)
        )(lineNoise(777)),
      },
    ],
  }),
})
