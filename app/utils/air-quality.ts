import { fetchCached } from '~/utils/weather'

// Current readings of every reporting area in the US, from AirNow (public domain). Its API gives the
// same numbers but needs a key.
const READINGS_URL = 'https://files.airnowtech.org/airnow/today/reportingarea.dat'
const AREA = '|Portland|OR|'
/** Shorter than the page waits for the weather, which this must not hold up. */
const TIMEOUT_MS = 1200
const MAX_AGE_MS = 3 * 60 * 60 * 1000

/** The US air quality index now: the highest among the pollutants measured. Null when unknown. */
export function parseAirQuality(readings: string, now = Date.now()): number | null {
  let highest: number | null = null
  // A large file, so look for the few lines instead of splitting all of them.
  for (let at = readings.indexOf(AREA); at !== -1; at = readings.indexOf(AREA, at + 1)) {
    const start = readings.lastIndexOf('\n', at) + 1
    const end = readings.indexOf('\n', at)
    const fields = readings.slice(start, end === -1 ? undefined : end).split('|')
    const [, date, time, zone, , type] = fields
    // "O" is observed, next to forecasts and yesterday's values.
    if (type !== 'O' || !(now - Date.parse(`${date} ${time} ${zone}`) <= MAX_AGE_MS)) continue

    const index = fields[12] ? Number(fields[12]) : NaN
    if (index >= 0) highest = Math.max(highest ?? 0, index)
  }
  return highest
}

const CATEGORIES: [number, string][] = [
  [50, 'good'],
  [100, 'moderate'],
  [150, 'unhealthy for sensitive groups'],
  [200, 'unhealthy'],
  [300, 'very unhealthy'],
]

/** The official name of an index's level. */
export const airQualityLevel = (index: number) =>
  CATEGORIES.find(([upTo]) => index <= upTo)?.[1] ?? 'hazardous'

export async function fetchPortlandAirQuality(): Promise<number | null> {
  try {
    const signal = globalThis.AbortSignal.timeout(TIMEOUT_MS)
    const response = await fetchCached(READINGS_URL, 'text/plain', signal)
    return parseAirQuality(await response.text())
  } catch (error) {
    console.warn('Portland air quality unavailable:', error)
    return null
  }
}
