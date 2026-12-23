import { PageHeader } from '~/components/PageHeader'
import { resumeProfile } from '~/data/resume'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { canonicalLink, pageMeta, SITE_URL } from '~/utils/seo'
import { generateBreadcrumbStructuredData } from '~/utils/structuredData'

import type { Route } from './+types/projects'

export const links: Route.LinksFunction = () => [canonicalLink('/projects')]

export function meta() {
  return pageMeta({
    title: 'Side projects | Matt Burnett',
    description:
      'Side projects by Matt Burnett, a software engineer in Portland, Oregon. The list is on its way; the code is on GitHub.',
    path: '/projects',
  })
}

export function headers({ parentHeaders }: Route.HeadersArgs) {
  return routeCacheHeaders(parentHeaders, cachePolicies.page)
}

export default function Projects() {
  const breadcrumbs = generateBreadcrumbStructuredData([
    { name: 'Home', url: SITE_URL },
    { name: 'Side projects' },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <div className="wrap pb-8 pt-top">
        <PageHeader title="Side projects">
          <p>
            I&rsquo;m still putting this page together. For now, you can find my code on{' '}
            <a href={resumeProfile.githubUrl} className="text-link">
              GitHub
            </a>
            .
          </p>
        </PageHeader>
      </div>
    </>
  )
}
