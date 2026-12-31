/**
 * The site's palette, "charcoal and amber", and the natural colors of its picture, as [lightness,
 * chroma, hue] in OKLCH.
 *
 * The page is a neutral warm charcoal with amber links. The picture has the colors of the real view
 * and darkens towards the viewer, down to that same charcoal.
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

/**
 * Per ridge: the color of its crest, of its lowest trees, and of the lit mist at its foot. By full
 * daylight: blue with distance, evergreen closer by, almost black at the viewer's feet. scene.css
 * warms them while the sun is low.
 */
export const RIDGES = {
  farthest: { top: [0.7, 0.05, 243], deep: [0.7, 0.05, 243], mist: [0.86, 0.03, 236] },
  far: { top: [0.53, 0.05, 200], deep: [0.47, 0.05, 180], mist: [0.8, 0.03, 222] },
  middle: { top: [0.4, 0.045, 162], deep: [0.34, 0.04, 158], mist: [0.66, 0.032, 200] },
  near: { top: [0.28, 0.024, 160], deep: [0.23, 0.016, 155], mist: [0.46, 0.026, 185] },
}

export const FOG = {
  far: [0.965, 0.012, 232],
  mid: [0.91, 0.017, 228],
  near: [0.76, 0.02, 220],
  wisp: [0.89, 0.017, 226],
}

/**
 * The sky at each hour, as [height above the foot of the ridge, color]. One unit is the height of
 * the drawing. All of them end in the same dark blue, so the words keep the same backdrop all day.
 *
 * Sunrise and sunset go from gold to blue by way of rose, with hues below zero, because the short
 * way round would be green.
 */
const top = hue => [
  [1.5, [0.232, 0.022, hue]],
  [1.78, [0.203, 0.01, hue]],
]
export const SKIES = {
  gold: [
    [0.6, [0.94, 0.066, 84]],
    [0.7, [0.912, 0.088, 78]],
    [0.765, [0.866, 0.1, 69]],
    [0.83, [0.79, 0.095, 56]],
    [0.895, [0.7, 0.08, 36]],
    [0.965, [0.6, 0.066, 6]],
    [1.04, [0.5, 0.06, -34]],
    [1.14, [0.405, 0.054, -70]],
    [1.3, [0.31, 0.038, -92]],
    ...top(-98),
  ],
  day: [
    [0.6, [0.95, 0.02, 222]],
    [0.72, [0.87, 0.058, 232]],
    [0.82, [0.83, 0.076, 237]],
    [0.92, [0.78, 0.09, 241]],
    [1.01, [0.74, 0.096, 245]],
    [1.08, [0.625, 0.098, 250]],
    [1.16, [0.49, 0.082, 255]],
    [1.26, [0.372, 0.056, 259]],
    [1.38, [0.286, 0.036, 261]],
    ...top(262),
  ],
  dawn: [
    [0.6, [0.93, 0.056, 68]],
    [0.7, [0.88, 0.084, 50]],
    [0.8, [0.79, 0.096, 30]],
    [0.9, [0.67, 0.092, 6]],
    [1, [0.545, 0.084, -24]],
    [1.12, [0.42, 0.068, -58]],
    [1.28, [0.308, 0.044, -84]],
    ...top(-98),
  ],
  // Rain, snow and fog by day: a pale, cold gray.
  gray: [
    [0.6, [0.92, 0.008, 240]],
    [0.75, [0.855, 0.014, 242]],
    [0.88, [0.81, 0.017, 246]],
    [0.98, [0.755, 0.018, 250]],
    [1.07, [0.62, 0.021, 254]],
    [1.17, [0.475, 0.022, 257]],
    [1.27, [0.365, 0.021, 259]],
    [1.39, [0.282, 0.019, 261]],
    ...top(262),
  ],
  // The blue hour, for both twilights: what is left of the sun lies along the hills.
  copper: [
    [0.6, [0.78, 0.105, 62]],
    [0.7, [0.68, 0.108, 48]],
    [0.8, [0.56, 0.09, 20]],
    [0.92, [0.435, 0.08, -38]],
    [1.06, [0.342, 0.066, -80]],
    [1.24, [0.275, 0.042, -94]],
    ...top(-98),
  ],
  // Moonlight leaves the sky a deep blue. The warmth of a night comes from the city.
  night: [
    [0.6, [0.37, 0.046, 258]],
    [0.72, [0.342, 0.048, 260]],
    [0.85, [0.298, 0.045, 262]],
    [1, [0.26, 0.036, 263]],
    [1.2, [0.232, 0.026, 263]],
    ...top(262),
  ],
  // The same night without a moon.
  moonless: [
    [0.6, [0.285, 0.03, 262]],
    [0.72, [0.258, 0.029, 263]],
    [0.85, [0.23, 0.025, 264]],
    [1, [0.212, 0.019, 264]],
    [1.2, [0.204, 0.014, 263]],
    [1.78, [0.198, 0.01, 262]],
  ],
}

/** Round lights, as [color, strength in the middle]. */
export const LIGHTS = {
  sun: [[0.95, 0.085, 86], 0.72],
  core: [[0.985, 0.04, 94], 0.7],
  spill: [[0.95, 0.06, 86], 0.32],
  halo: [[0.94, 0.1, 82], 0.9],
  moon: [[0.88, 0.03, 250], 0.34],
  // The sun through clouds.
  veiled: [[0.98, 0.04, 88], 0.72],
  dusk: [[0.7, 0.13, 50], 0.8],
  dawn: [[0.72, 0.115, 28], 0.8],
  city: [[0.66, 0.075, 66], 0.26],
}

/** The dotted outlines of what bright clouds hide, as [color, opacity]. */
export const DOTS = [[0.64, 0.03, 250], 0.8]

/** The dusting of snow by day, with the sun low, and at night. */
export const DUSTING = {
  day: [0.965, 0.008, 240],
  low: [0.89, 0.05, 52],
  night: [0.6, 0.03, 255],
}

/** Overcast: a gray veil over the bright part of the sky, and over the ridges. */
export const SMOKE = [0.58, 0.014, 250]
export const GLOOM = [0.3, 0.02, 250]

export const MOUNTAIN = {
  snow: [0.99, 0.008, 235],
  shade: [0.71, 0.062, 255],
  edge: [0.5, 0.075, 256],
  // Close to the crest in front, into which it runs.
  forest: [0.67, 0.056, 246],
  haze: [0.76, 0.045, 242],
}

/**
 * What shines in a city: white LED street lights, the sodium ones they have not replaced yet, warm
 * windows, signals and tail lights, and the blue edges of the taxiways at the airport.
 */
export const LAMPS = {
  white: [0.95, 0.03, 235],
  warm: [0.9, 0.1, 82],
  sodium: [0.78, 0.165, 60],
  red: [0.67, 0.23, 27],
  green: [0.84, 0.18, 163],
  blue: [0.68, 0.18, 256],
}
/** All of it together, on the haze above. */
export const LAMP_GLOW = [0.74, 0.085, 68]

/** The city by full daylight, as [close by, in the far haze]. */
export const CITY = {
  trees: [
    [0.64, 0.048, 188],
    [0.785, 0.034, 226],
  ],
  // Yards and streets of the flats, where few trees grow.
  yards: [
    [0.755, 0.028, 190],
    [0.8, 0.026, 220],
  ],
  roof: [
    [0.94, 0.012, 95],
    [0.9, 0.014, 215],
  ],
  // Tar, gravel and rust.
  darkRoof: [
    [0.8, 0.016, 220],
    [0.83, 0.018, 228],
  ],
  rust: [
    [0.79, 0.034, 50],
    [0.83, 0.024, 45],
  ],
  // The walls towards the south and the west.
  south: [
    [0.83, 0.016, 110],
    [0.85, 0.016, 220],
  ],
  west: [
    [0.69, 0.026, 222],
    [0.8, 0.022, 230],
  ],
}
export const RIVER = [0.87, 0.028, 232]
export const BANK = [0.6, 0.036, 200]
export const BRIDGE = {
  steel: [0.5, 0.036, 232],
  deck: [0.93, 0.012, 100],
  shade: [0.58, 0.036, 232],
}
/** After dark: white floodlights on the steel, warm lamps along the road. */
export const BRIDGE_LIT = {
  steel: [0.93, 0.016, 240],
  deck: [0.84, 0.075, 82],
  shade: [0.68, 0.03, 250],
}
/** Lamps on dark days, and the sun on windows. */
export const LIT = [0.93, 0.11, 84]
export const GLINT = [0.995, 0.02, 95]

/** Clouds by the amount of them, as [in their own shade, in full light]. */
const FAIR = [
  [0.8, 0.034, 250],
  [0.985, 0.006, 240],
]
export const CLOUDS = {
  few: FAIR,
  scattered: FAIR,
  broken: [
    [0.72, 0.032, 250],
    [0.97, 0.008, 240],
  ],
  deck: [
    [0.68, 0.024, 250],
    [0.9, 0.014, 245],
  ],
  ragged: [
    [0.55, 0.026, 252],
    [0.72, 0.022, 250],
  ],
}
export const RAIN = [0.93, 0.014, 240]
export const SNOW = [0.98, 0.005, 240]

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
