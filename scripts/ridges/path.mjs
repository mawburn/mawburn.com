/**
 * Writes path data as short as it gets without moving an edge.
 *
 * Browsers keep positions as 32-bit floats, so a relative step can end a hair beside the place that
 * the absolute one names, and that is enough to shade a few pixels differently. Relative steps are
 * therefore taken only where both end in the same place.
 */
const float = Math.fround
const round = v => Math.round(v * 10) / 10 || 0

/** Leaves out zeros before a point, and spaces that a sign or a second point makes needless. */
export const tidy = d =>
  String(d)
    .replace(/(?<![\d.])0\./g, '.')
    .replace(/ (?=-)/g, '')
    .replace(/(\.\d+) (?=\.)/g, '$1')

/** The step from one place to another, or null if it would end beside it. */
function step([x, y], to) {
  const [across, down] = [round(to[0] - x), round(to[1] - y)]
  const isExact =
    float(float(x) + float(across)) === float(to[0]) &&
    float(float(y) + float(down)) === float(to[1])
  return isExact ? `${across} ${down}` : null
}

/**
 * Puts closed shapes, each `M`, its start, and then steps, in a row from left to right. Neighbors
 * and equal steps close together also compress better.
 */
export function pack(d) {
  const shapes = d
    .split(/(?=M)/)
    .map(shape => {
      const [, x, y, steps] = /^M(\S+) ([\d.]+)(.*)$/.exec(shape)
      return { at: [Number(x), Number(y)], steps }
    })
    .sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1])
  let packed = ''
  let pen
  while (shapes.length) {
    const next = Math.max(
      shapes.findIndex(({ at }) => pen && step(pen, at)),
      0
    )
    const [{ at, steps }] = shapes.splice(next, 1)
    const move = pen && step(pen, at)
    packed += `${move ? `m${move}` : `M${at.join(' ')}`}${steps}`
    pen = at
  }
  return tidy(packed)
}

/** The closed outline through these places. */
export function pathThrough(points) {
  let d = ''
  let before
  let command
  for (const at of points.map(point => point.map(round))) {
    if (String(at) === String(before)) continue
    const short = before && step(before, at)
    const next = short ? 'l' : before ? 'L' : 'M'
    d += `${next === command ? ' ' : next}${short ?? at.join(' ')}`
    before = at
    command = next
  }
  return `${tidy(d)}z`
}
