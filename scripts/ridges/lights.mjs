/**
 * Draws the lights of the city as a small SVG in the drawing's own units.
 *
 * Every lamp has a place on the map and is seen from Portland's west hills, on the same scale as the
 * mountains in scene.css. Downtown is out of view to the right. What shows is the industrial flats
 * and the river through a gap in the hills, North and Northeast Portland behind them, then the dark
 * lowlands along the Columbia with the airport, and the thin line of Vancouver, Washington.
 */
import { clamp, createRandom, lerp } from './noise.mjs'
import { hex, LAMP_GLOW, LAMPS } from './palette.mjs'
import { tidy } from './path.mjs'
import { across, HEIGHT, height, SKYLINES, WIDTH } from './view.mjs'

/** The viewpoint, roughly, and how high it is in meters. */
const VIEW = { north: 45.52, east: -122.74, up: 299 }
const KM_NORTH = 111.2
const KM_EAST = 77.9

const degrees = v => (v * 180) / Math.PI
const round = v => Math.round(v * 10) / 10

/** The direction of a lamp, its degrees above eye level, and how far away it is. */
export function project(north, east, up) {
  const n = (north - VIEW.north) * KM_NORTH
  const e = (east - VIEW.east) * KM_EAST
  const km = Math.hypot(n, e)
  const curve = ((km * km * 1000) / (2 * 6371)) * 0.87
  const dip = degrees(Math.atan((VIEW.up - up + curve) / (km * 1000)))
  return { bearing: degrees(Math.atan2(e, n)), up: -dip, km }
}

/** Whether the hill across the valley leaves a lamp in view. */
export function isInView({ bearing, up }) {
  const after = SKYLINES.acrossTheValley.findIndex(([at]) => at > bearing)
  if (after < 1) return false
  const [a, b] = [SKYLINES.acrossTheValley[after - 1], SKYLINES.acrossTheValley[after]]
  return up > lerp(a[1], b[1], (bearing - a[0]) / (b[0] - a[0]))
}

/** Streets as [from north, from east, to north, to east], and how many lamps show on each. */
const STREETS = [
  // North to south: Greeley, Interstate, MLK, 15th, 33rd, 42nd, 60th, 82nd.
  { line: [45.552, -122.697, 45.58, -122.7], lamps: 24 },
  { line: [45.54, -122.681, 45.584, -122.687], lamps: 49 },
  { line: [45.535, -122.6616, 45.584, -122.6616], lamps: 49 },
  { line: [45.535, -122.651, 45.576, -122.651], lamps: 34 },
  { line: [45.535, -122.631, 45.576, -122.631], lamps: 24 },
  { line: [45.54, -122.62, 45.576, -122.62], lamps: 23 },
  { line: [45.54, -122.602, 45.57, -122.602], lamps: 19 },
  { line: [45.54, -122.579, 45.572, -122.579], lamps: 19 },
  // West to east: Fremont, Killingsworth, Rosa Parks, Lombard.
  { line: [45.548, -122.675, 45.548, -122.58], lamps: 46 },
  { line: [45.5627, -122.697, 45.5627, -122.57], lamps: 65 },
  { line: [45.5699, -122.7, 45.5699, -122.655], lamps: 27 },
  { line: [45.577, -122.72, 45.577, -122.6], lamps: 53 },
]

/** How often each color of palette.mjs appears, by kind of place. */
const MIXES = {
  street: { white: 0.5, sodium: 0.24, warm: 0.17, red: 0.06, green: 0.03 },
  homes: { warm: 0.5, white: 0.27, sodium: 0.2, red: 0.03 },
  industry: { sodium: 0.42, white: 0.42, warm: 0.1, red: 0.06 },
  airport: { blue: 0.6, white: 0.25, green: 0.08, red: 0.07 },
}

/** Neighborhoods as [south, west, north, east], their height, and how many lamps show in each. */
const AREAS = [
  // Through the gap: the industrial flats on this side of the river, and Albina on the other.
  { box: [45.534, -122.715, 45.55, -122.69], up: 12, lamps: 170, kind: 'industry' },
  { box: [45.534, -122.69, 45.55, -122.672], up: 25, lamps: 110, kind: 'industry' },
  { box: [45.548, -122.7, 45.58, -122.58], up: 55, lamps: 209 },
  // The lowlands stay dark but for a few warehouses, the airport and the interstate.
  { box: [45.586, -122.7, 45.6, -122.58], up: 6, lamps: 24, kind: 'industry' },
  { box: [45.586, -122.612, 45.592, -122.575], up: 8, lamps: 34, kind: 'airport' },
  // Vancouver: its waterfront, and the suburbs behind it.
  { box: [45.618, -122.69, 45.632, -122.6], up: 30, lamps: 84 },
  { box: [45.632, -122.69, 45.7, -122.52], up: 75, lamps: 122 },
]

export function placeLamps(random) {
  const lamps = []
  const add = (north, east, up, kind) => {
    const lamp = project(north, east, up)
    if (!isInView(lamp)) return
    const near = clamp((15 - lamp.km) / 11)
    lamps.push({ x: across(lamp.bearing), y: height(lamp.up), near, kind })
  }
  for (const { line, lamps: count } of STREETS) {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5 + 0.7 * (random() - 0.5)) / count
      const stray = 0.0006 * (random() - 0.5)
      add(lerp(line[0], line[2], t) + stray, lerp(line[1], line[3], t) + stray, 55, 'street')
    }
  }
  for (const { box, up, lamps: count, kind = 'homes' } of AREAS) {
    for (let i = 0; i < count; i++) {
      add(lerp(box[0], box[2], random()), lerp(box[1], box[3], random()), up, kind)
    }
  }
  return lamps
}

export const SEED = 503

/**
 * Air between flickers a distant lamp: most of the far ones, few of the near ones. Each of these
 * gets one of several layers, which scene.css dims at unrelated moments.
 */
const FAR = 0.35
const FAR_LAYERS = 3
/** The band below eye level that holds every lamp, so that the layers stay small. */
const BAND = { top: 192, height: 256 }

function twinkleLayer(near, random) {
  const isFar = near < FAR
  if (random() >= (isFar ? 0.7 : 0.16)) return 0
  return isFar ? 1 + Math.floor(random() * FAR_LAYERS) : FAR_LAYERS + 1
}

/**
 * People turn their lights on and off: the lamps of homes that neither twinkle nor have a halo, but
 * only some of the far ones, which hardly show. Red ones are beacons.
 */
const FAR_HOMES = 0.35
const isSwitched = ({ kind, near }, lamp, luck) =>
  kind === 'homes' && lamp !== 'red' && luck < (near < FAR ? FAR_HOMES : 1)

function pick(mix, luck) {
  let sum = 0
  return Object.keys(mix).find(color => (sum += mix[color]) > luck) ?? Object.keys(mix)[0]
}

/** Dots of a round pen, each placed from the one before to keep the file small. */
function dots(places) {
  let from = [0, 0]
  return places
    .sort((a, b) => a[0] - b[0])
    .map(([x, y], i) => {
      const [dx, dy] = [round(x - from[0]), round(y - from[1])]
      from = [x, y]
      return `${i ? 'm' : 'M'}${dx}${dy < 0 ? '' : ' '}${dy}h0`
    })
    .join('')
}

/** In the order of the pens, which shows where lamps overlap. */
const paths = pens =>
  `<g stroke="${hex(LAMPS.white)}" stroke-linecap="round">${[...pens].map(([pen, places]) => `<path ${pen} d="${tidy(dots(places))}"/>`).join('')}</g>`

const svg = (top, height, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${WIDTH} ${height}" width="${WIDTH}" height="${height}">${content}</svg>
`

/**
 * Lamps are dots of a round pen, sorted into a few pens by color, width and strength. Returns the
 * files by name, the steady lights and the layers that twinkle over them, and the lamps that go on
 * and off by color, each as [x, y, width, strength], which are in none of the files.
 */
export function drawLights() {
  const random = createRandom(SEED)
  // Its own numbers, so that choosing layers moves and recolors no lamp.
  const flicker = createRandom(911)
  const habits = createRandom(1207)
  const homes = {}
  const layers = Array.from({ length: FAR_LAYERS + 2 }, () => new Map())
  const halos = {}
  for (const place of placeLamps(random)) {
    const { x, y, near, kind } = place
    const isStreet = kind === 'street'
    const lamp = pick(MIXES[kind], random())
    // Far away no single lamp stands out.
    const isBright = near > 0.3 && random() < (isStreet ? 0.13 : 0.06)
    const width = isBright ? lerp(2.2, 3.8, near) : lerp(1.4, 2.8, near) * lerp(0.8, 1.15, random())
    const strength = isBright ? 1 : lerp(0.85, 1, near) * (isStreet ? 1 : 0.8)
    const opacity = strength.toFixed(1) === '1.0' ? '' : ` opacity="${tidy(strength.toFixed(1))}"`
    // The commonest color is the group's.
    const color = lamp === 'white' ? '' : `stroke="${hex(LAMPS[lamp])}" `
    const pen = `${color}stroke-width="${width.toFixed(1)}"${opacity}`
    // A lamp with a halo stays steady with it.
    const layer = isBright ? 0 : twinkleLayer(near, flicker)
    if (layer === 0 && !isBright && isSwitched(place, lamp, habits())) {
      homes[lamp] ??= []
      homes[lamp].push([round(x), round(y), Number(width.toFixed(1)), Number(strength.toFixed(1))])
      continue
    }
    const pens = layers[layer]
    if (!pens.has(pen)) pens.set(pen, [])
    pens.get(pen).push([round(x), round(y)])
    const reach = round(lerp(6, 12, near))
    // Some at the right edge stand beyond it.
    if (isBright && x - reach < WIDTH) {
      halos[lamp] = `${halos[lamp] ?? ''}<circle cx="${round(x)}" cy="${round(y)}" r="${reach}"/>`
    }
  }
  const fade = (id, color, stops) =>
    `<radialGradient id="${id}">${stops.map(([offset, opacity]) => `<stop${offset ? ` offset="${tidy(offset)}"` : ''} stop-color="${hex(color)}" stop-opacity="${tidy(opacity)}"/>`).join('')}</radialGradient>`
  const glow = fade('glow', LAMP_GLOW, [
    [0, 0.36],
    [0.35, 0.24],
    [0.7, 0.07],
    [1, 0],
  ])
  const halo = Object.keys(halos)
    .map(lamp =>
      fade(lamp, LAMPS[lamp], [
        [0, 0.5],
        [0.4, 0.17],
        [1, 0],
      ])
    )
    .join('')
  const halosByColor = Object.entries(halos)
    .map(([lamp, circles]) => `<g fill="url(#${lamp})">${circles}</g>`)
    .join('')

  const [steady, ...twinkling] = layers
  const files = {
    'portland-lights.svg': svg(
      0,
      HEIGHT,
      `${glow}${halo}
<ellipse cx="1800" cy="296" rx="800" ry="110" fill="url(#glow)"/>
${halosByColor}
${paths(steady)}`
    ),
  }
  twinkling.forEach((pens, i) => {
    files[`portland-lights-twinkle-${i + 1}.svg`] = svg(BAND.top, BAND.height, paths(pens))
  })
  return { files, homes }
}
