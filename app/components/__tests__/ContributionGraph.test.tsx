import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ContributionGraph } from '~/components/ContributionGraph'

const contributions = {
  total: 1633,
  firstDate: '2025-12-21',
  levels: Array.from({ length: 367 }, (_, i) => i % 5).join(''),
}

describe('ContributionGraph', () => {
  it('names the graph with the total and period', () => {
    render(<ContributionGraph contributions={contributions} />)

    expect(screen.getByRole('img')).toHaveAccessibleName(
      'GitHub contribution graph: 1,633 contributions in the last year, December 2025 to December 2026'
    )
  })

  it('links the total to the GitHub profile in a new tab', () => {
    render(<ContributionGraph contributions={contributions} />)

    const link = screen.getByRole('link', { name: /1,633 contributions.*opens in a new tab/ })
    expect(link).toHaveTextContent('1,633 contributions in the last year')
    expect(link).toHaveAttribute('href', 'https://github.com/mawburn')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('draws one square per day using at most one path per level', () => {
    render(<ContributionGraph contributions={contributions} />)

    const paths = [...screen.getByRole('img').querySelectorAll('path')]
    expect(paths).toHaveLength(5)
    expect(
      paths
        .map(path => path.getAttribute('d'))
        .join('')
        .match(/M/g)
    ).toHaveLength(367)
  })
})
