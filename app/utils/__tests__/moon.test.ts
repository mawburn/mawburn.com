// @vitest-environment node
import { transformWithEsbuild } from 'vite'
import { describe, expect, it } from 'vitest'

import { moonAt } from '~/utils/moon'

const MINUTE = 60_000
const at = (iso: string) => new Date(`${iso}Z`)
const around = (a: number, b: number, size = 360) => {
  const gap = Math.abs(a - b) % size
  return Math.min(gap, size - gap)
}

/** The first moonrise (`up`) or moonset within half an hour of a time. */
function crossing(time: string, up: boolean) {
  let low = at(time).getTime() - 30 * MINUTE
  let high = at(time).getTime() + 30 * MINUTE
  expect(moonAt(new Date(low)).isUp).toBe(!up)
  expect(moonAt(new Date(high)).isUp).toBe(up)
  while (high - low > 1000) {
    const middle = (low + high) / 2
    if (moonAt(new Date(middle)).isUp === up) high = middle
    else low = middle
  }
  return high
}

// All reference values: US Naval Observatory API (aa.usno.navy.mil/api), 45.52 N 122.68 W, in UTC.

// rstt/oneday
const crossings: [string, boolean][] = [
  ['2026-12-22T14:39', false],
  ['2026-12-22T22:53', true],
  ['2027-03-15T10:07', false],
  ['2027-03-15T18:12', true],
  ['2027-03-29T09:59', true],
  ['2027-03-29T18:04', false],
  ['2028-12-31T15:56', false],
  ['2029-01-01T00:54', true],
  ['2029-10-14T21:50', true],
  ['2031-05-10T16:05', false],
  ['2033-07-18T20:19', false],
  ['2035-01-01T08:16', true],
  ['2035-01-01T20:11', false],
]

// celnav: apparent altitude is Hc less the parallax and refraction corrections.
const positions = [
  ['2026-12-23T02:30', 32.246, 83.013],
  ['2027-03-16T03:00', 71.169, 192.957],
  ['2027-06-21T07:00', 9.549, 138.282],
  ['2027-06-21T12:22', 15.393, 211.476],
  ['2030-09-12T04:00', 18.965, 108.8],
  ['2035-01-01T15:00', 39.745, 193.509],
] as const

// rstt/oneday, fraction lit at local noon
const lit = [
  ['2026-12-22T20:00', 0.98],
  ['2027-03-15T19:00', 0.51],
  ['2027-03-29T19:00', 0.52],
  ['2028-12-31T20:00', 1],
  ['2029-10-14T19:00', 0.54],
  ['2031-05-10T19:00', 0.82],
  ['2033-07-18T19:00', 0.54],
  ['2035-01-01T20:00', 0.46],
] as const

// moon/phases and the closestphase of rstt/oneday
const phases = [
  ['2026-12-24T01:28', 0.5],
  ['2027-03-08T09:29', 0],
  ['2027-03-15T16:25', 0.25],
  ['2027-03-22T10:44', 0.5],
  ['2027-03-30T00:54', 0.75],
  ['2028-12-31T16:48', 0.5],
  ['2029-10-14T11:09', 0.25],
  ['2031-05-13T19:07', 0.75],
  ['2033-07-19T04:07', 0.75],
  ['2035-01-01T10:01', 0.75],
] as const

describe('moonAt', () => {
  it.each(crossings)('matches the published moonrise or moonset at %s', (time, up) => {
    expect(Math.abs(crossing(time, up) - at(time).getTime())).toBeLessThan(2 * MINUTE)
  })

  it.each(positions)('matches the published position at %s', (time, altitude, azimuth) => {
    const moon = moonAt(at(time))
    expect(Math.abs(moon.altitude - altitude)).toBeLessThan(0.3)
    expect(around(moon.azimuth, azimuth)).toBeLessThan(0.3)
  })

  it.each(lit)('has the published illumination at %s', (time, fraction) => {
    expect(Math.abs(moonAt(at(time)).illumination - fraction)).toBeLessThan(0.01)
  })

  it.each(phases)('has the published phase at %s', (time, phase) => {
    expect(around(moonAt(at(time)).phase, phase, 1)).toBeLessThan(0.001)
  })

  it.each([
    // Down before the 1:11 AM moonrise of 31 December in Portland, up after it, and down after
    // the 11:51 AM moonset, when the next one is on the following day.
    ['the next one before it', '2026-12-31T05:20', false, '2026-12-31T09:11'],
    ['the last one while up', '2026-12-31T10:30', true, '2026-12-31T09:11'],
    ['the one of the next day after moonset', '2027-01-01T04:00', false, '2027-01-01T10:21'],
  ])('gives the time of moonrise: %s', (_, time, isUp, rise) => {
    const moon = moonAt(at(time))
    expect(moon.isUp).toBe(isUp)
    expect(Math.abs(moon.riseTime - at(rise).getTime())).toBeLessThan(2 * MINUTE)
  })

  it('gives the azimuth of moonrise for the current or next pass', () => {
    // celnav: azimuth 48.77 at the 18:12 moonrise.
    for (const time of ['2027-03-15T14:00', '2027-03-16T01:00']) {
      expect(around(moonAt(at(time)).riseAzimuth, 48.77)).toBeLessThan(0.6)
    }
  })

  it('carries a pass over days with no moonrise or no moonset', () => {
    // 2031-05-10 has no moonrise in Portland, 2029-10-14 no moonset.
    expect(moonAt(at('2031-05-10T07:00')).isUp).toBe(true)
    expect(moonAt(at('2031-05-11T06:59')).isUp).toBe(false)
    expect(moonAt(at('2029-10-15T06:59')).isUp).toBe(true)
  })

  it('tilts the lit side towards the sun', () => {
    // A young evening moon is lit on the right and below; an old morning one on the left.
    expect(moonAt(at('2027-03-11T03:00')).brightLimbAngle).toBeGreaterThan(90)
    expect(moonAt(at('2027-03-11T03:00')).brightLimbAngle).toBeLessThan(180)
    expect(moonAt(at('2027-04-02T13:00')).brightLimbAngle).toBeGreaterThan(180)
    expect(moonAt(at('2027-04-02T13:00')).brightLimbAngle).toBeLessThan(270)
  })

  it('only jumps at moonrise and moonset', () => {
    const start = at('2027-03-01T00:00').getTime()
    let previous = moonAt(new Date(start))

    for (let time = start + 5 * MINUTE; time < start + 31 * 1440 * MINUTE; time += 5 * MINUTE) {
      const moon = moonAt(new Date(time))
      expect(Math.abs(moon.altitude - previous.altitude)).toBeLessThan(1.5)
      expect(around(moon.azimuth, previous.azimuth)).toBeLessThan(6)
      expect(around(moon.brightLimbAngle, previous.brightLimbAngle)).toBeLessThan(8)
      expect(around(moon.phase, previous.phase, 1)).toBeLessThan(0.0002)
      expect(Math.abs(moon.illumination - previous.illumination)).toBeLessThan(0.001)
      expect(moon.progress).toBeGreaterThanOrEqual(0)
      expect(moon.progress).toBeLessThanOrEqual(1)

      if (moon.isUp === previous.isUp) {
        expect(moon.progress).toBeGreaterThan(previous.progress)
        expect(moon.progress - previous.progress).toBeLessThan(0.015)
      } else {
        expect(previous.progress).toBeGreaterThan(0.98)
        expect(moon.progress).toBeLessThan(0.02)
      }
      // The pass being described changes only once the moon has set.
      if (!(previous.isUp && !moon.isUp)) {
        expect(around(moon.riseAzimuth, previous.riseAzimuth)).toBeLessThan(0.3)
        expect(around(moon.setAzimuth, previous.setAzimuth)).toBeLessThan(0.3)
        expect(Math.abs(moon.transitAltitude - previous.transitAltitude)).toBeLessThan(0.3)
      }
      if (moon.isUp) expect(moon.altitude).toBeLessThan(moon.transitAltitude + 0.3)
      previous = moon
    }
  }, 30_000)

  it('works the same when minified and evaluated on its own, as the page does', async () => {
    const { code } = await transformWithEsbuild(moonAt.toString(), 'moon.js', { minify: true })
    const inlined = new Function(`${code};return ${moonAt.name}`)() as typeof moonAt

    expect(code.length).toBeLessThan(3000)
    for (const [time] of crossings) expect(inlined(at(time))).toEqual(moonAt(at(time)))
  })
})
