import { describe, expect, it } from 'vitest'

import { duskOn } from '../dusk'
import { portlandDateTime } from '../portland-time'
import { skyAt } from '../sky'

describe('duskOn', () => {
  it.each(['2026-06-21T19:00:00Z', '2026-12-31T00:00:00Z', '2027-03-20T19:00:00Z'])(
    'finds the sunset that skyAt finds, and dusk about half an hour later: %s',
    time => {
      const { sunset, dusk } = duskOn(new Date(time))

      expect(skyAt(new Date(sunset.getTime() - 90_000)).isDay).toBe(true)
      expect(skyAt(new Date(sunset.getTime() + 90_000)).isDay).toBe(false)
      const minutes = (dusk.getTime() - sunset.getTime()) / 60_000
      expect(minutes).toBeGreaterThan(25)
      expect(minutes).toBeLessThan(42)
    }
  )

  it('keeps to the day in Portland, before and after dusk', () => {
    // 1 am and 11 pm on December 30, when the UTC dates differ.
    const early = duskOn(new Date('2026-12-30T09:00:00Z'))
    const late = duskOn(new Date('2026-12-31T07:00:00Z'))

    expect(early).toEqual(late)
    expect(portlandDateTime(early.sunset)).toMatch(/^16:3\d$/)
  })
})
