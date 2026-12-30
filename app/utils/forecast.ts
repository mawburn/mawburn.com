import { fetchJson, isRecord, readSky, toLabel, type WeatherCondition } from '~/utils/weather'

export type ForecastPart = {
  /** "This afternoon", "Tonight", or a day of the week. */
  name: string
  condition: WeatherCondition
  label: string
  temperatureF: number
  isDaytime: boolean
}

export type ForecastDay = {
  name: string
  condition: WeatherCondition
  label: string
  highF: number
  /** Of the night after. Null when the forecast ends before it. */
  lowF: number | null
}

export type Forecast = { today: ForecastPart[]; week: ForecastDay[] }

// The National Weather Service's grid square for downtown Portland (public domain).
const FORECAST_URL = 'https://api.weather.gov/gridpoints/PQR/113,104/forecast'
/** Short, because the picture's weather waits in the same answer. */
const TIMEOUT_MS = 2500

type Period = ForecastPart & { date: string; end: number }

/** Of the longest part: a few patches of morning fog do not make a foggy day. */
function toCondition(shortForecast: string, icon: unknown) {
  const textDescription = shortForecast.replace(/^(patchy|areas( of)?) .+? then /i, '')
  return readSky({ textDescription, icon }).condition ?? 'cloudy'
}

function readPeriod(period: unknown): Period | null {
  if (!isRecord(period)) return null
  const { name, startTime, endTime, isDaytime, temperature, temperatureUnit, shortForecast, icon } =
    period
  if (typeof name !== 'string' || typeof shortForecast !== 'string' || !shortForecast) return null
  if (typeof startTime !== 'string' || typeof endTime !== 'string') return null
  if (typeof temperature !== 'number' || temperatureUnit !== 'F') return null

  return {
    name,
    condition: toCondition(shortForecast, icon),
    label: toLabel(shortForecast),
    temperatureF: temperature,
    isDaytime: isDaytime === true,
    // As written, in Portland's own time.
    date: startTime.slice(0, 10),
    end: Date.parse(endTime),
  }
}

/** Holidays replace the day's name in the forecast, so take it from the date. */
const weekday = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })

/** Up to the end of the coming night as single parts, then the days after it. */
export function parseForecast(body: unknown, now = Date.now()): Forecast | null {
  if (!isRecord(body) || !isRecord(body.properties)) return null
  const { periods } = body.properties
  if (!Array.isArray(periods)) return null

  const parts = periods
    .map(readPeriod)
    .filter(period => period !== null)
    .filter(({ end }) => end > now)
  if (parts.length === 0) return null

  // At night the coming day belongs to it too, or the list would skip a night.
  const split = parts[0].isDaytime ? 2 : 3
  const later = parts.slice(split)

  return {
    today: parts.slice(0, split).map(({ name, condition, label, temperatureF, isDaytime }) => ({
      name: name.charAt(0) + name.slice(1).toLowerCase(),
      condition,
      label,
      temperatureF,
      isDaytime,
    })),
    week: later.flatMap((day, i) => {
      if (!day.isDaytime) return []
      const night = later[i + 1]
      return {
        name: weekday(day.date),
        condition: day.condition,
        label: day.label,
        highF: day.temperatureF,
        lowF: night && !night.isDaytime ? night.temperatureF : null,
      }
    }),
  }
}

export async function fetchPortlandForecast(): Promise<Forecast | null> {
  try {
    return parseForecast(await fetchJson(FORECAST_URL, globalThis.AbortSignal.timeout(TIMEOUT_MS)))
  } catch (error) {
    console.warn('Portland forecast unavailable:', error)
    return null
  }
}
