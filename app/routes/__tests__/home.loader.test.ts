import { beforeEach, describe, expect, it, vi } from 'vitest'

import { headers, loader } from '~/routes/home'
import { fetchContributions } from '~/utils/github-contributions'
import { fetchSideProjects } from '~/utils/side-projects'
import { fetchWeatherReport, NO_REPORT, type WeatherReport } from '~/utils/weather-report'

vi.mock('~/utils/github-contributions', () => ({ fetchContributions: vi.fn() }))
vi.mock('~/utils/side-projects', () => ({ fetchSideProjects: vi.fn() }))
vi.mock('~/utils/weather-report', async importOriginal => ({
  ...(await importOriginal<object>()),
  fetchWeatherReport: vi.fn(),
}))
vi.mock('~/utils/blog-config', () => ({
  getAllPostsMetadataWithUpdated: vi.fn(async () =>
    ['one', 'two', 'three', 'four'].map(slug => ({
      slug,
      title: slug,
      date: '2026-01-01',
      readTime: 1,
      excerpt: 'Nearly 5.5 years at Shopify. The rest is for the blog.',
    }))
  ),
}))

const contributions = { total: 3, firstDate: '2025-12-21', levels: '012' }

const report: WeatherReport = {
  weather: {
    condition: 'rain',
    label: 'Light rain',
    temperatureF: 48,
    windMph: 14,
    gustMph: null,
    windFrom: 170,
    snowCover: false,
  },
  forecast: { today: [], week: [] },
  airQuality: 23,
}

const projects = ['a', 'b', 'c', 'd'].map(name => ({
  name,
  url: `https://burnett.ninja/${name}`,
  description: '',
  updated: '2026-12-29T20:20:28.000Z',
}))

const cacheControl = (init: { headers?: ConstructorParameters<typeof Headers>[0] } | null) =>
  headers({
    parentHeaders: new Headers(),
    loaderHeaders: new Headers(init?.headers),
  } as Parameters<typeof headers>[0]).get('CDN-Cache-Control')

describe('home loader', () => {
  beforeEach(() => {
    vi.mocked(fetchContributions).mockReset().mockResolvedValue(contributions)
    vi.mocked(fetchSideProjects).mockReset().mockResolvedValue(projects)
    vi.mocked(fetchWeatherReport).mockReset().mockResolvedValue(report)
  })

  it('returns the latest posts, contributions and weather, cached for half an hour', async () => {
    const result = await loader()

    expect(result.data.recentPosts.map(post => post.slug)).toEqual(['one', 'two', 'three'])
    expect(result.data.recentPosts[0].excerpt).toBe('Nearly 5.5 years at Shopify.')
    expect(result.data.contributions).toEqual(contributions)
    expect(result.data.report).toEqual(report)
    expect(result.data.sideProjects.map(project => project.name)).toEqual(['a', 'b', 'c'])
    expect(cacheControl(result.init)).toBe('max-age=1800')
  })

  it('still renders without GitHub, and only caches that page briefly', async () => {
    vi.mocked(fetchContributions).mockResolvedValue(null)
    const result = await loader()

    expect(result.data.contributions).toBeNull()
    expect(cacheControl(result.init)).toBe('max-age=300')
  })
  it('still renders without the side projects', async () => {
    vi.mocked(fetchSideProjects).mockResolvedValue([])
    const result = await loader()

    expect(result.data.sideProjects).toEqual([])
    expect(cacheControl(result.init)).toBe('max-age=1800')
  })

  it('does not wait long for the weather, and only caches that page briefly', async () => {
    vi.useFakeTimers()
    vi.mocked(fetchWeatherReport).mockReturnValue(new Promise(() => {}))
    const answer = loader()
    await vi.advanceTimersByTimeAsync(1500)
    const result = await answer
    vi.useRealTimers()

    expect(result.data.report).toEqual(NO_REPORT)
    expect(cacheControl(result.init)).toBe('max-age=300')
  })
})
