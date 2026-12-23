import {
  Bluesky,
  EmailIcon,
  GitHubIcon,
  InstagramIcon,
  LinkedIn,
  RedditIcon,
} from '~/components/icons'
import { PageHeader } from '~/components/PageHeader'
import { PortlandTime } from '~/components/PortlandTime'
import { resumeProfile } from '~/data/resume'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { canonicalLink, pageMeta, SITE_URL } from '~/utils/seo'
import { generateBreadcrumbStructuredData } from '~/utils/structuredData'

import type { Route } from './+types/contact'

export const links: Route.LinksFunction = () => [canonicalLink('/contact')]

export function meta() {
  return pageMeta({
    title: 'Contact | Matt Burnett',
    description:
      'Get in touch with Matt Burnett, a Senior / Staff Software Engineer in Portland, Oregon. Email, GitHub, LinkedIn, Instagram, Reddit and Bluesky.',
    path: '/contact',
  })
}

export function headers({ parentHeaders }: Route.HeadersArgs) {
  return routeCacheHeaders(parentHeaders, cachePolicies.page)
}

const channels = [
  {
    label: 'Email',
    Icon: EmailIcon,
    value: resumeProfile.email,
    href: `mailto:${resumeProfile.email}`,
    external: false,
  },
  {
    label: 'LinkedIn',
    Icon: LinkedIn,
    value: 'in/burnettmatt',
    href: 'https://www.linkedin.com/in/burnettmatt/',
    external: true,
  },
  {
    label: 'GitHub',
    Icon: GitHubIcon,
    value: 'mawburn',
    href: 'https://github.com/mawburn',
    external: true,
  },
  {
    label: 'Bluesky',
    Icon: Bluesky,
    value: '@mawburn.com',
    href: 'https://bsky.app/profile/mawburn.com',
    external: true,
  },
  {
    label: 'Reddit',
    Icon: RedditIcon,
    value: 'u/_mawburn',
    href: 'https://www.reddit.com/user/_mawburn',
    external: true,
  },
  {
    label: 'Instagram',
    Icon: InstagramIcon,
    value: '@_mawburn',
    href: 'https://www.instagram.com/_mawburn',
    external: true,
  },
] as const

export default function Contact() {
  const breadcrumbs = generateBreadcrumbStructuredData([
    { name: 'Home', url: SITE_URL },
    { name: 'Contact' },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <div className="wrap space-y-[clamp(3rem,5vw,4.5rem)] pb-8 pt-top">
        <PageHeader title="Get in touch">
          <p>
            I&rsquo;m always glad to talk with other engineers and engineering leads. Whether you
            have a role in mind or just want to chat about tech or game systems, feel free to reach
            out.
          </p>
        </PageHeader>

        <section aria-labelledby="channels" className="page-grid">
          <h2 id="channels" className="sr-only">
            Ways to reach me
          </h2>
          <div className="space-y-8 cols:col-start-2">
            <ul>
              {channels.map(channel => (
                <li key={channel.label}>
                  <a
                    href={channel.href}
                    {...(channel.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="group flex min-h-12 items-center gap-3.5 max-[359px]:gap-2 max-[359px]:text-base"
                  >
                    <span className="text-muted max-[359px]:hidden">
                      <channel.Icon size={20} />
                    </span>
                    <span className="w-20 shrink-0 text-muted phone:w-24">{channel.label}</span>
                    <span className="plain-link break-all font-semibold group-hover:underline">
                      {channel.value}
                    </span>
                    {channel.external ? (
                      <span className="sr-only">(opens in a new tab)</span>
                    ) : null}
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-muted">
              It&rsquo;s currently <PortlandTime /> in Portland, Oregon.
            </p>
          </div>
        </section>
      </div>
    </>
  )
}
