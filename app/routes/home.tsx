import { data } from 'react-router'

import { getAllPostsMetadataWithUpdated } from '~/utils/blog-config'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { fetchContributions } from '~/utils/github-contributions'
import { canonicalLink, pageMeta } from '~/utils/seo'
import { Welcome } from '~/welcome/welcome'

import type { Route } from './+types/home'

export const links: Route.LinksFunction = () => [canonicalLink('/')]

export function meta() {
  return pageMeta({
    title: 'Matt Burnett | Senior / Staff Software Engineer',
    description:
      'Senior/Staff-level software engineer with nearly 15 years building full-stack products and high-scale systems with TypeScript, React, Node.js, Go, SQL, and cloud infrastructure.',
    path: '/',
    keywords:
      'Senior Software Engineer, Staff Software Engineer, Full Stack Engineer, TypeScript, React, Node.js, Go, Java, SQL, Cloud Infrastructure, Software Architecture, Technical Leadership, Shopify',
  })
}

/** The home page only has room for the opening line; the blog shows excerpts in full. */
const firstSentence = (text: string) => text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text

/** Marks a page rendered without the graph, so it is not kept at the edge for a day. */
const INCOMPLETE_HEADER = 'X-Incomplete'

export async function loader() {
  const [posts, contributions] = await Promise.all([
    getAllPostsMetadataWithUpdated(),
    fetchContributions('mawburn'),
  ])
  const recentPosts = posts.slice(0, 3).map(({ slug, title, date, excerpt, category }) => ({
    slug,
    title,
    date,
    excerpt: firstSentence(excerpt),
    category,
  }))

  return data(
    { recentPosts, contributions },
    contributions ? undefined : { headers: { [INCOMPLETE_HEADER]: '1' } }
  )
}

export function headers({ parentHeaders, loaderHeaders }: Route.HeadersArgs) {
  return routeCacheHeaders(
    parentHeaders,
    loaderHeaders.has(INCOMPLETE_HEADER) ? cachePolicies.incomplete : cachePolicies.blogList
  )
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return <Welcome {...loaderData} />
}
