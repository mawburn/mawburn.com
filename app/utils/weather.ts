export type WeatherCondition =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm'

export type Weather = {
  condition: WeatherCondition
  /** Short and sentence case, e.g. "Light rain". */
  label: string
  temperatureF: number | null
  /** Snow is falling, or fell recently and has stayed cold enough to still be lying. */
  snowCover: boolean
}

// Portland International Airport, from the US National Weather Service (public domain).
const STATION_URL = 'https://api.weather.gov/stations/KPDX/observations'
const MAX_AGE_MS = 3 * 60 * 60 * 1000
/** For all the requests behind one answer together. */
const TIMEOUT_MS = 4000
const CACHE_SECONDS = 10 * 60
const HOUR_MS = 60 * 60 * 1000
const SNOW_LASTS_MS = 12 * HOUR_MS
const SNOW_LIES_MAX_F = 37
// KPDX reports about every 5 minutes, so this covers the window with room to spare.
const HISTORY_LIMIT = 200

// First match wins, so the weather that changes the picture most comes first.
const CONDITIONS: [RegExp, WeatherCondition][] = [
  [/thunder|tsra|tornado|funnel|hurricane|tropical|squall|\bhail\b/, 'storm'],
  [/freezing (rain|drizzle)|\bfzra\b/, 'rain'],
  [/snow|sleet|ice pellets|ice crystals|blizzard/, 'snow'],
  [/rain|drizzle|shower|spray|precipitation/, 'rain'],
  [/fog|\bmist\b|haze|smoke|\bdust\b|\bsand\b|volcanic ash/, 'fog'],
  [/partly|\bsct\b/, 'partly-cloudy'],
  [/clear|fair|sunny|a few clouds|\bfew\b|\bskc\b/, 'clear'],
  [/cloudy|overcast|\bbkn\b|\bovc\b/, 'cloudy'],
]

const CONDITION_LABELS: Record<WeatherCondition, string> = {
  clear: 'Clear',
  'partly-cloudy': 'Partly cloudy',
  cloudy: 'Cloudy',
  fog: 'Fog',
  rain: 'Rain',
  snow: 'Snow',
  storm: 'Thunderstorms',
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const text = (value: unknown) => (typeof value === 'string' ? value : '')

// Underscores count as word characters, which would hide "ovc" in "wind_ovc".
const match = (signals: string) =>
  CONDITIONS.find(([pattern]) => pattern.test(signals.toLowerCase().replaceAll('_', ' ')))?.[1]

/** "/icons/land/day/tsra_hi,40/rain,20?size=medium" gives "tsra_hi rain". */
const iconCodes = (url: string) =>
  url
    .match(/\/(?:day|night)\/([^?]+)/)?.[1]
    .split('/')
    .map(code => code.split(',')[0])
    .join(' ') ?? ''

function toLabel(description: string) {
  const plain = description
    .replace(/fog\/mist/gi, 'fog')
    .replace(/\s+in( the)? vicinity/gi, ' nearby')
    .trim()
  const parts = plain.split(/\s+and\s+/i)
  const joined = parts.length > 2 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : plain
  return joined.charAt(0).toUpperCase() + joined.slice(1).toLowerCase()
}

function toFahrenheit(temperature: unknown) {
  if (!isRecord(temperature) || temperature.unitCode !== 'wmoUnit:degC') return null
  const { value } = temperature
  return typeof value === 'number' ? Math.round((value * 9) / 5 + 32) : null
}

function readSky({ textDescription, icon, presentWeather }: Record<string, unknown>) {
  const description = text(textDescription).trim()
  const phenomena = Array.isArray(presentWeather)
    ? presentWeather.map(item => (isRecord(item) ? text(item.weather) : ''))
    : []
  const fromText = match([description, ...phenomena].join(' '))
  const fromIcon = match(iconCodes(text(icon)))
  return { description, condition: fromText ?? fromIcon }
}

/** Takes one observation feature. Null if it is too old or says nothing about the sky. */
export function parseObservation(observation: unknown, now = Date.now()): Weather | null {
  if (!isRecord(observation) || !isRecord(observation.properties)) return null
  const { timestamp, temperature } = observation.properties

  const age = now - Date.parse(text(timestamp))
  if (!(age <= MAX_AGE_MS)) return null

  const { description, condition } = readSky(observation.properties)
  if (!description && !condition) return null

  return {
    condition: condition ?? 'cloudy',
    label: description ? toLabel(description) : CONDITION_LABELS[condition ?? 'cloudy'],
    temperatureF: toFahrenheit(temperature),
    snowCover: condition === 'snow',
  }
}

const tooWarmForSnow = (temperatureF: number | null) =>
  temperatureF !== null && temperatureF > SNOW_LIES_MAX_F

/**
 * Whether snow is still lying: it snowed within the last 12 hours, and every temperature
 * reported from then until now is 37°F or lower. Readings without a temperature are skipped,
 * but at least one is needed. Takes observation features newest first, as the station sends them.
 */
function snowStillLies(features: unknown[], now: number) {
  let knownCold = false
  for (const feature of features) {
    if (!isRecord(feature) || !isRecord(feature.properties)) continue
    const { timestamp, temperature } = feature.properties
    if (!(now - Date.parse(text(timestamp)) <= SNOW_LASTS_MS)) continue

    const temperatureF = toFahrenheit(temperature)
    if (tooWarmForSnow(temperatureF)) return false
    knownCold ||= temperatureF !== null
    if (readSky(feature.properties).condition === 'snow') return knownCold
  }
  return false
}

async function fetchJson(url: string, signal: globalThis.AbortSignal): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: 'application/geo+json', 'User-Agent': 'portland-weather-widget' },
    signal,
    cf: {
      cacheEverything: true,
      // Negative means errors and rate limits are never stored.
      cacheTtlByStatus: { '200-299': CACHE_SECONDS, '300-599': -1 },
    },
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

const featuresOf = (body: unknown): unknown[] =>
  isRecord(body) && Array.isArray(body.features) ? body.features : []

async function fetchLatest(signal: globalThis.AbortSignal) {
  const latest = parseObservation(await fetchJson(`${STATION_URL}/latest`, signal))
  if (latest) return latest

  // The hourly airport report often arrives with no description or icon, and is then the
  // latest for several minutes. Use the newest complete one just before it.
  const recent = await fetchJson(`${STATION_URL}?limit=6`, signal)
  for (const feature of featuresOf(recent)) {
    const weather = parseObservation(feature)
    if (weather) return weather
  }
  throw new Error('no usable recent observation')
}

/** A large answer, so only ask when snow could be lying. */
async function fetchSnowCover(signal: globalThis.AbortSignal) {
  const now = Date.now()
  // Whole hours, so that the URL, and with it the edge cache, holds for an hour.
  const start = new Date(Math.floor((now - SNOW_LASTS_MS) / HOUR_MS) * HOUR_MS)
  const query = `start=${start.toISOString().replace('.000Z', 'Z')}&limit=${HISTORY_LIMIT}`
  try {
    return snowStillLies(featuresOf(await fetchJson(`${STATION_URL}?${query}`, signal)), now)
  } catch (error) {
    console.warn('Portland snow history unavailable:', error)
    return false
  }
}

export async function fetchPortlandWeather(): Promise<Weather | null> {
  const signal = globalThis.AbortSignal.timeout(TIMEOUT_MS)
  try {
    const weather = await fetchLatest(signal)
    if (weather.snowCover || tooWarmForSnow(weather.temperatureF)) return weather
    return { ...weather, snowCover: await fetchSnowCover(signal) }
  } catch (error) {
    console.warn('Portland weather unavailable:', error)
    return null
  }
}
