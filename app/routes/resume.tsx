import type { ReactNode } from 'react'

import { PageHeader } from '~/components/PageHeader'
import { PageSection } from '~/components/PageSection'
import {
  education,
  experience,
  militaryService,
  resumeProfile,
  selectedProjects,
  skills,
} from '~/data/resume'
import { cachePolicies, routeCacheHeaders } from '~/utils/cache'
import { canonicalLink, pageMeta } from '~/utils/seo'
import { generateProfilePageStructuredData } from '~/utils/structuredData'

import type { Route } from './+types/resume'

export const links: Route.LinksFunction = () => [canonicalLink('/resume')]

export function meta() {
  return pageMeta({
    title: 'Matt Burnett | Senior Software Engineer',
    description:
      'Senior software engineer and technical leader with nearly 15 years building production web applications, developer platforms, and AI-powered systems. Former Shopify engineer.',
    path: '/resume',
    type: 'profile',
    keywords:
      'Matt Burnett Resume, Senior Software Engineer, Tech Lead, Shopify, React, TypeScript, Node.js, Go, Java, GraphQL, REST APIs, PostgreSQL, MCP, LLM Application Engineering, AI Platforms',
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

function EntryHeading({
  title,
  dates,
  children,
}: {
  title: string
  dates: string
  children?: ReactNode
}) {
  return (
    <div className="mb-4 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
      <div>
        <h3 className="text-[1.375rem] font-bold leading-snug">{title}</h3>
        {children}
      </div>
      <p className="whitespace-nowrap text-base text-muted">{dates}</p>
    </div>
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

        <PageSection id="skills" title="Skills">
          <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2">
            {skills.map(group => (
              <div key={group.category}>
                <dt className="font-bold">{group.category}</dt>
                <dd className="mt-1 text-[1.0625rem] leading-normal text-muted">
                  {group.items.join(', ')}
                </dd>
              </div>
            ))}
          </dl>
        </PageSection>

        <PageSection id="experience" title="Experience">
          <div className="space-y-12">
            {experience.map(job => (
              <article key={job.company}>
                <EntryHeading title={job.company} dates={job.dates}>
                  {job.location && <p className="text-base text-muted">{job.location}</p>}
                </EntryHeading>
                <div className="space-y-7">
                  {job.roles.map(role => (
                    <section key={role.name}>
                      <div className="mb-3 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
                        <h4 className="text-lg font-bold">{role.name}</h4>
                        {role.dates && (
                          <p className="whitespace-nowrap text-base text-muted">{role.dates}</p>
                        )}
                      </div>
                      <BulletList bullets={role.bullets} />
                    </section>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </PageSection>

        <PageSection id="projects" title="Selected projects">
          {selectedProjects.map(project => (
            <article key={project.name}>
              <EntryHeading title={project.name} dates={project.dates}>
                <p>{project.role}</p>
              </EntryHeading>
              <BulletList bullets={project.bullets} />
              <p className="mt-5">
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  View source on GitHub
                </a>
              </p>
            </article>
          ))}
        </PageSection>

        <PageSection id="military" title="Military service">
          <article>
            <EntryHeading title={militaryService.organization} dates={militaryService.dates} />
            <BulletList bullets={militaryService.bullets} />
          </article>
        </PageSection>

        <PageSection id="education" title="Education">
          {education.map(school => (
            <article key={school.institution}>
              <EntryHeading title={school.institution} dates={school.dates}>
                <p>{school.detail}</p>
              </EntryHeading>
            </article>
          ))}
        </PageSection>
      </div>
    </>
  )
}
