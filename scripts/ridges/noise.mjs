export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Seeded random numbers (mulberry32), so every run draws the same forest. */
export function createRandom(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function table(seed, length) {
  const values = new Float64Array(length)
  let state = seed
  for (let i = 0; i < length; i++) {
    state = (state * 16807) % 2147483647
    values[i] = state / 2147483647
  }
  return values
}

/** Smooth noise along a line, -1 to 1. */
export function lineNoise(seed) {
  const values = table(seed, 512).map(v => v * 2 - 1)
  return x => {
    const i = Math.floor(x)
    const f = x - i
    return lerp(values[i & 511], values[(i + 1) & 511], f * f * (3 - 2 * f))
  }
}

const ease = t => t * t * t * (t * (t * 6 - 15) + 10)

/** Layered noise over a plane, 0 to 1, repeating every `period` cells sideways. */
export function planeNoise(seed) {
  const values = table(seed, 65536)
  const at = (x, y, period) => {
    const column = ((x % period) + period) % period
    return values[(column * 157 + (y + 50) * 1013) & 65535]
  }
  const sample = (x, y, period) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const u = ease(x - xi)
    return lerp(
      lerp(at(xi, yi, period), at(xi + 1, yi, period), u),
      lerp(at(xi, yi + 1, period), at(xi + 1, yi + 1, period), u),
      ease(y - yi)
    )
  }
  return (x, y, period, octaves) => {
    let sum = 0
    let total = 0
    let amplitude = 0.5
    for (let o = 0; o < octaves; o++) {
      const scale = 2 ** o
      sum += amplitude * sample(x * scale, y * scale + o * 17, period * scale)
      total += amplitude
      amplitude *= 0.52
    }
    return sum / total
  }
}
