import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Forecast } from '~/utils/forecast'
import type { Weather } from '~/utils/weather'

import { PortlandWeather } from '../PortlandWeather'

const weather: Weather = {
  condition: 'cloudy',
  label: 'Cloudy',
  temperatureF: 50,
  windMph: 14,
  gustMph: null,
  windFrom: 170,
  snowCover: false,
}
const forecast: Forecast = {
  today: [
    {
      name: 'Tonight',
      condition: 'rain',
      label: 'Light rain likely',
      temperatureF: 38,
      isDaytime: false,
    },
  ],
  week: [
    { name: 'Thursday', condition: 'mostly-cloudy', label: 'Mostly cloudy', highF: 48, lowF: 37 },
  ],
}
const show = (
  now: Weather | null,
  ahead: Forecast | null = forecast,
  airQuality: number | null = null
) =>
  render(<PortlandWeather weather={now} forecast={ahead} airQuality={airQuality} headingClass="" />)

describe('PortlandWeather', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('says when it gets dark and which moon is out', () => {
    vi.useFakeTimers({ now: new Date('2026-12-30T21:30:00Z') })
    show(weather)

    const evening = screen.getByRole('list', { name: 'This evening' })
    expect(evening).toHaveTextContent(/Dusk5:\d\d\sPM, sunset 4:3\d\sPM \(in 3 hr \d+ min\)/)
    expect(evening).toHaveTextContent(/MoonWan\w+ \w+, \d+% lit|MoonLast quarter, \d+% lit/)
  })

  it('stops counting down once the sun has set', () => {
    vi.useFakeTimers({ now: new Date('2026-12-31T02:00:00Z') })
    show(weather)

    expect(screen.getByRole('list', { name: 'This evening' })).not.toHaveTextContent('(in')
  })

  it('says what it is like now and next', () => {
    show(weather)

    expect(screen.getByText('50°F, cloudy. Wind from the south at 14 mph.')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Today' })).toHaveTextContent(
      'TonightLight rain likely, low 38°'
    )
    expect(screen.getByRole('list', { name: 'The days after' })).toHaveTextContent(
      'ThursdayHigh 48°, low 37°Mostly cloudy'
    )
  })

  it.each([
    [{ windMph: 0, windFrom: null }, '50°F, cloudy. No wind.'],
    [{ windMph: null, windFrom: null }, '50°F, cloudy.'],
    [{ windFrom: null }, '50°F, cloudy. Wind at 14 mph.'],
    [
      { windFrom: 350, gustMph: 25 },
      '50°F, cloudy. Wind from the north at 14 mph, with gusts of 25.',
    ],
    [{ temperatureF: null, windFrom: 90 }, 'Cloudy. Wind from the east at 14 mph.'],
  ])('puts the wind in words: %o', (wind, words) => {
    show({ ...weather, ...wind })

    expect(screen.getByText(words)).toBeInTheDocument()
  })

  it('names the level of the air quality and its source', () => {
    show(weather, forecast, 72)

    expect(screen.getByText(/The air quality is moderate \(72\)\.$/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^AirNow/ })).toBeInTheDocument()
  })

  it('shows either part without the other, and nothing without both', () => {
    show(weather, null)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()

    show(null)
    expect(screen.getByRole('list', { name: 'Today' })).toBeInTheDocument()

    expect(show(null, null).container).toBeEmptyDOMElement()
  })
})
