import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { WeatherIcon } from '../WeatherIcon'

const markup = (element: React.ReactElement) => render(element).container.innerHTML

describe('WeatherIcon', () => {
  it('is decorative and takes a size', () => {
    const { container } = render(<WeatherIcon condition="rain" size={56} />)

    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('width', '56')
    expect(svg).toHaveAttribute('height', '56')
  })

  it('swaps the sun for the moon at night', () => {
    expect(markup(<WeatherIcon condition="clear" night />)).not.toBe(
      markup(<WeatherIcon condition="clear" />)
    )
  })

  it('draws every kind of weather differently', () => {
    const conditions = [
      'clear',
      'mostly-clear',
      'partly-cloudy',
      'mostly-cloudy',
      'cloudy',
      'fog',
      'rain',
      'snow',
      'storm',
    ] as const

    const drawings = conditions.map(condition => markup(<WeatherIcon condition={condition} />))
    expect(new Set(drawings).size).toBe(conditions.length)
  })
})
