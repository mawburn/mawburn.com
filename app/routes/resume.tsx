import { PageHeader } from '~/components/PageHeader'
import { PageSection } from '~/components/PageSection'
import {
  education,
  experience,
  militaryService,
  resumeProfile,
  selectedProjects,
  workAreas,
} from '~/data/resume'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { canonicalLink, pageMeta } from '~/utils/seo'
import { generateProfilePageStructuredData } from '~/utils/structuredData'

import type { Route } from './+types/resume'

export const links: Route.LinksFunction = () => [canonicalLink('/resume')]

export function meta() {
  return pageMeta({
    title: 'Matt Burnett | Senior / Staff Software Engineer',
    description:
      'Senior and Staff-level software engineer with nearly 15 years of experience building full-stack products and high-scale systems with TypeScript, React, Node.js, Go, SQL, and cloud infrastructure. Former Shopify engineer.',
    path: '/resume',
    type: 'profile',
    keywords:
      'Matt Burnett Resume, Senior Software Engineer, Staff Software Engineer, Shopify, React, TypeScript, Node.js, Go, Java, GraphQL, REST APIs, PostgreSQL, AI Developer Tools, Platform Engineering',
  })
}

export function headers({ parentHeaders }: Route.HeadersArgs) {
  return routeCacheHeaders(parentHeaders, cachePolicies.page)
}

function BulletList({ bullets }: { bullets: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-muted">
      {bullets.map(bullet => (
        <li key={bullet}>{bullet}</li>
      ))}
    </ul>
  )
}

export default function Resume() {
  const profilePageStructuredData = generateProfilePageStructuredData()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageStructuredData) }}
      />
      <div className="wrap space-y-[clamp(3rem,5vw,4.5rem)] pb-8 pt-top">
        <PageHeader title={resumeProfile.name}>
          <p>
            <strong className="block font-bold">{resumeProfile.title}</strong>
            {resumeProfile.location}
          </p>
          <p>{resumeProfile.summary}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-lg">
            <a
              href="/Matt_Burnett_Resume.pdf"
              download
              className="flex min-h-11 items-center justify-center rounded-lg max-phone:w-full bg-cream px-5 text-lg font-bold text-ink transition-colors hover:bg-amber"
            >
              Download PDF
            </a>
            <a href={`mailto:${resumeProfile.email}`} className="text-link">
              Email
            </a>
            <a
              href={resumeProfile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              LinkedIn
            </a>
            <a
              href={resumeProfile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              GitHub
            </a>
          </div>
        </PageHeader>

        <PageSection id="what-i-do" title="What I do">
          <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
            {workAreas.map(area => (
              <div key={area.name}>
                <h3 className="font-bold">{area.name}</h3>
                <p className="mt-1 text-[1.0625rem] leading-normal text-muted">{area.details}</p>
              </div>
            ))}
          </div>
        </PageSection>

        <PageSection id="experience" title="Experience">
          <div className="space-y-12">
            {experience.map(job => (
              <article key={job.company}>
                <div className="mb-4 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
                  <div>
                    <h3 className="text-[1.375rem] font-bold leading-snug">{job.company}</h3>
                    <p>{job.role}</p>
                    {job.location && <p className="text-base text-muted">{job.location}</p>}
                  </div>
                  <p className="whitespace-nowrap text-base text-muted">{job.dates}</p>
                </div>
                {job.intro && <p className="mb-5">{job.intro}</p>}

                {job.areas ? (
                  <div className="space-y-7">
                    {job.areas.map(area => (
                      <section key={area.name}>
                        <div className="mb-3 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
                          <h4 className="text-lg font-bold">{area.name}</h4>
                          {area.dates && <p className="text-base text-muted">{area.dates}</p>}
                        </div>
                        <BulletList bullets={area.bullets} />
                      </section>
                    ))}
                  </div>
                ) : job.bullets ? (
                  <BulletList bullets={job.bullets} />
                ) : null}
              </article>
            ))}
          </div>
        </PageSection>

        <PageSection id="projects" title="Selected projects">
          {selectedProjects.map(project => (
            <article key={project.name}>
              <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="text-[1.375rem] font-bold leading-snug">{project.name}</h3>
                  <p>{project.subtitle}</p>
                </div>
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link whitespace-nowrap"
                >
                  View source on GitHub
                </a>
              </div>

              <div className="mb-6 grid grid-cols-2 gap-6 md:grid-cols-4">
                {project.metrics.map(([value, label]) => (
                  <div key={label}>
                    <p className="text-2xl font-bold">{value}</p>
                    <p className="text-base text-muted">{label}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <p>
                  Built and operated an open-source full-stack platform that grew to approximately{' '}
                  <strong className="font-bold">22K monthly active unique users</strong> and handled
                  approximately <strong className="font-bold">15M API requests</strong>, with a
                  Discord integration monitoring roughly{' '}
                  <strong className="font-bold">75K user roles across 500 Discord servers</strong>{' '}
                  while I operated it.
                </p>
                <p>
                  Designed the React/TypeScript frontend, Node/Express API services,
                  PostgreSQL/Redis data layer, Discord OAuth and role-based access integration,
                  Docker deployment, and production infrastructure for a multi-tenant, real-time
                  collaborative mapping system used by many separate guilds and alliances, each with
                  private mapping data and Discord-based access controls.
                </p>
                <p>
                  The production system ran on a roughly{' '}
                  <strong className="font-bold">$30/month Hetzner server</strong> and typically
                  consumed only <strong className="font-bold">5–10% of available resources</strong>,
                  leaving substantial headroom despite meaningful production traffic.
                </p>
                <p>
                  After I stopped maintaining Portaler, I archived the original repository and the
                  open-source project moved into community development.
                </p>
              </div>

              <p className="mt-5 text-base text-muted">
                <span className="font-bold text-text">Technology:</span>{' '}
                {project.technologies.join(' · ')}
              </p>
            </article>
          ))}
        </PageSection>

        <PageSection id="education" title="Education">
          {education.map(school => (
            <article key={school.institution}>
              <h3 className="text-[1.375rem] font-bold leading-snug">{school.institution}</h3>
              <p>{school.detail}</p>
            </article>
          ))}
        </PageSection>

        <PageSection id="military" title="Military service">
          <article>
            <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between">
              <div>
                <h3 className="text-[1.375rem] font-bold leading-snug">
                  {militaryService.organization}
                </h3>
                <p className="mt-2">{militaryService.details}</p>
              </div>
              <p className="whitespace-nowrap text-base text-muted">{militaryService.dates}</p>
            </div>
            <p className="mb-5 text-muted">{militaryService.roles}</p>
            <BulletList bullets={militaryService.bullets} />
          </article>
        </PageSection>
      </div>
    </>
  )
}
