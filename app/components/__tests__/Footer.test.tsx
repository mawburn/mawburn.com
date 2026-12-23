import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Footer } from '~/components/Footer'

describe('Footer Component', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2022-01-01'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the copyright from the year the domain was registered to now', () => {
    render(<Footer />)

    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      `Matt Burnett © 2014–${new Date().getFullYear()}`
    )
  })

  it('links to profiles (safely, in a new tab) and RSS', () => {
    render(<Footer />)

    for (const name of ['GitHub', 'LinkedIn']) {
      const link = screen.getByRole('link', { name: new RegExp(name) })
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
    expect(screen.getByRole('link', { name: 'RSS feed' })).toHaveAttribute('href', '/rss.xml')
  })
})
