import { Link } from 'react-router'

import { BlogShell, BlogToolbar } from '~/components/BlogShell'
import { MarkdownContent } from '~/components/MarkdownContent'
import { ShareButtons } from '~/components/ShareButtons'
import { categoryLabel, categoryPath } from '~/utils/blog-categories'
import type { BlogPostWithUpdated } from '~/utils/blog-config'
import { blogRawContent, getPostBySlugWithUpdated } from '~/utils/blog-config'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { datePart, formatPublishDate } from '~/utils/dateUtils'
import { markdownToHtml } from '~/utils/markdown'
import {
  generateArticleStructuredData,
  generateBreadcrumbStructuredData,
} from '~/utils/structuredData'

import type { Route } from './+types/blog.post'

export function meta({ params, data }: Route.MetaArgs) {
  const post = data?.post
  if (!post) {
    return [{ title: 'Post Not Found | Matt Burnett' }]
  }

  const url = `https://mawburn.com/blog/${params.slug}`
  const hasImages = post.images && post.images.default

  // For OG, prefer default image since it's the right size (1200x630)
  const ogImageUrl = post.images?.default ? `https://mawburn.com${post.images.default}` : undefined

  // Use twitter-specific image if available
  const twitterImageUrl = post.images?.twitter
    ? `https://mawburn.com${post.images.twitter}`
    : ogImageUrl

  const metaTags: Array<{ [key: string]: string }> = [
    { title: `${post.title} | Matt Burnett` },
    { name: 'description', content: post.excerpt },
    { name: 'keywords', content: post.tags.join(', ') },
    { name: 'author', content: 'mawburn' },
    { name: 'robots', content: 'index, follow' },
    { name: 'article:author', content: 'mawburn' },
    { name: 'article:published_time', content: new Date(post.date).toISOString() },
    { property: 'og:type', content: 'article' },
    { property: 'og:title', content: post.title },
    { property: 'og:description', content: post.excerpt },
    { property: 'og:url', content: url },
    { property: 'og:site_name', content: 'mawburn.com' },
    { property: 'og:article:author', content: 'mawburn' },
    { property: 'og:article:published_time', content: new Date(post.date).toISOString() },
    { name: 'twitter:card', content: hasImages ? 'summary_large_image' : 'summary' },
    { name: 'twitter:title', content: post.title },
    { name: 'twitter:description', content: post.excerpt },
    { name: 'reading_time', content: `${post.readTime} min read` },
  ]

  if (post.updated) {
    const updatedIso = new Date(post.updated).toISOString()
    metaTags.push(
      { name: 'article:modified_time', content: updatedIso },
      { property: 'article:modified_time', content: updatedIso },
      { property: 'og:article:modified_time', content: updatedIso }
    )
  }

  post.tags.forEach(tag => {
    metaTags.push({ property: 'og:article:tag', content: tag })
  })

  if (ogImageUrl) {
    metaTags.push(
      { property: 'og:image', content: ogImageUrl },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: post.title }
    )
  }

  if (twitterImageUrl) {
    metaTags.push(
      { name: 'twitter:image', content: twitterImageUrl },
      { name: 'twitter:image:alt', content: post.title }
    )
  }

  return metaTags
}

export async function loader({ params }: Route.LoaderArgs) {
  const post = await getPostBySlugWithUpdated(params.slug)
  if (!post) {
    throw new Response('Not Found', { status: 404 })
  }

  const rawMarkdown = blogRawContent[params.slug]
  if (rawMarkdown) {
    const frontmatterEnd = rawMarkdown.indexOf('---', 3)
    const markdownBody =
      frontmatterEnd >= 0 ? rawMarkdown.slice(frontmatterEnd + 3).trim() : rawMarkdown
    post.content = markdownToHtml(markdownBody)
  }

  return {
    post,
  }
}

export function headers({ parentHeaders }: Route.HeadersArgs) {
  return routeCacheHeaders(parentHeaders, cachePolicies.blogPost)
}

export default function BlogPost({ loaderData, params }: Route.ComponentProps) {
  const { post } = loaderData as { post: BlogPostWithUpdated }
  const url = `https://mawburn.com/blog/${params.slug}`

  const articleStructuredData = generateArticleStructuredData(post, url)
  const publishedDay = datePart(post.date)
  const updatedDay = post.updated ? datePart(post.updated) : undefined
  const showUpdatedDate = updatedDay !== undefined && publishedDay !== updatedDay
  const breadcrumbStructuredData = generateBreadcrumbStructuredData([
    { name: 'Home', url: 'https://mawburn.com' },
    { name: 'Blog', url: 'https://mawburn.com/blog' },
    { name: post.title },
  ])

  return (
    <>
      <link rel="canonical" href={url} />
      <link rel="alternate" type="text/markdown" href={`${url}.md`} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleStructuredData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbStructuredData) }}
      />
      <BlogShell>
        <BlogToolbar
          left={
            <Link to="/blog" className="plain-link flex min-h-11 items-center text-muted">
              Back to Blog
            </Link>
          }
        />

        <article className="page-grid mt-6 gap-y-8">
          <header className="contents">
            <h1 className="max-w-[20em] text-balance text-[clamp(2.1rem,4.2vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.018em] cols:col-span-2">
              {post.title}
            </h1>
            <div className="-mt-4 flex flex-wrap content-start gap-x-4 gap-y-1 text-base text-muted cols:mt-1 cols:flex-col">
              <time dateTime={publishedDay}>{formatPublishDate(post.date)}</time>
              <span>{post.readTime} min read</span>
              <Link to={categoryPath(post.category)} className="plain-link">
                {categoryLabel(post.category)}
              </Link>
              {showUpdatedDate ? (
                <span>
                  Updated <time dateTime={updatedDay}>{formatPublishDate(post.updated!)}</time>
                </span>
              ) : null}
            </div>
          </header>

          <div>
            <MarkdownContent html={post.content} />
            <footer className="mt-14 space-y-3 text-base text-muted">
              <p>Tags: {post.tags.join(', ')}</p>
              <p>All posts are written by me, though AI helps with proofreading and editing.</p>
              <ShareButtons title={post.title} url={`https://mawburn.com/blog/${post.slug}`} />
            </footer>
          </div>
        </article>
      </BlogShell>
    </>
  )
}
