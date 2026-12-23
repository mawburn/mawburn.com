/** Fog banks and sky grain as raw RGBA pixels. */
import { clamp, createRandom, planeNoise } from './noise.mjs'
import { FOG, rgb } from './palette.mjs'

const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

const CELLS = 4

/**
 * One bank of fog. The left edge continues the right one, so two copies side by side can drift
 * forever without a seam. Drawn small: fog has no fine detail, and the browser scales it smoothly.
 */
function bank({ seed, color, rows, width = 768, height = 154 }) {
  const density = planeNoise(seed)
  const warp = planeNoise(seed + 5)
  const outline = planeNoise(seed + 11)
  const random = createRandom(seed)
  const data = Buffer.alloc(width * height * 4)
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = (px / width) * CELLS
      const v = py / height
      const y = v * rows
      const warpX = (warp(x, y, CELLS, 4) - 0.5) * 1.3
      const warpY = (warp(x + 3, y + 9, CELLS, 4) - 0.5) * 1.1
      const d = density(x + warpX, y + warpY, CELLS, 6)
      const edge = 0.06 + 0.62 * outline(x * 0.5 + warpX * 0.25, 0.5, CELLS / 2, 3)
      const gate = 0.25 + 0.75 * smoothstep(0.36, 0.6, warp(x * 0.5 + 7, 3.3, CELLS / 2, 2))
      const body = smoothstep(edge - 0.04, edge + 0.34, v) * (1 - smoothstep(0.78, 1, v))
      const alpha = gate * body * (0.3 + 0.7 * smoothstep(0.34, 0.62, d))
      // A little dither, so the soft edges cannot show steps.
      const value = clamp(alpha * 255 + (random() - 0.5) * 1.6, 0, 255)
      data.set([...color, value], (py * width + px) * 4)
    }
  }
  return { data, width, height }
}

export const drawFog = () => ({
  'fog-warm': bank({ seed: 1234, color: rgb(FOG.warm), rows: 2.2 }),
  'fog-sage': bank({ seed: 4321, color: rgb(FOG.sage), rows: 2.4 }),
  'fog-near': bank({ seed: 777, color: rgb(FOG.near), rows: 2.4 }),
  'fog-wisp': bank({ seed: 9090, color: rgb(FOG.wisp), rows: 2.8 }),
})

/** One or two 8-bit steps of noise over the sky, so its long dark gradient cannot band. */
export function drawGrain(size = 256) {
  const random = createRandom(256)
  const data = Buffer.alloc(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const v = random() < 0.5 ? 0 : 255
    data.set([v, v, v, Math.floor(random() * 3)], i * 4)
  }
  return { data, width: size, height: size }
}
