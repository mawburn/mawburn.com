import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import type { Contributions } from '~/utils/github-contributions'
import type { SideProject } from '~/utils/side-projects'
import { NO_REPORT } from '~/utils/weather-report'
import { Welcome } from '~/welcome/welcome'

const posts = [
  {
    slug: '2026-10-08-shopify',
    title: 'What did I actually do at Shopify?',
    date: '2026-10-08',
    excerpt: 'Looking back at Shopify.',
    category: 'engineering',
  },
  {
    slug: '2025-06-06-rats',
    title: 'Nine Brains, One Giant Rat',
    date: '2025-06-06',
    excerpt: 'A simple salvage mission.',
    category: 'hobbies',
  },
]

const contributions: Contributions = {
  total: 1633,
  firstDate: '2025-12-21',
  levels: '01234'.repeat(73),
}

const projects: SideProject[] = [
  {
    name: 'Turangis',
    url: 'https://burnett.ninja/turangis/',
    description: 'A homage to Ogre Battle 64.',
    updated: '2026-12-29T20:20:28.000Z',
  },
  {
    name: 'Agent Tools',
    url: 'https://github.com/mawburn/agent-tools',
    description: 'Plugins for coding agents.',
    // Still the 27th in Portland.
    updated: '2026-12-28T04:16:00.000Z',
  },
]

const renderWelcome = (
  recentPosts = posts,
  activity: Contributions | null = contributions,
  sideProjects = projects
) =>
  render(
    <MemoryRouter>
      <Welcome
        recentPosts={recentPosts}
        sideProjects={sideProjects}
        contributions={activity}
        report={NO_REPORT}
      />
    </MemoryRouter>
  )

describe('Welcome component', () => {
  it('renders the hero, sections and a single h1', () => {
    renderWelcome()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Matt Burnett')
    expect(screen.getByRole('heading', { name: 'GitHub activity' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Get in touch' })).toBeInTheDocument()
  })

  it('introduces me right above recent writing, not in the hero', () => {
    renderWelcome()

    const headings = screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)
    expect(headings.slice(0, 3)).toEqual(['About me', 'Recent writing', 'Side projects'])
    const hero = within(screen.getByRole('region', { name: 'Introduction' }))
    expect(hero.queryByText(/My name is Matt/)).not.toBeInTheDocument()
  })

  it('links recent posts to their blog routes', () => {
    renderWelcome()

    expect(
      screen.getByRole('link', { name: 'What did I actually do at Shopify?' })
    ).toHaveAttribute('href', '/blog/2026-10-08-shopify')
    expect(screen.getByText('Looking back at Shopify.')).toBeInTheDocument()
  })

  it('links to the blog beside recent writing', () => {
    renderWelcome()

    expect(screen.getByRole('link', { name: 'Visit my blog' })).toHaveAttribute('href', '/blog')
  })

  it('hides the recent writing section when there are no posts', () => {
    renderWelcome([])

    expect(screen.queryByRole('heading', { name: 'Recent writing' })).not.toBeInTheDocument()
  })

  it('links the GitHub activity to the profile', () => {
    renderWelcome()

    expect(screen.getByRole('link', { name: /^GitHub profile/ })).toHaveAttribute(
      'href',
      'https://github.com/mawburn'
    )
  })

  it('leaves the GitHub activity out when it could not be loaded', () => {
    renderWelcome(posts, null)

    expect(screen.queryByRole('heading', { name: 'GitHub activity' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recent writing' })).toBeInTheDocument()
  })

  it('lists side projects with the day of their last update in Portland', () => {
    renderWelcome()
    const section = within(screen.getByRole('region', { name: 'Side projects' }))

    expect(section.getByRole('link', { name: 'Turangis' })).toHaveAttribute(
      'href',
      'https://burnett.ninja/turangis/'
    )
    expect(section.getByText('A homage to Ogre Battle 64.')).toBeInTheDocument()
    expect(section.getByText('Dec 27, 2026')).toBeInTheDocument()
    expect(section.getByRole('link', { name: 'See them all' })).toHaveAttribute(
      'href',
      'https://burnett.ninja'
    )
  })

  it('leaves side projects out when the feed is unavailable, but keeps the link to them', () => {
    renderWelcome(posts, contributions, [])

    expect(screen.queryByRole('heading', { name: 'Side projects' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'burnett.ninja' })).toBeInTheDocument()
  })

  it('exposes the contact email', () => {
    renderWelcome()

    expect(screen.getByRole('link', { name: 'mawburn7@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:mawburn7@gmail.com'
    )
  })

  it('leads with the main links, blog first and contact last', () => {
    renderWelcome()
    const intro = within(screen.getByRole('region', { name: 'Introduction' }))

    const buttons = within(intro.getByRole('list')).getAllByRole('link')
    expect(buttons.map(link => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Read my blog', '/blog'],
      ['Résumé', '/resume'],
      ['Get in touch', '/contact'],
    ])
  })

  it('shows the portrait exactly once', () => {
    renderWelcome()

    expect(screen.getAllByRole('img', { name: 'Matt Burnett' })).toHaveLength(1)
  })

  it('gives an excerpt for the newest post only', () => {
    renderWelcome()

    expect(screen.getByText('Looking back at Shopify.')).toBeInTheDocument()
    expect(screen.queryByText('A simple salvage mission.')).not.toBeInTheDocument()
  })

  it('hides the picture from assistive tech', () => {
    const { container } = renderWelcome()

    expect(container.querySelector('.scene-sky')).toHaveAttribute('aria-hidden', 'true')
  })

  it('lets visitors pause and resume the motion', async () => {
    const { container } = renderWelcome()
    const scene = container.querySelector('.scene')
    expect(scene).toHaveAttribute('data-paused', 'false')

    await userEvent.click(screen.getByRole('button', { name: 'Pause motion' }))
    expect(scene).toHaveAttribute('data-paused', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Resume motion' }))
    expect(scene).toHaveAttribute('data-paused', 'false')
  })
})
