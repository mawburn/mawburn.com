/**
 * Clouds as raw RGBA pixels: the whole way round a sky with a flat layer of cloud in it, as wide as
 * the drawing, so its two sides meet. Being far away makes them small and low, and being overhead
 * large and high, as in a real sky.
 *
 * Each pixel looks through that layer in small steps and adds up the cloud it meets there. They are
 * lit from straight above, which suits a sun or moon on either side and a mirrored drawing.
 */
import { clamp, createRandom, lerp, planeNoise, smoothstep } from './noise.mjs'
import { CLOUDS, rgb } from './palette.mjs'

const WIDTH = 1600
const HEIGHT = 200
/** Through the layer, and from a place in it to the light. */
const STEPS = 44
const STEPS_UP = 4

const SIDE = 64
/** Large lumps, with smaller ones upon them, as [how many side by side, height]. */
const LUMPS = [
  [4, 0.58],
  [8, 0.28],
  [16, 0.14],
]

/** Round lumps in space, 1 in the middle of one and 0 between them, repeating after 1 each way. */
function drawBillows(seed) {
  const random = createRandom(seed)
  const volume = new Float32Array(SIDE ** 3)
  for (const [cells, weight] of LUMPS) {
    const middles = Float32Array.from({ length: cells ** 3 * 3 }, random)
    const wrap = v => (v + cells) % cells
    for (let i = 0; i < volume.length; i++) {
      const u = ((i % SIDE) / SIDE) * cells
      const v = ((Math.floor(i / SIDE) % SIDE) / SIDE) * cells
      const w = (Math.floor(i / SIDE ** 2) / SIDE) * cells
      let nearest = 1
      for (let z = Math.floor(w) - 1; z <= w + 1; z++) {
        for (let y = Math.floor(v) - 1; y <= v + 1; y++) {
          for (let x = Math.floor(u) - 1; x <= u + 1; x++) {
            const at = ((wrap(z) * cells + wrap(y)) * cells + wrap(x)) * 3
            const [dx, dy, dz] = [
              x + middles[at] - u,
              y + middles[at + 1] - v,
              z + middles[at + 2] - w,
            ]
            nearest = Math.min(nearest, dx * dx + dy * dy + dz * dz)
          }
        }
      }
      volume[i] += weight * (1 - Math.sqrt(nearest))
    }
  }

  const last = SIDE - 1
  return (x, y, z) => {
    const [u, v, w] = [x * SIDE, y * SIDE, z * SIDE]
    const [i, j, k] = [Math.floor(u), Math.floor(v), Math.floor(w)]
    const row = (b, c) => {
      const start = ((c & last) * SIDE + (b & last)) * SIDE
      return lerp(volume[start + (i & last)], volume[start + ((i + 1) & last)], u - i)
    }
    return lerp(
      lerp(row(j, k), row(j + 1, k), v - j),
      lerp(row(j, k + 1), row(j + 1, k + 1), v - j),
      w - k
    )
  }
}

const billows = drawBillows(7)
const plane = planeNoise(11)

/**
 * Lengths are in heights of the clouds' flat base above the viewer.
 *
 * offset: where in the endless sky; cover: from here up the noise is cloud, so less is more cloud,
 * and `soft` further up it is at its thickest; spread: size of clouds and gaps; depth: height of
 * the tallest; lump: size of the billows, and torn: how far they cut in; crisp: hardness of the
 * edges; thick: how soon it hides what is behind; high: degrees up to which the drawing reaches,
 * where more is flatter; closed: a brighter layer above it all hides the sky.
 */
function clouds({
  colors,
  offset,
  cover,
  soft,
  spread,
  depth,
  lump,
  torn,
  crisp,
  thick,
  high,
  closed,
}) {
  /** How much cloud there is above a place on the ground. */
  const amountAt = (x, z) => {
    // Turned, because the noise shows its grid when looked at along it.
    const across = (x * 0.8 + z * 0.6) / spread + 128 + offset
    const along = (z * 0.8 - x * 0.6) / spread + 100 + offset
    return smoothstep(cover, cover + soft, plane(across, along, 256, 3))
  }
  const density = (amount, x, y, z) => {
    const h = (y - 1) / depth
    if (h >= 1) return 0
    const top = lerp(0.18, 1, amount)
    const shape = amount * Math.min(smoothstep(0, 0.03, h), 1 - smoothstep(top * 0.45, top, h))
    if (shape <= 0) return 0
    const [u, v, w] = [x / lump, y / lump, z / lump]
    const lumps =
      billows(u, v, w) * 0.6 +
      billows(u * 2.7, v * 2.7, w * 2.7) * 0.28 +
      billows(u * 6.1, v * 6.1, w * 6.1) * 0.12
    return clamp((shape - (1 - lumps) * torn) * crisp)
  }

  const [shade, lit] = colors.map(rgb)
  const data = Buffer.alloc(WIDTH * HEIGHT * 4)
  for (let py = 0; py < HEIGHT; py++) {
    const up = 1 - (py + 0.5) / HEIGHT
    const elevation = (lerp(3, high, up) * Math.PI) / 180
    const [rise, out] = [Math.sin(elevation), Math.cos(elevation)]
    const step = depth / rise / STEPS
    const stepUp = depth * 0.11
    // Lost in the haze far away, and above in the dark that carries the words.
    const seen = smoothstep(0, closed ? 0.12 : 0.3, up) * (1 - smoothstep(0.42, 0.88, up))
    for (let px = 0; px < WIDTH; px++) {
      const azimuth = (px / WIDTH) * 2 * Math.PI
      const [east, north] = [Math.sin(azimuth) * out, Math.cos(azimuth) * out]
      let through = 1
      let light = 0
      for (let i = 0; i < STEPS && through > 0.01; i++) {
        const t = 1 / rise + (i + 0.5) * step
        const [x, y, z] = [east * t, rise * t, north * t]
        const amount = amountAt(x, z)
        const here = amount && density(amount, x, y, z)
        if (here === 0) continue
        let above = 0
        for (let k = 1; k <= STEPS_UP; k++) above += density(amount, x, y + stepUp * k, z) * stepUp
        const passes = Math.exp(-here * thick * Math.min(step, 0.12))
        // Some light comes from all around, most of it higher up.
        const around = 0.12 + (0.25 * (y - 1)) / depth
        light += through * (1 - passes) * lerp(Math.exp(-above * thick * 0.8), 1, around)
        through *= passes
      }
      const alpha = closed ? 1 : 1 - through
      const brightness = clamp(closed ? light + through : light / Math.max(alpha, 1e-6))
      const color = shade.map((v, i) => Math.round(lerp(v, lit[i], brightness)))
      data.set([...color, Math.round(alpha * seen * 255)], (py * WIDTH + px) * 4)
    }
  }
  return { data, width: WIDTH, height: HEIGHT }
}

/** One kind for each amount of cloud, and rags of it hanging below in the rain. */
const KINDS = {
  few: {
    sky: {
      cover: 0.56,
      soft: 0.24,
      spread: 1.25,
      depth: 0.32,
      lump: 1.1,
      torn: 0.8,
      crisp: 7,
      thick: 9,
      high: 27,
    },
    offsets: [31, 77, 12],
  },
  scattered: {
    sky: {
      cover: 0.44,
      soft: 0.3,
      spread: 1.5,
      depth: 0.38,
      lump: 1.2,
      torn: 0.78,
      crisp: 7,
      thick: 9,
      high: 24,
    },
    offsets: [31, 57, 110],
  },
  broken: {
    sky: {
      cover: 0.24,
      soft: 0.42,
      spread: 1.4,
      depth: 0.32,
      lump: 1.4,
      torn: 0.75,
      crisp: 5,
      thick: 6,
      high: 26,
    },
    offsets: [31, 77, 57],
  },
  deck: {
    sky: {
      cover: 0.12,
      soft: 0.5,
      spread: 0.9,
      depth: 0.35,
      lump: 1.5,
      torn: 0.75,
      crisp: 4,
      thick: 4,
      high: 34,
      closed: true,
    },
    offsets: [31, 77, 57],
  },
  ragged: {
    sky: {
      cover: 0.36,
      soft: 0.5,
      spread: 2,
      depth: 0.3,
      lump: 1.5,
      torn: 0.95,
      crisp: 2.6,
      thick: 3,
      high: 38,
    },
    offsets: [31, 77, 57],
  },
}

export const drawClouds = () =>
  Object.fromEntries(
    Object.entries(KINDS).flatMap(([kind, { sky, offsets }]) =>
      offsets.map((offset, i) => [
        `clouds-${kind}-${i + 1}`,
        clouds({ ...sky, colors: CLOUDS[kind], offset }),
      ])
    )
  )
