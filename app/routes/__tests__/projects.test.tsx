import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import Projects from '~/routes/projects'

describe('projects page', () => {
  it('points to GitHub until the list is ready', () => {
    render(<Projects />)

    expect(screen.getByRole('heading', { level: 1, name: 'Side projects' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/mawburn'
    )
  })
})
