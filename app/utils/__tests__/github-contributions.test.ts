import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchContributions, parseContributions } from '~/utils/github-contributions'

const SUNDAY = Date.UTC(2025, 11, 21)
const isoDate = (offset: number) =>
  new Date(SUNDAY + offset * 86_400_000).toISOString().slice(0, 10)

const cell = (offset: number) =>
  `<td tabindex="0" data-date="${isoDate(offset)}" data-level="${offset % 5}" class="ContributionCalendar-day"></td>`

// Ordered by weekday row, as GitHub does.
const rowOrder = (count: number, from = 0) =>
  [0, 1, 2, 3, 4, 5, 6].flatMap(row =>
    Array.from({ length: count }, (_, i) => i + from).filter(i => (i - from) % 7 === row)
  )

const page = (cells: string[], heading = '1,633\n      contributions\n        in the last year') =>
  `<h2 class="f4">\n      ${heading}\n    </h2><table><tr>${cells.join('\n')}</tr></table>`

const days = rowOrder(367)
const valid = page(days.map(cell))
const expectedLevels = Array.from({ length: 367 }, (_, i) => i % 5).join('')

describe('parseContributions', () => {
  it('sorts row-ordered cells by date and reads a comma total', () => {
    expect(parseContributions(valid)).toEqual({
      total: 1633,
      firstDate: '2025-12-21',
      levels: expectedLevels,
    })
  })

  it('does not depend on attribute order', () => {
    const reordered = days.map(
      i => `<td class="x" data-level="${i % 5}" id="d${i}" data-date="${isoDate(i)}">`
    )
    expect(parseContributions(page(reordered))?.levels).toBe(expectedLevels)
  })

  it.each([
    ['there is no total', page(days.map(cell), 'Contribution activity')],
    ['there are too few days', page(rowOrder(299).map(cell))],
    ['a date is missing', page(days.filter(i => i !== 100).map(cell))],
    ['a date is repeated', page([...days, 100].map(cell))],
    ['the first day is not a Sunday', page(rowOrder(366, 1).map(cell))],
    ['a level is out of range', valid.replace('data-level="4"', 'data-level="9"')],
  ])('returns null when %s', (_, html) => {
    expect(parseContributions(html)).toBeNull()
  })
})

describe('fetchContributions', () => {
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

  it('parses the page, with a timeout and caching of successes only', async () => {
    fetchMock.mockResolvedValue(new Response(valid))

    await expect(fetchContributions('someone')).resolves.toMatchObject({ total: 1633 })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://github.com/users/someone/contributions')
    expect(init.signal).toBeInstanceOf(globalThis.AbortSignal)
    expect(init.cf.cacheEverything).toBe(true)
    expect(init.cf.cacheTtlByStatus['300-599']).toBeLessThan(0)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    ['a non-200 status', () => Promise.resolve(new Response(valid, { status: 429 }))],
    [
      'a timeout',
      () => Promise.reject(Object.assign(new Error('timed out'), { name: 'TimeoutError' })),
    ],
    ['unrecognised markup', () => Promise.resolve(new Response('<html></html>'))],
  ])('returns null and warns once on %s', async (_, respond) => {
    fetchMock.mockImplementation(respond)

    await expect(fetchContributions('someone')).resolves.toBeNull()
    expect(warn).toHaveBeenCalledTimes(1)
  })
})
