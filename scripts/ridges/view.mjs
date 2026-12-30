/**
 * The real view north-east from Portland's west hills, and its place in the drawing. Hills, city and
 * the two mountains of scene.css all share this scale.
 */
export const WIDTH = 2560
export const HEIGHT = 640

/** Units per degree sideways. Heights are drawn a little steeper than they are. */
const PER_DEGREE = 42
const PER_DEGREE_UP = 48
/** The direction at `x`, and the height of eye level. */
const MIDDLE = { bearing: 40.5, x: 1226 }
const EYE_LEVEL = 192

export const across = bearing => MIDDLE.x + (bearing - MIDDLE.bearing) * PER_DEGREE
export const height = degreesUp => EYE_LEVEL - degreesUp * PER_DEGREE_UP

/**
 * Skylines from elevation data, as [bearing, degrees above eye level]. Treetops are included,
 * except for the two nearest slopes, whose trees are free.
 */
export const SKYLINES = {
  // The foothills of the Cascades, 40 to 80 km away. They hide the foot of Mount Adams.
  // prettier-ignore
  foothills: [
    [10, 0.1], [13, 0.25], [16, 0.1], [20, 0.3], [25, 0.2], [30, 0.25], [35, 0.2], [41, 0.2],
    [45, 0.3], [47, 0.55], [49, 0.45], [51.5, 0.5], [54, 0.6], [57, 0.8], [60, 0.6], [63, 0.65],
    [65, 0.3], [69, 0.45], [74, 0.3],
  ],
  // Forest Park and the hills above the river, 1.5 to 2 km away, with a gap towards the flats.
  // prettier-ignore
  acrossTheValley: [
    [10, -0.9], [15, -1.1], [19, -0.5], [22, -0.4], [27, -0.4], [29, -0.5], [31, -0.9], [33, -1.3],
    [36, -1.8], [40, -2.1], [43, -1.9], [48, -1.5], [51, -1.6], [55, -2.2], [57, -2.4], [59, -3.3],
    [61, -4.2], [63, -4.5], [65, -3.9], [67, -2.9], [69, -2.4], [71, -2], [74, -1],
  ],
  // The far side of the ravine below, up to 1 km away.
  // prettier-ignore
  ravine: [
    [10, -3.2], [15, -4.1], [19, -4.8], [25, -5.5], [30, -5.8], [36, -5.5], [42, -5.4], [48, -5.7],
    [54, -6.1], [59, -6.4], [65, -6.1], [69, -5.4], [74, -3.9],
  ],
  // The slope below the house, moved down a little to leave the ravine in view.
  // prettier-ignore
  slope: [
    [10, -3.1], [15, -4], [19, -4.6], [25, -5.5], [31, -6.1], [37, -6.4], [45, -6.8], [55, -7.2],
    [61, -7], [67, -6.4], [74, -5.4],
  ],
}
