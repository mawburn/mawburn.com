import { describe, expect, it } from 'vitest'

import { skyAt } from '~/utils/sky'

const MINUTE = 60_000
const at = (iso: string) => new Date(`${iso}Z`)

/** The instant day turns to night or back, found between two times. */
function crossing(from: string, to: string) {
  let low = at(from).getTime()
  let high = at(to).getTime()
  const startsInDay = skyAt(new Date(low)).isDay
  expect(skyAt(new Date(high)).isDay).toBe(!startsInDay)
  while (high - low > 1000) {
    const middle = (low + high) / 2
    if (skyAt(new Date(middle)).isDay === startsInDay) low = middle
    else high = middle
  }
  return high
}

// US Naval Observatory, 45.5152 N 122.6784 W, in UTC. A Portland evening is the next UTC day.
const published = [
  ['spring equinox', '2026-03-20', '14:13', '2026-03-21T02:23'],
  ['summer solstice', '2026-06-21', '12:22', '2026-06-22T04:03'],
  ['autumn equinox', '2026-09-22', '13:58', '2026-09-23T02:08'],
  ['winter solstice', '2026-12-21', '15:48', '2026-12-22T00:30'],
  ['day before clocks go forward', '2026-03-07', '14:38', '2026-03-08T02:06'],
  ['day clocks go forward', '2026-03-08', '14:36', '2026-03-09T02:07'],
  ['day before clocks go back', '2026-10-31', '14:49', '2026-11-01T00:59'],
  ['day clocks go back', '2026-11-01', '14:51', '2026-11-02T00:58'],
]

describe('skyAt', () => {
  it.each(published)('matches published times on the %s', (_, date, rise, set) => {
    const sunrise = crossing(`${date}T09:00`, `${date}T20:00`)
    const sunset = crossing(`${date}T20:00`, `${set.slice(0, 10)}T08:00`)

    expect(Math.abs(sunrise - at(`${date}T${rise}`).getTime())).toBeLessThan(2 * MINUTE)
    expect(Math.abs(sunset - at(set).getTime())).toBeLessThan(2 * MINUTE)
  })

  it.each([
    ['2026-06-21T20:13', 67.92],
    ['2026-12-21T20:09', 21.05],
    ['2026-03-20T20:18', 44.5],
  ])('has the right altitude at solar noon on %s', (time, altitude) => {
    expect(skyAt(at(time)).altitude).toBeCloseTo(altitude, 0)
  })

  it('is half way through the day at solar noon, and below the horizon at night', () => {
    expect(skyAt(at('2026-06-21T20:13'))).toMatchObject({ isDay: true })
    expect(skyAt(at('2026-06-21T20:13')).progress).toBeCloseTo(0.5, 2)

    const night = skyAt(at('2026-06-21T08:00'))
    expect(night.isDay).toBe(false)
    expect(night.altitude).toBeLessThan(-15)
  })

  it('only jumps at sunrise and sunset, including across midnight', () => {
    // Three days covering both UTC and Portland midnights and a clock change.
    const start = at('2026-10-31T00:00').getTime()
    let previous = skyAt(new Date(start))
    let changes = 0

    for (let time = start + MINUTE; time < start + 3 * 1440 * MINUTE; time += MINUTE) {
      const sky = skyAt(new Date(time))
      expect(sky.progress).toBeGreaterThanOrEqual(0)
      expect(sky.progress).toBeLessThanOrEqual(1)
      // The margin allows for rounding right at the horizon.
      if (Math.abs(sky.altitude + 0.833) > 0.05) expect(sky.isDay).toBe(sky.altitude > -0.833)

      if (sky.isDay === previous.isDay) {
        expect(sky.progress - previous.progress).toBeGreaterThan(0)
        expect(sky.progress - previous.progress).toBeLessThan(0.003)
      } else {
        changes++
        expect(previous.progress).toBeGreaterThan(0.997)
        expect(sky.progress).toBeLessThan(0.003)
      }
      previous = sky
    }

    expect(changes).toBe(6)
  })

  // US Naval Observatory celnav, 45.52 N 122.68 W.
  it.each([
    ['2027-03-15T18:12', 140.02],
    ['2027-03-16T03:00', 275.95],
    ['2027-06-21T12:22', 54.39],
    ['2035-01-01T15:00', 114.11],
  ])('has the published azimuth at %s', (time, azimuth) => {
    expect(Math.abs(skyAt(at(time)).azimuth - azimuth)).toBeLessThan(0.3)
  })

  it('gives the azimuths of the sunrise and sunset around the time', () => {
    // Published sunrise azimuth on the solstice is 54.39; sunset mirrors it.
    for (const time of ['2027-06-21T08:00', '2027-06-21T20:00']) {
      expect(Math.abs(skyAt(at(time)).riseAzimuth - 54.39)).toBeLessThan(0.3)
      expect(Math.abs(skyAt(at(time)).setAzimuth - 305.61)).toBeLessThan(0.3)
    }
  })

  it('works the same when its source is evaluated on its own, as the page does', () => {
    const inlined = new Function(`return (${skyAt.toString()})`)() as typeof skyAt

    for (const [, date] of published) {
      for (const time of ['00:00', '07:30', '14:00', '21:45']) {
        expect(inlined(at(`${date}T${time}`))).toEqual(skyAt(at(`${date}T${time}`)))
      }
    }
  })
})
