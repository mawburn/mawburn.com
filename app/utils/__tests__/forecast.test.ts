import { afterEach, describe, expect, it, vi } from 'vitest'

import { fetchPortlandForecast, parseForecast } from '~/utils/forecast'

const period = (name: string, start: string, end: string, isDaytime: boolean, more = {}) => ({
  name,
  startTime: `${start}:00-08:00`,
  endTime: `${end}:00-08:00`,
  isDaytime,
  temperature: isDaytime ? 48 : 37,
  temperatureUnit: 'F',
  shortForecast: 'Light Rain Likely',
  ...more,
})

const periods = [
  period('This Afternoon', '2026-12-30T12:00', '2026-12-30T18:00', true),
  period('Tonight', '2026-12-30T18:00', '2026-12-31T06:00', false),
  period('Thursday', '2026-12-31T06:00', '2026-12-31T18:00', true),
  period('Thursday Night', '2026-12-31T18:00', '2027-01-01T06:00', false, { temperature: 35 }),
  period("New Year's Day", '2027-01-01T06:00', '2027-01-01T18:00', true, {
    shortForecast: 'Mostly Cloudy',
  }),
]
const body = (list: unknown[] = periods) => ({ properties: { periods: list } })
const at = (time: string) => Date.parse(`${time}:00-08:00`)

describe('parseForecast', () => {
  it('splits today from the days after it, and gives each day its night', () => {
    expect(parseForecast(body(), at('2026-12-30T13:00'))).toEqual({
      today: [
        {
          name: 'This afternoon',
          condition: 'rain',
          label: 'Light rain likely',
          temperatureF: 48,
          isDaytime: true,
        },
        {
          name: 'Tonight',
          condition: 'rain',
          label: 'Light rain likely',
          temperatureF: 37,
          isDaytime: false,
        },
      ],
      week: [
        { name: 'Thursday', condition: 'rain', label: 'Light rain likely', highF: 48, lowF: 35 },
        {
          name: 'Friday',
          condition: 'mostly-cloudy',
          label: 'Mostly cloudy',
          highF: 48,
          lowF: null,
        },
      ],
    })
  })

  it('leaves out what is over, and at night goes on to the end of the next one', () => {
    const forecast = parseForecast(body(), at('2026-12-30T18:00'))

    expect(forecast?.today.map(({ name }) => name)).toEqual([
      'Tonight',
      'Thursday',
      'Thursday night',
    ])
    expect(forecast?.week.map(({ name }) => name)).toEqual(['Friday'])
  })

  it.each([
    ['Patchy Fog then Mostly Sunny', 'mostly-clear'],
    ['Areas Of Frost then Slight Chance Light Rain', 'rain'],
    ['Patchy Fog', 'fog'],
    ['Patchy Frost', 'partly-cloudy'],
  ])('reads "%s" as %s', (shortForecast, condition) => {
    const icon = 'https://api.weather.gov/icons/land/day/sct?size=medium'

    expect(
      parseForecast(body([{ ...periods[0], shortForecast, icon }]), at('2026-12-30T13:00'))
        ?.today[0].condition
    ).toBe(condition)
  })

  it('skips broken periods', () => {
    const broken = [
      null,
      {},
      { ...periods[0], temperature: null },
      { ...periods[0], shortForecast: '' },
    ]

    expect(
      parseForecast(body([...broken, periods[1]]), at('2026-12-30T13:00'))?.today
    ).toHaveLength(1)
  })

  it.each([
    ['no answer', null],
    ['no periods', { properties: {} }],
    ['only broken periods', body([{}])],
    ['only past periods', body([period('Today', '2026-12-29T06:00', '2026-12-29T18:00', true)])],
  ])('is null with %s', (_, value) => {
    expect(parseForecast(value, at('2026-12-30T13:00'))).toBeNull()
  })
})

describe('fetchPortlandForecast', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('is null when the service fails', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 503 }))
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    await expect(fetchPortlandForecast()).resolves.toBeNull()
  })
})
