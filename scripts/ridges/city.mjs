/**
 * Draws the city by day as small SVGs in the drawing's own units: the same places as the lamps of
 * lights.mjs, on the same scale.
 *
 * Through the gap in the hills one looks down on the warehouses of the northwest industrial flats,
 * a strip of the Willamette, and the roofs of Albina and Northeast Portland among their trees. The
 * Fremont Bridge crosses the river on the right. Beyond the gap only the far neighborhoods show
 * above the hill, and air takes them away.
 */
import { isInView, placeLamps, project, SEED } from './lights.mjs'
import { clamp, createRandom, lerp, lineNoise, smoothstep } from './noise.mjs'
import { BANK, BRIDGE, BRIDGE_LIT, CITY, GLINT, hex, LIT, mix, RIVER } from './palette.mjs'
import { pack, tidy } from './path.mjs'
import { across, HEIGHT, height, WIDTH } from './view.mjs'

const KM = { near: 3.6, far: 10 }
const airAt = km => clamp((km - KM.near) / (KM.far - KM.near)) ** 0.8
/** In a few steps, so that neighbors share a color and a path. */
const colorAt = (kind, km) => hex(mix(...CITY[kind], Math.round(airAt(km) * 10) / 10))

const round = v => Math.round(v * 10) / 10
/** Half units are fine enough for treetops and houses, and compress far better. */
const coarse = v => Math.round(v * 2) / 2
const KM_NORTH = 111.2
const KM_EAST = 77.9

/** Where a place on the map stands in the drawing. */
function seen(north, east, up) {
  const place = project(north, east, up)
  return { ...place, x: across(place.bearing), y: height(place.up) }
}

/** The way back from the drawing to directions. */
const bearingAt = x => (x - across(0)) / (across(1) - across(0))
const upAt = y => (y - height(0)) / (height(1) - height(0))

const shape = points => {
  let [x, y] = points[0].map(round)
  const steps = points.slice(1).map(point => {
    const next = point.map(round)
    const step = [round(next[0] - x), round(next[1] - y)]
    ;[x, y] = next
    return `${step[0]}${step[1] < 0 ? '' : ' '}${step[1]}`
  })
  return `M${points[0].map(round).join(' ')}l${steps.join(' ')}z`
}
const point = ({ x, y }) => [x, y]

/**
 * A building as [color, path] pairs. `turn` is the direction of its long side in degrees from
 * north; the street grid runs north and east, warehouses by the river run along it.
 */
function building({ north, east, ground, long, wide, tall, turn = 0, roof = 'roof' }) {
  const a = (turn * Math.PI) / 180
  const corner = (l, w, up) =>
    seen(
      north + (l * long * Math.cos(a) - w * wide * Math.sin(a)) / 2 / (KM_NORTH * 1000),
      east + (l * long * Math.sin(a) + w * wide * Math.cos(a)) / 2 / (KM_EAST * 1000),
      ground + up
    )
  const corners = up => [corner(1, 1, up), corner(1, -1, up), corner(-1, -1, up), corner(-1, 1, up)]
  const [base, top] = [corners(0), corners(tall)]
  const wall = (i, j) => shape([top[i], top[j], base[j], base[i]].map(point))
  const { km } = base[2]
  if (long < 25) {
    // A house is too small to have corners: its walls and the roof above them.
    const xs = top.map(({ x }) => x)
    const [left, right] = [Math.min(...xs), Math.max(...xs)]
    const box = (from, to) =>
      `M${coarse(left)} ${round(from)}h${coarse(right - left)}v${round(to - from)}h${coarse(left - right)}z`
    const eaves = top[2].y - 0.2
    return [
      [colorAt('west', km), box(eaves, base[2].y)],
      [colorAt(roof, km), box(eaves - 1.3, eaves)],
    ]
  }
  return [
    [colorAt('west', km), wall(1, 2)],
    [colorAt('south', km), wall(2, 3)],
    [colorAt(roof, km), shape(top.map(point))],
  ]
}

/** Paths in the order they are added; neighbors of one color share a path. */
function canvas() {
  const paths = []
  const add = (color, d) => {
    if (paths.at(-1)?.color === color) paths.at(-1).d += d
    else paths.push({ color, d })
  }
  return {
    add,
    /** Walls first and roofs last, so that the many buildings of a street are a few paths. */
    street: parts => {
      const colors = new Map()
      for (const [color, d] of parts) colors.set(color, (colors.get(color) ?? '') + d)
      for (const [color, d] of colors) add(color, d)
    },
    toString: () => paths.map(({ color, d }) => `<path fill="${color}" d="${pack(d)}"/>`).join(''),
  }
}

/** Height of the land east of the river, which climbs from the water to the plain of Albina. */
const landAt = km => lerp(12, 56, smoothstep(5.1, 5.9, km))

/** Whether the trees on the hill across the valley leave a point of the drawing in view. */
const isClear = (x, y) => isInView({ bearing: bearingAt(x), up: upAt(y) })

/** A row of treetops at one distance from the viewer, filled down to the row in front. */
function treetops(random, km, { from, to, ground, tall, gap, depth = 34 }) {
  const y = height(project(45.52, -122.74 + km / KM_EAST, ground).up)
  const meter = 48 / ((km * 1000 * Math.PI) / 180)
  const wave = lineNoise(1 + Math.floor(random() * 1e6))
  const clumps = at => 0.5 + 0.5 * wave(at)
  let x = from
  let d = `M${from} ${coarse(y + depth)}V${coarse(y)}`
  let isBare = false
  while (x < to) {
    if (!isClear(x, y - 10)) {
      x += 10
      isBare = true
      continue
    }
    if (isBare) d += `H${coarse(x)}`
    isBare = false
    const wide = coarse(gap * meter * lerp(0.6, 1.5, random()))
    const up = tall * meter * lerp(0.25, 1, random() ** 1.6) * lerp(0.6, 1.2, clumps(x / 26))
    // A round crown, or now and then the point of a fir.
    d +=
      random() < 0.2
        ? `l${coarse(wide / 2)} ${coarse(-up * 1.25)} ${coarse(wide - coarse(wide / 2))} ${coarse(up * 1.25)}`
        : `q${coarse(wide / 2)} ${coarse(-up * 1.6)} ${wide} 0`
    x = coarse(x + wide)
  }
  return `${d}${isBare ? `H${coarse(x)}` : ''}V${coarse(y + depth)}z`
}

/** Across the drawing at one distance, as a place on the map. */
function placeAt(x, km) {
  const bearing = (bearingAt(x) * Math.PI) / 180
  return {
    north: 45.52 + (km * Math.cos(bearing)) / KM_NORTH,
    east: -122.74 + (km * Math.sin(bearing)) / KM_EAST,
  }
}

const isSeen = ({ north, east, up }) => isInView(project(north, east, up))

/** Albina and Northeast Portland: rows of trees, and between them the roofs of the streets. */
function neighborhoods(paint, random) {
  const rows = [12, 10.6, 9.4, 8.4, 7.6, 6.95, 6.4, 5.95, 5.6]
  rows.forEach((km, i) => {
    const ground = landAt(km)
    paint.add(
      colorAt('trees', km),
      treetops(random, km, {
        from: i < 6 ? 800 : 1780,
        to: 2560,
        ground,
        tall: 19,
        gap: lerp(26, 14, i / 8),
      })
    )
    const parts = []
    const count = lerp(150, 64, i / (rows.length - 1))
    for (let k = 0; k < count; k++) {
      const x = lerp(860, 2520, random() ** 0.6)
      const at = km - 0.12 - random() * 0.3
      const place = placeAt(x, at)
      const isBig = random() < 0.13
      const tall = isBig ? lerp(9, 16, random()) : lerp(6, 9, random())
      if (!isSeen({ ...place, up: ground + tall })) continue
      const size = isBig ? lerp(30, 75, random()) : lerp(10, 19, random())
      const roof = random() < (isBig ? 0.75 : 0.45) ? 'roof' : random() < 0.75 ? 'darkRoof' : 'rust'
      parts.push(
        ...building({
          ...place,
          ground,
          long: size,
          wide: size * lerp(0.6, 1, random()),
          tall,
          roof,
        })
      )
    }
    paint.street(parts)
  })
}

/** Legacy Emanuel, the hospital on the plain behind the bridge. */
const LANDMARKS = [
  { north: 45.5436, east: -122.6702, ground: 52, long: 70, wide: 45, tall: 32 },
  { north: 45.5445, east: -122.6693, ground: 54, long: 48, wide: 40, tall: 24 },
  { north: 45.5428, east: -122.6688, ground: 52, long: 60, wide: 30, tall: 20 },
]

/** The river where it shows, as [north, east] along the far bank and back along the near one. */
const BANKS = {
  far: [
    [45.549, -122.693],
    [45.5453, -122.6896],
    [45.5412, -122.6846],
    [45.5391, -122.6814],
    [45.5366, -122.6766],
    [45.5342, -122.6744],
  ],
  near: [
    [45.5337, -122.6795],
    [45.5369, -122.6845],
    [45.5399, -122.689],
    [45.5414, -122.6909],
    [45.5448, -122.6947],
    [45.5462, -122.6965],
  ],
}

/** Yards on the far bank, below the bluff. */
function waterfront(paint, random) {
  const bank = BANKS.far.map(([north, east]) => seen(north, east, 4))
  paint.add(
    colorAt('yards', 5.3),
    shape([[bank[0].x, 328], [bank.at(-1).x, 328], ...bank.toReversed().map(point)])
  )
  // The wooded bluff between them and the streets above.
  const bluff = { from: 1880, to: 2480, gap: 9 }
  paint.add(
    colorAt('trees', 5.6),
    treetops(random, 5.6, { ...bluff, ground: 30, tall: 16, depth: 5 })
  )
  paint.add(
    colorAt('trees', 5.2),
    treetops(random, 5.45, { ...bluff, ground: 17, tall: 13, depth: 3 })
  )
  const parts = []
  for (let k = 0; k < 44; k++) {
    const t = random()
    const i = Math.min(3, Math.floor(t * 4))
    const [a, b] = [BANKS.far[i], BANKS.far[i + 1]]
    const back = lerp(0.0005, 0.003, random())
    const north = lerp(a[0], b[0], t * 4 - i) + back
    const east = lerp(a[1], b[1], t * 4 - i) + back
    const long = lerp(30, 130, random() ** 2)
    parts.push([
      back,
      building({
        north,
        east,
        ground: 9,
        long,
        wide: lerp(18, 40, random()),
        tall: lerp(6, 12, random()),
        turn: -40,
        roof: random() < 0.6 ? 'roof' : 'darkRoof',
      }),
    ])
  }
  parts.sort((a, b) => b[0] - a[0])
  paint.street(parts.flatMap(([, part]) => part))
}

function river(paint) {
  const [far, near] = [BANKS.far, BANKS.near].map(bank =>
    bank.map(([north, east]) => point(seen(north, east, 3)))
  )
  paint.add(hex(RIVER), shape([...far, ...near]))
  // Trees and docks along the far side, dark at the foot.
  const line = far.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join('')
  const back = far
    .toReversed()
    .map(([x, y]) => `L${round(x)} ${round(y - 1.6)}`)
    .join('')
  paint.add(hex(mix(BANK, RIVER, 0.35)), `${line}${back}z`)
}

/** Warehouses along the river on this side, in rows that run with it. */
function flats(paint, random) {
  const near = BANKS.near.map(([north, east]) => point(seen(north, east, 5)))
  paint.add(colorAt('yards', 4.3), shape([...near, [near.at(-1)[0], 425], [near[0][0], 425]]))
  for (const km of [4.42, 4.28, 4.14, 4, 3.87, 3.75, 3.64]) {
    const parts = []
    let x = 1880 + random() * 30
    while (x < 2440) {
      const long = lerp(22, 125, random() ** 1.8)
      const units = (long / 1000 / km) * (180 / Math.PI) * 42
      const place = placeAt(x + units / 2, km + 0.09 * (random() - 0.5))
      // Closer by, the new apartments of Slabtown stand between the sheds.
      const tall = lerp(6, km < 3.9 ? 21 : 12, random() ** 2)
      if (isSeen({ ...place, up: 10 + tall })) {
        const roof = random() < 0.62 ? 'roof' : random() < 0.7 ? 'darkRoof' : 'rust'
        const wide = lerp(35, 75, random())
        parts.push(...building({ ...place, ground: 10, long, wide, tall, turn: -38, roof }))
      }
      x += units + lerp(3, 26, random() ** 2)
    }
    paint.street(parts)
    // Street trees, thin as they are down there.
    let trees = ''
    for (let k = 0; k < 44; k++) {
      const at = lerp(1890, 2440, random())
      const place = placeAt(at, km - 0.07)
      if (!isSeen({ ...place, up: 20 })) continue
      const { y } = seen(place.north, place.east, 10)
      const r = lerp(1.4, 3.6, random() ** 1.5)
      trees += `M${round(at - r)} ${round(y)}q${round(r)} ${round(-r * 3.4)} ${round(2 * r)} 0z`
    }
    paint.add(colorAt('trees', km), trees)
  }
}

/**
 * The Fremont Bridge at its real place and size, a tied arch seen at a slant. The arch springs from
 * low piers, passes through the deck and stands 63 m above it in the middle.
 */
const FREMONT = {
  north: 45.5378,
  east: -122.683,
  /** From the west bank to the east, in degrees from north. */
  turn: 40.2,
  deck: 53,
  top: 116,
  pier: 18,
  /** From the middle, in meters, to where the arch meets the deck, the piers and the approaches. */
  meet: 137.5,
  span: 191,
  end: 327,
}
/**
 * Where the road goes from the east end of the bridge, as [north, east, up]: around a bend onto
 * I-5, which runs away to the left along the bluff until streets and trees swallow it.
 */
const RAMP = [
  [45.5416, -122.6785, 44],
  [45.5426, -122.6773, 38],
  [45.5434, -122.6766, 33.5],
  [45.5443, -122.6763, 30],
  [45.545, -122.6766, 28],
  [45.546, -122.6775, 26],
  [45.5473, -122.6785, 25],
  [45.5488, -122.6788, 24],
  [45.5509, -122.6786, 22],
]
/** Trees in front of it, more and more of them, so that it sinks among them. */
function roadside() {
  const random = createRandom(405)
  let d = ''
  for (let x = 2150; x > 1930; x -= lerp(4, 11, random()) * lerp(0.6, 1.5, (x - 1930) / 220)) {
    const wide = lerp(3, 5.5, random())
    const up = lerp(2, 7, random() ** 1.7) * lerp(1.3, 0.75, (x - 1930) / 220)
    d += `M${coarse(x)} 327.5q${round(wide / 2)} ${round(-2 * up)} ${round(wide)} 0z`
  }
  return `<path fill="${colorAt('trees', 5.4)}" d="${pack(d)}"/>`
}
/** The road shows in full between the middle two of these, and is gone at the outer two. */
const ROAD_FADES = [1965, 2200, 2345, 2400]
/** At night it would run on through the neon sign. */
const ROAD_FADES_LIT = [2165, 2230, 2345, 2400]

/** `trees` stand in front of the road and behind the arch. */
function fremontBridge(colors, fades, trees = '') {
  const { turn, deck, top, pier, meet, span, end } = FREMONT
  const a = (turn * Math.PI) / 180
  const at = (along, up) =>
    point(
      seen(
        FREMONT.north + (along * Math.cos(a)) / (KM_NORTH * 1000),
        FREMONT.east + (along * Math.sin(a)) / (KM_EAST * 1000),
        up
      )
    )
  const line = points => tidy(`M${points.map(p => p.map(round).join(' ')).join('L')}`)
  const range = (from, to, steps) =>
    Array.from({ length: steps + 1 }, (_, i) => lerp(from, to, i / steps))
  /** A parabola through top and deck, a little steeper below it to reach the piers. */
  const arch = m =>
    Math.abs(m) <= meet
      ? top - (top - deck) * (m / meet) ** 2
      : lerp(deck, pier, (Math.abs(m) - meet) / (span - meet))
  const ramp = RAMP.map(([north, east, up]) => point(seen(north, east, up)))
  const road = [...[-520, -span, 0, span, end].map(m => at(m, deck)), ...ramp]
  /** The road as a band that thins out along the ramp, `low` to `high` across its thickness. */
  const band = (color, low, high) => {
    const thin = ([x]) => lerp(0.3, 1, smoothstep(fades[0], fades[1], x))
    const edge = side => road.map(([x, y]) => [x, y + side * thin([x])])
    return `<path fill="${hex(color)}" d="${tidy(shape([...edge(low), ...edge(high).toReversed()]))}"/>`
  }
  const haunch = side => [
    at(side * span, pier),
    at(side * (span + 45), pier + 17),
    at(side * (span + 95), deck - 7),
    at(side * end, deck - 2),
  ]
  const hangers = range(-110, 110, 10)
    .map(m => line([at(m, arch(m)), at(m, deck)]))
    .join('')
  const piers = [-span, span].map(m => line([at(m, pier), at(m, 4)])).join('')
  // Those of the road get shorter as the bluff rises to meet it.
  const columns = [
    ...[-end, end, 440].map(m => [at(m, deck - 3), at(m, 4)]),
    ...ramp.slice(0, 2).map(([x, y], i) => [
      [x, y],
      [x, y + 14 * 0.68 ** i],
    ]),
  ]
    .map(line)
    .join('')
  const stroke = (color, width, d) =>
    `<path stroke="${hex(color)}" stroke-width="${width}" d="${d}"/>`
  const [from, ...stops] = fades
  const reach = stops.at(-1) - from
  const fade = fades
    .map((x, i) => {
      return `<stop offset="${round((100 * (x - from)) / reach)}%" stop-color="#fff"${i % 3 ? '' : ' stop-opacity="0"'}/>`
    })
    .join('')
  return `<linearGradient id="along" gradientUnits="userSpaceOnUse" x1="${from}" x2="${from + reach}">${fade}</linearGradient>
${mask('road', 'along')}
<g mask="url(#road)">
<path fill="none" stroke="${hex(colors.shade)}" stroke-width="1.3" d="${columns}"/>
${band(colors.steel, -1.1, 1.1)}
${band(colors.deck, -1.35, -0.65)}
</g>
${trees}
<g fill="none" stroke-linejoin="round">
${stroke(colors.shade, 1.7, piers)}
${stroke(colors.shade, 0.5, hangers)}
${stroke(colors.steel, 1.5, line(haunch(-1)) + line(haunch(1)))}
${stroke(colors.steel, 2, line(range(-span, span, 24).map(m => at(m, arch(m)))))}
</g>`
}

/** A mask for the whole drawing. Smaller regions, like the default, shift its shades a little. */
const mask = (id, ...gradients) =>
  `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDTH}" height="${HEIGHT}">${gradients.map(name => `<path fill="url(#${name})" d="M0 0H${WIDTH}V${HEIGHT}H0z"/>`).join('')}</mask>`

const svg = (top, height, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${WIDTH} ${height}" width="${WIDTH}" height="${height}">
${content}
</svg>
`

/** The city itself. Its far edge and its left side have no end: they dissolve. */
function drawLand() {
  const random = createRandom(1851)
  const paint = canvas()
  neighborhoods(paint, random)
  paint.street(LANDMARKS.flatMap(building))
  waterfront(paint, random)
  river(paint)
  flats(paint, random)
  const fade = (id, attributes, stops) =>
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${attributes}>${stops.join('')}</linearGradient>`
  // White keeps what it covers and black, the default, hides it.
  return `${fade('side', 'x1="800" x2="1940"', [
    '<stop stop-color="#fff" stop-opacity="0"/>',
    '<stop offset=".2" stop-color="#fff" stop-opacity=".35"/>',
    '<stop offset=".7" stop-color="#fff" stop-opacity=".5"/>',
    '<stop offset="1" stop-color="#fff"/>',
  ])}
${fade('air', 'x1="0" x2="0" y1="246" y2="326"', [
  '<stop/>',
  '<stop offset=".45" stop-opacity=".5"/>',
  '<stop offset="1" stop-opacity="0"/>',
])}
${mask('fade', 'side', 'air')}
<g mask="url(#fade)">
${paint}
</g>
${fremontBridge(BRIDGE, ROAD_FADES, roadside())}`
}

/** The band below eye level that holds the city, so that its layers stay small. */
const BAND = { top: 224, height: 208 }

/**
 * Lamps and windows that are lit by day when it is gloomy: some of the lamps of the night, so that
 * those come on around them. The second half takes more gloom.
 */
function drawLamps() {
  const random = createRandom(1973)
  const lamps = placeLamps(createRandom(SEED)).filter(({ x, y }) => x > 1500 && y > 262)
  const halves = [[], []]
  for (const lamp of lamps) {
    const luck = random()
    if (luck < 0.1) halves[0].push(lamp)
    else if (luck < 0.26) halves[1].push(lamp)
  }
  return halves.map(half => {
    const pens = {}
    for (const { x, y, near } of half) {
      const wide = round(lerp(1.2, 2.2, near))
      // Half of them windows, wider than high.
      const long = random() < 0.5 ? lerp(1, 3, random()) : 0
      // Each its own path: browsers draw a line that is alone in one a little differently.
      pens[wide] = `${pens[wide] ?? ''}<path d="M${round(x)} ${round(y)}h${round(long)}"/>`
    }
    const dots = Object.entries(pens)
      .map(([wide, lamps]) => `<g stroke-width="${wide}">${lamps}</g>`)
      .join('')
    const halos = half
      .map(({ x, y, near }) => {
        return `<circle cx="${round(x)}" cy="${round(y)}" r="${round(lerp(4, 8, near))}"/>`
      })
      .join('')
    return `<radialGradient id="halo"><stop stop-color="${hex(LIT)}" stop-opacity=".5"/><stop offset="1" stop-color="${hex(LIT)}" stop-opacity="0"/></radialGradient>
<g fill="url(#halo)">${halos}</g>
<g stroke="${hex(LIT)}" stroke-linecap="round">${dots}</g>`
  })
}

/** Windows, roofs and windshields that catch the sun, two to a layer and far apart. */
const GLINTS = [
  [
    [45.5393, -122.6912, 19, 1],
    [45.556, -122.6602, 64, 0.6],
  ],
  [
    [45.5436, -122.6712, 82, 0.9],
    [45.549, -122.6743, 63, 0.6],
  ],
  [
    [45.5383, -122.6922, 20, 0.85],
    [45.5486, -122.6632, 66, 0.7],
  ],
  [
    [45.5394, -122.6811, 56, 0.8],
    [45.5519, -122.6702, 65, 0.7],
  ],
]
function drawGlints(places) {
  const stars = places
    .map(([north, east, up, size]) => {
      const { x, y } = seen(north, east, up)
      const [long, thin] = [round(7 * size), round(0.7 * size)]
      const [cx, cy] = [round(x), round(y)]
      const disc = (r, fill = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${fill}/>`
      const ray = (rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`
      return `${disc(round(6 * size), ' fill="url(#glow)"')}${ray(long, thin)}${ray(thin, long)}${disc(round(1.6 * size))}`
    })
    .join('')
  return `<radialGradient id="glow"><stop stop-color="${hex(GLINT)}" stop-opacity=".7"/><stop offset="1" stop-color="${hex(GLINT)}" stop-opacity="0"/></radialGradient>
<g fill="${hex(GLINT)}">${stars}</g>`
}

/**
 * The files by name: the city, two layers of lamps for dark days, the glints of sunny ones, and the
 * bridge lit up for the night.
 */
export function drawCity() {
  const inBand = content => svg(BAND.top, BAND.height, content)
  return {
    'portland-by-day.svg': inBand(drawLand()),
    'fremont-bridge-lit.svg': inBand(fremontBridge(BRIDGE_LIT, ROAD_FADES_LIT)),
    ...Object.fromEntries(
      drawLamps().map((lamps, i) => [`portland-by-day-lamps-${i + 1}.svg`, inBand(lamps)])
    ),
    ...Object.fromEntries(
      GLINTS.map((places, i) => [`portland-glints-${i + 1}.svg`, inBand(drawGlints(places))])
    ),
  }
}
