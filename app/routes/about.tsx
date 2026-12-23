import { Link } from 'react-router'

import { PageHeader } from '~/components/PageHeader'
import { PageSection } from '~/components/PageSection'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { canonicalLink, pageMeta, SITE_URL } from '~/utils/seo'
import { generateBreadcrumbStructuredData } from '~/utils/structuredData'

import type { Route } from './+types/about'

export const links: Route.LinksFunction = () => [canonicalLink('/about')]

export function meta() {
  return pageMeta({
    title: 'About | Matt Burnett',
    description:
      'Matt Burnett is a Senior Software Engineer in Portland, Oregon with nearly 15 years of full-stack experience, including five years at Shopify on Checkout Extensibility and internal AI tooling.',
    path: '/about',
    type: 'profile',
  })
}

export function headers({ parentHeaders }: Route.HeadersArgs) {
  return routeCacheHeaders(parentHeaders, cachePolicies.page)
}

export default function About() {
  const breadcrumbs = generateBreadcrumbStructuredData([
    { name: 'Home', url: SITE_URL },
    { name: 'About' },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <div className="wrap space-y-[clamp(3rem,5vw,4.5rem)] pb-8 pt-top">
        <PageHeader title="About">
          <p>
            I&rsquo;m a software engineer in Portland, Oregon with nearly 15 years of experience
            across the full stack. I focus on TypeScript, React, and Node.js, with plenty of Go,
            SQL, APIs, and cloud infrastructure along the way.
          </p>
        </PageHeader>

        <PageSection id="background" title="Background">
          <div className="space-y-5">
            <p>
              I spent more than five years at Shopify (2021–2026). On the Checkout Extensibility
              team, I worked on the initial Checkout Editor and built the architecture for secure
              tracking script injection. Later, I co-built and operated Shopify&rsquo;s internal AI
              chat platform, bringing LibreChat to thousands of employees and integrating it with
              internal development tools.
            </p>
            <p>
              Before Shopify, I was a Senior Software Engineer and Technical Lead at Red Ventures,
              modernizing ExpertFlyer&rsquo;s travel systems from legacy Java Struts to Go backend
              services and React. Earlier in my career, I built hospital administrative software at
              Baptist Health, worked on state healthcare systems at Arkansas Blue Cross Blue Shield,
              and worked on fintech platforms at ABC Financial.
            </p>
            <p>
              <Link to="/resume" className="text-link">
                Full résumé
              </Link>
            </p>
          </div>
        </PageSection>

        <PageSection id="education" title="Education & military service">
          <div className="space-y-5">
            <p>
              I have a B.S. in Computer Science from Henderson State University, and served seven
              years in the U.S. Army National Guard (39th Infantry Brigade Combat Team, 2004–2011),
              including a deployment in support of Operation Iraqi Freedom.
            </p>
          </div>
        </PageSection>

        <PageSection id="personal" title="Away from work">
          <div className="space-y-5">
            <p>
              I spend time with tabletop roleplaying games (Mothership RPG, D&amp;D), open-source
              side projects like Portaler, and writing on my blog.
            </p>
          </div>
        </PageSection>
      </div>
    </>
  )
}
