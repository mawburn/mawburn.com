/** Rain and snow as raw RGBA pixels. Each tile continues itself without a seam. */
import { clamp, createRandom, lerp } from './noise.mjs'
import { RAIN, rgb, SNOW } from './palette.mjs'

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
  raindrops: rain(),
  snowflakes: snow(),
})
