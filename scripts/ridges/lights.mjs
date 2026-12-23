/** Draws the lights of a far-off city in the valley, as a small SVG in the drawing's own units. */
import { createRandom, lerp } from './noise.mjs'
import { hex, LAMP_GLOW, LAMPS } from './palette.mjs'

const WIDTH = 2560
const HEIGHT = 640

/** Middle and half size of the cluster. It lies behind ridge-2 and in front of ridge-1. */
const CITY = { x: 1765, y: 287, rx: 165, ry: 9 }
const COUNT = 58

const round = v => Math.round(v * 10) / 10

function placeLamps(random) {
  const lamps = []
  // Best of a few tries keeps the lights from touching, without lining them up.
  while (lamps.length < COUNT) {
    let best
    for (let i = 0; i < 5; i++) {
      const side = random() < 0.5 ? -1 : 1
      const x = side * Math.pow(random(), 1.45)
      const y = (random() + random() - 1) * (1 - 0.55 * Math.abs(x))
      const lamp = { x: CITY.x + x * CITY.rx, y: CITY.y + y * CITY.ry, far: Math.abs(x) }
      const room = Math.min(
        20,
        ...lamps.map(other => Math.hypot(other.x - lamp.x, (other.y - lamp.y) * 1.6))
      )
      if (!best || room > best.room) best = { ...lamp, room }
    }
    lamps.push(best)
  }
  return lamps
}

export function drawLights() {
  const random = createRandom(503)
  const dots = LAMPS.map(() => '')
  let halos = ''
  placeLamps(random).forEach((lamp, i) => {
    const bright = i % 9 === 0 && lamp.far < 0.7
    const radius = bright ? 1.25 : lerp(0.95, 0.7, lamp.far) * lerp(0.85, 1.1, random())
    const opacity = bright ? 1 : lerp(0.85, 0.4, lamp.far) * lerp(0.6, 1, random())
    const tone = bright ? 2 : random() < 0.62 ? 0 : random() < 0.7 ? 1 : 2
    const spot = `cx="${round(lamp.x)}" cy="${round(lamp.y)}"`
    dots[tone] += `<circle ${spot} r="${radius.toFixed(2)}" opacity="${opacity.toFixed(2)}"/>`
    if (bright || lamp.far < 0.45) {
      halos += `<circle ${spot} r="${bright ? 6 : 3.6}"${bright ? '' : ' opacity=".5"'}/>`
    }
  })
  const stop = (offset, opacity) =>
    `<stop offset="${offset}" stop-color="${hex(LAMP_GLOW)}" stop-opacity="${opacity}"/>`
  const glow = `<radialGradient id="glow">${stop(0, 0.26)}${stop(0.35, 0.17)}${stop(0.7, 0.05)}${stop(1, 0)}</radialGradient>`
  const halo = `<radialGradient id="halo">${stop(0, 0.55)}${stop(0.4, 0.18)}${stop(1, 0)}</radialGradient>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">
${glow}${halo}
<ellipse cx="${CITY.x}" cy="${CITY.y - 6}" rx="${Math.round(CITY.rx * 1.5)}" ry="46" fill="url(#glow)"/>
<g fill="url(#halo)">${halos}</g>
${dots.map((d, i) => `<g fill="${hex(LAMPS[i])}">${d}</g>`).join('\n')}
</svg>
`
}
