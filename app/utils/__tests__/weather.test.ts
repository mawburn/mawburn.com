import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchPortlandWeather, parseObservation } from '~/utils/weather'

const NOW = Date.parse('2026-12-23T00:30:00Z')
const ICONS = 'https://api.weather.gov/icons/land'

type Fields = {
  timestamp?: string
  textDescription?: string
  icon?: string | null
  presentWeather?: { weather: string }[]
  celsius?: number | null
  windSpeed?: unknown
  windGust?: unknown
  windDirection?: unknown
}

const kmh = (value: number | null) => ({ unitCode: 'wmoUnit:km_h-1', value, qualityControl: 'V' })
const degrees = (value: number | null) => ({
  unitCode: 'wmoUnit:degree_(angle)',
  value,
  qualityControl: 'V',
})

// Shaped like a KPDX observation.
const observation = ({ celsius = 6, ...fields }: Fields = {}) => ({
  type: 'Feature',
  properties: {
    timestamp: '2026-12-23T00:15:00+00:00',
    textDescription: 'Cloudy',
    icon: `${ICONS}/night/ovc?size=medium`,
    presentWeather: [],
    temperature: { unitCode: 'wmoUnit:degC', value: celsius, qualityControl: 'V' },
    windSpeed: kmh(22.212),
    windGust: kmh(null),
    windDirection: degrees(170),
    ...fields,
  },
})

// What the hourly airport report looks like.
const blank = observation({ textDescription: '', icon: null })

describe('parseObservation', () => {
  it('reads condition, label and whole Fahrenheit', () => {
    expect(parseObservation(observation(), NOW)).toEqual({
      condition: 'cloudy',
      label: 'Cloudy',
      temperatureF: 43,
      windMph: 14,
      gustMph: null,
      windFrom: 170,
      snowCover: false,
    })
  })

  it.each([
    ['Clear', 'day/skc', 'clear', 'Clear'],
    ['Mostly Clear', 'night/few', 'mostly-clear', 'Mostly clear'],
    ['A Few Clouds and Breezy', 'day/wind_few', 'mostly-clear', 'A few clouds and breezy'],
    ['Partly Cloudy', 'night/sct', 'partly-cloudy', 'Partly cloudy'],
    ['Mostly Cloudy', 'day/bkn', 'mostly-cloudy', 'Mostly cloudy'],
    ['Cloudy', 'day/ovc', 'cloudy', 'Cloudy'],
    ['Overcast', 'day/ovc', 'cloudy', 'Overcast'],
    ['Fair and Windy', 'day/wind_skc', 'clear', 'Fair and windy'],
    ['Fog/Mist', 'day/fog', 'fog', 'Fog'],
    ['Haze', 'day/haze', 'fog', 'Haze'],
    ['Light Rain', 'night/rain', 'rain', 'Light rain'],
    ['Rain and Fog/Mist', 'day/rain', 'rain', 'Rain and fog'],
    ['Freezing Rain', 'day/fzra', 'rain', 'Freezing rain'],
    ['Light Snow and Fog/Mist', 'night/snow', 'snow', 'Light snow and fog'],
    ['Sleet and Rain and Fog/Mist', 'day/rain_sleet', 'snow', 'Sleet, rain and fog'],
    ['Thunderstorm in Vicinity', 'day/tsra_hi,40', 'storm', 'Thunderstorm nearby'],
  ])('maps "%s"', (textDescription, icon, condition, label) => {
    const input = observation({ textDescription, icon: `${ICONS}/${icon}?size=medium` })

    expect(parseObservation(input, NOW)).toMatchObject({ condition, label })
  })

  it.each([
    ['day/wind_few', 'mostly-clear', 'Mostly clear'],
    ['day/wind_bkn', 'mostly-cloudy', 'Mostly cloudy'],
    ['day/wind_ovc', 'cloudy', 'Cloudy'],
    ['day/tsra_sct,40/rain,20', 'storm', 'Thunderstorms'],
    ['night/rain_showers,30/sct', 'rain', 'Rain'],
  ])('falls back to the icon %s', (icon, condition, label) => {
    const input = observation({ textDescription: '', icon: `${ICONS}/${icon}?size=medium` })

    expect(parseObservation(input, NOW)).toMatchObject({ condition, label })
  })

  it('uses presentWeather when the description and icon say nothing', () => {
    const input = observation({
      textDescription: '',
      icon: null,
      presentWeather: [{ weather: 'snow_grains' }],
    })

    expect(parseObservation(input, NOW)).toMatchObject({ condition: 'snow', label: 'Snow' })
  })

  it('keeps an unknown description, taking the condition from the icon', () => {
    const textDescription = 'Something New'

    expect(parseObservation(observation({ textDescription }), NOW)).toMatchObject({
      condition: 'cloudy',
      label: 'Something new',
    })
    expect(parseObservation(observation({ textDescription, icon: null }), NOW)).toMatchObject({
      condition: 'cloudy',
    })
  })

  it('allows a missing temperature', () => {
    expect(parseObservation(observation({ celsius: null }), NOW)?.temperatureF).toBeNull()
  })

  it('reads gusts', () => {
    expect(parseObservation(observation({ windGust: kmh(40.752) }), NOW)?.gustMph).toBe(25)
  })

  it.each([
    ['calm', { windSpeed: kmh(0), windDirection: degrees(0) }, { windMph: 0, windFrom: null }],
    ['variable', { windDirection: degrees(null) }, { windMph: 14, windFrom: null }],
    ['not reported', { windSpeed: kmh(null) }, { windMph: null, windFrom: null }],
    [
      'missing',
      { windSpeed: undefined, windGust: undefined, windDirection: undefined },
      { windMph: null, gustMph: null, windFrom: null },
    ],
    [
      'in unknown units',
      { windSpeed: { unitCode: 'wmoUnit:kt', value: 9 }, windDirection: 170 },
      { windMph: null, windFrom: null },
    ],
  ])('allows wind that is %s', (_, fields, wind) => {
    expect(parseObservation(observation(fields), NOW)).toMatchObject(wind)
  })

  it.each([
    ['is more than 3 hours old', observation({ timestamp: '2026-12-22T21:29:00+00:00' })],
    ['has no timestamp', observation({ timestamp: '' })],
    ['says nothing about the sky', blank],
    ['is not an observation', { title: 'Not Found' }],
    ['is empty', null],
  ])('returns null when the observation %s', (_, input) => {
    expect(parseObservation(input, NOW)).toBeNull()
  })
})

describe('fetchPortlandWeather', () => {
  const fetchMock = vi.fn()
  const warn = vi.spyOn(console, 'warn')

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
    vi.stubGlobal('fetch', fetchMock)
    warn.mockImplementation(() => {})
  })

  afterEach(() => {
    fetchMock.mockReset()
    warn.mockClear()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('reads the latest observation, with a timeout and caching of successes only', async () => {
    fetchMock.mockResolvedValue(Response.json(observation()))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({ label: 'Cloudy' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.weather.gov/stations/KPDX/observations/latest')
    expect(init.headers['User-Agent']).toBe('portland-weather-widget')
    expect(init.signal).toBeInstanceOf(globalThis.AbortSignal)
    expect(init.cf.cacheTtlByStatus).toEqual({ '200-299': 600, '300-599': -1 })
    expect(warn).not.toHaveBeenCalled()
  })

  it('uses the newest complete observation when the latest is blank', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(blank))
      .mockResolvedValueOnce(Response.json({ features: [blank, observation()] }))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({ label: 'Cloudy' })
    expect(warn).not.toHaveBeenCalled()
  })

  it('takes a missing wind from the newest observation that has it', async () => {
    const windless = observation({ textDescription: 'Light Rain', windSpeed: kmh(null) })
    fetchMock
      .mockResolvedValueOnce(Response.json(windless))
      .mockResolvedValueOnce(
        Response.json({ features: [windless, observation({ windSpeed: kmh(16.094) })] })
      )

    await expect(fetchPortlandWeather()).resolves.toMatchObject({
      label: 'Light rain',
      windMph: 10,
      windFrom: 170,
    })
  })

  it('does without the wind when the observations before it cannot be read', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(observation({ windSpeed: kmh(null) })))
      .mockResolvedValueOnce(new Response('{}', { status: 503 }))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({ label: 'Cloudy', windMph: null })
  })

  it.each([
    ['a non-200 status', () => Promise.resolve(new Response('{}', { status: 503 }))],
    [
      'a timeout',
      () => Promise.reject(Object.assign(new Error('timed out'), { name: 'TimeoutError' })),
    ],
    ['a body that is not JSON', () => Promise.resolve(new Response('<html></html>'))],
    ['nothing usable', () => Promise.resolve(Response.json({ features: [] }))],
  ])('returns null and warns once on %s', async (_, respond) => {
    fetchMock.mockImplementation(respond)

    await expect(fetchPortlandWeather()).resolves.toBeNull()
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('snowCover', () => {
  const fetchMock = vi.fn()
  const warn = vi.spyOn(console, 'warn')

  // 00:30 now, so the history starts at 12:00 the day before.
  const hoursAgo = (hours: number) => new Date(NOW - hours * 60 * 60 * 1000).toISOString()
  const cloudy = (hours: number, celsius: number | null = 0) =>
    observation({ timestamp: hoursAgo(hours), celsius })
  const snowy = (hours: number, celsius: number | null = -1) =>
    observation({
      timestamp: hoursAgo(hours),
      celsius,
      textDescription: 'Light Snow',
      icon: `${ICONS}/night/snow?size=medium`,
    })

  const answer = (latest: unknown, ...features: unknown[]) =>
    fetchMock
      .mockResolvedValueOnce(Response.json(latest))
      .mockResolvedValueOnce(Response.json({ features }))

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
    vi.stubGlobal('fetch', fetchMock)
    warn.mockImplementation(() => {})
  })

  afterEach(() => {
    fetchMock.mockReset()
    warn.mockClear()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('is true while it snows, without asking for history', async () => {
    fetchMock.mockResolvedValue(Response.json(snowy(0.25)))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({ snowCover: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('is true after recent snow in the cold, asking for history by the whole hour', async () => {
    answer(cloudy(0.25), cloudy(0.25), cloudy(1, 2.8), snowy(3))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({
      condition: 'cloudy',
      snowCover: true,
    })
    const [url, init] = fetchMock.mock.calls[1]
    expect(url).toBe(
      'https://api.weather.gov/stations/KPDX/observations?start=2026-12-22T12:00:00Z&limit=200'
    )
    expect(init.signal).toBe(fetchMock.mock.calls[0][1].signal)
    expect(init.headers['User-Agent']).toBe('portland-weather-widget')
    expect(init.cf.cacheEverything).toBe(true)
  })

  it.each([
    ['it has thawed since', [cloudy(1), cloudy(2, 4), snowy(3)]],
    ['the snow was too long ago', [cloudy(1), snowy(12.25)]],
    ['it has not snowed', [cloudy(1), cloudy(2)]],
    ['no temperature is known', [cloudy(1, null), snowy(3, null)]],
  ])('is false when %s', async (_, features) => {
    answer(cloudy(0.25), ...features)

    await expect(fetchPortlandWeather()).resolves.toMatchObject({ snowCover: false })
  })

  it('skips readings without a temperature', async () => {
    answer(cloudy(0.25, null), cloudy(0.25, null), cloudy(1), snowy(3, null))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({
      temperatureF: null,
      snowCover: true,
    })
  })

  it('makes no second request on a warm day', async () => {
    fetchMock.mockResolvedValue(Response.json(cloudy(0.25, 3.5)))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({
      temperatureF: 38,
      snowCover: false,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('still reports the weather when the history request fails', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(cloudy(0.25)))
      .mockRejectedValueOnce(Object.assign(new Error('timed out'), { name: 'TimeoutError' }))

    await expect(fetchPortlandWeather()).resolves.toMatchObject({
      condition: 'cloudy',
      temperatureF: 32,
      snowCover: false,
    })
    expect(warn).toHaveBeenCalledTimes(1)
  })
})
