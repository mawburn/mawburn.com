import { beforeEach, describe, expect, it, vi } from 'vitest'

import { headers, loader } from '~/routes/home'
import { fetchContributions } from '~/utils/github-contributions'

vi.mock('~/utils/github-contributions', () => ({ fetchContributions: vi.fn() }))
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

const cacheControl = (init: { headers?: ConstructorParameters<typeof Headers>[0] } | null) =>
  headers({
    parentHeaders: new Headers(),
    loaderHeaders: new Headers(init?.headers),
  } as Parameters<typeof headers>[0]).get('CDN-Cache-Control')

describe('home loader', () => {
  beforeEach(() => vi.mocked(fetchContributions).mockReset())

  it('returns the three latest posts and the contributions, cached for a day', async () => {
    vi.mocked(fetchContributions).mockResolvedValue(contributions)
    const result = await loader()

    expect(result.data.recentPosts.map(post => post.slug)).toEqual(['one', 'two', 'three'])
    expect(result.data.recentPosts[0].excerpt).toBe('Nearly 5.5 years at Shopify.')
    expect(result.data.contributions).toEqual(contributions)
    expect(cacheControl(result.init)).toBe('max-age=86400')
  })

  it('still renders without GitHub, and only caches that page briefly', async () => {
    vi.mocked(fetchContributions).mockResolvedValue(null)
    const result = await loader()

    expect(result.data.contributions).toBeNull()
    expect(cacheControl(result.init)).toBe('max-age=300')
  })
})
