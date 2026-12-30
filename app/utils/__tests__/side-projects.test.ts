import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchSideProjects, parseSideProjects } from '~/utils/side-projects'

const item = (title: string, link: string, pubDate: string, description = 'About it.') => `
    <item>
      <title>${title}</title>
      <link>${link}</link>
      <description>${description}</description>
      <pubDate>${pubDate}</pubDate>
      <guid isPermaLink="false">${link}#1</guid>
    </item>`

const feed = (...items: string[]) => `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
  <channel>
    <title>burnett.ninja project updates</title>
    <link>https://burnett.ninja/</link>
    <description>New work on side projects.</description>${items.join('')}
  </channel>
</rss>`

const portaler = item(
  'Portaler: updated Dec 29, 2021',
  'https://github.com/mawburn/portaler-core',
  'Thu, 30 Dec 2021 03:18:24 GMT'
)
const turangis = item(
  'Turangis: updated Dec 29, 2026',
  'https://burnett.ninja/turangis/',
  'Tue, 29 Dec 2026 20:20:28 GMT',
  'Squads &amp; maps, &lt;3.1 MB. &amp;lt;'
)

describe('parseSideProjects', () => {
  it('reads each project, latest work first', () => {
    expect(parseSideProjects(feed(portaler, turangis))).toEqual([
      {
        name: 'Turangis',
        url: 'https://burnett.ninja/turangis/',
        description: 'Squads & maps, <3.1 MB. &lt;',
        updated: '2026-12-29T20:20:28.000Z',
      },
      {
        name: 'Portaler',
        url: 'https://github.com/mawburn/portaler-core',
        description: 'About it.',
        updated: '2021-12-30T03:18:24.000Z',
      },
    ])
  })

  it('keeps a title without a date whole', () => {
    const plain = item('Knight: a sprite', 'https://burnett.ninja/knight', '29 Dec 2026 20:20 GMT')
    expect(parseSideProjects(feed(plain))[0].name).toBe('Knight: a sprite')
  })

  it.each([
    ['no name', item('', 'https://burnett.ninja/x', 'Tue, 29 Dec 2026 20:20:28 GMT')],
    ['an unsafe link', item('X', 'javascript:alert(1)', 'Tue, 29 Dec 2026 20:20:28 GMT')],
    ['no usable date', item('X', 'https://burnett.ninja/x', 'soon')],
  ])('skips an item with %s', (_, broken) => {
    expect(parseSideProjects(feed(broken, turangis)).map(p => p.name)).toEqual(['Turangis'])
  })
})

describe('fetchSideProjects', () => {
  const fetchMock = vi.fn()
  const warn = vi.spyOn(console, 'warn')

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    warn.mockImplementation(() => {})
  })

  afterEach(() => {
    fetchMock.mockReset()
    warn.mockClear()
    vi.unstubAllGlobals()
  })

  it('reads the feed of burnett.ninja', async () => {
    fetchMock.mockResolvedValue(new Response(feed(turangis)))

    await expect(fetchSideProjects()).resolves.toHaveLength(1)
    expect(fetchMock.mock.calls[0][0]).toBe('https://burnett.ninja/feed.xml')
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    ['a missing feed', () => Promise.resolve(new Response(feed(turangis), { status: 404 }))],
    ['a timeout', () => Promise.reject(new Error('timed out'))],
    ['a page that is no feed', () => Promise.resolve(new Response('<html></html>'))],
  ])('returns nothing and warns once on %s', async (_, respond) => {
    fetchMock.mockImplementation(respond)

    await expect(fetchSideProjects()).resolves.toEqual([])
    expect(warn).toHaveBeenCalledTimes(1)
  })
})
