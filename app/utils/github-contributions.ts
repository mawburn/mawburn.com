export type Contributions = {
  total: number
  firstDate: string
  /** One digit (0-4) per consecutive day from firstDate, a Sunday. */
  levels: string
}

const DAY_MS = 86_400_000
const MIN_DAYS = 300
const TIMEOUT_MS = 2500
const CACHE_SECONDS = 6 * 60 * 60

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

export function parseContributions(html: string): Contributions | null {
  const total = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/)?.[1]
  if (!total) return null

  const days: { date: string; time: number; level: string }[] = []
  for (const [tag] of html.matchAll(/<td\b[^>]*>/g)) {
    const date = attribute(tag, 'data-date')
    if (date === undefined) continue
    const level = attribute(tag, 'data-level')
    const time = Date.parse(`${date}T00:00:00Z`)
    if (!level || !/^[0-4]$/.test(level) || Number.isNaN(time)) return null
    days.push({ date, time, level })
  }

  // GitHub lists cells by weekday row, not by date.
  days.sort((a, b) => a.time - b.time)

  if (days.length < MIN_DAYS || new Date(days[0].time).getUTCDay() !== 0) return null
  if (days.some((day, i) => day.time !== days[0].time + i * DAY_MS)) return null

  return {
    total: Number(total.replaceAll(',', '')),
    firstDate: days[0].date,
    levels: days.map(day => day.level).join(''),
  }
}

export async function fetchContributions(username: string): Promise<Contributions | null> {
  try {
    const response = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions`,
      {
        headers: {
          Accept: 'text/html',
          'Accept-Language': 'en-US',
          'User-Agent': 'contribution-graph',
        },
        signal: globalThis.AbortSignal.timeout(TIMEOUT_MS),
        cf: {
          cacheEverything: true,
          // A status TTL overrides GitHub's `private` and Set-Cookie, which would otherwise
          // prevent caching. Negative means errors and rate limits are never stored.
          cacheTtlByStatus: { '200-299': CACHE_SECONDS, '300-599': -1 },
        },
      }
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const contributions = parseContributions(await response.text())
    if (!contributions) throw new Error('unrecognised markup')
    return contributions
  } catch (error) {
    console.warn('GitHub contributions unavailable:', error)
    return null
  }
}
