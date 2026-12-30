export const SIDE_PROJECTS_URL = 'https://burnett.ninja'

export type SideProject = {
  name: string
  url: string
  description: string
  /** When it was last worked on, as an ISO date and time. */
  updated: string
}

const TIMEOUT_MS = 2500
const CACHE_SECONDS = 30 * 60

const ENTITIES: Record<string, string> = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }

const decode = (text: string) =>
  text.replace(/&(lt|gt|quot|apos|amp);/g, (_, name: string) => ENTITIES[name])

const element = (xml: string, name: string) =>
  decode(xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1].trim() ?? '')

/** Reads the feed of burnett.ninja: one item per project, titled "Name: updated Dec 29, 2026". */
export function parseSideProjects(xml: string): SideProject[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .flatMap(([, item]) => {
      const name = element(item, 'title').replace(/: updated [^:]*$/, '')
      const url = element(item, 'link')
      const time = Date.parse(element(item, 'pubDate'))
      if (!name || !url.startsWith('https://') || Number.isNaN(time)) return []
      return {
        name,
        url,
        description: element(item, 'description'),
        updated: new Date(time).toISOString(),
      }
    })
    .sort((a, b) => b.updated.localeCompare(a.updated))
}

/** Latest work first. Empty when the feed could not be read. */
export async function fetchSideProjects(): Promise<SideProject[]> {
  try {
    const response = await fetch(`${SIDE_PROJECTS_URL}/feed.xml`, {
      headers: { Accept: 'application/rss+xml, application/xml' },
      signal: globalThis.AbortSignal.timeout(TIMEOUT_MS),
      cf: {
        cacheEverything: true,
        // Negative means errors are never stored.
        cacheTtlByStatus: { '200-299': CACHE_SECONDS, '300-599': -1 },
      },
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const projects = parseSideProjects(await response.text())
    if (projects.length === 0) throw new Error('no projects in the feed')
    return projects
  } catch (error) {
    console.warn('Side projects unavailable:', error)
    return []
  }
}
