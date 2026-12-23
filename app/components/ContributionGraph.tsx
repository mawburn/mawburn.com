import { resumeProfile } from '~/data/resume'
import type { Contributions } from '~/utils/github-contributions'

const PITCH = 13
const CELL = 10
const RADIUS = 2
const HEIGHT = 7 * PITCH - (PITCH - CELL)

const LEVELS = [
  { className: 'text-cream', opacity: 0.1 },
  { className: 'text-github-1', opacity: 1 },
  { className: 'text-github-2', opacity: 1 },
  { className: 'text-github-3', opacity: 1 },
  { className: 'text-github-4', opacity: 1 },
]

/**
 * One path per level keeps the HTML small. Each day is an inset square whose thick
 * round-joined stroke produces the rounded corners, much shorter than drawing arcs.
 */
function levelPaths(levels: string) {
  const paths = LEVELS.map(() => '')
  const side = CELL - 2 * RADIUS
  for (let day = 0; day < levels.length; day++) {
    const x = Math.floor(day / 7) * PITCH + RADIUS
    const y = (day % 7) * PITCH + RADIUS
    paths[Number(levels[day])] += `M${x} ${y}h${side}v${side}h-${side}z`
  }
  return paths
}

const formatDate = (time: number, options: Intl.DateTimeFormatOptions) =>
  new Date(time).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })

/** A label goes on each column whose Sunday starts a new month, where there is room for it. */
function monthLabels(start: number, columns: number) {
  const changes: { column: number; name: string }[] = []
  for (let column = 0; column < columns; column++) {
    const name = formatDate(start + column * 7 * 86_400_000, { month: 'short' })
    if (name !== changes.at(-1)?.name) changes.push({ column, name })
  }
  return changes.filter(
    ({ column }, i) => (changes[i + 1]?.column ?? Infinity) - column >= 3 && columns - column >= 3
  )
}

export function ContributionGraph({ contributions }: { contributions: Contributions }) {
  const { total, firstDate, levels } = contributions
  const start = Date.parse(`${firstDate}T00:00:00Z`)
  const columns = Math.ceil(levels.length / 7)
  const width = columns * PITCH - (PITCH - CELL)
  const summary = `${total.toLocaleString('en-US')} contribution${total === 1 ? '' : 's'} in the last year`
  const month = { month: 'long', year: 'numeric' } as const
  const period = `${formatDate(start, month)} to ${formatDate(start + (levels.length - 1) * 86_400_000, month)}`

  return (
    <div>
      <div aria-hidden="true" className="relative mb-1.5 h-5 text-[0.8125rem] leading-5 text-muted">
        {monthLabels(start, columns).map(({ column, name }, i) => (
          <span
            key={column}
            className={`absolute top-0 ${i % 2 ? 'hidden sm:inline' : ''}`}
            // On phones the last columns are narrower than a label, so stop it at the edge.
            style={{ left: `min(${((column * PITCH) / width) * 100}%, 100% - 1.5rem)` }}
          >
            {name}
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`GitHub contribution graph: ${summary}, ${period}`}
      >
        {levelPaths(levels).map((d, level) =>
          d ? (
            <path
              key={level}
              d={d}
              data-level={level}
              className={LEVELS[level].className}
              opacity={LEVELS[level].opacity}
              fill="currentColor"
              stroke="currentColor"
              strokeWidth={2 * RADIUS}
              strokeLinejoin="round"
            />
          ) : null
        )}
      </svg>
      <p className="mt-3.5 text-muted">
        <a
          href={resumeProfile.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${summary} on GitHub (opens in a new tab)`}
          className="underline decoration-1 underline-offset-4 transition-colors hover:text-text"
        >
          {summary}
        </a>
      </p>
    </div>
  )
}
