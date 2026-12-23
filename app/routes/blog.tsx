import { memo } from 'react'
import { Link, redirect } from 'react-router'

import { BlogShell, BlogToolbar } from '~/components/BlogShell'
import { PageHeader } from '~/components/PageHeader'
import {
  ALL_CATEGORIES,
  BLOG_CATEGORIES,
  categoryLabel,
  categoryPath,
  DEFAULT_CATEGORY,
  parseCategoryParam,
} from '~/utils/blog-categories'
import {
  type BlogPostMetadataWithUpdated,
  getAllPostsMetadataWithUpdated,
} from '~/utils/blog-config'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { datePart, formatPublishDate } from '~/utils/dateUtils'
import { canonicalLink, pageMeta, SITE_URL } from '~/utils/seo'

import type { Route } from './+types/blog'

export const links: Route.LinksFunction = () => [
  canonicalLink('/blog'),
  {
    rel: 'alternate',
    type: 'application/rss+xml',
    title: 'Matt Burnett — Blog',
    href: `${SITE_URL}/rss.xml`,
  },
]

// Category views are filters of /blog, so they all share its canonical URL and og:url.
export function meta({ data }: Partial<Route.MetaArgs> = {}) {
  const active = data?.active ?? DEFAULT_CATEGORY

  return pageMeta({
    title:
      active === DEFAULT_CATEGORY
        ? 'Blog | Matt Burnett'
        : `${categoryLabel(active)} | Blog | Matt Burnett`,
    description:
      'Tech stack by day, stacks of games by night. Deep dives into software engineering, web development frameworks, and tabletop gaming.',
    path: '/blog',
    keywords:
      'Software Engineering, Web Development, React, TypeScript, JavaScript, Frontend Development, Full Stack, Tabletop Gaming, Programming Blog, Tech Blog',
  })
}

export async function loader({ request }: Pick<Route.LoaderArgs, 'request'>) {
  const active = parseCategoryParam(new URL(request.url).searchParams.get('category'))
  if (active === null) throw redirect('/blog')

  const allPosts = await getAllPostsMetadataWithUpdated()
  const posts =
    active === ALL_CATEGORIES ? allPosts : allPosts.filter(post => post.category === active)

  // Hide categories with no posts yet, but always offer the default.
  const used = new Set(allPosts.map(post => post.category))
  const categories = BLOG_CATEGORIES.filter(
    category => category.id === DEFAULT_CATEGORY || used.has(category.id)
  ).map(category => category.id)

  return { posts, active, categories }
}

export function headers({ parentHeaders }: Route.HeadersArgs) {
  return routeCacheHeaders(parentHeaders, cachePolicies.blogList)
}

const BlogPostCard = memo(
  ({ post, showCategory }: { post: BlogPostMetadataWithUpdated; showCategory: boolean }) => (
    <article className="page-grid gap-y-2">
      <h2 className="text-balance text-[1.625rem] font-bold leading-[1.2] tracking-[-0.01em] cols:col-start-2">
        <Link to={`/blog/${post.slug}`} className="plain-link" prefetch="intent">
          {post.title}
        </Link>
      </h2>
      <div className="flex flex-wrap gap-x-4 text-base text-muted cols:col-start-1 cols:row-span-2 cols:row-start-1 cols:flex-col cols:pt-1.5">
        <time dateTime={datePart(post.date)}>{formatPublishDate(post.date)}</time>
        <span>{post.readTime} min read</span>
        {showCategory ? <span>{categoryLabel(post.category)}</span> : null}
      </div>
      <p className="mt-1 text-pretty cols:col-start-2">{post.excerpt}</p>
    </article>
  )
)

BlogPostCard.displayName = 'BlogPostCard'

function CategoryFilter({ categories, active }: { categories: string[]; active: string }) {
  // "All" leads the row, but the default category (bare /blog) stays the default selection.
  const ids = categories.length > 1 ? [ALL_CATEGORIES, ...categories] : categories

  return (
    <nav aria-label="Post categories">
      <ul className="flex flex-wrap gap-x-6">
        {ids.map(id => (
          <li key={id}>
            <Link
              to={categoryPath(id)}
              className="plain-link block py-2.5 text-muted transition-colors hover:text-text aria-[current=page]:text-text"
              aria-current={id === active ? 'page' : undefined}
              preventScrollReset
            >
              {categoryLabel(id)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function Blog({ loaderData }: Route.ComponentProps) {
  const { posts, active, categories } = loaderData
  const isAll = active === ALL_CATEGORIES

  return (
    <BlogShell>
      <PageHeader title="Engineering Essays & Notes">
        <p>
          Software engineering, web development, and the occasional tabletop game. All posts are
          written by me, though AI helps with proofreading and editing.
        </p>
        <BlogToolbar left={<CategoryFilter categories={categories} active={active} />} />
      </PageHeader>
      <h2 className="sr-only">{categoryLabel(active)} posts</h2>
      {posts.length ? (
        <div className="mt-12 space-y-14">
          {posts.map(post => (
            <BlogPostCard key={post.slug} post={post} showCategory={isAll} />
          ))}
        </div>
      ) : (
        <p className="mt-12">Nothing here yet.</p>
      )}
    </BlogShell>
  )
}
