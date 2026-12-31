import { act, fireEvent, render, screen } from '@testing-library/react'
import { type ReactNode, StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Weather } from '~/utils/weather'
import { NO_REPORT } from '~/utils/weather-report'

import { ForestScene } from '../ForestScene'
import { useWeather } from '../scene/hooks'

const MINUTE = 60_000
const fetchMock = vi.fn<typeof fetch>()

const answer = (weather: Partial<Weather> | null, airQuality: number | null = null) =>
  fetchMock.mockImplementation(async () =>
    Response.json({
      airQuality,
      weather: weather && { windMph: null, gustMph: null, windFrom: null, ...weather },
    })
  )

/** With live weather, as on the home page. */
const Scene = ({ children, initial = null }: { children: ReactNode; initial?: Weather | null }) => {
  const { weather, airQuality } = useWeather({ ...NO_REPORT, weather: initial })
  return (
    <ForestScene weather={weather} airQuality={airQuality}>
      {children}
    </ForestScene>
  )
}

const advance = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))

const scene = () => document.querySelector<HTMLElement>('.scene')!
const time = () => document.querySelector('time')
/** The clouds of this visit, as custom properties of the scene. */
const clouds = () =>
  Object.fromEntries(
    ['few', 'scattered', 'broken', 'deck', 'ragged']
      .map(kind => `--clouds-${kind}`)
      .concat('--from', '--mirror')
      .map(name => [name, scene().style.getPropertyValue(name)])
  )

function setTabHidden(hidden: boolean) {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden)
  fireEvent(document, new window.Event('visibilitychange'))
}

describe('ForestScene', () => {
  beforeEach(() => {
    // 4:20 PM in Portland, ten minutes before sunset.
    vi.useFakeTimers({ now: new Date('2026-12-22T00:20:00Z') })
    vi.stubGlobal('fetch', fetchMock)
    answer(null)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    fetchMock.mockReset()
  })

  it('shows the time and the weather in Portland', async () => {
    answer({ condition: 'rain', label: 'Light rain and fog', temperatureF: 43, snowCover: false })
    render(<Scene>words</Scene>)
    await advance()

    expect(time()).toHaveAttribute('datetime', '16:20')
    expect(screen.getByText('43°F, light rain and fog')).toBeInTheDocument()
    expect(scene()).toHaveAttribute('data-weather', 'rain')
  })

  it.each([
    ['its direction', { windMph: 14, windFrom: 225 }, 'Wind from the southwest, 14 mph'],
    ['no steady direction', { windMph: 4, windFrom: null }, 'Wind 4 mph'],
    ['no wind', { windMph: 0, windFrom: null }, 'No wind'],
  ])('shows the wind beside the sun: %s', async (_, wind, words) => {
    answer({ condition: 'clear', label: 'Clear', temperatureF: 43, snowCover: false, ...wind })
    render(<Scene>words</Scene>)
    await advance()

    expect(time()?.parentElement).toHaveTextContent(words)
  })

  it.each([
    [14, 'Wind 14 mph, AQI 23'],
    [null, 'AQI 23'],
  ])('shows the air quality after a wind of %s mph', async (windMph, words) => {
    answer({ condition: 'clear', label: 'Clear', temperatureF: 43, windMph }, 23)
    render(<Scene>words</Scene>)
    await advance()

    expect(time()?.parentElement).toHaveTextContent(new RegExp(`43°F, clear ${words}$`))
  })

  it.each([
    [23, 'bg-aqi-good', 'good'],
    [72, 'bg-aqi-moderate', 'moderate'],
    [120, 'bg-aqi-sensitive', 'unhealthy for sensitive groups'],
    [180, 'bg-aqi-unhealthy', 'unhealthy'],
    [250, 'bg-aqi-very-unhealthy', 'very unhealthy'],
    [400, 'bg-aqi-hazardous', 'hazardous'],
  ])(
    'marks an air quality of %i with its official color and level',
    async (airQuality, color, level) => {
      answer({ condition: 'clear', label: 'Clear', temperatureF: 43 }, airQuality)
      render(<Scene>words</Scene>)
      await advance()

      expect(screen.getByRole('img', { name: level })).toHaveClass(color)
    }
  )

  it('points the arrow to where the wind comes from', async () => {
    const wind = { windMph: 14, windFrom: 225 }
    answer({ condition: 'clear', label: 'Clear', temperatureF: 43, snowCover: false, ...wind })
    render(<Scene>words</Scene>)
    await advance()

    const arrow = time()?.parentElement?.querySelector('svg path')
    expect(arrow).toHaveAttribute('transform', 'rotate(225 8 8)')
  })

  it('keeps the snow on the land after the sky has cleared', async () => {
    answer({ condition: 'clear', label: 'Clear', temperatureF: 30, snowCover: true })
    render(<Scene>words</Scene>)
    expect(scene()).not.toHaveAttribute('data-snow-cover')

    await advance()
    expect(scene()).toHaveAttribute('data-snow-cover')
    expect(scene()).toHaveAttribute('data-weather', 'clear')

    answer({ condition: 'clear', label: 'Clear', temperatureF: 45, snowCover: false })
    await advance(15 * MINUTE)
    expect(scene()).not.toHaveAttribute('data-snow-cover')
  })

  it('leaves the temperature out when the station did not report it', async () => {
    answer({ condition: 'fog', label: 'Fog', temperatureF: null, snowCover: false })
    render(<Scene>words</Scene>)
    await advance()

    expect(screen.getByText('Fog')).toBeInTheDocument()
  })

  it.each([
    ['is unknown', () => answer(null)],
    ['cannot be loaded', () => fetchMock.mockRejectedValue(new TypeError('offline'))],
    [
      'answers with an error',
      () => fetchMock.mockImplementation(async () => new Response('', { status: 500 })),
    ],
  ])('shows a clear sky and only the time when the weather %s', async (_, prepare) => {
    prepare()
    render(<Scene>words</Scene>)
    await advance()

    expect(scene()).toHaveAttribute('data-weather', 'clear')
    expect(time()).toBeInTheDocument()
    expect(document.querySelector('.sky-label')).not.toHaveTextContent('°F')
  })

  it('starts with the weather that came with the page and keeps it while offline', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'))
    const snow: Weather = {
      condition: 'snow',
      label: 'Light snow',
      temperatureF: 30,
      windMph: 5,
      gustMph: null,
      windFrom: 90,
      snowCover: true,
    }
    render(<Scene initial={snow}>words</Scene>)
    expect(scene()).toHaveAttribute('data-weather', 'snow')

    await advance(16 * MINUTE)
    expect(scene()).toHaveAttribute('data-weather', 'snow')
  })

  it('follows the clock and takes the time from the sun to the moon with a fade', async () => {
    render(<Scene>words</Scene>)
    await advance()
    expect(scene()).toHaveAttribute('data-sun', 'up')
    expect(scene().dataset.label).toMatch(/sun$/)

    await advance(15 * MINUTE)
    expect(time()).toHaveAttribute('datetime', '16:35')
    expect(scene()).toHaveAttribute('data-moving')

    await advance(500)
    expect(scene()).not.toHaveAttribute('data-moving')
    expect(scene()).toHaveAttribute('data-sun', 'down')
    expect(scene().dataset.label).toMatch(/moon$/)
  })

  it('names the phase of the moon at night in any weather, not by day', async () => {
    answer({ condition: 'cloudy', label: 'Cloudy', temperatureF: 40, snowCover: false })
    render(<Scene>words</Scene>)
    await advance()
    expect(screen.queryByText(/ moon$/)).not.toBeInTheDocument()

    // 8 PM, one day before full moon.
    vi.setSystemTime(new Date('2026-12-23T04:00:00Z'))
    await advance(MINUTE)
    expect(screen.getByText('Full moon')).not.toHaveClass('sr-only')
  })

  it('names the new moon although there is none to see', async () => {
    // Ten minutes after sunset, just before the moon sets too.
    vi.setSystemTime(new Date('2026-12-10T00:38:00Z'))
    render(<Scene>words</Scene>)
    await advance()
    expect(screen.getByText('New moon')).toBeInTheDocument()
  })

  it.each([
    ['before moonrise', '2026-12-31T05:20:00Z', /^Moon rises 1:11\sAM$/],
    ['while it is up', '2026-12-31T10:30:00Z', /^Last quarter moon$/],
    ['after moonset, on the following day', '2027-01-01T04:00:00Z', /^Moon rises 2:21\sAM$/],
    ['after sunrise', '2026-12-09T06:00:00Z', /^Moon rises 8:43\sAM$/],
  ])('says at night when a moon that is down comes up: %s', async (_, now, words) => {
    vi.setSystemTime(new Date(now))
    render(<Scene>words</Scene>)
    await advance()
    expect(document.querySelector('.moon-phase')).toHaveTextContent(words)
  })

  it('says nothing of a moon that is down by day', async () => {
    // 1 PM, after moonset.
    vi.setSystemTime(new Date('2026-12-31T21:00:00Z'))
    render(<Scene>words</Scene>)
    await advance()
    expect(document.querySelector('.moon-phase')).not.toBeInTheDocument()
  })

  it('rests in a hidden tab and catches up when it comes back', async () => {
    render(<Scene>words</Scene>)
    await advance()

    setTabHidden(true)
    await advance(60 * MINUTE)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(time()).toHaveAttribute('datetime', '16:20')

    setTabHidden(false)
    await advance()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(time()).toHaveAttribute('datetime', '17:20')
  })

  it('asks for the weather every 15 minutes, not whenever the tab is shown', async () => {
    render(<Scene>words</Scene>)
    await advance()
    setTabHidden(false)
    await advance(14 * MINUTE)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await advance(MINUTE)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('aborts the request and stops asking when it goes away', async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}))
    const { unmount } = render(<Scene>words</Scene>)
    await advance()
    const signal = fetchMock.mock.calls[0][1]?.signal

    unmount()
    expect(signal?.aborted).toBe(true)
    await advance(60 * MINUTE)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('asks once when development mode mounts twice', async () => {
    render(
      <StrictMode>
        <Scene>words</Scene>
      </StrictMode>
    )
    await advance()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('chooses the clouds in the browser and keeps them for the whole visit', async () => {
    // The HTML is cached, so it names no drawing.
    expect(renderToString(<Scene>words</Scene>)).not.toMatch(/clouds-\w+-\d/)

    const { unmount } = render(<Scene>words</Scene>)
    await advance()
    const chosen = clouds()
    for (const kind of ['few', 'scattered', 'broken', 'deck', 'ragged']) {
      expect(chosen[`--clouds-${kind}`]).toMatch(
        new RegExp(`/images/ridges/clouds-${kind}-[1-3]\\.webp`)
      )
    }
    expect(Number(chosen['--from'])).toBeGreaterThanOrEqual(0)
    expect(Number(chosen['--from'])).toBeLessThanOrEqual(1)
    expect(chosen['--mirror']).toMatch(/^-?1$/)

    const sun = scene().style.getPropertyValue('--sun-across')
    await advance(MINUTE)
    expect(scene().style.getPropertyValue('--sun-across')).not.toBe(sun)
    expect(clouds()).toEqual(chosen)

    // Off to another page and back.
    unmount()
    render(<Scene>words</Scene>)
    expect(clouds()).toEqual(chosen)
  })

  it('names the places in view for screen readers and for the eye', () => {
    const html = renderToString(<Scene>words</Scene>)
    const container = document.createElement('div')
    container.innerHTML = html
    container.querySelectorAll('[aria-hidden]').forEach(hidden => hidden.remove())
    expect(container).toHaveTextContent(
      'In view: Mount Rainier, Mount St. Helens, Mount Adams, Forest Park, Portland, Vancouver, WA, Willamette and Fremont Bridge. Out of view to the right: Mount Hood'
    )
  })

  it('renders the same HTML at any hour and hydrates over the script without a warning', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const html = renderToString(<Scene>words</Scene>)
    vi.setSystemTime(new Date('2026-12-22T09:00:00Z'))
    expect(renderToString(<Scene>words</Scene>)).toBe(html)

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    const script = container.querySelector('script')
    const currentScript = vi.spyOn(document, 'currentScript', 'get').mockReturnValue(script)
    new Function(script?.textContent ?? '')()
    currentScript.mockRestore()
    const painted = scene().getAttribute('style')
    expect(painted).toContain('--sun-across')

    const root = await act(async () => hydrateRoot(container, <Scene>words</Scene>))
    expect(scene().getAttribute('style')).toContain(painted)
    expect(time()).toHaveAttribute('datetime', '01:00')
    expect(errors).not.toHaveBeenCalled()

    errors.mockRestore()
    act(() => root.unmount())
    container.remove()
  })
})
