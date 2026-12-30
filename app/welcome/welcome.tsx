import { Link } from 'react-router'

import { ContributionGraph } from '~/components/ContributionGraph'
import { ForestScene } from '~/components/ForestScene'
import { GitHubIcon } from '~/components/icons'
import { PortlandWeather } from '~/components/PortlandWeather'
import { useWeather } from '~/components/scene/hooks'
import { resumeProfile } from '~/data/resume'
import { categoryLabel } from '~/utils/blog-categories'
import type { BlogPostMetadataWithUpdated } from '~/utils/blog-config'
import { datePart, formatPublishDate } from '~/utils/dateUtils'
import type { Contributions } from '~/utils/github-contributions'
import { SIDE_PROJECTS_URL, type SideProject } from '~/utils/side-projects'
import type { WeatherReport } from '~/utils/weather-report'

export type RecentPost = Pick<
  BlogPostMetadataWithUpdated,
  'slug' | 'title' | 'date' | 'excerpt' | 'category'
>

const callsToAction = [
  { to: '/blog', label: 'Read my blog' },
  { to: '/resume', label: 'Résumé' },
  { to: '/contact', label: 'Get in touch' },
] as const

const headingClass =
  'text-[1.75rem] font-bold leading-[1.1] tracking-[-0.012em] phone:text-[clamp(1.9rem,3vw,2.6rem)]'
/** Two columns shared by every part of the page, so their edges line up all the way down. */
const columnsClass =
  'grid gap-x-[clamp(40px,7vw,112px)] cols:grid-cols-[minmax(0,1fr)_minmax(0,384px)]'

/** The day in Portland, as on burnett.ninja, wherever this renders. */
const updatedFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'America/Los_Angeles',
})

function PostTitle({ post, className }: { post: RecentPost; className: string }) {
  return (
    <h3 className={`text-balance font-semibold tracking-[-0.008em] ${className}`}>
      <Link to={`/blog/${post.slug}`} prefetch="intent" className="plain-link">
        {post.title}
      </Link>
    </h3>
  )
}

function PostMeta({ post, className }: { post: RecentPost; className: string }) {
  return (
    <p className={`text-base text-muted ${className}`}>
      <time dateTime={datePart(post.date)}>{formatPublishDate(post.date, 'short')}</time>,{' '}
      {categoryLabel(post.category)}
    </p>
  )
}

function ProjectTitle({ project, className }: { project: SideProject; className: string }) {
  return (
    <h3 className={`text-balance font-semibold tracking-[-0.008em] ${className}`}>
      <a href={project.url} className="plain-link">
        {project.name}
      </a>
    </h3>
  )
}

function ProjectMeta({ project, className }: { project: SideProject; className: string }) {
  return (
    <p className={`text-base text-muted ${className}`}>
      Updated{' '}
      <time dateTime={project.updated}>{updatedFormat.format(new Date(project.updated))}</time>
    </p>
  )
}

type WelcomeProps = {
  recentPosts: RecentPost[]
  /** Empty when burnett.ninja could not be reached; the section is left out. */
  sideProjects: SideProject[]
  /** Null when GitHub could not be reached; the section is left out. */
  contributions: Contributions | null
  report: WeatherReport
}

export function Welcome({ recentPosts, sideProjects, contributions, report }: WelcomeProps) {
  const [newest, ...older] = recentPosts
  const [latestProject, ...otherProjects] = sideProjects
  const live = useWeather(report)

  return (
    <>
      <ForestScene weather={live.weather} airQuality={live.airQuality}>
        <section aria-label="Introduction" className="wrap pt-top">
          <h1 className="whitespace-nowrap text-[clamp(2.6rem,13.9vw,3.4rem)] font-bold leading-[0.92] tracking-[-0.022em] phone:text-[clamp(3.4rem,6.9vw,6.2rem)]">
            Matt Burnett
          </h1>
          <p className="mt-[clamp(14px,1.5vw,22px)] text-balance text-[clamp(1.3rem,1.72vw,1.6rem)] font-semibold leading-[1.3]">
            Software Engineer with over 15 years of experience
          </p>
          <ul className="mt-[clamp(24px,2.4vw,40px)] grid grid-cols-2 gap-3 cols:flex cols:gap-4">
            {callsToAction.map(cta => (
              <li key={cta.to} className="max-cols:first:col-span-2">
                <Link
                  to={cta.to}
                  prefetch="intent"
                  className="flex h-14 items-center justify-center whitespace-nowrap rounded-lg bg-cream px-3 text-[clamp(1rem,4.9vw,1.2rem)] font-bold text-ink transition-colors hover:bg-amber phone:text-xl cols:px-7"
                >
                  {cta.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </ForestScene>
      <p className="wrap pt-5 text-pretty text-base text-muted">
        Live from my back porch. The mountains are to scale. The trees wouldn&apos;t hold still.
      </p>

      <div className="wrap space-y-[clamp(64px,7.4vw,112px)] pt-[clamp(20px,1.7vw,34px)]">
        <section aria-labelledby="about-me">
          <h2 id="about-me" className={headingClass}>
            About me
          </h2>
          <div className="mt-4 max-w-[38em] space-y-4 text-pretty text-[clamp(1.15rem,1.4vw,1.25rem)] leading-normal">
            <p>
              My name is Matt. I&rsquo;ve been a software engineer for 15 years, and I was building
              software long before I got paid for it. I&rsquo;m one of those lucky few who are truly
              passionate about building software and helping people, and I&rsquo;m thankful I get to
              do it for a living. After all this time, I still love creating all kinds of wild
              stuff.
            </p>
            <p>
              I have a few side projects at{' '}
              <a href={SIDE_PROJECTS_URL} className="text-link">
                burnett.ninja
              </a>{' '}
              if you want to check them out.
            </p>
          </div>
        </section>

        {newest ? (
          <section aria-labelledby="recent-writing">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="recent-writing" className={headingClass}>
                Recent writing
              </h2>
              <Link
                to="/blog"
                prefetch="intent"
                className="text-link whitespace-nowrap text-[1.1rem] font-semibold phone:text-xl"
              >
                Visit my blog
              </Link>
            </div>
            <div className={`mt-[clamp(28px,3vw,44px)] gap-y-9 ${columnsClass}`}>
              <article>
                <PostTitle
                  post={newest}
                  className="text-[clamp(1.8rem,3.5vw,3rem)] leading-[1.12]"
                />
                <p className="mt-4 max-w-[32em] text-[1.2rem] text-muted">{newest.excerpt}</p>
                <PostMeta post={newest} className="mt-3.5" />
              </article>
              {older.length > 0 ? (
                <div className="space-y-8">
                  {older.map(post => (
                    <article key={post.slug}>
                      <PostTitle post={post} className="text-[1.375rem] leading-[1.3]" />
                      <PostMeta post={post} className="mt-2" />
                    </article>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {latestProject ? (
          <section aria-labelledby="side-projects">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="side-projects" className={headingClass}>
                Side projects
              </h2>
              <a
                href={SIDE_PROJECTS_URL}
                className="text-link whitespace-nowrap text-[1.1rem] font-semibold phone:text-xl"
              >
                See them all
              </a>
            </div>
            <div className={`mt-[clamp(28px,3vw,44px)] gap-y-9 ${columnsClass}`}>
              <article>
                <ProjectTitle
                  project={latestProject}
                  className="text-[clamp(1.8rem,3.5vw,3rem)] leading-[1.12]"
                />
                <p className="mt-4 max-w-[32em] text-[1.2rem] text-muted">
                  {latestProject.description}
                </p>
                <ProjectMeta project={latestProject} className="mt-3.5" />
              </article>
              {otherProjects.length > 0 ? (
                <div className="space-y-8">
                  {otherProjects.map(project => (
                    <article key={project.url}>
                      <ProjectTitle project={project} className="text-[1.375rem] leading-[1.3]" />
                      <ProjectMeta project={project} className="mt-2" />
                    </article>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {contributions ? (
          <section aria-labelledby="github-activity">
            <div className="mb-5 flex items-center gap-3.5">
              <h2 id="github-activity" className={headingClass}>
                GitHub activity
              </h2>
              <a
                href={resumeProfile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub profile (opens in a new tab)"
                className="grid size-11 place-items-center transition-colors hover:text-amber"
              >
                <GitHubIcon size={30} />
              </a>
            </div>
            <ContributionGraph contributions={contributions} />
          </section>
        ) : null}

        <section
          aria-labelledby="get-in-touch"
          className={`items-center gap-y-5.5 ${columnsClass}`}
        >
          <div>
            <h2 id="get-in-touch" className={headingClass}>
              Get in touch
            </h2>
            <p className="mt-4 max-w-[25em] text-[clamp(1.19rem,1.6vw,1.45rem)] leading-normal">
              I&rsquo;m exploring Senior and Staff individual contributor roles. Email me at
            </p>
            <a
              href={`mailto:${resumeProfile.email}`}
              className="text-link mt-3.5 inline-block text-[clamp(1.5rem,2.7vw,2.25rem)] font-semibold"
            >
              {resumeProfile.email}
            </a>
          </div>
          <img
            src="/images/matt-burnett-cutout.webp"
            alt="Matt Burnett"
            width={320}
            height={320}
            loading="lazy"
            className="order-first size-32 rounded-full bg-linear-to-tr from-ember/65 to-ember/25 phone:order-none phone:size-42"
          />
        </section>

        <PortlandWeather {...live} headingClass={headingClass} />
      </div>
    </>
  )
}
