/** Clouds, rain and snow as raw RGBA pixels. Each tile continues itself without a seam. */
import { clamp, createRandom, lerp, planeNoise } from './noise.mjs'
import { CLOUDS, RAIN, rgb, SNOW } from './palette.mjs'

const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Long flat bands. The underside of each one catches the low light. */
function clouds({ colors, offset, cover, rows, width = 800, height = 200 }) {
  const cells = 6
  const noise = planeNoise(5)
  const density = new Float32Array(width * height)
  for (let py = 0; py < height; py++) {
    const edges = smoothstep(0, 0.3, py / height) * (1 - smoothstep(0.68, 1, py / height))
    for (let px = 0; px < width; px++) {
      const x = (px / width) * cells
      const y = (py / height) * rows + offset
      const warpX = (noise(x * 2, y * 0.7, cells * 2, 4) - 0.5) * 1.5
      const warpY = (noise(x * 2 + 4, y * 0.7 + 9, cells * 2, 4) - 0.5) * 1.4
      density[py * width + px] =
        smoothstep(cover, cover + 0.24, noise(x + warpX, y + warpY, cells, 6)) * edges
    }
  }

  const [top, edge] = colors.map(rgb)
  const reach = Math.round(height * 0.07)
  const data = Buffer.alloc(width * height * 4)
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const here = density[py * width + px]
      const below = density[Math.min(height - 1, py + reach) * width + px]
      const light = clamp((here - below) * 2.2 + (py / height - 0.45) * 0.5)
      const color = top.map((v, i) => Math.round(lerp(v, edge[i], light)))
      data.set([...color, Math.round(here * 255)], (py * width + px) * 4)
    }
  }
  return { data, width, height }
}

const TILE = 384

/** Marks on a clear tile. What leaves it on one side comes back on the other. */
function tile(color, draw) {
  const alpha = new Float32Array(TILE * TILE)
  const wrap = v => ((v % TILE) + TILE) % TILE
  draw((x, y, value) => {
    const i = wrap(y) * TILE + wrap(x)
    alpha[i] = Math.max(alpha[i], value)
  })
  const data = Buffer.alloc(TILE * TILE * 4)
  alpha.forEach((value, i) => data.set([...rgb(color), Math.round(value * 255)], i * 4))
  return { data, width: TILE, height: TILE }
}

function rain() {
  const random = createRandom(85)
  return tile(RAIN, put => {
    for (let n = 0; n < 85; n++) {
      const x = Math.floor(random() * TILE)
      const y = Math.floor(random() * TILE)
      const length = lerp(14, 36, random())
      const strength = lerp(0.35, 0.85, random())
      for (let j = 0; j < length; j++) {
        put(x, y + j, strength * Math.sin((Math.PI * (j + 0.5)) / length))
      }
    }
  })
}

function snow() {
  const random = createRandom(60)
  return tile(SNOW, put => {
    for (let n = 0; n < 36; n++) {
      const x = random() * TILE
      const y = random() * TILE
      const radius = 0.9 + random() * random() * 2
      const strength = lerp(0.55, 1, random())
      for (let py = Math.floor(y) - 4; py <= y + 4; py++) {
        for (let px = Math.floor(x) - 4; px <= x + 4; px++) {
          const cover = clamp(radius + 0.7 - Math.hypot(px - x, py - y))
          if (cover > 0) put(px, py, strength * cover)
        }
      }
    }
  })
}

export const drawWeather = () => ({
  'clouds-lit': clouds({ colors: CLOUDS.lit, offset: 0, cover: 0.49, rows: 4.2 }),
  'clouds-dark': clouds({ colors: CLOUDS.dark, offset: 31, cover: 0.44, rows: 3.2 }),
  raindrops: rain(),
  snowflakes: snow(),
})
