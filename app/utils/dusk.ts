import { skyAt } from './sky'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
/** The sun's altitude in degrees as its upper edge sets, and at the end of civil twilight. */
const SUNSET = -0.833
const DUSK = -6

const portlandDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' })

/** When the sun sets on the given day in Portland, and when it is dark after that. */
export function duskOn(date: Date) {
  // About solar noon in Portland. The sun only goes down in the twelve hours after it.
  const noon = Date.parse(`${portlandDay.format(date)}T20:10:00Z`)
  const passes = (altitude: number) => {
    let before = noon
    let after = noon + 12 * HOUR
    while (after - before > MINUTE / 10) {
      const middle = (before + after) / 2
      if (skyAt(new Date(middle)).altitude > altitude) before = middle
      else after = middle
    }
    return new Date(after)
  }
  return { sunset: passes(SUNSET), dusk: passes(DUSK) }
}
