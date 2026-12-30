import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loader } from '~/routes/weather[.]json'
import { fetchPortlandAirQuality } from '~/utils/air-quality'
import { fetchPortlandForecast } from '~/utils/forecast'
import { fetchPortlandWeather } from '~/utils/weather'

vi.mock('~/utils/air-quality', () => ({ fetchPortlandAirQuality: vi.fn() }))
vi.mock('~/utils/weather', () => ({ fetchPortlandWeather: vi.fn() }))
vi.mock('~/utils/forecast', () => ({ fetchPortlandForecast: vi.fn() }))

const weather = {
  condition: 'rain' as const,
  label: 'Light rain',
  temperatureF: 48,
  windMph: 14,
  gustMph: null,
  windFrom: 170,
  snowCover: false,
}
const forecast = {
  today: [
    {
      name: 'Tonight',
      condition: 'rain' as const,
      label: 'Light rain',
      temperatureF: 38,
      isDaytime: false,
    },
  ],
  week: [{ name: 'Thursday', condition: 'cloudy' as const, label: 'Cloudy', highF: 48, lowF: 37 }],
}

describe('weather.json', () => {
  beforeEach(() => vi.mocked(fetchPortlandAirQuality).mockResolvedValue(23))

  it('returns the weather and forecast, cached 10 minutes at the edge and 5 in the browser', async () => {
    vi.mocked(fetchPortlandWeather).mockResolvedValue(weather)
    vi.mocked(fetchPortlandForecast).mockResolvedValue(forecast)
    const response = await loader()

    await expect(response.json()).resolves.toEqual({ weather, forecast, airQuality: 23 })
    expect(response.headers.get('Content-Type')).toContain('application/json')
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300, s-maxage=600')
    expect(response.headers.get('CDN-Cache-Control')).toBe('max-age=600')
  })

  it.each([
    ['reading', { weather: null, forecast }],
    ['forecast', { weather, forecast: null }],
  ])('caches a missing %s for only a minute', async (_, answer) => {
    vi.mocked(fetchPortlandWeather).mockResolvedValue(answer.weather)
    vi.mocked(fetchPortlandForecast).mockResolvedValue(answer.forecast)
    const response = await loader()

    await expect(response.json()).resolves.toEqual({ ...answer, airQuality: 23 })
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60, s-maxage=60')
    expect(response.headers.get('CDN-Cache-Control')).toBe('max-age=60')
  })
  it('keeps an answer that only lacks the air quality', async () => {
    vi.mocked(fetchPortlandWeather).mockResolvedValue(weather)
    vi.mocked(fetchPortlandForecast).mockResolvedValue(forecast)
    vi.mocked(fetchPortlandAirQuality).mockResolvedValue(null)
    const response = await loader()

    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300, s-maxage=600')
  })
})
