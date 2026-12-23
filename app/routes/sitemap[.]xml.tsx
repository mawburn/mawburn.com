import { getAllPostsMetadataWithUpdated } from '~/utils/blog-config'
import { cacheHeaders, cachePolicies } from '~/utils/cache'
import { ORIGIN } from '~/utils/structuredData'

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function urlEntry({ loc, lastmod }: { loc: string; lastmod?: string }) {
  const lines = ['  <url>', `    <loc>${escapeXml(loc)}</loc>`]
  if (lastmod) lines.push(`    <lastmod>${new Date(lastmod).toISOString()}</lastmod>`)
  lines.push('  </url>')
  return lines.join('\n')
}

export async function loader() {
  const posts = await getAllPostsMetadataWithUpdated()
  const entries = [
    urlEntry({ loc: `${ORIGIN}/` }),
    urlEntry({ loc: `${ORIGIN}/about` }),
    urlEntry({ loc: `${ORIGIN}/resume` }),
    urlEntry({ loc: `${ORIGIN}/projects` }),
    urlEntry({ loc: `${ORIGIN}/contact` }),
    urlEntry({ loc: `${ORIGIN}/blog` }),
    ...posts.map(post =>
      urlEntry({ loc: `${ORIGIN}/blog/${post.slug}`, lastmod: post.updated ?? post.date })
    ),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      ...cacheHeaders(cachePolicies.sitemap),
    },
  })
}
