/**
 * The site's palette, "charcoal and amber", as [lightness, chroma, hue] in OKLCH.
 *
 * A neutral warm charcoal night, burning off from below. Dark tones lean rose (hue 30-40) and
 * light tones lean gold (hue 75-90), so the way between them is smoke and copper, never gray.
 */
export const COLORS = {
  ground: [0.192, 0.007, 52], // the near ridge, and every page's background
  'ground-deep': [0.145, 0.005, 52], // the next ridge closer: the footer
  text: [0.955, 0.018, 85],
  muted: [0.765, 0.024, 75],
  amber: [0.815, 0.128, 76], // links
  cream: [0.945, 0.034, 86], // the four buttons, and the blog's light theme
  ink: [0.215, 0.012, 50], // text on cream
  ember: [0.54, 0.125, 55], // warm backdrop of the portrait
}

/** Per ridge: the color of its crest, of its lowest trees, and of the lit mist at its foot. */
export const RIDGES = {
  farthest: { top: [0.81, 0.108, 72], deep: [0.81, 0.108, 72], mist: [0.92, 0.08, 87] },
  far: { top: [0.685, 0.092, 56], deep: [0.63, 0.08, 50], mist: [0.87, 0.092, 80] },
  middle: { top: [0.485, 0.043, 50], deep: [0.41, 0.034, 64], mist: [0.79, 0.092, 72] },
  near: { top: [0.3, 0.017, 44], deep: [0.243, 0.01, 50], mist: [0.57, 0.058, 58] },
}

export const FOG = {
  warm: [0.955, 0.058, 90],
  sage: [0.905, 0.072, 82],
  near: [0.76, 0.07, 68],
  wisp: [0.88, 0.076, 78],
}

/**
 * The sky at other hours, as [height above the foot of the ridge, color]. One unit is the height of
 * the drawing. All of them end in the same charcoal, so the words keep the same backdrop all day.
 */
const TOP = [
  [1.5, [0.232, 0.013, 42]],
  [1.78, [0.205, 0.008, 50]],
]
export const SKIES = {
  gold: [
    [0.6, [0.945, 0.068, 90]],
    [0.7, [0.915, 0.092, 86]],
    [0.765, [0.865, 0.118, 79]],
    [0.83, [0.78, 0.128, 68]],
    [0.895, [0.67, 0.115, 55]],
    [0.965, [0.555, 0.088, 43]],
    [1.04, [0.45, 0.062, 34]],
    [1.14, [0.365, 0.042, 29]],
    [1.3, [0.29, 0.026, 32]],
    [1.5, [0.238, 0.014, 40]],
    [1.78, [0.205, 0.008, 50]],
  ],
  day: [
    [0.6, [0.962, 0.06, 94]],
    [0.72, [0.945, 0.082, 92]],
    [0.82, [0.908, 0.104, 87]],
    [0.92, [0.862, 0.118, 80]],
    [1.01, [0.795, 0.12, 70]],
    [1.08, [0.665, 0.105, 56]],
    [1.16, [0.5, 0.07, 40]],
    [1.26, [0.375, 0.042, 32]],
    [1.38, [0.285, 0.023, 32]],
    ...TOP,
  ],
  dawn: [
    [0.6, [0.94, 0.058, 72]],
    [0.7, [0.89, 0.08, 58]],
    [0.8, [0.792, 0.1, 40]],
    [0.9, [0.668, 0.1, 24]],
    [1, [0.535, 0.08, 14]],
    [1.12, [0.408, 0.05, 10]],
    [1.28, [0.3, 0.026, 18]],
    ...TOP,
  ],
  // Snowfall by day: a muted cream.
  snow: [
    [0.6, [0.93, 0.034, 88]],
    [0.75, [0.905, 0.042, 84]],
    [0.88, [0.85, 0.05, 78]],
    [0.98, [0.755, 0.052, 66]],
    [1.07, [0.62, 0.046, 54]],
    [1.17, [0.475, 0.035, 42]],
    [1.27, [0.365, 0.024, 36]],
    [1.39, [0.282, 0.015, 36]],
    ...TOP,
  ],
  // Between gold and charcoal, for both twilights. Without it the gold would fade through olive.
  copper: [
    [0.6, [0.8, 0.105, 58]],
    [0.7, [0.7, 0.112, 48]],
    [0.8, [0.575, 0.1, 40]],
    [0.92, [0.44, 0.07, 32]],
    [1.06, [0.342, 0.042, 26]],
    [1.24, [0.275, 0.022, 30]],
    ...TOP,
  ],
  // Charcoal only. The warmth of a night comes from the city and, for a while, from the dusk.
  night: [
    [0.6, [0.36, 0.022, 48]],
    [0.72, [0.335, 0.019, 45]],
    [0.85, [0.292, 0.015, 42]],
    [1, [0.256, 0.012, 42]],
    [1.2, [0.23, 0.01, 44]],
    ...TOP,
  ],
  // The same night without a moon.
  moonless: [
    [0.6, [0.285, 0.018, 50]],
    [0.72, [0.258, 0.015, 47]],
    [0.85, [0.228, 0.011, 44]],
    [1, [0.21, 0.009, 44]],
    [1.2, [0.203, 0.008, 46]],
    [1.78, [0.198, 0.008, 50]],
  ],
}

/** Round lights, as [color, strength in the middle]. */
export const LIGHTS = {
  sun: [[0.935, 0.1, 85], 0.72],
  core: [[0.98, 0.05, 94], 0.7],
  spill: [[0.93, 0.085, 84], 0.34],
  halo: [[0.9, 0.135, 74], 0.95],
  moon: [[0.9, 0.04, 80], 0.34],
  dusk: [[0.66, 0.125, 50], 0.8],
  dawn: [[0.68, 0.115, 28], 0.8],
  city: [[0.64, 0.1, 54], 0.26],
}

/** The dusting of snow by day, with the sun low, and at night. */
export const DUSTING = {
  day: [0.955, 0.024, 86],
  low: [0.88, 0.06, 58],
  night: [0.58, 0.012, 60],
}

/** Overcast: a warm smoke over the bright part of the sky and over the ridges. */
export const SMOKE = [0.53, 0.046, 32]
export const GLOOM = [0.3, 0.038, 32]

export const MOUNTAIN = {
  snow: [0.968, 0.034, 84],
  shade: [0.8, 0.062, 62],
  rock: [0.665, 0.066, 52],
  forest: [0.7, 0.078, 58],
  haze: [0.86, 0.088, 74],
}

/** City lamps, mostly sodium amber, some paler, none white or blue. */
export const LAMPS = [
  [0.86, 0.12, 76],
  [0.83, 0.13, 68],
  [0.92, 0.075, 86],
]
export const LAMP_GLOW = [0.72, 0.12, 62]

/** Clouds, as [their upper side, the edge that catches the light]. */
export const CLOUDS = {
  lit: [
    [0.66, 0.062, 40],
    [0.95, 0.075, 82],
  ],
  dark: [
    [0.37, 0.028, 35],
    [0.66, 0.06, 55],
  ],
}
export const RAIN = [0.95, 0.03, 82]
export const SNOW = [0.975, 0.02, 85]

const encode = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)

function linearRgb([lightness, chroma, hue]) {
  const a = chroma * Math.cos((hue * Math.PI) / 180)
  const b = chroma * Math.sin((hue * Math.PI) / 180)
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

/** 8-bit sRGB. A color outside sRGB loses chroma until it fits, keeping its lightness and hue. */
export function rgb([lightness, chroma, hue]) {
  let color = linearRgb([lightness, chroma, hue])
  while (chroma >= 0.001 && !color.every(v => v > -0.0005 && v < 1.0005)) {
    chroma -= 0.002
    color = linearRgb([lightness, chroma, hue])
  }
  return color.map(v => Math.round(255 * encode(Math.max(0, Math.min(1, v)))))
}

export const hex = color =>
  `#${rgb(color)
    .map(v => v.toString(16).padStart(2, '0'))
    .join('')}`

/** Mixed in OKLCH, so the hue travels too. */
export const mix = (from, to, t) => from.map((v, i) => v + (to[i] - v) * t)
