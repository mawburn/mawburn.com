import { describe, expect, it, vi } from 'vitest'

import { loader } from '~/routes/weather[.]json'
import { fetchPortlandWeather } from '~/utils/weather'

vi.mock('~/utils/weather', () => ({ fetchPortlandWeather: vi.fn() }))

describe('weather.json', () => {
  it('returns the weather, cached 10 minutes at the edge and 5 in the browser', async () => {
    const weather = {
      condition: 'rain' as const,
      label: 'Light rain',
      temperatureF: 48,
      snowCover: false,
    }
    vi.mocked(fetchPortlandWeather).mockResolvedValue(weather)
    const response = await loader()

    await expect(response.json()).resolves.toEqual({ weather })
    expect(response.headers.get('Content-Type')).toContain('application/json')
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300, s-maxage=600')
    expect(response.headers.get('CDN-Cache-Control')).toBe('max-age=600')
  })

  it('caches a missing reading for only a minute', async () => {
    vi.mocked(fetchPortlandWeather).mockResolvedValue(null)
    const response = await loader()

    await expect(response.json()).resolves.toEqual({ weather: null })
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60, s-maxage=60')
    expect(response.headers.get('CDN-Cache-Control')).toBe('max-age=60')
  })
})
