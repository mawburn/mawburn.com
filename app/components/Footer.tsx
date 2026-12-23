import { GitHubIcon, LinkedIn, RSSIcon } from '~/components/icons'
import { resumeProfile } from '~/data/resume'

const iconLinkClass = 'grid size-11 place-items-center transition-colors hover:text-text'

export function Footer() {
  return (
    <footer className="mt-[clamp(20px,3vw,48px)]">
      <div className="treeline" aria-hidden="true">
        <img
          src="/images/ridges/treeline-2000.webp"
          srcSet="/images/ridges/treeline-2000.webp 2000w, /images/ridges/treeline-3840.webp 3840w"
          sizes="(max-width: 860px) 660px, 124vw"
          width={2000}
          height={250}
          alt=""
          loading="lazy"
        />
      </div>
      {/* Tucked under the trees by a pixel, so rounding can never open a gap between them. */}
      <div className="relative -mt-px bg-ground-deep">
        <div className="wrap flex flex-wrap items-center justify-between gap-2 pb-9 pt-5 text-[0.95rem] text-muted phone:gap-5 phone:text-base">
          <p className="whitespace-nowrap">
            Matt Burnett &copy; 2014&ndash;{new Date().getFullYear()}
          </p>
          <ul className="-mr-2.5 flex items-center phone:gap-2">
            <li>
              <a
                href={resumeProfile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub (opens in a new tab)"
                className={iconLinkClass}
              >
                <GitHubIcon size={24} />
              </a>
            </li>
            <li>
              <a
                href={resumeProfile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn (opens in a new tab)"
                className={iconLinkClass}
              >
                <LinkedIn size={24} />
              </a>
            </li>
            <li>
              <a href="/rss.xml" aria-label="RSS feed" className={iconLinkClass}>
                <RSSIcon size={24} />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
