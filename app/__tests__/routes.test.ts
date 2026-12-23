import { describe, expect, it } from 'vitest'

import config from '../routes'

type RouteEntry = { file: string; path?: string; index?: boolean; children?: RouteEntry[] }

// Flatten the pathless site layout so tests see every leaf route.
const layouts = (config as RouteEntry[]).filter(route => route.children)
const routes: RouteEntry[] = (config as RouteEntry[]).flatMap(route => route.children ?? [route])

describe('routes', () => {
  it('exports an array of route configurations', () => {
    expect(Array.isArray(config)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('wraps page routes in the shared site layout (nav + footer) and keeps resources outside', () => {
    expect(layouts).toHaveLength(1)
    expect(layouts[0].file).toBe('layouts/site.tsx')

    const inLayout = layouts[0].children!.map(route => route.path ?? 'index')
    expect(inLayout).toEqual(
      expect.arrayContaining([
        'index',
        'about',
        'contact',
        'resume',
        'projects',
        'blog',
        'blog/:slug',
      ])
    )
    for (const resource of [
      'weather.json',
      'sitemap.xml',
      'rss.xml',
      'robots.txt',
      'llms.txt',
      'resume.md',
    ]) {
      expect(inLayout).not.toContain(resource)
    }
  })

  it('includes about and contact routes', () => {
    expect(routes.find(route => route.path === 'about')?.file).toBe('routes/about.tsx')
    expect(routes.find(route => route.path === 'contact')?.file).toBe('routes/contact.tsx')
  })

  it('includes home route as index', () => {
    const homeRoute = routes.find(route => route.file === 'routes/home.tsx')
    expect(homeRoute).toBeDefined()
    expect(homeRoute?.index).toBe(true)
  })

  it('includes resume markdown route', () => {
    const resumeMarkdownRoute = routes.find(route => route.path === 'resume.md')
    expect(resumeMarkdownRoute).toBeDefined()
    expect(resumeMarkdownRoute?.file).toBe('routes/resume[.]md.tsx')
  })

  it('includes blog route', () => {
    const blogRoute = routes.find(route => route.path === 'blog')
    expect(blogRoute).toBeDefined()
    expect(blogRoute?.file).toBe('routes/blog.tsx')
  })

  it('includes resume route', () => {
    const resumeRoute = routes.find(route => route.path === 'resume')
    expect(resumeRoute).toBeDefined()
    expect(resumeRoute?.file).toBe('routes/resume.tsx')
  })

  it('includes blog post route with slug parameter', () => {
    const blogPostRoute = routes.find(route => route.path === 'blog/:slug')
    expect(blogPostRoute).toBeDefined()
    expect(blogPostRoute?.file).toBe('routes/blog.post.tsx')
  })

  it('includes weather.json route', () => {
    const weatherRoute = routes.find(route => route.path === 'weather.json')
    expect(weatherRoute?.file).toBe('routes/weather[.]json.tsx')
  })

  it('includes sitemap.xml route', () => {
    const sitemapRoute = routes.find(route => route.path === 'sitemap.xml')
    expect(sitemapRoute).toBeDefined()
    expect(sitemapRoute?.file).toBe('routes/sitemap[.]xml.tsx')
  })

  it('includes rss.xml route', () => {
    const rssRoute = routes.find(route => route.path === 'rss.xml')
    expect(rssRoute).toBeDefined()
    expect(rssRoute?.file).toBe('routes/rss[.]xml.tsx')
  })

  it('includes robots.txt route', () => {
    const robotsRoute = routes.find(route => route.path === 'robots.txt')
    expect(robotsRoute).toBeDefined()
    expect(robotsRoute?.file).toBe('routes/robots[.]txt.tsx')
  })

  it('includes llms.txt route', () => {
    const llmsRoute = routes.find(route => route.path === 'llms.txt')
    expect(llmsRoute).toBeDefined()
    expect(llmsRoute?.file).toBe('routes/llms[.]txt.tsx')
  })

  it('includes Chrome DevTools well-known route', () => {
    const devToolsRoute = routes.find(
      route => route.path === '.well-known/appspecific/com.chrome.devtools.json'
    )
    expect(devToolsRoute).toBeDefined()
    expect(devToolsRoute?.file).toBe(
      'routes/[.well-known].appspecific[.]com.chrome.devtools.json.tsx'
    )
  })

  it('has exactly 16 routes', () => {
    expect(routes).toHaveLength(16)
  })

  describe('Edge cases', () => {
    it('all routes have file property', () => {
      routes.forEach(route => {
        expect(route.file).toBeDefined()
        expect(typeof route.file).toBe('string')
      })
    })

    it('all non-index routes have path property', () => {
      routes.forEach(route => {
        if (!route.index) {
          expect(route.path).toBeDefined()
          expect(typeof route.path).toBe('string')
        }
      })
    })

    it('only one index route exists', () => {
      const indexRoutes = routes.filter(route => route.index === true)
      expect(indexRoutes).toHaveLength(1)
    })

    it('no duplicate paths exist', () => {
      const paths = routes.filter(route => route.path).map(route => route.path)
      const uniquePaths = new Set(paths)
      expect(uniquePaths.size).toBe(paths.length)
    })

    it('all route files use correct extension', () => {
      routes.forEach(route => {
        expect(route.file).toMatch(/\.tsx$/)
      })
    })

    it('all leaf route files start with routes/', () => {
      routes.forEach(route => {
        expect(route.file).toMatch(/^routes\//)
      })
    })
  })
})
