import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Weather } from '~/utils/weather'

import { ForestScene } from '../ForestScene'

const MINUTE = 60_000
const fetchMock = vi.fn<typeof fetch>()

const answer = (weather: Weather | null) =>
  fetchMock.mockImplementation(async () => Response.json({ weather }))

const advance = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))

const scene = () => document.querySelector<HTMLElement>('.scene')!
const time = () => document.querySelector('time')
const clouds = () =>
  scene()
    .getAttribute('style')
    ?.match(/--clouds-[^;]+/g)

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
    render(<ForestScene>words</ForestScene>)
    await advance()

    expect(time()).toHaveAttribute('datetime', '16:20')
    expect(screen.getByText('43°F, light rain and fog')).toBeInTheDocument()
    expect(scene()).toHaveAttribute('data-weather', 'rain')
  })

  it('keeps the snow on the land after the sky has cleared', async () => {
    answer({ condition: 'clear', label: 'Clear', temperatureF: 30, snowCover: true })
    render(<ForestScene>words</ForestScene>)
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
    render(<ForestScene>words</ForestScene>)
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
    render(<ForestScene>words</ForestScene>)
    await advance()

    expect(scene()).toHaveAttribute('data-weather', 'clear')
    expect(time()).toBeInTheDocument()
    expect(document.querySelector('.sky-label')).not.toHaveTextContent('°F')
  })

  it('follows the clock and takes the time from the sun to the moon with a fade', async () => {
    render(<ForestScene>words</ForestScene>)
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
    render(<ForestScene>words</ForestScene>)
    await advance()
    expect(screen.queryByText(/ moon$/)).not.toBeInTheDocument()

    // 8 PM, one day before full moon.
    vi.setSystemTime(new Date('2026-12-23T04:00:00Z'))
    await advance(MINUTE)
    expect(screen.getByText('Full moon')).not.toHaveClass('sr-only')
  })

  it('names the new moon although there is none to see', async () => {
    vi.setSystemTime(new Date('2026-12-09T06:00:00Z'))
    render(<ForestScene>words</ForestScene>)
    await advance()
    expect(screen.getByText('New moon')).toBeInTheDocument()
  })

  it('rests in a hidden tab and catches up when it comes back', async () => {
    render(<ForestScene>words</ForestScene>)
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
    render(<ForestScene>words</ForestScene>)
    await advance()
    setTabHidden(false)
    await advance(14 * MINUTE)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await advance(MINUTE)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('aborts the request and stops asking when it goes away', async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}))
    const { unmount } = render(<ForestScene>words</ForestScene>)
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
        <ForestScene>words</ForestScene>
      </StrictMode>
    )
    await advance()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('chooses the clouds in the browser and keeps them for the whole visit', async () => {
    expect(renderToString(<ForestScene>words</ForestScene>)).not.toContain('clouds-')

    const { unmount } = render(<ForestScene>words</ForestScene>)
    await advance()
    const chosen = clouds()
    expect(chosen).toEqual([
      expect.stringMatching(/^--clouds-lit: url\(.*\/clouds-lit-[1-4]\.webp.*\)$/),
      expect.stringMatching(/^--clouds-lit-from: [01]\.\d+$/),
      expect.stringMatching(/^--clouds-lit-mirror: -?1$/),
      expect.stringMatching(/^--clouds-dark: url\(.*\/clouds-dark-[1-4]\.webp.*\)$/),
      expect.stringMatching(/^--clouds-dark-from: [01]\.\d+$/),
      expect.stringMatching(/^--clouds-dark-mirror: -?1$/),
    ])

    const sun = scene().style.getPropertyValue('--sun-across')
    await advance(MINUTE)
    expect(scene().style.getPropertyValue('--sun-across')).not.toBe(sun)
    expect(clouds()).toEqual(chosen)

    // Off to another page and back.
    unmount()
    render(<ForestScene>words</ForestScene>)
    expect(clouds()).toEqual(chosen)
  })

  it('renders the same HTML at any hour and hydrates over the script without a warning', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const html = renderToString(<ForestScene>words</ForestScene>)
    vi.setSystemTime(new Date('2026-12-22T09:00:00Z'))
    expect(renderToString(<ForestScene>words</ForestScene>)).toBe(html)

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    const script = container.querySelector('script')
    const currentScript = vi.spyOn(document, 'currentScript', 'get').mockReturnValue(script)
    new Function(script?.textContent ?? '')()
    currentScript.mockRestore()
    const painted = scene().getAttribute('style')
    expect(painted).toContain('--sun-across')

    const root = await act(async () => hydrateRoot(container, <ForestScene>words</ForestScene>))
    expect(scene().getAttribute('style')).toContain(painted)
    expect(time()).toHaveAttribute('datetime', '01:00')
    expect(errors).not.toHaveBeenCalled()

    errors.mockRestore()
    act(() => root.unmount())
    container.remove()
  })
})
